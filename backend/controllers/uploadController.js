import fs from "fs";
import path from "path";
import csv from "fast-csv";
import ProcessingStats from "../models/ProcessingStats.js";
import { rotateFilesForUser } from "../scripts/rotateFiles.js";

// Utility: Safe type conversion
const safeString = (val) => {
  if (val === undefined || val === null) return "";
  return String(val).trim();
};

// Cleaners
const cleanPhone = (phone) => {
  phone = safeString(phone);
  if (!phone) return "";

  let digits = phone.replace(/\D/g, "");
  digits = digits.replace(/^(\+)?91/, "");
  digits = digits.slice(-10);
  return digits.length === 10 ? digits : "";
};

const cleanAadhaar = (aadhaar) => {
  aadhaar = safeString(aadhaar);
  if (!aadhaar) return "";
  let clean = aadhaar.replace(/[\s-]/g, "");
  return clean.length === 12 ? clean : "";
};

const cleanEmail = (email) => {
  email = safeString(email);
  if (!email) return "";
  return email.toLowerCase();
};

const cleanName = (name) => {
  name = safeString(name);
  if (!name) return "";
  return name.toLowerCase().replace(/\s+/g, " ").trim();
};

// Find Duplicates (optimized)
const findDuplicates = (rows, keyCols) => {
  const groups = {};
  rows.forEach((row, idx) => {
    const key = keyCols.map((col) => safeString(row[col])).join("|");
    if (keyCols.some((col) => !safeString(row[col]))) return;
    if (!groups[key]) groups[key] = [];
    groups[key].push(idx);
  });

  const isDuplicate = new Array(rows.length).fill(false);
  Object.values(groups).forEach((indices) => {
    if (indices.length > 1) indices.forEach((idx) => (isDuplicate[idx] = true));
  });

  return isDuplicate;
};

