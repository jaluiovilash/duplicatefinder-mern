import mongoose from "mongoose";

const ProcessingStatsSchema = new mongoose.Schema({
  fileName: {
    type: String,
    required: true
  },
  totalRecords: {
    type: Number,
    required: true
  },
  duplicatesFound: {
    type: Number,
    required: true
  },
  cleanRecords: {
    type: Number,
    required: true
  },
  duplicatePatterns: [{
    type: {
      type: String,
      required: true
    },
    count: {
      type: Number,
      required: true
    }
  }],
  processingDate: {
    type: Date,
    default: Date.now
  },
  year: {
    type: Number,
    required: true
  },
  month: {
    type: Number,
    required: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
});

export default mongoose.model("ProcessingStats", ProcessingStatsSchema);
