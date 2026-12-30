/**
 * Installs Merlot Reverie's painted slots from detailed Codex ImageGen PNG renders.
 *
 *   node build-assets.mjs <render-dir> [slot,slot,…]
 *
 * <render-dir> holds `<slot>.png` for every slot below, or only for the slots listed. Cutouts are cleaned (faint alpha
 * dropped, specks removed), trimmed and exported as WebP; washes painted on white become transparent pigment; the leaves
 * close to the lens are taken out of focus; the paper is evened out and mirrored so that it tiles without a seam. The
 * public images, assets.manifest.json and the sizes in Stationery.tsx are rewritten from the result.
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

/** slot → [export width, mode, purpose]. mode: cutout, edge (trimmed flush, bleeds off the screen), wash, near, paper. */
const slots = {
    'mr-paper': [1280, 'paper', 'Kertas katun gading, ubin tanpa sambungan'],
    'mr-bouquet': [760, 'cutout', 'Rangkaian ranunculus merah anggur'],
    'mr-bouquet-two': [760, 'cutout', 'Rangkaian anemone berbentuk sabit'],
    'mr-spray-merlot': [380, 'cutout', 'Dahan menjuntai berdaun merah anggur'],
    'mr-spray-blush': [380, 'cutout', 'Dahan menjuntai berdaun blush dan gading'],
    'mr-spray-bronze': [420, 'cutout', 'Ranting berdaun perunggu'],
    'mr-sprig-gold': [420, 'cutout', 'Ranting bergaris emas'],
    'mr-flecks': [480, 'flecks', 'Serpihan daun emas'],
    'mr-wash-corner': [1100, 'wash', 'Sapuan cat air merah anggur di sudut'],
    'mr-wash-wide': [900, 'wash', 'Sapuan cat air mauve mendatar'],
    'mr-wash-tall': [460, 'wash', 'Sapuan cat air mauve tegak'],
    'mr-medallion': [820, 'cutout', 'Cakram cat air untuk tanggal'],
    'mr-clip': [130, 'cutout', 'Penjepit kuningan untuk foto dan kartu'],
    'mr-near-merlot': [620, 'near', 'Daun merah anggur dekat lensa, di luar fokus'],
    'mr-near-gold': [620, 'near', 'Daun emas dekat lensa, di luar fokus'],
    'mr-cord': [1440, 'edge', 'Tali sutra emas untuk foto galeri'],
    'mr-silk': [460, 'cutout', 'Kain satin putih, diwarnai sesuai palet busana'],
    'mr-envelope': [760, 'cutout', 'Amplop terbuka untuk konfirmasi kehadiran'],
    'mr-parcel': [620, 'cutout', 'Bingkisan berpita untuk tanda kasih'],
    'mr-bed': [1500, 'edge', 'Hamparan bunga di tepi bawah penutup'],
    'mr-petal': [150, 'cutout', 'Kelopak kering yang menyusuri susunan acara'],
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


/** Pigment on white paper → transparent pigment: alpha is what the white lacks, the colour is brought back to full. */
function soak(data, channels, width, height) {
    const output = Buffer.alloc(width * height * 4);
    for (let i = 0; i < width * height; i++) {
        const r = data[i * channels], g = data[i * channels + 1], b = data[i * channels + 2];
        const pure = Math.max(0, 1 - Math.min(r, g, b) / 250), alpha = Math.min(1, pure * 1.12);
        if (alpha < .012) continue;
        output[i * 4 + 3] = Math.round(alpha * 255);
        [r, g, b].forEach((value, c) => { output[i * 4 + c] = Math.max(0, Math.min(255, Math.round((value - 250 * (1 - alpha)) / alpha))); });
    }
    // The sheet's own edge must never show as a straight cut when the camera passes it.
    const feather = Math.min(width, height) * .13;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
        const edge = Math.min(1, Math.min(x, y, width - 1 - x, height - 1 - y) / feather);
        if (edge < 1) output[(y * width + x) * 4 + 3] *= edge * edge * (3 - 2 * edge);
    }
    return output;
}

const manifestPath = path.join(theme, 'assets.manifest.json');
const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : {schemaVersion: 1, templateId: 'merlot-reverie', assets: {}};
const digest = buffer => createHash('sha256').update(buffer).digest('hex');
const clear = {r: 0, g: 0, b: 0, alpha: 0};

