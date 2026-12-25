const mongoose = require('mongoose');

const profileSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    greeting: { type: String, required: true, trim: true },
    role: { type: String, required: true, trim: true },
    bio: { type: String, required: true, trim: true },
    aboutHeadline: {
      type: String,
      default: 'Building clean, responsive, and user-focused web applications with modern React and MERN stack fundamentals.',
      trim: true,
    },
    aboutText: { type: String, default: '', trim: true },
    phone: { type: String, default: '', trim: true },
    email: { type: String, default: '', trim: true },
    address: { type: String, default: '', trim: true },
    avatarUrl: { type: String, default: '', trim: true },
    resumeUrl: { type: String, default: '/api/public/resume', trim: true },
    resumeFileName: { type: String, default: '', trim: true },
    resumeOriginalName: { type: String, default: '', trim: true },
    copyrightText: { type: String, default: 'Copyright ©2026 Rahul Patel. All rights reserved.', trim: true },
    socials: {
      github: { type: String, default: '' },
      linkedin: { type: String, default: '' },
      instagram: { type: String, default: '' },
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model('Profile', profileSchema);
