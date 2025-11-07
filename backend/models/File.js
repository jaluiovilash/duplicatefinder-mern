import mongoose from "mongoose";

const FileSchema = new mongoose.Schema({
  filename: {
    type: String,
    required: true
  },
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  status: {
    type: String,
    enum: ['active', 'archived'],
    default: 'active',
    index: true
  },
  processedAt: {
    type: Date,
    default: Date.now
  },
  totalRecords: {
    type: Number,
    default: 0
  },
  recordCount: {
    type: Number,
    default: 0
  },
  duplicateRecords: {
    type: Number,
    default: 0
  },
  cleanRecords: {
    type: Number,
    default: 0
  },
  meta: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  recordsSavedToDB: {
    type: Boolean,
    default: false
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  deleted: {
    type: Boolean,
    default: false
  },
  deletedAt: {
    type: Date
  }
});

// Add index for faster queries
FileSchema.index({ uploadedBy: 1, processedAt: -1 });

export default mongoose.model("File", FileSchema);
