import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

test('foto besar diperkecil sebelum diunggah dan foto kecil dibiarkan', async ({ page }) => {
    await page.setContent('<div data-photo-crop-field><input type="file" data-photo-crop-ratio="1:1"><button data-photo-crop-trigger hidden></button></div>'
        + '<dialog data-photo-crop-dialog><div data-crop-stage></div><canvas data-crop-preview></canvas><fieldset data-crop-controls></fieldset>'
        + '<select data-crop-ratio></select><input data-crop-zoom><input data-crop-x><input data-crop-y><p data-crop-feedback></p>'
        + '<button data-crop-apply></button><button data-crop-cancel></button></dialog>');
    await page.addScriptTag({ content: readFileSync(new URL('../public/assets/photo-crop.js', import.meta.url), 'utf8') });
    const upload = async side => page.evaluate(async side => {
        const canvas = document.createElement('canvas');
        canvas.width = side;
        canvas.height = side / 2;
        const context = canvas.getContext('2d');
        const noise = context.createImageData(canvas.width, canvas.height);
        for (let index = 0; index < noise.data.length; index++) noise.data[index] = index % 4 === 3 ? 255 : Math.random() * 255;
        context.putImageData(noise, 0, 0);
        const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.95));
        const transfer = new DataTransfer();
        transfer.items.add(new File([blob], 'kamera.jpg', { type: 'image/jpeg' }));
        const input = document.querySelector('input[type=file]');
        input.files = transfer.files;
        const settled = new Promise(resolve => input.addEventListener('change', resolve, { once: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
        await settled;
        const image = await createImageBitmap(input.files[0]);
        return { before: blob.size, after: input.files[0].size, width: image.width, height: image.height, name: input.files[0].name };
    }, side);

    const large = await upload(4000);
    expect(large).toMatchObject({ width: 2000, height: 1000, name: 'kamera.jpg' });
    expect(large.after).toBeLessThan(large.before);
    const small = await upload(400);
    expect(small).toMatchObject({ width: 400, height: 200, after: small.before });
});
