/**
 * Paints the two masks of the scene change: a soft watercolour edge that sweeps from the right to the left.
 * pm-veil-in uncovers the next scene, pm-veil-out (its exact complement) dissolves the words of the last one.
 * Each is three screens wide: a hidden screen, the cloudy edge, a full screen. Usage: node build-veil.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const theme = path.dirname(fileURLToPath(import.meta.url));
const sharp = createRequire(path.resolve(theme, '../../../../../resources/js/build/package.json'))('sharp');
const width = 900, height = 520;
const lattice = (x, y, seed) => { const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453; return n - Math.floor(n); };
const smooth = value => { const t = Math.min(1, Math.max(0, value)); return t * t * (3 - 2 * t); };
function noise(x, y, seed) {
    const cx = Math.floor(x), cy = Math.floor(y), fx = smooth(x - cx), fy = smooth(y - cy);
    const top = lattice(cx, cy, seed) * (1 - fx) + lattice(cx + 1, cy, seed) * fx;
    const bottom = lattice(cx, cy + 1, seed) * (1 - fx) + lattice(cx + 1, cy + 1, seed) * fx;
    return top * (1 - fy) + bottom * fy;
}
const cloud = (x, y) => (noise(x / 150, y / 130, 1) * .52 + noise(x / 64, y / 58, 2) * .28 + noise(x / 27, y / 25, 3) * .14 + noise(x / 11, y / 10, 4) * .06) * 2 - 1;
const entering = Buffer.alloc(width * height * 4, 255), leaving = Buffer.alloc(width * height * 4, 255);
for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
        const alpha = Math.round(255 * smooth((x / width - .5 + cloud(x, y) * .09) / .24 + .5));
        entering[(y * width + x) * 4 + 3] = alpha;
        leaving[(y * width + x) * 4 + 3] = 255 - alpha;
    }
}
const file = path.join(theme, 'assets.manifest.json'), manifest = JSON.parse(fs.readFileSync(file, 'utf8'));
for (const [name, data, purpose] of [['pm-veil-in', entering, 'Topeng tepi cat air; membuka adegan baru dari kanan ke kiri'], ['pm-veil-out', leaving, 'Pasangan pm-veil-in; melarutkan kata-kata adegan lama dari kanan ke kiri']]) {
    const output = await sharp(data, {raw: {width, height, channels: 4}}).webp({quality: 60, alphaQuality: 90, effort: 6}).toBuffer();
    fs.writeFileSync(path.join(theme, 'public/images', `${name}.webp`), output);
    manifest.assets[`images/${name}.webp`] = {source: 'Procedural mask painted by build-veil.mjs for Peony Manor', status: 'rendered', licenseStatus: 'contoh-owned', width, height, bytes: output.length, sha256: createHash('sha256').update(output).digest('hex'), purpose};
    console.log(name, output.length);
}
fs.writeFileSync(file, JSON.stringify(manifest, null, 2) + '\n');
