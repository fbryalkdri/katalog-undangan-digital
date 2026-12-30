/**
 * Installs Wisteria Glasshouse's painted slots from Codex ImageGen PNG renders.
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

/** slot → [export width, mode, purpose]; mode: 'opaque', 'frame' (transparent, full canvas kept so the layers
 *  share one vanishing point) or 'cutout' (transparent, trimmed to the object). */
const slots = {
    'wg-garden': [1080, 'opaque', 'Taman klasik dengan air mancur tiga tingkat, balustrade dan bunga pastel; lapisan terjauh panggung sampul dan latar semua halaman'],
    'wg-arch': [1080, 'frame', 'Lengkung batu dengan sulur dedalu dan lantai marmer; bingkai tengah yang dilewati kamera saat mundur'],
    'wg-conservatory': [1080, 'frame', 'Rumah kaca Victoria berwarna gading dengan jendela lengkung; bingkai terdekat panggung sampul dan latar halaman'],
    'wg-drapes': [1400, 'cutout', 'Tirai sutra gading yang menjuntai di atas panggung sampul'],
    'wg-wisteria': [1400, 'cutout', 'Tirai wisteria lilac, ungu, kuning dan merah muda yang turun dari atas sampul'],
    'wg-urn-flowers': [560, 'cutout', 'Guci batu dengan rangkaian mawar dan hydrangea di kiri dan kanan sampul serta penutup'],
    'wg-flowerbed': [1400, 'cutout', 'Bedeng hydrangea biru, mawar merah muda dan aster putih di kaki sampul dan penutup'],
    'wg-butterfly': [220, 'cutout', 'Kupu-kupu merah muda pastel yang terbang dan melayang'],
    'wg-arch-frame': [720, 'cutout', 'Bingkai jendela lengkung dengan untaian wisteria untuk foto mempelai dan kisah cinta'],
    'wg-wisteria-sprig': [300, 'cutout', 'Untaian wisteria tunggal yang menggantung di judul, kartu acara dan penutup'],
    'wg-hydrangea-cluster': [900, 'cutout', 'Rangkaian hydrangea, mawar dan aster di kaki kartu, galeri, busana dan RSVP'],
    'wg-petal': [96, 'cutout', 'Kelopak mawar merah muda untuk partikel jatuh'],
    'wg-paper': [512, 'opaque', 'Tekstur kertas katun gading (tile)'],
    'wg-garden-arch-card': [820, 'cutout', 'Kartu kertas berpuncak lengkung dengan wisteria dan mawar; kalender Simpan Tanggalnya dan kartu penutup'],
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
for (const key of Object.keys(manifest.assets)) if (key.startsWith('images/wg-') && !key.startsWith('images/wg-demo-')) delete manifest.assets[key];

for (const [name, [width, mode, purpose]] of Object.entries(slots)) {
    const opaque = mode === 'opaque';
    const file = path.join(source, `${name}.png`);
    let image;
    if (opaque) {
        const square = name === 'wg-paper';
        image = sharp(file).removeAlpha().resize({width, height: square ? width : Math.round(width * 1890 / 1080), fit: 'cover', position: square ? 'centre' : 'south'});
        if (name === 'wg-paper') {
            // The render is a full-strength wisteria chintz; wash it to 12% over cotton ivory so it reads as a
            // faint watermark pattern and body copy keeps its contrast.
            const strength = .12, ivory = [252, 249, 242];
            image = sharp(await image.png().toBuffer()).linear([strength, strength, strength], ivory.map(value => value * (1 - strength)));
        }
    } else if (mode === 'frame') {
        // Same canvas as the garden (cover-fit to 1080 × 1890) so all three layers meet at one vanishing point.
        image = sharp(file).ensureAlpha().resize({width, height: Math.round(width * 1890 / 1080), fit: 'cover', position: 'south'});
    } else {
        const {data, info} = await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject: true});
        clean(data, info.width, info.height);
        const trimmed = await sharp(data, {raw: info}).trim({threshold: 1}).png().toBuffer({resolveWithObject: true});
        const pad = Math.round(Math.max(trimmed.info.width, trimmed.info.height) * .01);
        const padded = await sharp(trimmed.data).extend({top: pad, bottom: pad, left: pad, right: pad, background: {r: 0, g: 0, b: 0, alpha: 0}}).png().toBuffer();
        image = sharp(padded).resize({width});
    }
    const output = await image.webp(opaque ? {quality: name === 'wg-garden' ? 84 : 92, effort: 6} : {quality: mode === 'frame' ? 84 : 88, alphaQuality: 92, effort: 6}).toBuffer();
    const target = path.join(theme, 'public/images', `${name}.webp`);
    fs.writeFileSync(target, output);
    const meta = await sharp(output).metadata();
    manifest.assets[`images/${name}.webp`] = {
        width: meta.width, height: meta.height, bytes: output.length, sha256: createHash('sha256').update(output).digest('hex'),
        source: 'Original ImageGen illustration for Wisteria Glasshouse (Codex render, December 2026)',
        licenseStatus: 'contoh-owned', status: 'rendered', purpose,
    };
    console.log(name, `${meta.width}x${meta.height}`, `${Math.round(output.length / 1024)} KB`);
}
manifest.assets = Object.fromEntries(Object.entries(manifest.assets).sort(([a], [b]) => a.localeCompare(b)));
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
