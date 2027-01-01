/**
 * Generates optimized WebP copies beside existing JPG/PNG images in frontend/public/images.
 * Originals are kept intact so existing MongoDB records never break.
 * Usage: npm --prefix backend run images:webp
 */
const fs = require('node:fs/promises');
const path = require('node:path');
const sharp = require('sharp');

const IMAGES_DIR = path.resolve(__dirname, '../../frontend/public/images');

async function convertAll() {
  const entries = await fs.readdir(IMAGES_DIR);
  const targets = entries.filter((name) => /\.(jpe?g|png)$/i.test(name));
  if (targets.length === 0) {
    console.log('[webp] No JPG/PNG files found.');
    return;
  }

  let totalBefore = 0;
  let totalAfter = 0;

  for (const name of targets) {
    const src = path.join(IMAGES_DIR, name);
    const out = path.join(IMAGES_DIR, name.replace(/\.(jpe?g|png)$/i, '.webp'));
    const beforeStat = await fs.stat(src);
    await sharp(src).rotate().resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 82 }).toFile(out);
    const afterStat = await fs.stat(out);
    totalBefore += beforeStat.size;
    totalAfter += afterStat.size;
    const savedPct = Math.round(((beforeStat.size - afterStat.size) / beforeStat.size) * 100);
    console.log(`[webp] ${name} (${beforeStat.size} B) -> ${path.basename(out)} (${afterStat.size} B, ${savedPct}% smaller)`);
  }

  const totalSaved = Math.round(((totalBefore - totalAfter) / Math.max(1, totalBefore)) * 100);
  console.log(`[webp] Total: ${(totalBefore / 1024).toFixed(1)} KB -> ${(totalAfter / 1024).toFixed(1)} KB (${totalSaved}% reduction)`);
}

convertAll().catch((err) => {
  console.error('[webp] Failed:', err.message);
  process.exit(1);
});
