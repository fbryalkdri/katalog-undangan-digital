/**
 * Installs Ivory Swan Garden's painted slots from Codex ImageGen PNG renders.
 *
 *   node build-assets.mjs <render-dir>
 *
 * <render-dir> holds `<slot>.png` for every slot below. Transparent slots are cleaned (faint alpha
 * dropped, specks smaller than 0.15% of the object removed), trimmed to the object with a 1% margin and
 * exported as WebP at the slot width; opaque slots are resized. The theme's public images and
 * assets.manifest.json (bytes, size, sha256) are rewritten; demo media entries are kept as they are.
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

/** slot → [export width, opaque, purpose] */
const slots = {
    'isg-garden-backdrop': [1080, true, 'Lukisan taman klasik: kolonade marmer, gazebo berkubah, air terjun dan pepohonan; tetap di belakang semua halaman dan menjadi latar panggung sampul'],
    'isg-paper-pearl': [512, true, 'Tekstur kertas amplop mutiara (tile) untuk badan, kantong dan tutup amplop CSS'],
    'isg-envelope-liner': [512, true, 'Kertas lapisan dalam amplop: damask emboss mawar dan angsa, terlihat saat tutup terbuka'],
    'isg-wax-seal': [360, false, 'Segel lilin emas bermotif mawar di ujung tutup amplop; juga hiasan kartu acara dan hadiah'],
    'isg-lace-card': [820, false, 'Kartu renda potong dengan bunga emboss; keluar dari amplop dan memuat nama pasangan'],
    'isg-bouquet': [900, false, 'Buket mawar putih, mawar kuning pucat dan anggrek di kaki kartu renda, galeri dan busana'],
    'isg-sprig': [320, false, 'Tangkai bunga putih kecil yang bergoyang di sisi kartu dan kartu acara'],
    'isg-oval-frame': [720, false, 'Bingkai oval barok berjendela transparan untuk foto pasangan, mempelai dan kisah'],
    'isg-calendar-plaque': [960, false, 'Plakat oval renda dengan ornamen sepasang angsa; kalender bulan pernikahan dicetak di atasnya'],
    'isg-cartouche': [960, false, 'Plakat kartus barok untuk motto sampul serta judul sambutan, RSVP dan penutup'],
    'isg-swans': [900, false, 'Sepasang angsa porselen yang lehernya membentuk hati'],
    'isg-flower-cluster': [900, false, 'Gugusan mawar putih, lisianthus dan baby breath di belakang foto dan plakat'],
    'isg-butterfly': [240, false, 'Kupu-kupu ivory tembus pandang yang terbang melintas'],
    'isg-petal': [96, false, 'Kelopak mawar putih untuk partikel jatuh'],
    'isg-colonnade-front': [1200, false, 'Lapis depan pagar marmer dan pot mawar untuk penutup'],
    'isg-rose-spray': [700, false, 'Untaian mawar gading dan eukaliptus untuk sudut atas panggung, salam dan penutup'],
    'isg-ribbon-bow': [480, false, 'Pita satin gading dengan simpul mutiara pengikat buket dan kartu rekening'],
    'isg-pearl-garland': [1100, false, 'Untaian mutiara dan bunga kecil yang menjuntai di plakat kalender dan turut mengundang'],
    'isg-butterfly-pearl': [260, false, 'Kupu-kupu mutiara kedua dengan sayap ekor walet'],
    'isg-sparkle': [200, false, 'Kilau cahaya emas pucat yang menandai ornamen saat mendarat'],
};

/** Drops faint alpha and removes specks: keeps 8-connected components of at least 0.15% of the object. */
function clean(data, width, height) {
    const total = width * height, label = new Int32Array(total), sizes = [0];
    for (let i = 0; i < total; i++) if (data[i * 4 + 3] < 14) data[i * 4 + 3] = 0;
    let next = 1;
    const stack = [];
    for (let start = 0; start < total; start++) {
        if (label[start] || !data[start * 4 + 3]) continue;
        let size = 0;
        label[start] = next;
        stack.push(start);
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
    const opaque = sizes.reduce((sum, size) => sum + size, 0), minimum = opaque * .0015;
    for (let i = 0; i < total; i++) if (label[i] && sizes[label[i]] < minimum) data[i * 4 + 3] = 0;
    return data;
}

const manifestPath = path.join(theme, 'assets.manifest.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
for (const key of Object.keys(manifest.assets)) if (key.startsWith('images/isg-') && !key.startsWith('images/isg-demo-')) delete manifest.assets[key];

for (const [name, [width, opaque, purpose]] of Object.entries(slots)) {
    const file = path.join(source, `${name}.png`);
    let image;
    if (opaque) {
        const square = ['isg-paper-pearl', 'isg-envelope-liner'].includes(name);
        image = sharp(file).removeAlpha().resize({width, height: square ? width : undefined, fit: 'cover'});
        if (name === 'isg-paper-pearl') {
            // The render's pearl speckle is very soft; stretch it around the mean so the fibres read at phone size.
            const mean = (await sharp(file).removeAlpha().stats()).channels.map(channel => channel.mean);
            const gain = 2.4;
            image = image.linear([gain, gain, gain], mean.map(value => value * (1 - gain)));
        }
    } else {
        const {data, info} = await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject: true});
        clean(data, info.width, info.height);
        const trimmed = await sharp(data, {raw: info}).trim({threshold: 1}).png().toBuffer({resolveWithObject: true});
        const pad = Math.round(Math.max(trimmed.info.width, trimmed.info.height) * .01);
        const padded = await sharp(trimmed.data).extend({top: pad, bottom: pad, left: pad, right: pad, background: {r: 0, g: 0, b: 0, alpha: 0}}).png().toBuffer();
        image = sharp(padded).resize({width});
    }
    const output = await image.webp(opaque ? {quality: name === 'isg-garden-backdrop' ? 84 : 92, effort: 6} : {quality: 88, alphaQuality: 92, effort: 6}).toBuffer();
    const target = path.join(theme, 'public/images', `${name}.webp`);
    fs.writeFileSync(target, output);
    const meta = await sharp(output).metadata();
    manifest.assets[`images/${name}.webp`] = {
        width: meta.width, height: meta.height, bytes: output.length, sha256: createHash('sha256').update(output).digest('hex'),
        source: 'Original ImageGen illustration for Ivory Swan Garden (Codex render, December 2026)',
        licenseStatus: 'contoh-owned', status: 'rendered', purpose,
    };
    console.log(name, `${meta.width}x${meta.height}`, `${Math.round(output.length / 1024)} KB`);
}
manifest.assets = Object.fromEntries(Object.entries(manifest.assets).sort(([a], [b]) => a.localeCompare(b)));
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
