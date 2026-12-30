import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';

const theme = new URL('../resources/invitations/themes/elegant/twilight-castle/', import.meta.url);
const digest = path => crypto.createHash('sha256').update(fs.readFileSync(new URL(path, theme))).digest('hex').toUpperCase();

test('Twilight migration preserves the original public assets and CDN resolver byte for byte', () => {
    assert.deepEqual(fs.readdirSync(new URL('public/', theme)), ['icon.png']);
    assert.equal(digest('public/icon.png'), 'E8CD58EB54F10F04B64AE6E56959329DDF08DE61BD3E519A629B0EAFBAA8F59F');
    assert.equal(digest('src/lib/assets.ts'), '2D05C2A8FD466DC468431E019D559EE0A330E3492857640A6719CE28081978E7');
});
