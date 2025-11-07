import File from "../models/File.js";
import Record from "../models/Record.js";

// Send processed data to external partner API
export const sendToPartner = async (req, res) => {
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
    const records = await Record.find({ processedFile: fileId })
      .select(
        "name applicationNo phone1 email aadhar duplicateGroupId potentialDuplicate"
      )
      .lean();

    // Prepare payload
    const payload = {
      fileId: file._id,
      filename: file.filename,
      processedAt: file.processedAt,
      totalRecords: records.length,
      records: records.map((r) => ({
        name: r.name,
        applicationNo: r.applicationNo,
        phone1: r.phone1,
        email: r.email,
        aadhar: r.aadhar,
        duplicateGroupId: r.duplicateGroupId,
        potentialDuplicate: r.potentialDuplicate,
      })),
    };

    // Check if outbound URL is configured
    const outboundUrl = process.env.OUTBOUND_URL;
    const apiKey = process.env.OUTBOUND_API_KEY;

    if (!outboundUrl) {
      return res.json({
        success: true,
        message:
          "Outbound API not configured. Set OUTBOUND_URL in .env to enable.",
        payload: payload,
        note: "This is a test response showing what would be sent",
      });
    }

    // Send to partner API
    const headers = {
      "Content-Type": "application/json",
    };

    if (apiKey) {
      headers["X-API-Key"] = apiKey;
    }

    const response = await fetch(outboundUrl, {
      method: "POST",
      headers: headers,
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error(`Partner API returned ${response.status}`);
    }

    const result = await response.json();

    res.json({
      success: true,
      message: "Data sent to partner successfully",
      sentRecords: records.length,
      partnerResponse: result,
    });
  } catch (error) {
    console.error("Error sending to partner:", error);
    res.status(500).json({
      success: false,
      message: "Error sending data to partner",
      error: error.message,
    });
  }
};
