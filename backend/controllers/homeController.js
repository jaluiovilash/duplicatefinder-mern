import User from "../models/User.js";
import File from "../models/File.js";
import ProcessingStats from "../models/ProcessingStats.js";

// Get home summary with aggregated metrics
export const getHomeSummary = async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Get user with metrics
    const user = await User.findById(userId).select('-password');
    
    // Get recent files (limit to 10)
    const recentFiles = await File.find({ uploadedBy: userId })
      .sort({ processedAt: -1 })
      .limit(10)
      .select('filename recordCount duplicatesFound cleanRecords processedAt');
    
    // Get aggregated stats
    const stats = await ProcessingStats.find({ userId })
      .sort({ processingDate: -1 })
      .limit(100);
    
    // Calculate per-file summary
    const filesSummary = recentFiles.map(file => ({
      id: file._id,
      filename: file.filename,
      recordCount: file.recordCount,
      duplicatesFound: file.duplicatesFound,
      cleanRecords: file.cleanRecords,
      processedAt: file.processedAt
    }));
    
    res.json({
      success: true,
      data: {
        user: {
          name: user.name,
          email: user.email,
          totalFilesProcessed: user.totalFilesProcessed,
          totalRecords: user.totalRecords,
          cleanRecords: user.cleanRecords,
          duplicatesFound: user.duplicatesFound,
          overallProcessed: user.overallProcessed
        },
        recentFiles: filesSummary,
        totalStats: {
          filesCount: stats.length,
          totalRecordsProcessed: stats.reduce((sum, s) => sum + s.totalRecords, 0),
          totalDuplicates: stats.reduce((sum, s) => sum + s.duplicatesFound, 0),
          totalClean: stats.reduce((sum, s) => sum + s.cleanRecords, 0)
        }
      }
    });
  } catch (error) {
    console.error("Error fetching home summary:", error);
    res.status(500).json({ 
      success: false, 
      message: "Error fetching summary data" 
    });
  }
};