for (const [name, [width, mode, purpose]] of Object.entries(slots)) {
    if (only && !only.includes(name)) continue;
    const file = path.join(source, `${name}.png`);
    let image;
    if (mode === 'paper') {
        // Even light and the invitation's own ivory, then mirrored both ways.
        const half = {width: width / 2, height: 426}, grain = await sharp(file).removeAlpha().resize({...half, fit: 'cover'}).greyscale().raw().toBuffer();
        const broad = await sharp(grain, {raw: {...half, channels: 1}}).blur(40).greyscale().raw().toBuffer();
        const tile = Buffer.alloc(half.width * half.height * 3), ivory = [247, 242, 234];
        for (let i = 0; i < half.width * half.height; i++) for (let c = 0; c < 3; c++) tile[i * 3 + c] = Math.max(0, Math.min(255, ivory[c] + (grain[i] - broad[i]) * 1.5));
        const quarter = await sharp(tile, {raw: {...half, channels: 3}}).png().toBuffer(), right = await sharp(quarter).flop().png().toBuffer();
        const row = await sharp({create: {width, height: 426, channels: 3, background: '#F7F2EA'}}).composite([{input: quarter, left: 0, top: 0}, {input: right, left: half.width, top: 0}]).png().toBuffer();
        image = sharp(await sharp({create: {width, height: 852, channels: 3, background: '#F7F2EA'}}).composite([{input: row, left: 0, top: 0}, {input: await sharp(row).flip().png().toBuffer(), left: 0, top: 426}]).png().toBuffer());
    } else if (mode === 'wash') {
        const {data, info} = await sharp(file).removeAlpha().raw().toBuffer({resolveWithObject: true});
        image = sharp(await sharp(soak(data, info.channels, info.width, info.height), {raw: {width: info.width, height: info.height, channels: 4}}).png().toBuffer()).resize({width});
    } else {
        const {data, info} = await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject: true});
        clean(data, info.width, info.height, mode === 'flecks' ? .0002 : .0015);
        const trimmed = await sharp(data, {raw: info}).trim({threshold: 1}).png().toBuffer({resolveWithObject: true});
        const longest = Math.max(trimmed.info.width, trimmed.info.height), pad = mode === 'edge' ? 0 : Math.round(longest * (mode === 'near' ? .07 : .008));
        const padded = await sharp(trimmed.data).extend({top: pad, bottom: pad, left: pad, right: pad, background: clear}).png().toBuffer();
        image = sharp(padded).resize({width});
        if (mode === 'near') image = sharp(await image.png().toBuffer()).blur(9);
    }
    const output = await image.webp({quality: mode === 'near' ? 74 : 88, alphaQuality: 92, effort: 6}).toBuffer(), meta = await sharp(output).metadata();
    fs.writeFileSync(path.join(theme, 'public/images', `${name}.webp`), output);
    manifest.assets[`images/${name}.webp`] = {width: meta.width, height: meta.height, bytes: output.length, sha256: digest(output), source: 'Original ImageGen illustration for Merlot Reverie (Codex render, December 2026)', licenseStatus: 'contoh-owned', status: 'rendered', purpose};
    console.log(name, `${meta.width}x${meta.height}`, `${Math.round(output.length / 1024)} KB`);
}

// Demo media and authored files keep their own source; only their sizes and hashes are refreshed.
for (const file of ['icon.png', 'opening.css', ...['images', 'audio', 'video'].flatMap(folder => fs.readdirSync(path.join(theme, 'public', folder)).filter(name => folder !== 'images' || name.startsWith('mr-demo-')).map(name => `${folder}/${name}`))]) {
    const buffer = fs.readFileSync(path.join(theme, 'public', file)), css = file === 'opening.css';
    manifest.assets[file] = {...(css ? {licenseStatus: 'contoh-owned', status: 'authored', purpose: 'Gaya layar pembuka'} : {source: 'Contoh demo media, shared with Peony Manor', licenseStatus: 'contoh-owned', status: 'supplied', purpose: 'Media demo ilustratif'}), bytes: buffer.length, sha256: digest(buffer)};
}
manifest.assets = Object.fromEntries(Object.entries(manifest.assets).sort(([a], [b]) => a.localeCompare(b)));
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');

const sizes = Object.fromEntries(Object.keys(slots).filter(name => name !== 'mr-paper' && manifest.assets[`images/${name}.webp`]).map(name => [name, [manifest.assets[`images/${name}.webp`].width, manifest.assets[`images/${name}.webp`].height]]));
const stationery = path.join(theme, 'src/components/Stationery.tsx');
fs.writeFileSync(stationery, fs.readFileSync(stationery, 'utf8').replace(/(\/\* sizes:begin[^\n]*\n)[\s\S]*?(\/\* sizes:end \*\/)/, (_, begin, end) => `${begin}const sizes:Record<Art,[number,number]>=${JSON.stringify(sizes)};\n${end}`));
