/**
 * Installs Peony Manor's painted slots from Codex ImageGen PNG renders.
 *
 *   node build-assets.mjs <render-dir> [slot,slot,…]
 *
 * <render-dir> holds `<slot>.png` for every slot below, or only for the slots listed; the others are then left alone. Transparent slots are cleaned (faint alpha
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
const source = process.argv[2], only = process.argv[3]?.split(',');
if (!source || !fs.existsSync(source)) throw new Error('Usage: node build-assets.mjs <render-dir>');

/** slot → [export width, mode, purpose]; mode: 'opaque', 'strip' (transparent animation poses in
 *  equal cells, canvas kept), 'still' (transparent, canvas kept) or 'cutout' (transparent, trimmed to the object). */
const slots = {
    'pm-sky-clear': [1080, 'opaque', 'Langit cat air toska polos tanpa awan; latar semua halaman dan sampul, awan ditaruh terpisah di atasnya'],
    'pm-cloud-left': [900, 'cutout', 'Gumpalan awan kumulus besar; masuk dari kiri, dicerminkan untuk sisi kanan'],
    'pm-cloud-small': [700, 'cutout', 'Awan tipis kecil yang melayang di langit'],
    'pm-garden': [1400, 'cutout', 'Taman depan manor dengan jalan setapak batu dan pagar boxwood; tanah tempat semua aset berdiri'],
    'pm-fence': [800, 'cutout', 'Satu panel pagar besi tempa di atas alas batu; mengapit gerbang di kiri dan kanan'],
    'pm-fountain': [900, 'cutout', 'Air mancur batu dikelilingi boxwood dan peony; adegan salam dan resepsi'],
    'pm-treeline': [1400, 'cutout', 'Barisan pohon taman berkabut; latar adegan resepsi'],
    'pm-dove-flight': [2112, 'strip', 'Delapan pose satu kepakan sayap merpati berjajar dalam strip (sel 264x330, mata selalu di titik yang sama); dijalankan CSS'],
    'pm-butterfly-glow': [200, 'cutout', 'Sayap kanan kupu-kupu merah muda, pangkal di tepi kiri; dicerminkan untuk sayap kiri dan dikepakkan CSS'],
    'pm-manor': [1000, 'cutout', 'Manor gading bergaya Prancis klasik dengan atap batu tulis; tujuan kamera di sampul, adegan salam dan penutup'],
    'pm-park': [1000, 'cutout', 'Taman berkabut dengan jalan setapak, bangku, lampu taman, jembatan dan gazebo; adegan lokasi acara'],
    'pm-gate-leaf': [700, 'cutout', 'Satu daun gerbang besi tempa berhias peony; dicerminkan untuk daun kanan, membuka di sampul dan menutup di penutup'],
    'pm-gate-pillar': [360, 'cutout', 'Tiang gerbang batu gading dengan lentera besi; mengapit gerbang di sampul dan penutup'],
    'pm-tree': [700, 'cutout', 'Pohon linden cat air berbatang ramping; mengapit sampul, mempelai dan Simpan Tanggalnya'],
    'pm-peony-border': [1600, 'cutout', 'Deret peony merah muda dan krem; lapisan terdepan di kaki sampul, Simpan Tanggalnya dan penutup'],
    'pm-peony-cluster': [900, 'cutout', 'Buket sudut peony untuk kartu galeri, busana, susunan acara dan RSVP'],
    'pm-photo-frame': [800, 'cutout', 'Bingkai jendela lengkung batu berlilit untaian peony untuk foto mempelai dan kisah cinta'],
    'pm-mist': [1600, 'cutout', 'Kabut putih lembut; transisi antar adegan dan awan yang berarak di langit'],
    'pm-petal': [96, 'cutout', 'Kelopak peony merah muda untuk partikel jatuh bercahaya'],
    'pm-heart': [300, 'cutout', 'Hati cat air merah muda penanda tanggal pernikahan di kalender'],
    'pm-paper': [512, 'opaque', 'Tekstur kertas cat air gading (tile)'],
    'pm-fountain-dry': [900, 'still', 'Air mancur yang sama tanpa air jatuh; aliran, riak dan kilau airnya digambar bergerak oleh lib/breeze'],
    'pm-garland': [900, 'cutout', 'Untaian peony dan mawar krem yang menjuntai di sudut atas layar; dicerminkan untuk sudut kanan'],
    'pm-swan': [420, 'cutout', 'Angsa putih berenang ke kiri, dipotong di garis air; meluncur di kolam taman'],
    'pm-peony-stem': [620, 'cutout', 'Peony bertangkai tinggi yang bergoyang dari pangkalnya di kaki setiap adegan'],
    'pm-delphinium': [460, 'cutout', 'Delphinium biru dan foxglove bertangkai tinggi yang bergoyang di kaki adegan'],
    'pm-video-frame': [1100, 'cutout', 'Bingkai ukir gading dan emas berhias peony untuk film'],
    'pm-envelope': [800, 'cutout', 'Amplop gading terbuka berisi peony untuk Tanda Kasih'],
    'pm-card': [820, 'cutout', 'Kartu kertas berpuncak lengkung dengan vinyet manor dan peony; kartu penutup'],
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
for (const key of Object.keys(manifest.assets)) if (!only && key.startsWith('images/') && !/^images\/pm-(demo|veil)-/.test(key)) delete manifest.assets[key];

for (const [name, [width, mode, purpose]] of Object.entries(slots)) {
    if (only && !only.includes(name)) continue;
    const opaque = mode === 'opaque';
    const file = path.join(source, `${name}.png`);
    let image;
    if (opaque) {
        const square = name === 'pm-paper';
        image = sharp(file).removeAlpha().resize({width, height: square ? width : Math.round(width * 1890 / 1080), fit: 'cover', position: 'centre'});
        if (name === 'pm-paper') {
            // A faint watercolour grain: washed to 30% over warm ivory so copy keeps its contrast.
            const strength = .3, ivory = [255, 252, 246];
            image = sharp(await image.png().toBuffer()).linear([strength, strength, strength], ivory.map(value => value * (1 - strength)));
        }
    } else if (mode === 'strip') {
        // Never trimmed: every pose keeps its place in its cell.
        image = sharp(file).ensureAlpha().resize({width, height: 330, fit: 'fill'});
    } else if (mode === 'still') {
        image = sharp(file).ensureAlpha().resize({width});
    } else {
        const {data, info} = await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject: true});
        clean(data, info.width, info.height);
        const trimmed = await sharp(data, {raw: info}).trim({threshold: 1}).png().toBuffer({resolveWithObject: true});
        const pad = Math.round(Math.max(trimmed.info.width, trimmed.info.height) * .01);
        const padded = await sharp(trimmed.data).extend({top: pad, bottom: pad, left: pad, right: pad, background: {r: 0, g: 0, b: 0, alpha: 0}}).png().toBuffer();
        image = sharp(padded).resize({width});
    }
    const output = await image.webp(opaque ? {quality: name === 'pm-sky-clear' ? 82 : 92, effort: 6} : {quality: mode === 'strip' ? 84 : 88, alphaQuality: 92, effort: 6}).toBuffer();
    const target = path.join(theme, 'public/images', `${name}.webp`);
    fs.writeFileSync(target, output);
    const meta = await sharp(output).metadata();
    manifest.assets[`images/${name}.webp`] = {
        width: meta.width, height: meta.height, bytes: output.length, sha256: createHash('sha256').update(output).digest('hex'),
        source: 'Original ImageGen illustration for Peony Manor (Codex render, December 2026)',
        licenseStatus: 'contoh-owned', status: 'rendered', purpose,
    };
    console.log(name, `${meta.width}x${meta.height}`, `${Math.round(output.length / 1024)} KB`);
    if (['pm-photo-frame', 'pm-video-frame'].includes(name)) {
        // The photo window: walk out from the middle of the opening until the painted moulding starts.
        const {data, info} = await sharp(output).ensureAlpha().raw().toBuffer({resolveWithObject: true});
        const alpha = (x, y) => data[(y * info.width + x) * 4 + 3], cx = Math.round(info.width / 2), cy = Math.round(info.height * .55);
        let left = cx, right = cx, top = cy, bottom = cy;
        while (left > 0 && alpha(left, cy) < 40) left--;
        while (right < info.width - 1 && alpha(right, cy) < 40) right++;
        while (top > 0 && alpha(cx, top) < 40) top--;
        while (bottom < info.height - 1 && alpha(cx, bottom) < 40) bottom++;
        const pct = (value, total) => `${(value / total * 100).toFixed(1)}%`;
        console.log('  window inset', pct(top, info.height), pct(info.width - 1 - right, info.width), pct(info.height - 1 - bottom, info.height), pct(left, info.width));
    }
}
manifest.assets = Object.fromEntries(Object.entries(manifest.assets).sort(([a], [b]) => a.localeCompare(b)));
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
