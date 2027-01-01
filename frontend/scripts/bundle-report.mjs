import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const assetsDir = path.resolve(__dirname, '../dist/assets');

if (!fs.existsSync(assetsDir)) {
  console.error('dist/assets not found. Run "npm run build" first.');
  process.exit(1);
}

const rows = fs
  .readdirSync(assetsDir)
  .map((file) => {
    const buf = fs.readFileSync(path.join(assetsDir, file));
    return {
      chunk: file,
      rawKB: Number((buf.length / 1024).toFixed(2)),
      gzipKB: Number((zlib.gzipSync(buf).length / 1024).toFixed(2)),
    };
  })
  .sort((a, b) => b.rawKB - a.rawKB);

console.table(rows);
const totalRaw = rows.reduce((sum, r) => sum + r.rawKB, 0).toFixed(2);
const totalGzip = rows.reduce((sum, r) => sum + r.gzipKB, 0).toFixed(2);
console.log(`Total bundle: ${totalRaw} KB raw | ${totalGzip} KB gzip (${rows.length} assets)`);
