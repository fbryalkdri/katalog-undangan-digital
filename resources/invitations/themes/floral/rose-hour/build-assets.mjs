/**
 * Installs Rose Hour's painted slots from detailed Codex ImageGen PNG renders.
 *
 *   node build-assets.mjs <render-dir> [slot,slot,…]
 *
 * <render-dir> holds `<slot>.png` for every slot below, or only for the slots listed. Cutouts are cleaned (faint alpha
 * dropped, specks smaller than 0.15% of the object removed), toned, trimmed and exported as WebP. The public images,
 * assets.manifest.json, the sizes in Stationery.tsx and the frame windows in globals.css and opening.css are rewritten from the result.
 */
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const theme = path.dirname(fileURLToPath(import.meta.url));
const sharp = createRequire(path.join(theme, '../../../../js/build/package.json'))('sharp');
const source = process.argv[2];
if (!source || !fs.existsSync(source)) throw new Error('Usage: node build-assets.mjs <render-dir>');

/** slot → [export width, mode, purpose]. mode: cutout (trimmed, small margin), edge (trimmed flush, bleeds off the
 *  screen), opaque (a whole painting); `soft` also writes the painting out of focus, for words to be read on. */
const slots = {
    'rh-sky': [1024, 'opaque', 'Langit cat air dengan awan'],
    'rh-garden': [1024, 'opaque', 'Taman mawar dengan gerbang tanaman dan halaman rumput', 'soft'],
    'rh-crown': [1200, 'edge', 'Untaian mawar menggantung di tepi atas panggung sampul'],
    'rh-garland': [1200, 'edge', 'Untaian mawar pada sambungan antarbagian'],
    'rh-corner': [560, 'edge', 'Rumpun bunga sudut kiri bawah; dicerminkan untuk sisi kanan'],
    'rh-rosebed': [1200, 'edge', 'Pagar mawar rendah di tepi bawah'],
    'rh-key': [200, 'cutout', 'Kunci emas berpita biru'],
    'rh-door': [820, 'cutout', 'Pintu taman kecil untuk foto mempelai'],
    'rh-watch': [900, 'cutout', 'Bingkai jam saku besar berisi surat pada sampul'],
    'rh-watch-face': [520, 'cutout', 'Jam saku berangka Romawi tanpa jarum'],
    'rh-hare': [520, 'cutout', 'Kelinci putih meniup trompet emas'],
    'rh-gown': [420, 'cutout', 'Gaun putih, diwarnai sesuai palet busana'],
    'rh-suit': [360, 'cutout', 'Setelan putih, diwarnai sesuai palet busana'],
    'rh-teacup': [480, 'cutout', 'Cangkir teh porselen'],
    'rh-branch': [900, 'edge', 'Dahan mawar dari sisi kanan pada salam'],
    'rh-climber': [420, 'edge', 'Mawar rambat ramping di samping kisah'],
    'rh-wreath': [900, 'cutout', 'Lingkar emas bermawar yang membingkai tanggal'],
    'rh-pavilion': [900, 'cutout', 'Paviliun marmer di taman sesudah resepsi'],
    'rh-toast': [520, 'cutout', 'Dua gelas kristal di akhir susunan acara'],
    'rh-letter': [560, 'cutout', 'Surat bersegel lilin di atas formulir kehadiran'],
    'rh-gift': [480, 'cutout', 'Kotak kado berpita sutra di atas tanda kasih'],
    'rh-doves': [700, 'cutout', 'Sepasang merpati di atas turut mengundang'],
    'rh-petal': [220, 'cutout', 'Kelopak mawar'],
};
/** frames whose transparent window holds something → the CSS variable that places it */
const frames = {'rh-door': 'door', 'rh-watch': 'watch'};
const only = process.argv[3]?.split(',');

function clean(data, width, height) {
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
    const covered = sizes.reduce((sum, size) => sum + size, 0), minimum = covered * .0015;
    for (let i = 0; i < total; i++) if (label[i] && sizes[label[i]] < minimum) data[i * 4 + 3] = 0;
    return data;
}

/** The see-through window: flood fill from the centre through transparent pixels, its bounding box as insets, and its
 *  shape (a little wider, so the photo tucks under the metal) as a mask cropped to that box. */
async function windowInsets(buffer) {
    const {data, info} = await sharp(buffer).ensureAlpha().raw().toBuffer({resolveWithObject: true});
    const {width, height} = info, seen = new Uint8Array(width * height);
    const start = Math.floor(height * .5) * width + Math.floor(width / 2);
    if (data[start * 4 + 3] > 40) return null;
    let left = width, right = 0, top = height, bottom = 0;
    const stack = [start];
    seen[start] = 1;
    while (stack.length) {
        const p = stack.pop(), x = p % width, y = (p - x) / width;
        left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = x + dx, ny = y + dy, q = ny * width + nx;
            if (nx < 0 || ny < 0 || nx >= width || ny >= height || seen[q] || data[q * 4 + 3] > 40) continue;
            seen[q] = 1;
            stack.push(q);
        }
    }
    const w = right - left + 1, h = bottom - top + 1, alpha = Buffer.alloc(w * h * 4), reach = 5;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        let open = false;
        for (const [dx, dy] of [[0, 0], [reach, 0], [-reach, 0], [0, reach], [0, -reach], [3, 3], [-3, 3], [3, -3], [-3, -3]]) {
            const nx = x + left + dx, ny = y + top + dy;
            if (nx >= 0 && ny >= 0 && nx < width && ny < height && seen[ny * width + nx]) open = true;
        }
        if (open) alpha[(y * w + x) * 4 + 3] = 255;
    }
    const mask = sharp(alpha, {raw: {width: w, height: h, channels: 4}});
    const percent = value => `${(value * 100).toFixed(1)}%`;
    const inset = `${percent(top / height)} ${percent(1 - (right + 1) / width)} ${percent(1 - (bottom + 1) / height)} ${percent(left / width)}`;
    return {inset, mask};
}

