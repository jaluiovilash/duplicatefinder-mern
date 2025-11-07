import File from "../models/File.js";
import Record from "../models/Record.js";

const PAGE_SIZE = parseInt(process.env.PAGE_SIZE) || 200;
const FILE_STORE_LIMIT = parseInt(process.env.FILE_STORE_LIMIT) || 10;

// Get all processed files for user
export const getFiles = async (req, res) => {
  try {
    const userId = req.user.id;

    const files = await File.find({ uploadedBy: userId })
      .sort({ processedAt: -1 })
      .limit(FILE_STORE_LIMIT)
      .select(
        "filename totalRecords recordCount duplicateRecords cleanRecords processedAt status"
      );

    res.json({
      success: true,
      data: files.map((f) => ({
        id: f._id,
        filename: f.filename,
        processedAt: f.processedAt,
        recordCount: f.totalRecords || f.recordCount || 0,
        status: f.status || "active",
      })),
    });
  } catch (error) {
    console.error("Error fetching files:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching files",
    });
  }
};

// Get records for a specific file with pagination
export const getFileRecords = async (req, res) => {
  try {
    const { fileId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || PAGE_SIZE;
    const skip = (page - 1) * limit;

    // Verify file belongs to user
    const file = await File.findOne({
      _id: fileId,
      uploadedBy: req.user.id,
    });

    if (!file) {
      return res.status(404).json({
        success: false,
        message: "File not found",
      });
    }

    const totalRecords = await Record.countDocuments({ processedFile: fileId });
    const records = await Record.find({ processedFile: fileId })
      .skip(skip)
      .limit(limit)
      .select("-rawData")
      .sort({ createdAt: 1 });

    res.json({
      success: true,
      data: {
        records,
        pagination: {
          page,
          limit,
          total: totalRecords,
          totalPages: Math.ceil(totalRecords / limit),
        },
        file: {
          id: file._id,
          filename: file.filename,
          recordCount: file.recordCount,
        },
      },
    });
  } catch (error) {
    console.error("Error fetching file records:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching records",
    });
  }
};

// Save/update records from Mark Duplication UI
export const saveRecordUpdates = async (req, res) => {
  try {
    const { fileId } = req.params;
    const { updates } = req.body; // Array of {recordId, notes, potentialDuplicate, duplicateGroupId}

    // Verify file belongs to user
    const file = await File.findOne({
      _id: fileId,
      uploadedBy: req.user.id,
    });

    if (!file) {
      return res.status(404).json({
        success: false,
        message: "File not found",
      });
    }

    // Bulk update records - build update object dynamically
    const bulkOps = updates.map((update) => {
      const updateFields = { updatedAt: new Date() };

      // Add fields if they exist in the update
      if ("notes" in update) updateFields.notes = update.notes;
      if ("potentialDuplicate" in update)
        updateFields.potentialDuplicate = update.potentialDuplicate;
      if ("duplicateGroupId" in update)
        updateFields.duplicateGroupId = update.duplicateGroupId;
      if ("deleted" in update) updateFields.deleted = update.deleted;
      if ("deletedAt" in update) updateFields.deletedAt = update.deletedAt;

      // Also allow updating other fields
      [
        "name",
        "dob",
        "phone1",
        "phone2",
        "email",
        "aadhar",
        "remarks",
        "group",
      ].forEach((field) => {
        if (field in update) updateFields[field] = update[field];
      });

      return {
        updateOne: {
          filter: { _id: update.recordId, processedFile: fileId },
          update: { $set: updateFields },
        },
      };
    });

    await Record.bulkWrite(bulkOps);

    res.json({
      success: true,
      message: "Records updated successfully",
      updatedCount: updates.length,
    });
  } catch (error) {
    console.error("Error saving record updates:", error);
    res.status(500).json({
      success: false,
      message: "Error saving updates",
    });
  }
};

// Sort and flag duplicates
export const sortAndFlagDuplicates = async (req, res) => {
  try {
    const { fileId } = req.params;

    // Verify file belongs to user
    const file = await File.findOne({
      _id: fileId,
      uploadedBy: req.user.id,
    });

    if (!file) {
      return res.status(404).json({
        success: false,
        message: "File not found",
      });
    }

    // Get all records for this file
    const records = await Record.find({ processedFile: fileId });

    // Import and use grouping logic
    const { groupDuplicates } = await import("../utils/duplicateGrouping.js");
    const groupedRecords = groupDuplicates(records);

    // Bulk update records with new duplicate info
    const bulkOps = groupedRecords.map((record) => ({
      updateOne: {
        filter: { _id: record._id },
        update: {
          $set: {
            duplicateGroupId: record.duplicateGroupId,
            potentialDuplicate: record.potentialDuplicate,
            updatedAt: new Date(),
          },
        },
      },
    }));

    await Record.bulkWrite(bulkOps);

    // Update file stats
    const duplicateCount = groupedRecords.filter(
      (r) => r.potentialDuplicate
    ).length;
    await File.findByIdAndUpdate(fileId, {
      duplicatesFound: duplicateCount,
      cleanRecords: records.length - duplicateCount,
    });

    res.json({
      success: true,
      message: "Duplicates re-grouped successfully",
      duplicatesFound: duplicateCount,
    });
  } catch (error) {
    console.error("Error sorting and flagging duplicates:", error);
    res.status(500).json({
      success: false,
      message: "Error processing duplicates",
    });
  }
};

