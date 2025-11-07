import ProcessingStats from "../models/ProcessingStats.js";

// Get all stats for current user
export const getStats = async (req, res) => {
  try {
    const stats = await ProcessingStats.find({ userId: req.user.id })
      .sort({ processingDate: -1 })
      .limit(100);
    
    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error("Error fetching stats:", error);
    res.status(500).json({ 
      success: false, 
      message: "Error fetching stats" 
    });
  }
};

// Get insights from all processing history
export const getInsights = async (req, res) => {
  try {
    const allStats = await ProcessingStats.find({ userId: req.user.id });
    
    if (allStats.length === 0) {
      return res.json({
        success: true,
        data: {
          totalProcessed: 0,
          totalDuplicates: 0,
          totalClean: 0,
          healthScore: 100,
          duplicatePatterns: [],
          yearlyComparison: [],
          totalFiles: 0,
          averageDuplicateRate: 0
        }
      });
    }

    const totalProcessed = allStats.reduce((sum, stat) => sum + stat.totalRecords, 0);
    const totalDuplicates = allStats.reduce((sum, stat) => sum + stat.duplicatesFound, 0);
    const totalClean = allStats.reduce((sum, stat) => sum + stat.cleanRecords, 0);
    const healthScore = totalProcessed > 0 ? Math.round((totalClean / totalProcessed) * 100) : 100;
    const averageDuplicateRate = totalProcessed > 0 ? ((totalDuplicates / totalProcessed) * 100).toFixed(2) : 0;

    // Aggregate duplicate patterns
    const patternMap = {};
    allStats.forEach(stat => {
      stat.duplicatePatterns.forEach(pattern => {
        if (!patternMap[pattern.type]) {
          patternMap[pattern.type] = 0;
        }
        patternMap[pattern.type] += pattern.count;
      });
    });

    const duplicatePatterns = Object.entries(patternMap)
      .map(([type, count]) => ({ type, count }))
      .sort((a, b) => b.count - a.count);

    // Yearly comparison
    const yearlyMap = {};
    allStats.forEach(stat => {
      if (!yearlyMap[stat.year]) {
        yearlyMap[stat.year] = {
          year: stat.year,
          total: 0,
          duplicates: 0,
          clean: 0,
          files: 0
        };
      }
      yearlyMap[stat.year].total += stat.totalRecords;
      yearlyMap[stat.year].duplicates += stat.duplicatesFound;
      yearlyMap[stat.year].clean += stat.cleanRecords;
      yearlyMap[stat.year].files += 1;
    });

    const yearlyComparison = Object.values(yearlyMap).sort((a, b) => a.year - b.year);

    // Monthly trend for current year
    const currentYear = new Date().getFullYear();
    const monthlyMap = {};
    allStats
      .filter(stat => stat.year === currentYear)
      .forEach(stat => {
        if (!monthlyMap[stat.month]) {
          monthlyMap[stat.month] = {
            month: stat.month,
            total: 0,
            duplicates: 0,
            clean: 0
          };
        }
        monthlyMap[stat.month].total += stat.totalRecords;
        monthlyMap[stat.month].duplicates += stat.duplicatesFound;
        monthlyMap[stat.month].clean += stat.cleanRecords;
      });

    const monthlyTrend = Object.values(monthlyMap).sort((a, b) => a.month - b.month);

    res.json({
      success: true,
      data: {
        totalProcessed,
        totalDuplicates,
        totalClean,
        healthScore,
        duplicatePatterns,
        yearlyComparison,
        totalFiles: allStats.length,
        averageDuplicateRate,
        monthlyTrend
      }
    });
  } catch (error) {
    console.error("Error fetching insights:", error);
    res.status(500).json({ 
      success: false, 
      message: "Error fetching insights" 
    });
  }
};
