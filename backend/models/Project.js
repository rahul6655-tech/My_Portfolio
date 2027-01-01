const mongoose = require('mongoose');

const contentBlockSchema = new mongoose.Schema(
  {
    heading: { type: String, default: '', trim: true },
    subheading: { type: String, default: '', trim: true },
    body: { type: String, default: '', trim: true },
    imageUrl: { type: String, default: '', trim: true },
  },
  { _id: false },
);

const projectSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    headline: { type: String, default: '', trim: true },
    year: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    detailCategory: { type: String, default: '', trim: true },
    techStack: { type: String, default: '', trim: true },
    architectureFlow: { type: String, default: '', trim: true },
    summary: { type: String, required: true, trim: true },
    highlights: { type: [String], default: [] },
    thumbnailUrl: { type: String, required: true, trim: true },
    featured: { type: Boolean, default: false },
    order: { type: Number, default: 1 },
    liveUrl: { type: String, default: '', trim: true },
    repoUrl: { type: String, default: '', trim: true },
    contentBlocks: { type: [contentBlockSchema], default: [] },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true, versionKey: false },
  },
);

projectSchema.index({ featured: -1, order: 1, createdAt: 1 });
projectSchema.index({ category: 1, order: 1 });

module.exports = mongoose.model('Project', projectSchema);
