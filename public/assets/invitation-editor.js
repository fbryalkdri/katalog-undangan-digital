const liveInvitationPreview = document.querySelector('[data-live-invitation-preview]');
const liveInvitationForm = document.querySelector('[data-invitation-form]');
const portraitPhotoSupported = file => ['image/jpeg', 'image/png', 'image/webp'].includes(file.type)
    || (!file.type && /\.(?:jpe?g|png|webp)$/i.test(file.name));

document.querySelectorAll('[data-theme-color-editor]').forEach(editor => {
    const toggle = editor.querySelector('[data-theme-colors-toggle]');
    const options = editor.querySelector('[data-theme-color-options]');
    const colors = [...editor.querySelectorAll('[data-theme-color]')];
    const sync = () => {
        options.disabled = !toggle.checked;
        for (const input of colors) input.parentElement.querySelector('[data-theme-color-value]').value = input.value.toUpperCase();
    };
    toggle.addEventListener('change', sync);
    for (const input of colors) input.addEventListener('input', sync);
    for (const preset of editor.querySelectorAll('[data-theme-color-preset]')) preset.addEventListener('change', () => {
        if (!preset.checked) return;
        try {
            const palette = JSON.parse(preset.dataset.themeColorPreset);
            for (const input of colors) if (/^#[a-f0-9]{6}$/i.test(palette[input.dataset.themeColor] ?? '')) input.value = palette[input.dataset.themeColor];
            if (preset.value === 'original') toggle.checked = false;
            sync();
        } catch { /* Current colors remain editable if a preset cannot be read. */ }
    });
    sync();
});

document.querySelectorAll('[data-portrait-upload]').forEach(control => {
    const input = control.querySelector('[data-portrait-file]');
    let preview = control.querySelector('[data-portrait-preview]');
    const placeholder = control.querySelector('[data-portrait-placeholder]');
    const filename = control.querySelector('[data-portrait-filename]');
    const savedSource = preview?.getAttribute('src');
    let objectUrl;
    const release = () => { if (objectUrl) { URL.revokeObjectURL(objectUrl); objectUrl = undefined; } };
    input.addEventListener('change', () => {
        release();
        const file = input.files?.[0];
        filename.textContent = file?.name ?? '';
        if (file && portraitPhotoSupported(file)) {
            objectUrl = URL.createObjectURL(file);
            if (!preview) {
                preview = document.createElement('img');
                preview.dataset.portraitPreview = '';
                preview.alt = placeholder.dataset.previewAlt;
                preview.width = 104;
                preview.height = 136;
                preview.src = objectUrl;
                placeholder.before(preview);
            } else {
                preview.src = objectUrl;
            }
            placeholder.hidden = true;
        } else {
            if (savedSource) { preview.src = savedSource; } else { preview?.remove(); preview = null; }
            placeholder.hidden = Boolean(savedSource);
        }
    });
    window.addEventListener('pagehide', release);
});

const editorFont = document.querySelector('[data-editor-font]');
const fontSpecimen = document.querySelector('[data-font-specimen]');
if (editorFont && fontSpecimen) {
    const showFont = () => { fontSpecimen.style.fontFamily = editorFont.selectedOptions[0]?.dataset.fontFamily || 'var(--serif)'; };
    editorFont.addEventListener('change', showFont);
    showFont();
}

if (liveInvitationForm?.dataset.uploadMaxBytes) {
    const uploadFeedback = liveInvitationForm.querySelector('[data-upload-feedback]');
    const mb = 1048576;
    const sizeLabel = bytes => `${Math.round(bytes / mb * 100) / 100} MB`;
    const photosPerRequest = 20;
    const maxFiles = Number(liveInvitationForm.dataset.uploadMaxFiles) || Infinity;
    const postMax = Number(liveInvitationForm.dataset.postMaxBytes) || Infinity;
    let uploadTimer;
    const showUploadError = (message, field) => {
        uploadFeedback.textContent = message;
        uploadFeedback.hidden = false;
        const fieldError = liveInvitationForm.querySelector(`[data-upload-field-error="${field}"]`);
        if (fieldError) { fieldError.textContent = message; fieldError.hidden = false; }
        uploadFeedback.focus();
        uploadTimer = setTimeout(() => { uploadFeedback.hidden = true; }, 5000);
    };
    const selectedFiles = () => [...liveInvitationForm.elements]
        .filter(input => input.type === 'file' && input.name && !input.disabled && input.files.length);
    const textEntries = () => [...new FormData(liveInvitationForm)].filter(([, value]) => typeof value === 'string');
    const textBytes = () => textEntries().reduce((total, [, value]) => total + new TextEncoder().encode(value).length + 1024, 65536);
    const fits = (inputs, reserved) => inputs.length <= maxFiles
        && inputs.filter(input => input.name === 'photos[]').length <= photosPerRequest
        && inputs.reduce((total, input) => total + input.files[0].size + 1024, reserved) <= postMax;
    const nextBatch = (inputs, reserved) => {
        const batch = [];
        for (const input of inputs) {
            if (!fits([...batch, input], reserved)) { break; }
            batch.push(input);
        }
        return batch;
    };
    const sendBatch = async batch => {
        const body = new FormData();
        for (const [name, value] of textEntries()) { body.append(name, value); }
        for (const input of batch) { body.append(input.name, input.files[0]); }
        const response = await window.fetch(liveInvitationForm.getAttribute('action'), {
            method:'POST', body, credentials:'same-origin', headers:{Accept:'application/json', 'X-Requested-With':'XMLHttpRequest'},
        });
        if (response.status === 429) { return Number(response.headers.get('Retry-After')) || 60; }
        if (response.ok && (await response.json()).saved === true) { return 0; }
        const problem = response.status === 422 ? Object.values((await response.json()).errors ?? {})[0]?.[0]
            : [401, 419].includes(response.status) ? 'Sesi Anda berakhir. Muat ulang halaman, lalu masuk kembali.' : '';
        throw new Error(problem || 'Unggahan terputus. Periksa koneksi Anda.');
    };
    const saveInBatches = async () => {
        const button = liveInvitationForm.querySelector('[type="submit"]:not([form])');
        const status = liveInvitationForm.querySelector('[data-editor-save-status]');
        const total = selectedFiles().length;
        let done = 0;
        let field = '';
        liveInvitationForm.dataset.uploading = 'true';
        button.disabled = true;
        try {
            for (let inputs = selectedFiles(); inputs.length; inputs = selectedFiles()) {
                const batch = nextBatch(inputs, textBytes());
                field = inputs[0].name;
                if (!batch.length) { throw new Error('Ada file yang terlalu besar untuk dikirim.'); }
                status.textContent = `Mengunggah ${done + 1}–${done + batch.length} dari ${Math.max(total, done + inputs.length)} file. Jangan tutup halaman ini.`;
                const wait = await sendBatch(batch);
                if (wait) {
                    status.textContent = `${done} file tersimpan. Unggahan berlanjut otomatis dalam ${wait} detik.`;
                    await new Promise(resolve => { setTimeout(resolve, wait * 1000); });
                    continue;
                }
                done += batch.length;
                for (const input of batch) { input.value = ''; input.dispatchEvent(new Event('change', {bubbles:true})); }
            }
            delete liveInvitationForm.dataset.uploading;
            button.disabled = false;
            liveInvitationForm.requestSubmit();
        } catch (error) {
            delete liveInvitationForm.dataset.uploading;
            button.disabled = false;
            status.textContent = 'Perubahan belum disimpan';
            showUploadError(`${error instanceof TypeError ? 'Unggahan terputus. Periksa koneksi Anda.' : error.message}${done ? ` ${done} file sudah tersimpan.` : ''} Sisanya masih ada di formulir; tekan Simpan perubahan untuk melanjutkan.`, field);
        }
    };
    liveInvitationForm.addEventListener('submit', event => {
        if (event.defaultPrevented) { return; }
        if (liveInvitationForm.dataset.uploading) { event.preventDefault(); return; }
        clearTimeout(uploadTimer);
        uploadFeedback.hidden = true;
        liveInvitationForm.querySelectorAll('[data-upload-field-error]').forEach(fieldError => { fieldError.hidden = true; fieldError.textContent = ''; });
        const inputs = selectedFiles();
        const reserved = textBytes();
        for (const input of inputs) {
            const file = input.files[0];
            const fieldMax = input.name === 'music' ? 10 * mb : Number(liveInvitationForm.dataset.photoMaxBytes) || 20 * mb;
            const maxBytes = Math.min(fieldMax, Number(liveInvitationForm.dataset.uploadMaxBytes));
            const error = file.size > maxBytes ? `${file.name} melebihi batas ${sizeLabel(maxBytes)} per file. Pilih file yang lebih kecil.`
                : !fits([input], reserved) ? `${file.name} melebihi batas total unggahan ${sizeLabel(postMax)}. Pilih file yang lebih kecil.` : '';
            if (error) { event.preventDefault(); showUploadError(error, input.name); return; }
        }
        if (!fits(inputs, reserved)) { event.preventDefault(); saveInBatches(); }
    }, true);
}

if (liveInvitationPreview && liveInvitationForm && typeof window.fetch === 'function' && window.AbortController) {
    const frame = liveInvitationPreview.querySelector('iframe');
    const feedback = liveInvitationPreview.querySelector('[data-preview-status]');
    const guest = liveInvitationPreview.querySelector('[data-preview-guest]');
    let timer;
    let controller;
    let revision = 0;
    let previewScrollTop = 0;

    const refreshPreview = async requestedRevision => {
        controller = new window.AbortController();
        const payload = new URLSearchParams();
        for (const [name, value] of new FormData(liveInvitationForm)) {
            if (name !== '_method' && typeof value === 'string') {
                payload.append(name, value);
            }
        }
        const url = new URL(liveInvitationPreview.dataset.previewUrl, window.location.href);
        if (guest.value.trim()) { url.searchParams.set('to', guest.value.trim()); }
        frame.setAttribute('aria-busy', 'true');
        feedback.textContent = 'Memperbarui pratinjau…';
        try {
            const response = await window.fetch(url.href, {
                method:'POST', body:payload, credentials:'same-origin', signal:controller.signal,
                headers:{Accept:'application/json', 'X-Requested-With':'XMLHttpRequest'},
            });
            if (requestedRevision !== revision) { return; }
            if (!response.ok || response.redirected || !response.headers.get('Content-Type')?.includes('text/html')) {
                feedback.textContent = response.status === 422
                    ? 'Periksa isian Anda untuk memperbarui pratinjau. Pratinjau terakhir tetap ditampilkan.'
                    : 'Pratinjau belum dapat diperbarui. Perubahan Anda tetap ada di formulir.';
                return;
            }
            const html = await response.text();
            if (requestedRevision !== revision) { return; }
            try {
                const existing = frame.contentDocument?.getElementById('contoh-renderer-config');
                if (existing && html.includes('id="contoh-renderer-config"')) {
                    const nextDocument = new DOMParser().parseFromString(html, 'text/html');
                    const current = JSON.parse(existing.textContent);
                    const next = JSON.parse(nextDocument.getElementById('contoh-renderer-config').textContent);
                    if (current.mode === 'private' && next.origin === current.origin && next.config.templateId === current.config.templateId
                        && new URL(next.url).searchParams.get('to') === new URL(current.url).searchParams.get('to')) {
                        frame.contentWindow.postMessage({ type: 'CONTOH_EDITOR_UPDATE', channel: current.channel, settings: next }, window.location.origin);
                        feedback.textContent = 'Pratinjau teks diperbarui. Perubahan belum disimpan.';
                        return;
                    }
                }
            } catch { /* A navigation or a different renderer needs a fresh preview document. */ }
            try { previewScrollTop = frame.contentWindow.scrollY; } catch { previewScrollTop = 0; }
            frame.srcdoc = html;
            feedback.textContent = 'Pratinjau teks diperbarui. Perubahan belum disimpan.';
        } catch (error) {
            if (requestedRevision === revision && error.name !== 'AbortError') {
                feedback.textContent = 'Pratinjau belum dapat diperbarui. Perubahan Anda tetap ada di formulir.';
            }
        } finally {
            if (requestedRevision === revision) { frame.setAttribute('aria-busy', 'false'); }
        }
    };
    const schedulePreview = () => {
        revision++;
        clearTimeout(timer);
        controller?.abort();
        const requestedRevision = revision;
        timer = setTimeout(() => refreshPreview(requestedRevision), 500);
    };
    frame.addEventListener('load', () => {
        try { frame.contentWindow.scrollTo(0, previewScrollTop); } catch { /* A separately opened link can leave this origin. */ }
    });
    liveInvitationForm.addEventListener('input', schedulePreview);
    liveInvitationForm.addEventListener('change', schedulePreview);
    guest.addEventListener('input', schedulePreview);
    liveInvitationForm.addEventListener('submit', () => {
        revision++;
        clearTimeout(timer);
        controller?.abort();
        frame.setAttribute('aria-busy', 'false');
    });
    if (document.querySelector('[data-invitation-editor]')?.dataset.editorUnsaved === 'true') { schedulePreview(); }
}