const manifestPath = path.join(theme, 'assets.manifest.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

const css = {}, dimensions = {};
async function install(name, image, purpose, source) {
    const output = await image.webp({quality: 88, alphaQuality: 95, effort: 6}).toBuffer(), meta = await sharp(output).metadata();
    fs.writeFileSync(path.join(theme, 'public/images', `${name}.webp`), output);
    manifest.assets[`images/${name}.webp`] = {
        width: meta.width, height: meta.height, bytes: output.length, sha256: createHash('sha256').update(output).digest('hex'),
        source, licenseStatus: 'contoh-owned', status: 'rendered', purpose,
    };
    console.log(name, `${meta.width}x${meta.height}`, `${Math.round(output.length / 1024)} KB`);
    return output;
}
for (const [name, [width, mode, purpose, kind]] of Object.entries(slots)) {
    const file = path.join(source, `${name}.png`);
    if (only ? !only.includes(name) : false) continue;
    let image;
    if (mode === 'opaque') {
        image = sharp(file).removeAlpha().resize({width});
        if (kind === 'soft') {
            const blurred = await sharp(file).removeAlpha().resize({width: 720}).blur(9).composite([{input: {create: {width: 720, height: 1080, channels: 4, background: {r: 255, g: 251, b: 240, alpha: .5}}}, blend: 'over', gravity: 'north'}]).png().toBuffer();
            await install(`${name}-soft`, sharp(blurred), `${purpose}, dikaburkan untuk latar bacaan`, 'Blurred from the painting by build-assets.mjs');
        }
    } else {
        const {data, info} = await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject: true});
        clean(data, info.width, info.height);
        const trimmed = await sharp(data, {raw: info}).trim({threshold: 1}).png().toBuffer({resolveWithObject: true});
        const pad = mode === 'edge' ? 0 : Math.round(Math.max(trimmed.info.width, trimmed.info.height) * .008);
        const padded = await sharp(trimmed.data).extend({top: pad, bottom: pad, left: pad, right: pad, background: {r: 0, g: 0, b: 0, alpha: 0}}).png().toBuffer();
        image = sharp(padded).resize({width});
    }
    const output = await install(name, image, purpose, 'Original ImageGen illustration for Rose Hour (Codex render, December 2026)');
    if (frames[name]) {
        const opening = await windowInsets(output);
        css[`--w-${frames[name]}`] = opening.inset;
        if (name === 'rh-door') await install('rh-door-mask', opening.mask, 'Bentuk lubang pintu sebagai masker foto', 'Measured by build-assets.mjs from the frame');
    }
}


manifest.assets = Object.fromEntries(Object.entries(manifest.assets).sort(([a], [b]) => a.localeCompare(b)));
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');

// The sizes go into Stationery.tsx, the frames' windows and proportions into globals.css.
for (const name of Object.keys(slots)) {
    const entry = manifest.assets[`images/${name}.webp`];
    if (slots[name][1] !== 'opaque' && entry) dimensions[name] = [entry.width, entry.height];
}
for (const [name, key] of Object.entries(frames)) if (dimensions[name]) css[`--r-${key}`] = dimensions[name].join('/');
const stationery = path.join(theme, 'src/components/Stationery.tsx'), sheet = path.join(theme, 'src/app/globals.css');
fs.writeFileSync(stationery, fs.readFileSync(stationery, 'utf8').replace(/(\/\* sizes:begin[^\n]*\n)[\s\S]*?(\/\* sizes:end \*\/)/, (_, begin, end) => `${begin}const sizes:Record<Art,[number,number]>=${JSON.stringify(dimensions)};\n${end}`));
for (const file of [sheet, path.join(theme, 'public/opening.css')]) {
    let text = fs.readFileSync(file, 'utf8');
    for (const [key, value] of Object.entries(css)) text = text.replace(new RegExp(`${key}:[^;}]*`), `${key}:${value}`);
    fs.writeFileSync(file, text);
}
const opening = fs.readFileSync(path.join(theme, 'public/opening.css'));
Object.assign(manifest.assets['opening.css'] ??= {licenseStatus: 'contoh-owned', status: 'authored', purpose: 'Gaya layar pembuka'}, {bytes: opening.length, sha256: createHash('sha256').update(opening).digest('hex')});
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
console.log(css);
