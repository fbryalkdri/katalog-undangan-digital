import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const source = await readFile(new URL('../public/assets/preview-return.js', import.meta.url), 'utf8');
const href = 'https://contoh.test/katalog?kategori=Floral#theme-senandung';

function openPreview({opener = null, closes = true} = {}) {
    const log = [];
    let click, later;
    const link = {href, addEventListener: (_, handler) => { click = handler; }};
    const window = {
        opener, closed:false,
        close: () => { log.push('close'); window.closed = closes; },
        setTimeout: callback => { later = callback; },
        location: {assign: url => log.push(url)},
    };
    runInNewContext(source, {window, URL, document:{querySelectorAll: () => [link]}});
    return {log, click: (options = {}) => { let prevented = false; click({button:0, preventDefault: () => { prevented = true; }, ...options}); later?.(); return prevented; }};
}
const catalogTab = (log, pathname = '/katalog') => ({closed:false, location:{pathname}, focus: () => log.push('focus')});

test('the back link returns to the open catalog tab and closes the preview', () => {
    const seen = [], preview = openPreview({opener:catalogTab(seen)});
    assert.equal(preview.click(), true);
    assert.deepEqual(seen, ['focus']);
    assert.deepEqual(preview.log, ['close']);
});

test('without a usable catalog tab the link keeps its normal behaviour', () => {
    const foreign = {closed:false, get location() { throw new Error('cross-origin'); }, focus: () => {}};
    for (const opener of [null, {...catalogTab([]), closed:true}, catalogTab([], '/beranda'), foreign]) {
        const preview = openPreview({opener});
        assert.equal(preview.click(), false);
        assert.deepEqual(preview.log, []);
    }
    const preview = openPreview({opener:catalogTab([])});
    assert.equal(preview.click({ctrlKey:true}), false);
});

test('a browser that refuses to close the tab still reaches the catalog', () => {
    const preview = openPreview({opener:catalogTab([]), closes:false});
    preview.click();
    assert.deepEqual(preview.log, ['close', href]);
});
