import mongoose from "mongoose";

const RecordSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  altName: {
    type: String,
  },
  dob: {
    type: Date,
  },
  applicationNo: {
    type: String,
    sparse: true,
    index: true,
  },
  phone1: {
    type: String,
    index: true,
  },
  phone2: {
    type: String,
  },
  email: {
    type: String,
    index: true,
  },
  aadhar: {
    type: String,
    index: true,
  },
  processedFile: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "File",
    required: true,
    index: true,
  },
  potentialDuplicate: {
    type: Boolean,
    default: false,
  },
  duplicateGroupId: {
    type: String,
    index: true,
  },
  duplicateConditions: [
    {
      type: String,
    },
  ],
  quota: String,
  currentStatus: String,
  program: String,
  academicFees: Number,
  hostelFees: Number,
  transportFees: Number,
  photo: String,
  signature: String,
  remarks: String,
  group: String,
  misId: String,
  notes: {
    type: String,
  },
  rawData: {
    type: mongoose.Schema.Types.Mixed,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
  deleted: {
    type: Boolean,
    default: false,
  },
  deletedAt: {
    type: Date,
  },
});

// Compound indexes for efficient queries
RecordSchema.index({ processedFile: 1, potentialDuplicate: 1 });
RecordSchema.index({ applicationNo: 1, dob: 1 });
RecordSchema.index({ aadhar: 1, dob: 1 });
RecordSchema.index({ phone1: 1, dob: 1 });

export default mongoose.model("Record", RecordSchema);
