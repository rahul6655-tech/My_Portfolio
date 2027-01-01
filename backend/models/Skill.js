const mongoose = require('mongoose');

const skillSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    level: { type: Number, required: true, min: 1, max: 100 },
    icon: { type: String, default: 'FaCode', trim: true },
    description: { type: String, default: '', trim: true },
    order: { type: Number, default: 1 },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true, versionKey: false },
  },
);

skillSchema.index({ category: 1, order: 1, createdAt: 1 });

module.exports = mongoose.model('Skill', skillSchema);
