import express from "express";
import { getFiles, getFileRecords, saveRecordUpdates, sortAndFlagDuplicates, exportFile } from "../controllers/fileController.js";
import { protect } from "../middleware/auth.js";
import { validateFileId, validatePagination, validateRecordUpdates, validateExport } from "../middleware/validation.js";

const router = express.Router();

router.get("/", protect, getFiles);
router.get("/:fileId/records", validateFileId, validatePagination, protect, getFileRecords);
router.post("/:fileId/records/save", validateFileId, validateRecordUpdates, protect, saveRecordUpdates);
router.post("/:fileId/records/sort-and-flag", validateFileId, protect, sortAndFlagDuplicates);
router.post("/:fileId/export", validateFileId, validateExport, protect, exportFile);

export default router;
