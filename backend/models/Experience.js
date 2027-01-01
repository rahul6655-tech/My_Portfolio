const mongoose = require('mongoose');

const experienceSchema = new mongoose.Schema(
  {
    role: { type: String, required: true, trim: true },
    company: { type: String, required: true, trim: true },
    duration: { type: String, required: true, trim: true },
    period: { type: String, required: true, trim: true },
    highlights: { type: [String], default: [] },
    order: { type: Number, default: 1 },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true, versionKey: false },
  },
);

experienceSchema.index({ order: 1, createdAt: 1 });

module.exports = mongoose.model('Experience', experienceSchema);
