import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source = readFileSync(new URL('../public/assets/customer-dashboard-editor.js', import.meta.url), 'utf8');

function mount({hash = '', errors = false, ids = ['couple', 'gallery', 'share']} = {}) {
    const location = {href:'http://localhost/dashboard?page=2' + hash, pathname:'/dashboard', search:'?page=2', hash};
    class Element {
        constructor() {this.events = {}; this.attributes = {}; this.dataset = {}; this.hidden = false;}
        addEventListener(name, fn) {(this.events[name] ??= []).push(fn);}
        dispatchEvent(event) {for (const fn of this.events[event.type] || []) fn(event);}
        setAttribute(key, value) {this.attributes[key] = value;}
        getAttribute(key) {return this.attributes[key] ?? null;}
        hasAttribute(key) {return Object.hasOwn(this.attributes, key);}
        removeAttribute(key) {delete this.attributes[key];}
        focus() {this.focused = true;}
        scrollIntoView() {}
    }
    const forms = [new Element(), new Element(), new Element()];
    for (const form of forms) {
        form.fields = [];
        form.querySelector = selector => form.fields.find(field => selector.includes(`"${field.name}"`));
        form.append = field => form.fields.push(field);
    }
    const links = ids.map(id => {const link = new Element();link.href = `http://localhost/invitations/1/edit#${id}`;return link;});
    const frame = new Element(); frame.dataset.dashboardPreviewSrc = 'http://localhost/invitations/1/preview';
    const close = new Element();
    const home = new Element();
    const tabs = ['data', 'guests'].map(task => {const tab = new Element(); tab.dataset.task = task; return tab;});
    const dialog = new Element(); dialog.id = 'customer-editor-dialog'; dialog.open = false; dialog.showCalls = 0;
    dialog.querySelectorAll = selector => selector === '[data-task]' ? tabs : [home];
    dialog.showModal = () => {dialog.open = true;dialog.showCalls++;};
    dialog.close = () => {dialog.open = false;dialog.dispatchEvent({type:'close',target:dialog});};
    const text = {value:'Nadia'}; const file = {name:'portrait.jpg'};
    const editor = new Element(); editor.hidden = true; editor.dataset = {dashboardEditUrl:'http://localhost/invitations/1/edit', activeSection:ids.at(-1) === 'gallery' ? 'gallery' : 'couple', editorErrors:String(errors)};
    editor.classList = {contains: value => value === 'is-sectioned'};
    editor.querySelectorAll = selector => selector === '[data-invitation-section]' ? ids.map(id => ({id})) : forms;
    editor.querySelector = selector => selector === '[data-dashboard-preview-src]' ? frame : close;
    const events = {};
    const window = {location, history:{replaceState(_state, _title, value){location.lastHistory = value;location.hash = value.startsWith('#') ? value : '';}}, addEventListener(name, fn){events[name] = fn;}};
    editor.addEventListener('contoh:editor-select', event => {editor.dataset.activeSection = event.detail.id;editor.dataset.activeGroup = {gallery:'extra', share:'guests'}[event.detail.id] || 'data';window.history.replaceState(null, '', '#'+event.detail.id);editor.dispatchEvent({type:'contoh:editor-section-changed', detail:{id:event.detail.id}});});
    const document = {querySelector:selector => selector === '[data-dashboard-editor-dialog]' ? dialog : editor, createElement:() => new Element(), addEventListener(name, fn){events['document:'+name] = fn;}};
    runInNewContext(source, {document, window, URL, Set, CustomEvent:class {constructor(type, options){this.type = type;this.detail = options.detail;}}});
    return {tabs, home, editor, dialog, frame, forms, links, text, file, location,
        click(link, overrides = {}) {const event = {button:0, target:{closest:()=>link}, preventDefault(){this.defaultPrevented = true;}, ...overrides};events['document:click'](event);return event;},
        close(){close.dispatchEvent({type:'click'});},
        select(id){editor.dispatchEvent({type:'contoh:editor-section-changed', detail:{id}});},
    };
}

