import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const source = await readFile(new URL('../public/assets/invitation-editor.js', import.meta.url), 'utf8');
const mb = 1048576;

const saved = {ok:true, status:200, json:async () => ({saved:true})};

function uploadForm(fields, limits = {}, respond = () => saved) {
    const events = new Map();
    const feedback = { hidden:true, textContent:'', focus() { this.focused = true; } };
    const fieldError = {hidden:true, textContent:''};
    const timers = [];
    const status = {textContent:''};
    const button = {disabled:false};
    const requests = [];
    const waits = [];
    let finalSaves = 0;
    const elements = fields.filter(([, value]) => typeof value !== 'string').map(([name, file]) => ({
        type:'file', name, files:[file], dispatchEvent() {}, set value(value) { if (value === '') this.files = []; },
    }));
    const form = {
        elements,
        getAttribute:() => '/invitations/1',
        requestSubmit() { finalSaves++; },
        dataset:{postMaxBytes:String(8 * mb), uploadMaxBytes:String(25 * mb), uploadMaxFiles:'24', ...limits},
        querySelector:selector => ({'[data-upload-feedback]':feedback, '[data-editor-save-status]':status, '[type="submit"]:not([form])':button})[selector] ?? fieldError,
        querySelectorAll:() => [fieldError],
        addEventListener:(name, callback) => events.set(name, callback),
    };
    runInNewContext(source, {
        document:{querySelectorAll:() => [], querySelector:selector => selector === '[data-invitation-form]' ? form : null},
        setTimeout:(callback, delay) => { if (delay === 5000) { timers.push({callback, delay}); } else { waits.push(delay); callback(); } return timers.length; }, clearTimeout() {},
        FormData:class { constructor(source) { this.entries = source ? [...fields] : []; } append(...entry) { this.entries.push(entry); } *[Symbol.iterator]() { yield* this.entries; } },
        Event:class {}, TextEncoder,
        window:{fetch:async (url, options) => { requests.push(options.body.entries); return respond(requests.length); }},
    });
    return { feedback, status, button, requests, waits, elements, finalSaves:() => finalSaves, settle:() => new Promise(resolve => { setImmediate(resolve); }), fields, fieldError, timers, submit() {
        const event = {defaultPrevented:false, preventDefault() {this.defaultPrevented = true;}};
        events.get('submit')?.(event); return event;
    } };
}

test('a file larger than the whole request limit is blocked without clearing selected files or text', () => {
    const fields = [['title', 'Kisah kami'], ['photos[]', {name:'foto.jpg', size:20 * mb}], ['music', {name:'lagu.mp3', size:4 * mb}]];
    const form = uploadForm(fields);
    assert.equal(form.submit().defaultPrevented, true);
    assert.match(form.feedback.textContent, /total.*8 MB/i);
    assert.equal(form.feedback.hidden, false);
    assert.equal(form.feedback.focused, true);
    assert.equal(form.fields, fields);
    assert.equal(fields[0][1], 'Kisah kami');
});

test('per-file and PHP file-count limits are checked before saving', () => {
    const tooBig = uploadForm([['photos[]', {name:'large.jpg', size:21 * mb}]], {postMaxBytes:String(512 * mb)});
    assert.equal(tooBig.submit().defaultPrevented, true);
    assert.match(tooBig.feedback.textContent, /large.jpg.*20 MB/);
    const phpLimit = uploadForm([['photos[]', {name:'foto.jpg', size:3 * mb}]], {uploadMaxBytes:String(2 * mb)});
    assert.equal(phpLimit.submit().defaultPrevented, true);
    assert.match(phpLimit.feedback.textContent, /2 MB/);
});

const names = request => request.filter(([, value]) => typeof value !== 'string').map(([, file]) => file.name);
const gallery = (length, size = 1000) => Array.from({length}, (_, index) => ['photos[]', {name:`${index + 1}.jpg`, size}]);

test('any number of photos is uploaded in order, twenty at a time, and ends with one normal save', async () => {
    const form = uploadForm([['title', 'Kisah kami'], ...gallery(45), ['music', {name:'lagu.mp3', size:1000}]]);
    assert.equal(form.submit().defaultPrevented, true);
    assert.equal(form.button.disabled, true);
    assert.equal(form.submit().defaultPrevented, true, 'a second click must not start another upload');
    await form.settle();
    assert.deepEqual(form.requests.map(request => names(request).length), [20, 20, 6]);
    assert.deepEqual(form.requests.flatMap(names), [...gallery(45).map(([, file]) => file.name), 'lagu.mp3']);
    assert.ok(form.requests.every(request => request.some(([name, value]) => name === 'title' && value === 'Kisah kami')));
    assert.equal(form.finalSaves(), 1);
    assert.equal(form.button.disabled, false);
    assert.equal(form.feedback.hidden, true);
});

