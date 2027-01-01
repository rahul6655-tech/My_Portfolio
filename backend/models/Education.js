const mongoose = require('mongoose');

const educationSchema = new mongoose.Schema(
  {
    degree: { type: String, required: true, trim: true },
    institution: { type: String, required: true, trim: true },
    yearOrStatus: { type: String, required: true, trim: true },
    order: { type: Number, default: 1 },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true, versionKey: false },
  },
);

educationSchema.index({ order: 1, createdAt: 1 });

module.exports = mongoose.model('Education', educationSchema);
