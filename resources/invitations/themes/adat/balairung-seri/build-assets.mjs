/**
 * Installs Balairung Seri's artwork from detailed Codex ImageGen PNG renders.
 *
 *   node build-assets.mjs <render-dir> [slot,slot,…]
 *
 * <render-dir> holds `<slot>.png` for every slot below, or only for the slots listed. Cutouts are cleaned and
 * trimmed. The public images, assets.manifest.json and the sizes in
 * Stationery.tsx are rewritten from the result.
 */
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const theme = path.dirname(fileURLToPath(import.meta.url));
const sharp = createRequire(path.join(theme, '../../../../js/build/package.json'))('sharp');
const source = process.argv[2], only = process.argv[3]?.split(',');
if (!source || !fs.existsSync(source)) throw new Error('Usage: node build-assets.mjs <render-dir> [slots]');

/** slot → [export width, mode, purpose]. mode: cutout, edge (trimmed flush), opaque. */
const slots = {
    'bs-court': [1200, 'opaque', 'Balai Melayu di malam hari, layar tegak'],
    'bs-court-wide': [1800, 'opaque', 'Balai Melayu di malam hari, layar lebar'],
    'bs-hall': [1200, 'opaque', 'Ruang pelaminan gading, layar tegak'],
    'bs-hall-wide': [1800, 'opaque', 'Ruang pelaminan gading, layar lebar'],
    'bs-door': [900, 'opaque', 'Daun pintu kayu gelap dengan garis emas'],
    'bs-shutter': [480, 'opaque', 'Daun jendela dengan panel tebuk awan larat'],
    'bs-songket': [920, 'opaque', 'Sutra gelap bertabur tampuk manggis untuk halaman'],
    'bs-crest': [720, 'cutout', 'Tampuk manggis dan sulur awan larat emas tipis'],
    'bs-border': [1560, 'edge', 'Pucuk rebung dari benang emas'],
    'bs-tepak': [860, 'cutout', 'Tepak sirih untuk tanda kasih'],
    'bs-cloth': [460, 'cutout', 'Songket putih terlipat, diwarnai sesuai palet busana'],
    ...Object.fromEntries(['couple', 'bride', 'groom', 'walk', 'seated', 'hands', 'laugh', 'window', 'river', 'cafe'].map(name => [`bs-photo-${name}`, [name === 'walk' ? 1200 : 900, 'photo', 'Foto demo pasangan fiktif']])),
};

/** Drops faint alpha and specks smaller than `least` of the whole. */
function clean(data, width, height, least = .0015) {
    const total = width * height;
    for (let i = 0; i < total; i++) if (data[i * 4 + 3] < 14) data[i * 4 + 3] = 0;
    const label = new Int32Array(total), sizes = [0];
    let next = 1;
    for (let start = 0; start < total; start++) {
        if (label[start] || !data[start * 4 + 3]) continue;
        let size = 0;
        const stack = [start];
        label[start] = next;
        while (stack.length) {
            const p = stack.pop(), x = p % width, y = (p - x) / width;
            size++;
            for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
                const nx = x + dx, ny = y + dy;
                if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
                const q = ny * width + nx;
                if (!label[q] && data[q * 4 + 3]) { label[q] = next; stack.push(q); }
            }
        }
        sizes.push(size);
        next++;
    }
    const covered = sizes.reduce((sum, size) => sum + size, 0), minimum = covered * least;
    for (let i = 0; i < total; i++) if (label[i] && sizes[label[i]] < minimum) data[i * 4 + 3] = 0;
    return data;
}

const manifestPath = path.join(theme, 'assets.manifest.json');
const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : {schemaVersion: 1, templateId: 'balairung-seri', assets: {}};
const digest = buffer => createHash('sha256').update(buffer).digest('hex');
const clear = {r: 0, g: 0, b: 0, alpha: 0};

for (const [name, [width, mode, purpose]] of Object.entries(slots)) {
    if (only && !only.includes(name)) continue;
    const file = path.join(source, `${name}.png`);
    let image;
    if (mode === 'opaque' || mode === 'photo') image = sharp(file).removeAlpha().resize({width});
    else {
        const {data, info} = await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject: true});
        clean(data, info.width, info.height);
        const trimmed = await sharp(data, {raw: info}).trim({threshold: 1}).png().toBuffer({resolveWithObject: true});
        const pad = mode === 'edge' ? 0 : Math.round(Math.max(trimmed.info.width, trimmed.info.height) * .004);
        image = sharp(await sharp(trimmed.data).extend({top: pad, bottom: pad, left: pad, right: pad, background: clear}).png().toBuffer()).resize({width});
    }
    const output = await image.webp({quality: 84, alphaQuality: 92, effort: 6}).toBuffer(), meta = await sharp(output).metadata();
    fs.writeFileSync(path.join(theme, 'public/images', `${name}.webp`), output);
    manifest.assets[`images/${name}.webp`] = {width: meta.width, height: meta.height, bytes: output.length, sha256: digest(output), source: 'Original ImageGen illustration for Balairung Seri (Codex render, December 2026)', licenseStatus: 'contoh-owned', status: 'rendered', purpose};
    console.log(name, `${meta.width}x${meta.height}`, `${Math.round(output.length / 1024)} KB`);
}

// Demo media and authored files keep their own source; only their sizes and hashes are refreshed.
for (const file of ['icon.png', 'opening.css', ...['images', 'audio', 'video'].flatMap(folder => fs.readdirSync(path.join(theme, 'public', folder)).filter(name => folder !== 'images' || false).map(name => `${folder}/${name}`))]) {
    const buffer = fs.readFileSync(path.join(theme, 'public', file)), css = file === 'opening.css';
    manifest.assets[file] = {...(css ? {licenseStatus: 'contoh-owned', status: 'authored', purpose: 'Gaya layar pembuka'} : {source: 'Contoh demo media', licenseStatus: 'contoh-owned', status: 'supplied', purpose: 'Media demo ilustratif'}), bytes: buffer.length, sha256: digest(buffer)};
}
manifest.assets = Object.fromEntries(Object.entries(manifest.assets).sort(([a], [b]) => a.localeCompare(b)));
// Artwork that left the set also leaves the manifest.
for (const key of Object.keys(manifest.assets)) if (key.startsWith('images/') && !slots[path.basename(key, '.webp')]) delete manifest.assets[key];
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');

const sizes = Object.fromEntries(Object.keys(slots).filter(name => ['cutout', 'edge'].includes(slots[name][1]) && manifest.assets[`images/${name}.webp`]).map(name => [name, [manifest.assets[`images/${name}.webp`].width, manifest.assets[`images/${name}.webp`].height]]));
const stationery = path.join(theme, 'src/components/Stationery.tsx');
fs.writeFileSync(stationery, fs.readFileSync(stationery, 'utf8').replace(/(\/\* sizes:begin[^\n]*\n)[\s\S]*?(\/\* sizes:end \*\/)/, (_, begin, end) => `${begin}export const sizes:Record<Art,[number,number]>=${JSON.stringify(sizes)};\n${end}`));
