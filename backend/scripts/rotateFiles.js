import mongoose from "mongoose";
import File from "../models/File.js";
import Record from "../models/Record.js";

const FILE_STORE_LIMIT = parseInt(process.env.FILE_STORE_LIMIT) || 10;

/**
 * Rotate files for a specific user
 * Keeps only the most recent FILE_STORE_LIMIT files
 */
export const rotateFilesForUser = async (userId) => {
  try {
    // Get all files for user sorted by processedAt (newest first)
    const files = await File.find({ uploadedBy: userId })
      .sort({ processedAt: -1 })
      .select('_id filename processedAt');
    
    // Check if rotation is needed
    if (files.length <= FILE_STORE_LIMIT) {
      console.log(`User ${userId}: No rotation needed (${files.length}/${FILE_STORE_LIMIT} files)`);
      return {
        rotated: false,
        filesDeleted: 0
      };
    }
    
    // Get files to delete (beyond the limit)
    const filesToDelete = files.slice(FILE_STORE_LIMIT);
    const fileIdsToDelete = filesToDelete.map(f => f._id);
    
    console.log(`User ${userId}: Rotating ${filesToDelete.length} files`);
    console.log('Files to delete:', filesToDelete.map(f => `${f.filename} (${f.processedAt})`));
    
    // Soft delete: mark as deleted instead of actually deleting (for safety)
    await File.updateMany(
      { _id: { $in: fileIdsToDelete } },
      { $set: { deleted: true, deletedAt: new Date() } }
    );
    
    // Also mark associated records as deleted
    const recordsDeleted = await Record.updateMany(
      { processedFile: { $in: fileIdsToDelete } },
      { $set: { deleted: true, deletedAt: new Date() } }
    );
    
    console.log(`User ${userId}: Marked ${filesToDelete.length} files and ${recordsDeleted.modifiedCount} records as deleted`);
    
    return {
      rotated: true,
      filesDeleted: filesToDelete.length,
      recordsDeleted: recordsDeleted.modifiedCount,
      deletedFiles: filesToDelete.map(f => ({
        id: f._id,
        filename: f.filename,
        processedAt: f.processedAt
      }))
    };
  } catch (error) {
    console.error(`Error rotating files for user ${userId}:`, error);
    throw error;
  }
};

/**
 * Permanently delete soft-deleted files older than specified days
 * This should be run periodically (e.g., via cron job)
 */
export const permanentlyDeleteOldFiles = async (daysOld = 30) => {
  try {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);
    
    // Find soft-deleted files older than cutoff
    const filesToDelete = await File.find({
      deleted: true,
      deletedAt: { $lt: cutoffDate }
    });
    
    if (filesToDelete.length === 0) {
      console.log('No old deleted files to permanently remove');
      return { deletedFiles: 0, deletedRecords: 0 };
    }
    
    const fileIds = filesToDelete.map(f => f._id);
    
    console.log(`Permanently deleting ${filesToDelete.length} files older than ${daysOld} days`);
    
    // Delete records
    const recordsResult = await Record.deleteMany({ processedFile: { $in: fileIds } });
    
    // Delete files
    const filesResult = await File.deleteMany({ _id: { $in: fileIds } });
    
    console.log(`Deleted ${filesResult.deletedCount} files and ${recordsResult.deletedCount} records`);
    
    return {
      deletedFiles: filesResult.deletedCount,
      deletedRecords: recordsResult.deletedCount
    };
  } catch (error) {
    console.error('Error permanently deleting old files:', error);
    throw error;
  }
};

// CLI script execution
if (import.meta.url === `file://${process.argv[1]}`) {
  const runScript = async () => {
    try {
      await mongoose.connect(process.env.MONGODB_URI);
      console.log('Connected to MongoDB');
      
      const command = process.argv[2];
      
      if (command === 'rotate' && process.argv[3]) {
        const userId = process.argv[3];
        const result = await rotateFilesForUser(userId);
        console.log('Rotation result:', result);
      } else if (command === 'cleanup') {
        const days = parseInt(process.argv[3]) || 30;
        const result = await permanentlyDeleteOldFiles(days);
        console.log('Cleanup result:', result);
      } else {
        console.log('Usage:');
        console.log('  node rotateFiles.js rotate <userId>  - Rotate files for specific user');
        console.log('  node rotateFiles.js cleanup [days]   - Permanently delete files older than [days] (default: 30)');
      }
      
      await mongoose.disconnect();
      process.exit(0);
    } catch (error) {
      console.error('Script error:', error);
      process.exit(1);
    }
  };
  
  runScript();
}