test('batches also respect the server size and file-count limits', async () => {
    const bySize = uploadForm(gallery(9, 2 * mb), {uploadMaxBytes:String(2 * mb)});
    bySize.submit(); await bySize.settle();
    assert.deepEqual(bySize.requests.map(request => names(request).length), [3, 3, 3]);
    const byCount = uploadForm(gallery(12), {uploadMaxFiles:'5'});
    byCount.submit(); await byCount.settle();
    assert.deepEqual(byCount.requests.map(request => names(request).length), [5, 5, 2]);
});

test('a busy server is retried after the time it asks for without losing or repeating saved photos', async () => {
    const form = uploadForm(gallery(30), {}, count => count === 2 ? {ok:false, status:429, headers:{get:() => '7'}} : saved);
    form.submit(); await form.settle();
    assert.deepEqual(form.waits, [7000]);
    assert.deepEqual(form.requests.map(request => names(request).length), [20, 10, 10]);
    assert.equal(form.finalSaves(), 1);
});

test('a failed batch keeps the remaining photos and says how many are already saved', async () => {
    const form = uploadForm(gallery(30), {}, count => count === 1 ? saved : {ok:false, status:422, json:async () => ({errors:{photos:['Kuota habis.']}})});
    form.submit(); await form.settle();
    assert.match(form.feedback.textContent, /Kuota habis\. 20 file sudah tersimpan/);
    assert.equal(form.elements.filter(input => input.files.length).length, 10);
    assert.equal(form.finalSaves(), 0);
    assert.equal(form.button.disabled, false);
});

test('twenty photos, music and a YouTube link within server limits can be saved together', () => {
    const fields = Array.from({length:20}, () => ['photos[]', {name:'foto.jpg', size:5 * mb}]);
    fields.push(['music', {name:'musik.mp3', size:10 * mb}], ['video_url', 'https://youtu.be/M7lc1UVf-VE']);
    const form = uploadForm(fields, {postMaxBytes:String(512 * mb)});
    assert.equal(form.submit().defaultPrevented, false);
    assert.equal(form.feedback.hidden, true);
});

test('two partner portraits are separate from the twenty gallery photos and obey the twenty MB limit', () => {
    const fields = Array.from({length:20}, () => ['photos[]', {name:'foto.jpg', size:5 * mb}]);
    fields.push(['bride_photo', {name:'bride.jpg', size:20 * mb}], ['groom_photo', {name:'groom.jpg', size:20 * mb}], ['music', {name:'music.mp3', size:10 * mb}], ['video', {name:'video.mp4', size:20 * mb}]);
    assert.equal(uploadForm(fields, {postMaxBytes:String(512 * mb)}).submit().defaultPrevented, false);
    fields[20][1].size = 21 * mb;
    const oversized = uploadForm(fields, {postMaxBytes:String(512 * mb)});
    assert.equal(oversized.submit().defaultPrevented, true);
    assert.match(oversized.feedback.textContent, /bride.jpg.*20 MB/);
});

test('correcting the selection clears the upload error and allows another save', () => {
    const fields = [['photos[]', {name:'foto.jpg', size:21 * mb}]];
    const form = uploadForm(fields);
    assert.equal(form.submit().defaultPrevented, true);
    fields[0][1].size = mb;
    assert.equal(form.submit().defaultPrevented, false);
    assert.equal(form.feedback.hidden, true);
});

test('upload notifications expire at five seconds while the error beside the file stays visible', () => {
    const form = uploadForm([['bride_photo', {name:'bride.png', size:21 * mb}]]);
    assert.equal(form.submit().defaultPrevented, true);
    assert.equal(form.feedback.hidden, false);
    assert.equal(form.fieldError.hidden, false);
    assert.equal(form.timers[0].delay, 5000);
    form.timers[0].callback();
    assert.equal(form.feedback.hidden, true);
    assert.equal(form.fieldError.hidden, false);
    assert.match(form.fieldError.textContent, /bride.png.*20 MB/);
});
