/**
 * Installs Timeless Romance's painted slots from detailed Codex ImageGen PNG renders.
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

/** slot → [export width, mode, purpose, tone]. mode: cutout (trimmed), edge (trimmed without margin, bleeds off the
 *  screen), opaque (square tile). tone: metal (green spill removed, mid-tones lifted), paper (yellow calmed). */
const slots = {
    'hero-arch': [900, 'cutout', 'Bingkai kuningan tua berpuncak lengkung di atas alas berukir untuk foto sampul', 'metal'],
    'tr-mirror': [900, 'cutout', 'Bingkai cermin rococo untuk foto penutup', 'metal'],
    'tr-frame-portrait': [800, 'cutout', 'Bingkai galeri polos potret untuk mempelai dan galeri', 'metal'],
    'tr-frame-landscape': [1000, 'cutout', 'Bingkai galeri polos lanskap untuk galeri', 'metal'],
    'tr-painting-floral': [420, 'cutout', 'Lukisan bunga kecil dalam bingkai oval', ''],
    'tr-painting-lake': [420, 'cutout', 'Lukisan danau malam kecil dalam bingkai', ''],
    'tr-velvet-drape': [620, 'edge', 'Tirai beludru marun bertepi damask hitam-emas; dicerminkan untuk sisi kanan', ''],
    'tr-chandelier': [700, 'edge', 'Lampu gantung kuningan ramping dengan lilin gading', 'metal'],
    'tr-valance': [1300, 'edge', 'Lis berukir dan tirai atas sutra taupe untuk Simpan Tanggalnya', ''],
    'tr-classical-pillar': [240, 'cutout', 'Pilar marmer Ionia abu-abu', ''],
    'tr-satin': [1200, 'edge', 'Tumpukan satin marun di lantai', ''],
    'tr-satin-flow': [900, 'cutout', 'Kain satin marun yang melayang di belakang foto mempelai', ''],
    'tr-candelabra': [560, 'cutout', 'Tiga tempat lilin kuningan di samping buku tua', 'metal'],
    'tr-roses-maroon': [560, 'cutout', 'Gugus mawar marun gelap', ''],
    'floral-right': [480, 'cutout', 'Gugus peony gading', ''],
    'tr-urn': [520, 'cutout', 'Vas kuningan dengan mawar, peony dan satu lilin', ''],
    'tr-jewel-box': [520, 'cutout', 'Kotak perhiasan hitam dengan untaian mutiara', ''],
    'tr-cartouche': [800, 'cutout', 'Bingkai emas tipis untuk tanggal dan susunan acara', 'metal'],
    'tr-ribbon': [220, 'cutout', 'Pita sampanye pada bingkai susunan acara', ''],
    'tr-hourglass': [160, 'cutout', 'Jam pasir kecil pada bingkai susunan acara', 'metal'],
    'tr-parchment': [900, 'cutout', 'Lembar perkamen bertepi sobek untuk kisah dan alamat', 'paper'],
    'tr-clip': [260, 'cutout', 'Penjepit kertas kuningan untuk lembar kisah', ''],
    'tr-wax-seal': [260, 'cutout', 'Segel lilin marun bercap mawar', ''],
    'gift-envelope': [700, 'cutout', 'Amplop kertas gading bersegel untuk Tanda Kasih', ''],
    'tr-red-carpet-stairs': [1300, 'edge', 'Tangga besar berkarpet marun untuk ucapan terima kasih', ''],
    'tr-damask-woven': [600, 'opaque', 'Damask sutra gading (tile) untuk panel hari pernikahan', ''],
};
/** frames whose transparent window holds a photograph → the CSS variables that place it */
const frames = {'hero-arch': 'arch', 'tr-mirror': 'mirror', 'tr-frame-portrait': 'portrait', 'tr-frame-landscape': 'landscape'};
const only = process.argv[3]?.split(',');