test('section links open a modal form and stay on the dashboard', () => {
    const app = mount();
    assert.equal(app.editor.hidden, true); assert.equal(app.frame.getAttribute('src'), null);
    const event = app.click(app.links[1]);
    assert.equal(event.defaultPrevented, true); assert.equal(app.editor.hidden, false);
    assert.equal(app.dialog.open, true);
    assert.equal(app.editor.dataset.activeSection, 'gallery'); assert.equal(app.frame.getAttribute('src'), app.frame.dataset.dashboardPreviewSrc);
    assert.equal(app.location.pathname, '/dashboard');
    for (const form of app.forms) {
        assert.equal(form.fields.find(field=>field.name==='_editor_return').value, 'dashboard');
        assert.equal(form.fields.find(field=>field.name==='_editor_section').value, 'gallery');
    }
});

test('returning to the dashboard preserves unsaved fields and files', () => {
    const app = mount(); const selectedFile = app.file;
    app.click(app.links[0]); app.close();
    assert.equal(app.editor.hidden, true);
    assert.equal(app.dialog.open, false);
    assert.equal(app.links[0].focused, true);
    assert.equal(app.location.lastHistory, '/dashboard?page=2');
    app.click(app.links[2]); app.dialog.scrollTop = 400; app.select('gallery');
    assert.equal(app.dialog.scrollTop, 0, 'a newly chosen section starts at its top');
    assert.equal(app.text.value, 'Nadia'); assert.equal(app.file, selectedFile);
    assert.equal(app.forms[0].fields.length, 2, 'Navigation metadata is updated rather than duplicated.');
    assert.equal(app.forms[0].fields.find(field=>field.name==='_editor_section').value, 'gallery');
});

test('native dialog close including Escape keeps the draft and restores the trigger focus', () => {
    const app = mount();
    app.click(app.links[0]); app.click(app.links[1]);
    assert.equal(app.dialog.showCalls, 1);
    app.dialog.close();
    assert.equal(app.editor.hidden, true);
    assert.equal(app.links[0].focused, true, 'focus returns to the link that opened the dialog, not one used inside it');
    assert.equal(app.text.value, 'Nadia');
    assert.equal(app.location.pathname, '/dashboard');
});

test('modified clicks, other invitations and external links retain normal browser behavior', () => {
    const app = mount();
    const external = {...app.links[0], href:'https://example.com/invitations/1/edit#couple', hasAttribute:()=>false};
    const another = {...app.links[0], href:'http://localhost/invitations/2/edit#couple', hasAttribute:()=>false};
    for (const [link, overrides] of [[app.links[0], {ctrlKey:true}], [external, {}], [another, {}]]) assert.notEqual(app.click(link, overrides).defaultPrevented, true);
    assert.equal(app.editor.hidden, true);
});

test('validation and supported dashboard hashes reopen the form while unrelated dashboard anchors stay closed', () => {
    assert.equal(mount({errors:true}).editor.hidden, false);
    const linked = mount({hash:'#share'}); assert.equal(linked.editor.hidden, false); assert.equal(linked.editor.dataset.activeSection, 'share');
    assert.equal(mount({hash:'#review'}).editor.hidden, true);
});

test('the couple link opens the greeting section in templates that combine both', () => {
    const app = mount({ids: ['greeting', 'gallery']});
    app.click({...app.links[0], href: 'http://localhost/invitations/1/edit#couple', hasAttribute: () => false, focus() {}});
    assert.equal(app.editor.dataset.activeSection, 'greeting', 'not the section that was open last time');
});

test('the bottom menu marks the open task and returns home with focus on the first opener', () => {
    const app = mount();
    app.click(app.links[1]);
    assert.deepEqual(app.tabs.map(tab => tab.getAttribute('aria-current')), ['page', null], 'extra sections belong to the filling task');
    app.click(app.links[2]);
    assert.deepEqual(app.tabs.map(tab => tab.getAttribute('aria-current')), [null, 'page']);
    app.home.dispatchEvent({type: 'click'});
    assert.equal(app.dialog.open, false);
    assert.equal(app.links[1].focused, true);
    assert.notEqual(app.links[2].focused, true);
});