export const uploadFile = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: "No file uploaded",
    });
  }

  const fileRows = [];

  fs.createReadStream(req.file.path)
    .pipe(csv.parse({ headers: true }))
    .on("error", (error) => {
      console.error("CSV Parse Error:", error);
      res.status(500).json({
        success: false,
        message: "Error parsing CSV: " + error.message,
      });
    })
    .on("data", (row) => {
      const phoneCols = [
        "Student Phone 1",
        "Student Phone 2",
        "Whatsapp No.",
        "Emergency Contact No.",
        "Father Mobile No.",
        "Mother Mobile No.",
        "Guardian Mobile No.",
      ];

      phoneCols.forEach((col) => {
        if (col in row) row[col] = cleanPhone(row[col]);
      });

      if ("Aadhaar Card No." in row) {
        row["Aadhaar Card No."] = cleanAadhaar(row["Aadhaar Card No."]);
      }

      ["Email", "Email Alternate"].forEach((col) => {
        if (col in row) row[col] = cleanEmail(row[col]);
      });

      if ("Name as per Document (e.g. Leaving Certificate)" in row) {
        row["Cleaned Name"] = cleanName(
          row["Name as per Document (e.g. Leaving Certificate)"]
        );
      } else {
        row["Cleaned Name"] = "";
      }

      fileRows.push(row);
    })
    .on("end", async () => {
      if (fileRows.length === 0) {
        return res.status(400).json({
          success: false,
          message: "Empty or invalid CSV file.",
        });
      }

      // Perform duplicate checks
      const condAadhaar = findDuplicates(fileRows, [
        "Aadhaar Card No.",
        "Birth Date",
      ]);
      const condEmail = findDuplicates(fileRows, ["Email", "Birth Date"]);
      const condPhone = findDuplicates(fileRows, [
        "Student Phone 1",
        "Birth Date",
      ]);
      const condName = findDuplicates(fileRows, ["Cleaned Name", "Birth Date"]);
      const condAll = findDuplicates(fileRows, [
        "Student Phone 1",
        "Aadhaar Card No.",
        "Email",
        "Cleaned Name",
        "Birth Date",
      ]);

      // Track duplicate patterns
      const duplicatePatterns = {
        "Aadhaar + DOB": 0,
        "Email + DOB": 0,
        "Phone + DOB": 0,
        "Name + DOB": 0,
        "All Fields": 0,
      };

      let totalDuplicates = 0;

      // Annotate rows and prepare for MongoDB
      fileRows.forEach((row, idx) => {
        const conditions = [];
        if (condAadhaar[idx] && row["Aadhaar Card No."]) {
          conditions.push("Aadhaar + DOB");
          duplicatePatterns["Aadhaar + DOB"]++;
        }
        if (condEmail[idx] && row["Email"]) {
          conditions.push("Email + DOB");
          duplicatePatterns["Email + DOB"]++;
        }
        if (condPhone[idx] && row["Student Phone 1"]) {
          conditions.push("Phone + DOB");
          duplicatePatterns["Phone + DOB"]++;
        }
        if (condName[idx] && row["Cleaned Name"]) {
          conditions.push("Name + DOB");
          duplicatePatterns["Name + DOB"]++;
        }
        if (condAll[idx] && row["Student Phone 1"]) {
          conditions.push("All Fields (Phone Key)");
          duplicatePatterns["All Fields"]++;
        }

        // Store as array instead of string
        row["duplicateConditionsArray"] = conditions;
        row["Duplicate Condition"] = conditions.join(" | ");

        if (conditions.length > 0) {
          totalDuplicates++;
        }

        delete row["Cleaned Name"];
      });

      // Save stats to MongoDB
      const currentDate = new Date();
      const stats = new ProcessingStats({
        fileName: req.file.originalname,
        totalRecords: fileRows.length,
        duplicatesFound: totalDuplicates,
        cleanRecords: fileRows.length - totalDuplicates,
        duplicatePatterns: Object.entries(duplicatePatterns).map(
          ([type, count]) => ({
            type,
            count,
          })
        ),
        year: currentDate.getFullYear(),
        month: currentDate.getMonth() + 1,
        userId: req.user.id,
      });

      try {
        await stats.save();
        console.log("✅ Stats saved to MongoDB");

        // Update user metrics
        const User = (await import("../models/User.js")).default;
        await User.findByIdAndUpdate(req.user.id, {
          $inc: {
            totalFilesProcessed: 1,
            totalRecords: fileRows.length,
            cleanRecords: fileRows.length - totalDuplicates,
            duplicatesFound: totalDuplicates,
            overallProcessed: fileRows.length,
          },
        });
        console.log("✅ User metrics updated");

        // Archive old active files and create new active file
        const File = (await import("../models/File.js")).default;
        const Record = (await import("../models/Record.js")).default;

        // Archive all previous active files
        await File.updateMany(
          { uploadedBy: req.user.id, status: "active" },
          { $set: { status: "archived" } }
        );

        // Create new file entry
        const newFile = new File({
          filename: req.file.originalname,
          uploadedBy: req.user.id,
          status: "active",
          totalRecords: fileRows.length,
          duplicateRecords: totalDuplicates,
          cleanRecords: fileRows.length - totalDuplicates,
        });
        await newFile.save();
        console.log("✅ File saved with status: active");

        // Save all records to MongoDB
        const recordDocs = fileRows.map((row) => ({
          name: safeString(
            row["Name as per Document (e.g. Leaving Certificate)"]
          ),
          altName: safeString(row["Alternate Name"]),
          dob: row["Birth Date"] ? new Date(row["Birth Date"]) : null,
          applicationNo: safeString(row["MIS ID"] || row["Application ID"]),
          misId: safeString(row["MIS ID"]),
          phone1: row["Student Phone 1"],
          phone2: row["Student Phone 2"],
          email: row["Email"],
          aadhar: row["Aadhaar Card No."],
          quota: safeString(row["Quota"]),
          currentStatus: safeString(row["Current Status"]),
          program: safeString(row["Program"]),
          academicFees: parseFloat(row["Academic Fees"]) || 0,
          hostelFees: parseFloat(row["Hostel Fees"]) || 0,
          transportFees: parseFloat(row["Transport Fees"]) || 0,
          photo: safeString(row["Photo"]),
          signature: safeString(row["Signature"]),
          remarks: safeString(row["Remarks"]),
          group: safeString(row["Group"]),
          processedFile: newFile._id,
          potentialDuplicate: row["duplicateConditionsArray"].length > 0,
          duplicateConditions: row["duplicateConditionsArray"],
          rawData: row,
        }));

        await Record.insertMany(recordDocs);
        console.log(`✅ Saved ${recordDocs.length} records to MongoDB`);

        // Rotate old files if limit exceeded
        try {
          const rotationResult = await rotateFilesForUser(req.user.id);
          if (rotationResult.rotated) {
            console.log(
              `Rotated ${rotationResult.filesDeleted} old files for user ${req.user.id}`
            );
          }
        } catch (rotationError) {
          console.error("Error rotating files:", rotationError);
        }
      } catch (error) {
        console.error("❌ Error saving to MongoDB:", error);
      }

      if (!fs.existsSync("uploads")) fs.mkdirSync("uploads");
      const outputFile = path.join("uploads", "finalists_with_dupes.csv");

      const ws = fs.createWriteStream(outputFile);
      csv
        .write(fileRows, { headers: true })
        .pipe(ws)
        .on("finish", () => {
          console.log(`✅ Exported ${fileRows.length} rows to '${outputFile}'`);
          res.download(outputFile, "finalists_with_dupes.csv", (err) => {
            if (err) {
              console.error("Download error:", err);
              return res.status(500).json({
                success: false,
                message: "Error downloading file",
              });
            }
            fs.unlinkSync(req.file.path);
            fs.unlinkSync(outputFile);
          });
        })
        .on("error", (error) => {
          console.error("CSV Write Error:", error);
          res.status(500).json({
            success: false,
            message: "Error writing CSV: " + error.message,
          });
        });
    });
};
