@props(['id', 'title', 'description' => '', 'fields' => [], 'expanded' => false, 'group' => 'content', 'visibility' => []])
@aware(['invitation' => null])
@php
    $photoFields = array_filter(\App\Services\InvitationTemplateContent::PHOTO_FIELDS, fn ($field) => str_starts_with($field, $id.'_'));
    $visibilityFields = array_map(fn ($control) => 'section_visibility.'.$control['id'], $visibility);
    $hasError = collect(array_merge($fields, $photoFields, $visibilityFields))->contains(fn ($field) => $errors->has($field) || $errors->has($field.'.*')) || ($id === 'cover' && $errors->has('section_visibility'));
    $subject = $invitation ?? request()->route('invitation');
    $textFields = $subject instanceof \App\Models\Invitation ? app(\App\Services\InvitationTextOverrides::class)->fields($subject->theme) : [];
    $textScope = $subject instanceof \App\Models\Invitation ? ($subject->theme->template_package['theme_id'] ?? '') : '';
    $textFields = array_filter($textFields, fn ($field) => $field['section'] === $id && (!isset($field['locale']) || $field['locale'] === ($subject->details['language'] ?? 'id')));
    $hasError = $hasError || collect(array_keys($textFields))->contains(fn ($key) => $errors->has('template_text.'.$textScope.'.'.$key));
    $sectionEnabled = !$visibility || collect($visibility)->contains(fn ($control) => $control['enabled']);
    // One drawing per section, so the lists can be recognised without reading.
    $icons = [
        'couple' => 'M12 20s-7-4.500-7-10a4 4 0 0 1 7-2.500A4 4 0 0 1 19 10c0 5.500-7 10-7 10z',
        'cover' => 'M4 6h16v13H4zM4 7l8 6 8-6',
        'hero' => 'M5 4h14v16H5zM8 7h8v8H8z',
        'event' => 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
        'gallery' => 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01',
        'video' => 'M4 6h11v12H4zM15 11l5-3v8l-5-3',
        'story' => 'M12 6c-2-1.500-5-2-8-2v14c3 0 6 .5 8 2 2-1.500 5-2 8-2V4c-3 0-6 .5-8 2zM12 6v14',
        'dresscode' => 'M9 4 4 7l2 4 2-1v10h8V10l2 1 2-4-5-3a3 3 0 0 1-6 0z',
        'rundown' => 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 7v5l3 2',
        'inviting' => 'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7M3 20c0-3.500 2.500-6 6-6s6 2.500 6 6M16 4.500a3.500 3.500 0 0 1 0 6M18 14.500c2 .8 3 2.800 3 5.500',
        'gift' => 'M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-5 0-5-4-2.500-4S12 7 12 7s0-4 2.500-4S17 7 12 7',
        'closing' => 'M6 4v17M6 5h12l-3 4 3 4H6',
        'template' => 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
        'style' => 'M12 3s6 6.500 6 11a6 6 0 0 1-12 0c0-4.500 6-11 6-11z',
        'sound' => 'M9 18V6l10-2v12M9 18a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0M19 16a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0',
        'copy' => 'M5 7V5h14v2M12 5v14M9 19h6',
        'responses' => 'M4 5h16v11H10l-4 4v-4H4z',
        'rsvp' => 'M4 4h16v16H4zM8 12l3 3 5-6',
        'guest-info' => 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 11v5M12 8h.01',
        'publication' => 'M4 12 20 4l-5 16-3.500-6.500zM11.500 13.500 20 4',
    ];
    $icon = $icons[match ($id) { 'greeting' => str_starts_with($title, 'Mempelai') ? 'couple' : 'responses', 'extras' => 'rundown', 'share' => 'inviting', default => $id }];
