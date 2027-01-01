/**
 * Exports MongoDB portfolio collections to a timestamped JSON snapshot.
 * Keeps the newest BACKUP_RETENTION_COUNT backups (default 7).
 * Usage: npm --prefix backend run backup
 */
require('dotenv').config({ path: require('node:path').join(__dirname, '../.env') });
const fs = require('node:fs/promises');
const path = require('node:path');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Profile = require('../models/Profile');
const Project = require('../models/Project');
const Skill = require('../models/Skill');
const Experience = require('../models/Experience');
const Education = require('../models/Education');
const Message = require('../models/Message');

const BACKUP_DIR = path.resolve(__dirname, '../backups');
const RETENTION = Math.max(1, Number(process.env.BACKUP_RETENTION_COUNT) || 7);

async function runBackup() {
  await connectDB();
  await fs.mkdir(BACKUP_DIR, { recursive: true });

  const [profiles, projects, skills, experiences, education, messages] = await Promise.all([
    Profile.find().lean(),
    Project.find().lean(),
    Skill.find().lean(),
    Experience.find().lean(),
    Education.find().lean(),
    Message.find().lean(),
  ]);

  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filePath = path.join(BACKUP_DIR, `portfolio-backup-${stamp}.json`);
  const snapshot = {
    createdAt: new Date().toISOString(),
    note: 'Admin credentials and active session tokens are intentionally excluded.',
    counts: {
      profiles: profiles.length,
      projects: projects.length,
      skills: skills.length,
      experiences: experiences.length,
      education: education.length,
      messages: messages.length,
    },
    data: { profiles, projects, skills, experiences, education, messages },
  };

  await fs.writeFile(filePath, JSON.stringify(snapshot, null, 2), 'utf8');

  // Rotate older backups
  const files = (await fs.readdir(BACKUP_DIR))
    .filter((f) => f.startsWith('portfolio-backup-') && f.endsWith('.json'))
    .sort()
    .reverse();
  const stale = files.slice(RETENTION);
  await Promise.all(stale.map((f) => fs.rm(path.join(BACKUP_DIR, f), { force: true })));

  console.log(`[backup] Saved ${filePath} (retained ${Math.min(files.length, RETENTION)} snapshot(s)).`);
  await mongoose.connection.close(false);
}

runBackup().catch((err) => {
  console.error('[backup] Failed:', err.message);
  process.exit(1);
});