/** Brass never is green, and its mid-tones may be a little lighter than rendered; old paper is less yellow. */
function tone(data, kind) {
    if (!kind) return;
    for (let i = 0; i < data.length; i += 4) {
        let [r, g, b] = [data[i], data[i + 1], data[i + 2]];
        if (kind === 'metal') {
            if (g > r * .87) { const light = (r + g) / 2; r = Math.min(255, light * 1.08); g = r * .85; b = Math.min(b, g * .8); }
            const lift = 1.32 - .32 * (r / 255);
            [r, g, b] = [r * lift, g * lift, b * lift];
        } else {
            const light = (r * 2 + g * 3 + b) / 6;
            [r, g, b] = [r, g, b].map(value => value + (light - value) * .34);
        }
        data[i] = Math.min(255, r); data[i + 1] = Math.min(255, g); data[i + 2] = Math.min(255, b);
    }
}

/** The torn seam: burgundy tears away over a strip of ivory paper into the dark; drawn, not rendered. */
function tear(width = 1400, height = 190) {
    const walk = seed => {
        let state = seed;
        const random = () => (state = (state * 16807) % 2147483647) / 2147483647, line = new Float32Array(width);
        for (const [step, size] of [[350, 14], [140, 10], [50, 7], [17, 4], [5, 2.4], [2, 1.3]]) {
            const knots = Array.from({length: Math.ceil(width / step) + 1}, () => (random() - .5) * 2 * size);
            knots[knots.length - 1] = knots[0];
            for (let x = 0; x < width; x++) {
                const at = x / width * (knots.length - 1), k = Math.floor(at), f = at - k;
                line[x] += knots[k] + (knots[k + 1] - knots[k]) * f * f * (3 - 2 * f);
            }
        }
        return line;
    };
    const upper = walk(71), lower = walk(977), data = Buffer.alloc(width * height * 4);
    for (let x = 0; x < width; x++) for (let y = 0; y < height; y++) {
        const top = 74 + upper[x], bottom = Math.max(top + 7, 108 + upper[x] * .55 + lower[x] * .6), i = (y * width + x) * 4;
        const cover = Math.min(1, Math.max(0, y - top)), dark = Math.min(1, Math.max(0, y - bottom));
        const shade = 1 - .13 * Math.max(0, 1 - (y - top) / 5) - .1 * ((x * 7919 + y * 104729) % 97) / 97;
        const paper = [238 * shade, 232 * shade, 220 * shade], room = [23, 19, 14];
        for (let c = 0; c < 3; c++) data[i + c] = paper[c] + (room[c] - paper[c]) * dark;
        data[i + 3] = cover * 255;
    }
    return sharp(data, {raw: {width, height, channels: 4}});
}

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
        image = sharp(file).removeAlpha().resize({width, height: width, fit: 'cover'});
    } else {
        const {data, info} = await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject: true});
        clean(data, info.width, info.height);
        tone(data, kind);
        const trimmed = await sharp(data, {raw: info}).trim({threshold: 1}).png().toBuffer({resolveWithObject: true});
        const pad = mode === 'edge' ? 0 : Math.round(Math.max(trimmed.info.width, trimmed.info.height) * .008);
        const padded = await sharp(trimmed.data).extend({top: pad, bottom: pad, left: pad, right: pad, background: {r: 0, g: 0, b: 0, alpha: 0}}).png().toBuffer();
        image = sharp(padded).resize({width});
    }
    const output = await install(name, image, purpose, 'Original ImageGen illustration for Timeless Romance (Codex render, December 2026)');
    if (frames[name]) {
        const opening = await windowInsets(output);
        css[`--w-${frames[name]}`] = opening.inset;
        if (['hero-arch', 'tr-mirror'].includes(name)) await install(`${name}-mask`, opening.mask, `Bentuk lubang ${name} sebagai masker foto`, 'Measured by build-assets.mjs from the frame');
    }
}
await install('tr-tear', tear(), 'Tepi kertas sobek antara ruang marun dan ruang gelap', 'Drawn by build-assets.mjs for Timeless Romance');

manifest.assets = Object.fromEntries(Object.entries(manifest.assets).sort(([a], [b]) => a.localeCompare(b)));
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');

// The sizes go into Stationery.tsx, the frames' windows and proportions into globals.css.
for (const name of Object.keys(slots)) {
    const entry = manifest.assets[`images/${name}.webp`];
    if (name !== 'tr-damask-woven' && entry) dimensions[name] = [entry.width, entry.height];
}
for (const [name, key] of Object.entries({...frames, 'tr-cartouche': 'cartouche'})) if (dimensions[name]) css[`--r-${key}`] = dimensions[name].join('/');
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