@endphp
<details id="{{ $id }}" class="invitation-editor-section" name="invitation-editor" aria-labelledby="editor-heading-{{ $id }}" data-invitation-section data-section-title="{{ $title }}" data-section-group="{{ $group }}" data-section-errors="{{ $hasError ? 'true' : 'false' }}" @if($expanded || $hasError) open @endif>
    <summary><div><h2 id="editor-heading-{{ $id }}">{{ $title }}</h2>@if($hasError)<p class="editor-section-error">Periksa isian bagian ini.</p>@elseif($description)<p>{{ $description }}</p>@endif</div><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg><svg class="editor-section-icon" data-section-icon viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="{{ $icon }}"/></svg></summary>
    <div class="invitation-section-body form-stack">
        @if($visibility)
            <p class="editor-section-off-note form-help" data-section-disabled-note @if($sectionEnabled) hidden @endif>@if($hasError)Aktifkan bagian ini untuk memperbaiki isian yang belum sesuai.@else Bagian ini tidak tampil di undangan. Isinya tetap tersimpan; aktifkan lagi untuk mengubahnya.@endif</p>
        @endif
        <fieldset class="editor-section-content" id="editor-fields-{{ $id }}" aria-label="{{ $title }}" data-section-fields @if(!$sectionEnabled) hidden inert @endif>
            {{ $slot }}
            @if($textFields)
                <details class="editor-more" @if($hasError || $id === 'copy') open @endif><summary><span><strong>{{ $id === 'copy' ? 'Tombol & keterangan' : 'Ubah teks kecil' }}</strong><small>{{ count($textFields) }} teks{{ $id === 'copy' ? '' : ', boleh dilewati' }}</small></span></summary><div class="editor-more-fields"><p id="editor-copy-help-{{ $id }}" class="form-help">Kosongkan untuk memakai teks template.</p><div class="editor-copy-fields">
                @foreach($textFields as $textId => $textField)
                    <x-invitation-editor-field :name="'template_text['.$textScope.']['.$textId.']'" :label="\Illuminate\Support\Str::limit($textField['original'], 70)" :value="$subject->details['template_text'][$textScope][$textId] ?? ''" :placeholder="$textField['original']" :default-text="$textField['original']" :hint-id="'editor-copy-help-'.$id" :type="mb_strlen($textField['original']) > 100 ? 'textarea' : 'text'" :max="1500" />
                @endforeach
                </div></div></details>
            @endif
        </fieldset>
        @if($visibility)
            <fieldset class="editor-section-visibility" data-section-visibility-controls><legend @class(['sr-only' => count($visibility) === 1])>Tampilkan di undangan</legend>
                @foreach($visibility as $control)
                    <input type="hidden" name="section_visibility[{{ $control['id'] }}]" value="0">
                    <label class="editor-section-switch" for="section-visibility-{{ $control['id'] }}">
                        <span>{{ count($visibility) === 1 ? 'Tampilkan di undangan' : $control['label'] }}</span>
                        <input id="section-visibility-{{ $control['id'] }}" type="checkbox" role="switch" name="section_visibility[{{ $control['id'] }}]" value="1" @checked($control['enabled']) aria-label="Tampilkan {{ $control['label'] }}" aria-controls="editor-fields-{{ $id }}" aria-describedby="editor-visibility-help-{{ $id }}" data-section-toggle="{{ $control['id'] }}">
                        <span class="editor-section-switch-track" aria-hidden="true"><i></i></span><span class="editor-section-switch-state" aria-hidden="true"><span class="is-on">Aktif</span><span class="is-off">Nonaktif</span></span>
                    </label>
                    @error('section_visibility.'.$control['id'])<p class="field-error" role="alert">{{ $message }}</p>@enderror
                @endforeach
                <p id="editor-visibility-help-{{ $id }}" class="sr-only">Simpan perubahan untuk menerapkan pilihan. Menonaktifkan bagian tidak menghapus isi dan foto yang sudah tersimpan.</p>
                @if($id === 'cover')@error('section_visibility')<p class="field-error" role="alert">{{ $message }}</p>@enderror @endif
            </fieldset>
        @endif
    </div>
</details>