// Export file to PDF or Excel
export const exportFile = async (req, res) => {
  try {
    const { fileId } = req.params;
    const { format } = req.body; // 'pdf' or 'xlsx'

    // Verify file belongs to user
    const file = await File.findOne({
      _id: fileId,
      uploadedBy: req.user.id,
    });

    if (!file) {
      return res.status(404).json({
        success: false,
        message: "File not found",
      });
    }

    // Get all records for this file
    const records = await Record.find({ processedFile: fileId })
      .sort({ duplicateGroupId: 1, name: 1 })
      .lean();

    if (format === "xlsx") {
      // Generate Excel file
      const ExcelJS = (await import("exceljs")).default;
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet("Records");

      // Add header
      worksheet.columns = [
        { header: "Name", key: "name", width: 25 },
        { header: "Alt Name", key: "altName", width: 25 },
        { header: "DOB", key: "dob", width: 15 },
        { header: "Application No", key: "applicationNo", width: 20 },
        { header: "Phone 1", key: "phone1", width: 15 },
        { header: "Phone 2", key: "phone2", width: 15 },
        { header: "Email", key: "email", width: 30 },
        { header: "Aadhar", key: "aadhar", width: 15 },
        { header: "Duplicate", key: "potentialDuplicate", width: 12 },
        { header: "Group ID", key: "duplicateGroupId", width: 15 },
        { header: "Notes", key: "notes", width: 30 },
      ];

      // Style header row
      worksheet.getRow(1).font = { bold: true };
      worksheet.getRow(1).fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFE0E0E0" },
      };

      // Add data
      records.forEach((record) => {
        worksheet.addRow({
          name: record.name,
          altName: record.altName || "",
          dob: record.dob ? new Date(record.dob).toLocaleDateString() : "",
          applicationNo: record.applicationNo || "",
          phone1: record.phone1 || "",
          phone2: record.phone2 || "",
          email: record.email || "",
          aadhar: record.aadhar || "",
          potentialDuplicate: record.potentialDuplicate ? "Yes" : "No",
          duplicateGroupId: record.duplicateGroupId || "",
          notes: record.notes || "",
        });
      });

      // Generate buffer
      const buffer = await workbook.xlsx.writeBuffer();

      res.setHeader(
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      );
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${file.filename}_export.xlsx"`
      );
      res.send(buffer);
    } else if (format === "pdf") {
      // Generate PDF file
      const PDFDocument = (await import("pdfkit")).default;
      const doc = new PDFDocument({
        margin: 50,
        size: "A4",
        layout: "landscape",
      });

      // Set response headers
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${file.filename}_export.pdf"`
      );

      // Pipe PDF to response
      doc.pipe(res);

      // Header
      doc.fontSize(18).text("Duplicate Finder Report", { align: "center" });
      doc.moveDown();
      doc.fontSize(12).text(`File: ${file.filename}`);
      doc.text(`Processed: ${new Date(file.processedAt).toLocaleString()}`);
      doc.text(`Total Records: ${file.recordCount}`);
      doc.text(`Duplicates Found: ${file.duplicatesFound}`);
      doc.text(`Clean Records: ${file.cleanRecords}`);
      doc.moveDown();

      // Table setup
      const tableTop = doc.y;
      const colWidths = {
        name: 120,
        dob: 70,
        applicationNo: 80,
        phone1: 80,
        aadhar: 90,
        duplicate: 60,
      };

      // Table header
      doc.fontSize(10).font("Helvetica-Bold");
      let x = 50;
      doc.text("Name", x, tableTop, {
        width: colWidths.name,
        continued: false,
      });
      x += colWidths.name;
      doc.text("DOB", x, tableTop, { width: colWidths.dob, continued: false });
      x += colWidths.dob;
      doc.text("App ID", x, tableTop, {
        width: colWidths.applicationNo,
        continued: false,
      });
      x += colWidths.applicationNo;
      doc.text("Phone", x, tableTop, {
        width: colWidths.phone1,
        continued: false,
      });
      x += colWidths.phone1;
      doc.text("Aadhar", x, tableTop, {
        width: colWidths.aadhar,
        continued: false,
      });
      x += colWidths.aadhar;
      doc.text("Duplicate", x, tableTop, {
        width: colWidths.duplicate,
        continued: false,
      });

      doc
        .moveTo(50, tableTop + 15)
        .lineTo(750, tableTop + 15)
        .stroke();

      // Table rows
      doc.font("Helvetica").fontSize(9);
      let y = tableTop + 20;
      const rowHeight = 20;

      for (const record of records) {
        // Check if we need a new page
        if (y > 550) {
          doc.addPage();
          y = 50;
        }

        x = 50;
        doc.text(record.name || "", x, y, {
          width: colWidths.name,
          ellipsis: true,
        });
        x += colWidths.name;
        doc.text(
          record.dob ? new Date(record.dob).toLocaleDateString() : "",
          x,
          y,
          { width: colWidths.dob }
        );
        x += colWidths.dob;
        doc.text(record.applicationNo || "", x, y, {
          width: colWidths.applicationNo,
          ellipsis: true,
        });
        x += colWidths.applicationNo;
        doc.text(record.phone1 || "", x, y, { width: colWidths.phone1 });
        x += colWidths.phone1;
        doc.text(record.aadhar || "", x, y, { width: colWidths.aadhar });
        x += colWidths.aadhar;
        doc.text(record.potentialDuplicate ? "Yes" : "No", x, y, {
          width: colWidths.duplicate,
        });

        y += rowHeight;
      }

      // Finalize PDF
      doc.end();
    } else {
      return res.status(400).json({
        success: false,
        message: "Invalid format. Use 'pdf' or 'xlsx'",
      });
    }
  } catch (error) {
    console.error("Error exporting file:", error);
    res.status(500).json({
      success: false,
      message: "Error exporting file",
      error: error.message,
    });
  }
};
