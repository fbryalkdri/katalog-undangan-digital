@props(['invitation', 'themes', 'tracks', 'responses', 'uploadMaxBytes', 'postMaxBytes', 'uploadMaxFiles', 'inline' => false])
@pushOnce('metadata', 'editor-section-options')<script src="{{ asset('assets/editor-section-options.js') }}?v={{ filemtime(public_path('assets/editor-section-options.js')) }}" defer></script>@endPushOnce
@push('metadata')<link rel="stylesheet" href="{{ asset('assets/invitation.css') }}"><link rel="stylesheet" href="{{ asset('assets/editor-workspace.css') }}?v={{ filemtime(public_path('assets/editor-workspace.css')) }}"><script src="{{ asset('assets/invitation-editor.js') }}?v={{ filemtime(public_path('assets/invitation-editor.js')) }}" defer></script><script src="{{ asset('assets/editor-sections.js') }}?v={{ filemtime(public_path('assets/editor-sections.js')) }}" defer></script><script src="{{ asset('assets/editor-agenda.js') }}" defer></script><script src="{{ asset('assets/editor-gallery.js') }}?v={{ filemtime(public_path('assets/editor-gallery.js')) }}" defer></script>@endpush
    @push('metadata')<link rel="stylesheet" href="{{ asset('assets/editor-template-picker.css') }}?v={{ app(\App\Services\InvitationAssetVersion::class)->file(public_path('assets/editor-template-picker.css')) }}"><script defer src="{{ asset('assets/editor-template-picker.js') }}?v={{ app(\App\Services\InvitationAssetVersion::class)->file(public_path('assets/editor-template-picker.js')) }}"></script>@endpush
    @php
        $limits = $invitation->order->plan_snapshot['limits'];
        $readiness = app(\App\Services\InvitationReadiness::class)->forDetails($invitation->details ?? []);
        $media = collect($invitation->media ?? []);
        $photos = $media->filter(fn ($file) => $file['kind'] === 'photo');
        $photoLimit = $limits['photos'] ?? null;
        $hasReactRenderer = app(\App\Services\ReactInvitationRenderer::class)->origin($invitation->theme) !== null;
        $fileLimit = fn ($megabytes) => round(min($megabytes * 1048576, $uploadMaxBytes) / 1048576, 2);
        $photoFileLimit = $fileLimit(\App\Services\UploadLimits::PHOTO_MAX_KILOBYTES / 1024);
        $themeKey = $invitation->theme->template_package['theme_id'] ?? null;
        $content = app(\App\Services\InvitationTemplateContent::class);
        $sectionSchema = $content->schema($invitation->theme);
        $sectionVisibility = app(\App\Services\InvitationSectionVisibility::class)->controls($invitation->theme, $limits, old('section_visibility', $invitation->details['section_visibility'] ?? []));
        $visibilityState = collect($sectionVisibility)->flatten(1)->keyBy('id');
        $templateCopy = $content->defaults($invitation->theme, $invitation->details);
        $sectionPhotoFields = $content->photos($invitation->theme, $limits);
        $copyValue = fn ($field) => $invitation->details[$field] ?? '';
        $profileFields = ['bride', 'groom', 'bride_full_name', 'groom_full_name', 'bride_parents', 'groom_parents', 'bride_instagram', 'groom_instagram', 'bride_photo', 'groom_photo', 'hashtag', 'couple_quote'];
        $usedPhotoCount = $photos->count() + $media->whereIn('kind', \App\Services\InvitationTemplateContent::PHOTO_FIELDS)->count();
        $galleryUploadLimit = $photoLimit === null ? PHP_INT_MAX : max(0, $photoLimit - $usedPhotoCount);
        $unusedSectionPhotos = $media->filter(fn ($file) => in_array($file['kind'], \App\Services\InvitationTemplateContent::PHOTO_FIELDS, true) && !isset($sectionPhotoFields[$file['kind']]));
        if ($limits['custom_style'] ?? false) {
            $baseColors = $invitation->theme->isWorkspace() ? (app(\App\Services\WorkspaceThemeCatalog::class)->presentation($invitation->theme)['theme']['colors'] ?? []) : [];
            $appearanceService = app(\App\Services\InvitationAppearance::class);
            $colorDetails = array_replace($invitation->details ?? [], ['theme_palette' => old('theme_palette', $invitation->details['theme_palette'] ?? 'original'), 'theme_colors' => old('theme_colors', $invitation->details['theme_colors'] ?? [])]);
            $editorColors = $appearanceService->editableColors($colorDetails, $baseColors);
            $originalColors = $appearanceService->editableColors([], $baseColors);
            $colorsEnabled = old('theme_colors_enabled', $invitation->details['theme_colors_enabled'] ?? (($invitation->details['theme_palette'] ?? 'original') !== 'original' || isset($invitation->details['accent'])));
        }
    @endphp
    @if($inline)
        @push('metadata')<script defer src="{{ asset('assets/customer-dashboard-editor.js') }}?v={{ filemtime(public_path('assets/customer-dashboard-editor.js')) }}"></script>@endpush
    @endif
    <x-photo-crop-dialog />
    <section class="invitation-editor" data-invitation-editor @if($inline) data-dashboard-editor data-dashboard-edit-url="{{ route('invitations.edit', $invitation) }}" hidden @endif data-section-order="{{ json_encode($sectionSchema['order']) }}" data-editor-return-section="{{ old('_editor_section', '') }}" data-editor-errors="{{ $errors->any() && (!$inline || old('_editor_return') === 'dashboard') ? 'true' : 'false' }}" data-editor-unsaved="{{ array_key_exists('title', session()->getOldInput()) ? 'true' : 'false' }}">
        <header class="customer-page-heading editor-page-heading">
            <div>@if($inline)<h2 id="dashboard-editor-title" data-dashboard-modal-title tabindex="-1">Edit undangan</h2>@else<h1>Isi undangan</h1>@endif<p>{{ $invitation->details['title'] ?? 'Undangan Anda' }} <span class="editor-publication-state">{{ $invitation->published_at ? 'Terbit' : 'Draf' }}</span></p></div>
            <div class="customer-page-actions">
                @unless($inline)
                @if($invitation->published_at)
                    <a class="button button-outline" href="{{ route('invitations.show', $invitation->slug) }}" target="_blank" rel="noopener">Buka undangan</a>
                @else
                    <a class="text-link" href="#publication">Terbitkan</a>
                @endif
                @endunless
                <div class="editor-tabs" data-editor-tabs hidden><button type="button" data-editor-tab="settings" aria-pressed="true">Kembali mengisi</button><button type="button" data-editor-tab="preview" aria-pressed="false">Lihat pratinjau</button></div>
                @if($inline)<button class="editor-modal-close" type="button" data-dashboard-editor-close aria-label="Tutup form"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg></button>@endif
            </div>
        </header>
        @unless($inline)<x-invitation-getting-started :invitation="$invitation" :readiness="$readiness" />@endunless
        <div class="editor-workbench">
            <nav class="editor-section-navigation" data-editor-section-nav aria-label="Bagian undangan" hidden>
                <p class="editor-navigation-title">Bagian undangan</p>
                <label class="editor-section-picker" for="editor-section-picker">Bagian yang sedang diedit<select id="editor-section-picker" data-editor-section-picker aria-describedby="editor-section-picker-help"></select></label>
                <p id="editor-section-picker-help" class="form-help">Pilih bagian untuk membuka isian yang sesuai. Simpan perubahan sebelum meninggalkan editor.</p>
                @if($inline)<button type="button" class="editor-section-menu" data-editor-section-menu aria-expanded="false" aria-controls="editor-section-links">Pilih bagian lain<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>@endif
                <div class="editor-section-links" id="editor-section-links" data-editor-section-links></div>
            </nav>
            <div class="editor-layout">
                <div class="editor-form">
                    <div class="editor-current-section" data-editor-current-section aria-live="polite"><span data-editor-current-title>Mempelai</span><span class="editor-current-help">Pilih bagian, lengkapi isian, lalu simpan.</span></div>
                    <x-invitation-editor-section id="publication" title="Terbitkan" group="settings">
                        <ul class="editor-readiness-list">@foreach(['names' => ['Nama pasangan & judul', $readiness['next'] === 'cover' ? 'cover' : 'couple'], 'date' => ['Tanggal acara', 'event'], 'time' => ['Jam acara', 'event'], 'venue' => ['Lokasi acara', 'event']] as $key => [$label, $target])<li data-complete="{{ $readiness['checks'][$key] ? 'true' : 'false' }}"><span>{{ $label }}</span>@if($readiness['checks'][$key])<strong>Lengkap</strong>@else<a class="text-link" href="#{{ $target }}">Isi sekarang</a>@endif</li>@endforeach</ul>
                        @if($invitation->published_at)
                            <a class="button" href="{{ route('invitations.show', $invitation->slug) }}" target="_blank" rel="noopener">Buka undangan</a>
                        @else
                            <p class="form-help">Masa aktif mulai dihitung saat pertama kali terbit.</p>
                            <div data-editor-publish-unsaved hidden><p class="form-help">Simpan perubahan dulu sebelum menerbitkan.</p><button class="button" type="submit" form="invitation-details-form">Simpan & periksa kembali</button></div>
                            <form method="POST" action="{{ route('invitations.publish', $invitation) }}" data-editor-publish-form>@csrf<button class="button" type="submit">Terbitkan undangan</button></form>
                        @endif
                        <x-invitation-package-rights :snapshot="$invitation->order->plan_snapshot" />
                    </x-invitation-editor-section>
                    <form method="POST" action="{{ route('invitations.template', $invitation) }}" data-template-form data-submit-once data-pending-label="Menerapkan…">
                        @csrf @method('PUT')
                        <x-invitation-editor-section id="template" title="Template" group="settings" :fields="['theme_id']">
                            <x-customer-template-picker :invitation="$invitation" :themes="$themes" />
                            @if($unusedSectionPhotos->isNotEmpty())
                                <details><summary>Foto dari desain sebelumnya ({{ $unusedSectionPhotos->count() }})</summary><p class="form-help">Foto ini tidak dipakai desain sekarang{{ $photoLimit === null ? '' : ', tetapi tetap mengurangi kuota foto' }}. Hapus jika tidak diperlukan.</p>
                                    <ul class="invitation-photo-list">@foreach($unusedSectionPhotos as $index => $file)<li><img src="{{ route('invitations.media', [$invitation, $index]) }}" alt="Foto dari desain sebelumnya" loading="lazy" width="160" height="160"><button type="submit" form="remove-media-{{ $index }}">Hapus foto</button></li>@endforeach</ul>
                                </details>
                            @endif
                        </x-invitation-editor-section>
                    </form>
                    <form id="invitation-details-form" method="POST" action="{{ route('invitations.update', $invitation) }}" enctype="multipart/form-data" class="invitation-details-form" data-invitation-form data-submit-once data-pending-label="Menyimpan…" data-post-max-bytes="{{ $postMaxBytes }}" data-upload-max-bytes="{{ $uploadMaxBytes }}" data-upload-max-files="{{ $uploadMaxFiles }}" data-photo-max-bytes="{{ min(\App\Services\UploadLimits::PHOTO_MAX_KILOBYTES * 1024, $uploadMaxBytes) }}">
                        @csrf @method('PUT')
                        <x-invitation-editor-section id="cover" :visibility="$sectionVisibility['cover'] ?? []" title="Sampul" :fields="['title', 'language', 'loading_text']" :expanded="$errors->isEmpty()">
                            <x-invitation-editor-field name="title" label="Judul undangan" :value="$invitation->details['title'] ?? ''" :required="true" :max="150" />
                            <x-invitation-section-photo :invitation="$invitation" :media="$media" :fields="$sectionPhotoFields" section="cover" :max-size="$photoFileLimit" />
                            <p class="form-help">Nama dan tanggal diambil dari <a class="text-link" href="{{ $sectionSchema['profileEmbedded'] ? '#greeting' : '#couple' }}">Mempelai</a> dan <a class="text-link" href="#event">Acara</a>.{{ $hasReactRenderer ? '' : ' Foto sampul memakai foto pertama di bagian Foto.' }}</p>
                            <x-invitation-editor-more :title="($limits['story'] ?? false) ? 'Bahasa & sapaan saat dimuat' : 'Bahasa undangan'" note="Opsional" :fields="['language', 'loading_text']">
                                <div class="invitation-field"><label for="invitation-language">Bahasa undangan</label><select id="invitation-language" name="language" aria-describedby="invitation-language-help"><option value="id" @selected(old('language', $invitation->details['language'] ?? 'id') === 'id')>Bahasa Indonesia</option><option value="en" @selected(old('language', $invitation->details['language'] ?? 'id') === 'en')>English</option></select><p id="invitation-language-help" class="form-help">Untuk teks bawaan template. Tulisan Anda sendiri tidak diterjemahkan.</p></div>
                            @if($limits['story'] ?? false)
                                <x-invitation-editor-field name="loading_text" label="Sapaan saat undangan dimuat" :value="$invitation->details['loading_text'] ?? ''" :max="100" />
                            @endif
                            </x-invitation-editor-more>
                            </x-invitation-editor-section>
                        @if(isset($sectionPhotoFields['hero_photo']))
                            <x-invitation-editor-section id="hero" :visibility="$sectionVisibility['hero'] ?? []" title="Pembuka" description="Foto polaroid yang muncul setelah sampul.">
                                <x-invitation-section-photo :invitation="$invitation" :media="$media" :fields="$sectionPhotoFields" section="hero" :max-size="$photoFileLimit" />
                            </x-invitation-editor-section>
                        @endif
                        @if($templateCopy)
                            <x-invitation-editor-section id="greeting" :visibility="$sectionVisibility['greeting'] ?? []" :title="$sectionSchema['profileEmbedded'] ? 'Mempelai & salam' : 'Salam'" :description="$sectionSchema['profileEmbedded'] ? '' : ''" :fields="array_merge(['greeting_heading', 'greeting_text'], $sectionSchema['profileEmbedded'] ? $profileFields : [])">
                                @if($sectionSchema['profileEmbedded'])<x-invitation-couple-fields :invitation="$invitation" :media="$media" :max-size="$photoFileLimit" />@endif
                                @if($sectionSchema['profileEmbedded'])
                                    <x-invitation-editor-more title="Salam pembuka" note="Memakai kalimat desain jika tidak diubah" :fields="['greeting_heading', 'greeting_text']">
                                        <x-invitation-editor-field name="greeting_heading" label="Judul salam pembuka" :value="$copyValue('greeting_heading')" :max="150" :default-text="$templateCopy['greeting']['heading']" :placeholder="$templateCopy['greeting']['heading']" />
                                        <x-invitation-editor-field name="greeting_text" label="Isi salam pembuka" type="textarea" :value="$copyValue('greeting_text')" :max="1500" :rows="4" :default-text="$templateCopy['greeting']['text']" :placeholder="$templateCopy['greeting']['text']" />
                                    </x-invitation-editor-more>
                                @else
                                    <x-invitation-editor-field name="greeting_heading" label="Judul salam pembuka" :value="$copyValue('greeting_heading')" :max="150" :default-text="$templateCopy['greeting']['heading']" :placeholder="$templateCopy['greeting']['heading']" />
                                    <x-invitation-editor-field name="greeting_text" label="Isi salam pembuka" type="textarea" :value="$copyValue('greeting_text')" :max="1500" :rows="4" :default-text="$templateCopy['greeting']['text']" :placeholder="$templateCopy['greeting']['text']" />
                                @endif
                            </x-invitation-editor-section>
                        @endif
                        @if(!$sectionSchema['profileEmbedded'])
                        <x-invitation-editor-section id="couple" :visibility="$sectionVisibility['couple'] ?? []" title="Mempelai" :fields="['bride', 'groom', 'bride_full_name', 'groom_full_name', 'bride_parents', 'groom_parents', 'bride_instagram', 'groom_instagram', 'bride_photo', 'groom_photo', 'hashtag', 'couple_quote']">
                            <x-invitation-couple-fields :invitation="$invitation" :media="$media" :max-size="$photoFileLimit" />
                        </x-invitation-editor-section>
                        @endif
                        <x-invitation-editor-section id="event" :visibility="$sectionVisibility['event'] ?? []" title="Acara" :fields="['date', 'timezone', 'time', 'venue', 'map_url', 'instagram', 'ceremony_label', 'publication', 'reception_venue', 'reception_time', 'reception_map_url', 'reception_label', 'event_photo']">
                            <x-invitation-editor-field name="date" label="Tanggal pernikahan" type="date" :publish-required="true" :value="$invitation->details['date'] ?? ''" hint="Berlaku untuk akad dan resepsi." />
                            <div class="invitation-field"><label for="invitation-timezone">Zona waktu</label><select id="invitation-timezone" name="timezone" aria-describedby="invitation-timezone-help">@foreach(['WIB' => 'WIB (Jawa, Sumatra, Kalimantan Barat & Tengah)', 'WITA' => 'WITA (Bali, NTB, NTT, Sulawesi, Kalimantan Timur, Selatan & Utara)', 'WIT' => 'WIT (Maluku, Papua)'] as $zone => $zoneLabel)<option value="{{ $zone }}" @selected(old('timezone', $invitation->details['timezone'] ?? 'WIB') === $zone)>{{ $zoneLabel }}</option>@endforeach</select><p id="invitation-timezone-help" class="form-help">Ikuti waktu di lokasi acara.</p></div>
                            <fieldset class="editor-event-group" data-section-control-fields="akad" @if(!($visibilityState->get('akad')['enabled'] ?? true)) hidden inert @endif><legend>Akad/Pemberkatan</legend>
                                <div class="invitation-field-pair editor-event-name">
                                <x-invitation-editor-field name="ceremony_label" label="Nama acara" :value="$invitation->details['ceremony_label'] ?? $sectionSchema['sample']['events']['akad']['title'] ?? ''" :max="100" placeholder="Akad Nikah / Pemberkatan / Upacara Teh" />
                                <x-invitation-editor-field name="time" label="Jam" type="time" :publish-required="true" :value="$invitation->details['time'] ?? ''" />
                                </div>
                                <x-invitation-editor-field name="venue" label="Nama & alamat lokasi" type="textarea" :publish-required="true" :value="$invitation->details['venue'] ?? ''" :max="300" />
                                <x-invitation-editor-field name="map_url" label="Tautan Google Maps" type="url" :value="$invitation->details['map_url'] ?? ''" :max="1000" />
                            </fieldset>
                            @if($limits['story'] ?? false)
                                <fieldset class="editor-event-group" data-section-control-fields="resepsi" @if(!($visibilityState->get('resepsi')['enabled'] ?? true)) hidden inert @endif><legend>Resepsi</legend>
                                <div class="invitation-field-pair editor-event-name">
                                    <x-invitation-editor-field name="reception_label" label="Nama acara" :value="$invitation->details['reception_label'] ?? $sectionSchema['sample']['events']['resepsi']['title'] ?? ''" :max="100" placeholder="Resepsi" />
                                    <x-invitation-editor-field name="reception_time" label="Jam" type="time" :value="$invitation->details['reception_time'] ?? ''" />
                                </div>
                                    <x-invitation-editor-field name="reception_venue" label="Nama & alamat lokasi" type="textarea" :value="$invitation->details['reception_venue'] ?? ''" :max="300" hint="Isi meski sama dengan akad. Kosongkan jika tanpa resepsi." />
                                    <x-invitation-editor-field name="reception_map_url" label="Tautan Google Maps" type="url" :value="$invitation->details['reception_map_url'] ?? ''" :max="1000" />
                                </fieldset>
                            @endif
                            <x-invitation-section-photo :invitation="$invitation" :media="$media" :fields="$sectionPhotoFields" section="event" :max-size="$photoFileLimit" />
                        </x-invitation-editor-section>
                        <x-invitation-editor-section id="gallery" :visibility="$sectionVisibility['gallery'] ?? []" title="Foto" :description="$photoLimit === null ? 'Foto tanpa batas jumlah' : $usedPhotoCount.' dari '.$photoLimit.' foto digunakan'" :fields="['photos']">
                            <div class="editor-gallery" data-gallery-upload data-gallery-limit="{{ $galleryUploadLimit }}" data-gallery-saved-count="{{ $photos->count() }}" data-gallery-max-bytes="{{ min(\App\Services\UploadLimits::PHOTO_MAX_KILOBYTES * 1024, $uploadMaxBytes) }}">
                                <div class="editor-gallery-heading"><p>Pilih foto dari galeri HP atau perangkat Anda.</p><span data-gallery-status role="status" aria-live="polite">{{ $photos->count() }} foto tersimpan</span></div>
                                @if($galleryUploadLimit > 0)<label class="editor-batch-picker" data-gallery-batch-control hidden>Pilih beberapa dari galeri<input type="file" multiple accept="image/*" data-gallery-batch aria-label="Pilih beberapa foto dari galeri perangkat" aria-describedby="editor-photo-help gallery-selection-error"></label>@endif
                                <div class="editor-gallery-grid" data-gallery-grid>
                                    @foreach($photos as $index => $photo)
                                        <div class="editor-gallery-slot" data-gallery-saved>
                                            <span class="editor-gallery-label">Foto ke-{{ $loop->iteration }}</span>
                                            <a class="editor-gallery-image" href="{{ route('invitations.media', [$invitation, $index]) }}" target="_blank" rel="noopener" aria-label="Lihat foto galeri {{ $loop->iteration }}"><img src="{{ route('invitations.media', [$invitation, $index]) }}" alt="Foto galeri {{ $loop->iteration }}" loading="lazy" width="240" height="240"></a>
                                            <div class="editor-gallery-caption"><span>Tersimpan</span><button type="submit" form="remove-media-{{ $index }}" aria-label="Hapus foto galeri {{ $loop->iteration }}">Hapus</button></div>
                                        </div>
                                    @endforeach
                                    @for($slot = 1; $slot <= min(1, $galleryUploadLimit); $slot++)
                                        <x-invitation-gallery-slot :number="$photos->count() + $slot" />
                                    @endfor
                                </div>
                                @if($galleryUploadLimit > 0)
                                    <template data-gallery-template><x-invitation-gallery-slot number="template" /></template>
                                    <button class="editor-gallery-add" type="button" data-gallery-add hidden>Pilih foto lain</button>
                                @else
                                    <p class="form-help">Kuota foto paket sudah terpakai. Hapus foto yang tidak digunakan sebelum menambahkan foto baru.</p>
                                @endif
                                <p id="gallery-selection-error" class="field-error" data-gallery-error role="alert" hidden></p>
                                <p class="field-error" data-upload-field-error="photos[]" hidden></p>
                                <p id="editor-photo-help" class="form-help">JPG, PNG, atau WebP, maksimal {{ $photoFileLimit }} MB per foto.{{ $photoLimit === null ? '' : ' Sisa kuota: '.max(0, $photoLimit - $usedPhotoCount).' foto. Foto di bagian lain juga dihitung.' }}</p>
                            </div>
                        </x-invitation-editor-section>
                        <x-invitation-editor-section id="sound" title="Musik" group="settings" :fields="['music_track_id', 'music']">
                            <div class="invitation-field"><label for="editor-music-track">Pilih lagu</label><select id="editor-music-track" name="music_track_id" aria-describedby="editor-music-catalog-help"><option value="">Tanpa lagu</option>@foreach($tracks as $track)<option value="{{ $track->id }}" @selected(old('music_track_id', $invitation->details['music_track_id'] ?? '') == $track->id)>{{ $track->name }}</option>@endforeach</select><p id="editor-music-catalog-help" class="form-help">{{ $tracks->isEmpty() ? 'Belum ada lagu yang bisa dipilih.' : 'Lagu diputar setelah tamu membuka undangan.' }}</p></div>
                            @foreach($media->filter(fn ($file) => $file['kind'] === 'audio') as $index => $file)
                                <div class="invitation-file-row"><a class="text-link" href="{{ route('invitations.media', [$invitation, $index]) }}" target="_blank" rel="noopener">Musik unggahan saat ini</a><button type="submit" form="remove-media-{{ $index }}">Hapus file</button></div>
                            @endforeach
                            @if($limits['custom_music'] ?? false)
                                <div class="invitation-field"><label for="editor-music-file">Unggah musik sendiri</label><input id="editor-music-file" type="file" name="music" accept="audio/mpeg,audio/ogg,audio/mp4" aria-describedby="editor-music-upload-help"><p id="editor-music-upload-help" class="form-help">Satu lagu MP3, OGG, atau M4A, maksimal {{ $fileLimit(10) }} MB. Lagu ini menggantikan pilihan di atas.{{ $media->contains(fn ($file) => $file['kind'] === 'audio') ? ' Hapus lagu lama sebelum mengunggah yang baru.' : '' }}</p></div>
                                <p class="field-error" data-upload-field-error="music" hidden></p>
                            @endif
                        </x-invitation-editor-section>
                        @if($limits['video'] ?? false)
                            <x-invitation-editor-section id="video" :visibility="$sectionVisibility['video'] ?? []" title="Video" :fields="['video_url']">
                                @foreach($media->filter(fn ($file) => $file['kind'] === 'video') as $index => $file)
                                    <div class="invitation-file-row"><a class="text-link" href="{{ route('invitations.media', [$invitation, $index]) }}" target="_blank" rel="noopener">Video saat ini</a><button type="submit" form="remove-media-{{ $index }}">Hapus video</button></div>
                                @endforeach
                                <x-invitation-editor-field name="video_url" label="Tautan YouTube video prewedding" type="url" :value="$invitation->details['video_url'] ?? ''" :max="2048" placeholder="https://youtu.be/VIDEO_ID" hint="Video harus publik atau unlisted." />
                            <x-invitation-section-photo :invitation="$invitation" :media="$media" :fields="$sectionPhotoFields" section="video" :max-size="$photoFileLimit" />
                                </x-invitation-editor-section>
                        @endif
                        @if($limits['story'] ?? false)
                            <x-invitation-editor-section id="story" :visibility="$sectionVisibility['story'] ?? []" title="Cerita" :fields="['story', 'story_heading', 'story_year', 'story_chapters']">
                                @if($invitation->theme->isWorkspace())
                                    <x-invitation-story-fields :invitation="$invitation" :media="$media" :photo-fields="$sectionPhotoFields" :max-size="$photoFileLimit" />
                                @else
                                    <x-invitation-editor-field name="story_heading" label="Judul cerita" :value="$invitation->details['story_heading'] ?? ''" :max="150" placeholder="Kisah kami" />
                                    <x-invitation-editor-field name="story_year" label="Tahun atau periode (opsional)" :value="$invitation->details['story_year'] ?? ''" :max="50" />
                                    <x-invitation-editor-field name="story" label="Love story" type="textarea" :value="$invitation->details['story'] ?? ''" :max="5000" :rows="5" />
                                @endif
                            </x-invitation-editor-section>
                            <x-invitation-editor-section id="dresscode" :visibility="$sectionVisibility['dresscode'] ?? []" title="Dresscode" :fields="['dresscode', 'dresscode_theme', 'dresscode_colors', 'dresscode_avoid', 'dresscode_avoid_enabled']">
                                <x-invitation-dresscode-fields :invitation="$invitation" :sample="$sectionSchema['sample']" />
                            </x-invitation-editor-section>
                        @endif
                        <x-invitation-editor-section id="gift" :visibility="$sectionVisibility['gift'] ?? []" title="Amplop" :fields="['bank_name', 'bank_number', 'bank_holder', 'gift_recipient', 'gift_address', 'gift_notes']">
                            @foreach(['bank_name' => 'Nama bank', 'bank_number' => 'Nomor rekening', 'bank_holder' => 'Atas nama'] as $field => $label)
                                <x-invitation-editor-field :name="$field" :label="$label" :value="$invitation->details[$field] ?? ''" :max="$field === 'bank_number' ? 50 : 100" />
                            @endforeach
                            @if(in_array($themeKey, [...\App\Services\WorkspaceThemeCatalog::FLOWING, 'minimalis-burgundy', 'ivory-bloom-scroll', 'olive-vow-scroll', 'sage-amour-scroll', 'roseraie-scroll', 'lentera-xi-scroll'], true) && ($limits['custom_style'] ?? false))
                                <x-invitation-editor-more title="Alamat kirim kado" note="Opsional, terlihat oleh tamu" :fields="['gift_recipient', 'gift_address', 'gift_notes']">
                                    <x-invitation-editor-field name="gift_recipient" label="Nama penerima" :value="$invitation->details['gift_recipient'] ?? ''" :max="150" />
                                    <x-invitation-editor-field name="gift_address" label="Alamat penerima kado" type="textarea" :value="$invitation->details['gift_address'] ?? ''" :max="1000" :rows="3" />
                                    <x-invitation-editor-field name="gift_notes" label="Catatan pengiriman (opsional)" :value="$invitation->details['gift_notes'] ?? ''" :max="300" />
                                </x-invitation-editor-more>
                            @endif
                        </x-invitation-editor-section>
                        @if($limits['custom_style'] ?? false)
                            <x-invitation-editor-section id="style" title="Warna & font" group="settings" :fields="['theme_palette', 'theme_colors_enabled', 'theme_colors', 'accent', 'font_style', 'animation']">
                                <div class="editor-theme-colors" data-theme-color-editor>
                                    <input type="hidden" name="theme_colors_enabled" value="0">
                                    <label class="editor-section-switch" for="theme-colors-enabled"><span>Ubah warna undangan</span><input type="checkbox" role="switch" id="theme-colors-enabled" name="theme_colors_enabled" value="1" aria-controls="theme-color-options" aria-describedby="theme-colors-help" data-theme-colors-toggle @checked($colorsEnabled)><span class="editor-section-switch-track" aria-hidden="true"><i></i></span><span class="editor-section-switch-state" aria-hidden="true"><span class="is-on">Aktif</span><span class="is-off">Nonaktif</span></span></label>
                                    <p class="form-help" id="theme-colors-help">Saat nonaktif, undangan memakai warna asli template.</p>
                                    @error('theme_colors_enabled')<p class="field-error" role="alert">{{ $message }}</p>@enderror
                                    <fieldset class="editor-palette-field" id="theme-color-options" data-theme-color-options @disabled(!$colorsEnabled)><legend>Mulai dari palet</legend><p id="theme-palette-help" class="form-help">Pilih palet, lalu sesuaikan warnanya jika perlu.</p>
                                    <div class="editor-palette-options">
                                        @foreach(config('contoh.invitation_palettes') as $paletteKey => $palette)
                                            @php
                                                $presetColors = $paletteKey === 'original' ? $originalColors : $appearanceService->editableColors(['theme_palette' => $paletteKey]);
                                            @endphp
                                            <label class="editor-palette-option"><input type="radio" name="theme_palette" value="{{ $paletteKey }}" data-theme-color-preset="{{ json_encode($presetColors) }}" aria-describedby="theme-palette-help" @checked(old('theme_palette', $invitation->details['theme_palette'] ?? 'original') === $paletteKey)><span class="editor-palette-swatch" style="--swatch-bg:{{ $presetColors['bg'] }};--swatch-surface:{{ $presetColors['surface'] }};--swatch-ink:{{ $presetColors['accent'] }}" aria-hidden="true"><i></i><i></i><i></i></span><span>{{ $palette['label'] }}</span></label>
                                        @endforeach
                                    </div>
                                    @error('theme_palette')<p class="field-error" role="alert">{{ $message }}</p>@enderror
                                    <x-invitation-editor-more title="Atur warna satu per satu" note="Opsional" :fields="['theme_colors', 'theme_colors.*']">
                                    <div class="editor-custom-color-grid">
                                        @foreach(['bg' => ['Latar undangan', 'Gambar latar, tekstur kertas, dan warna dasar.'], 'surface' => ['Bidang, kartu & tirai', 'Panel isi serta kain dan tirai dekorasi.'], 'text' => ['Teks utama', 'Nama pasangan dan isi undangan.'], 'accent' => ['Aksen & tombol', 'Judul aksen, tautan, dan tombol.'], 'floral' => ['Bunga & ornamen', 'Rona dekorasi dengan detail bayangan asli.'], 'frame' => ['Bingkai & garis', 'Bingkai hias dan garis dekoratif.']] as $colorKey => [$colorLabel, $colorHelp])
                                            <div class="editor-custom-color"><label for="theme-color-{{ $colorKey }}">{{ $colorLabel }}</label><div><input type="color" id="theme-color-{{ $colorKey }}" name="theme_colors[{{ $colorKey }}]" value="{{ $editorColors[$colorKey] }}" data-theme-color="{{ $colorKey }}" aria-describedby="theme-color-help-{{ $colorKey }}"><output for="theme-color-{{ $colorKey }}" data-theme-color-value>{{ strtoupper($editorColors[$colorKey]) }}</output></div><p class="form-help" id="theme-color-help-{{ $colorKey }}">{{ $colorHelp }}</p>@error('theme_colors.'.$colorKey)<p class="field-error" role="alert">{{ $message }}</p>@enderror</div>
                                        @endforeach
                                    </div>
                                    <p class="form-help">Foto, video, logo Contoh, dan warna dresscode tidak ikut berubah.</p>
                                    @error('theme_colors')<p class="field-error" role="alert">{{ $message }}</p>@enderror
                                    </x-invitation-editor-more>
                                    </fieldset>
                                </div>
                                <div class="invitation-field"><label for="invitation-font-style">Font judul</label><select id="invitation-font-style" name="font_style" data-editor-font aria-describedby="editor-font-help">
                                    @foreach(config('contoh.invitation_fonts') as $fontKey => $font)
                                        @if(empty($font['legacy']) || old('font_style', $invitation->details['font_style'] ?? 'classic') === $fontKey)<option value="{{ $fontKey }}" data-font-family="{{ $font['family'] ?? '' }}" @selected(old('font_style', $invitation->details['font_style'] ?? 'classic') === $fontKey)>{{ $font['label'] }}</option>@endif
                                    @endforeach
                                </select><p class="editor-font-specimen" data-font-specimen>Kisah indah kita</p><p id="editor-font-help" class="form-help">Dipakai untuk judul dan nama pasangan.</p>@error('font_style')<p class="field-error" role="alert">{{ $message }}</p>@enderror</div>
                                @if($hasReactRenderer)
                                    @php
                                        $animation = old('animation', $invitation->details['animation'] ?? null);
                                    @endphp
                                    <label for="invitation-animation">Animasi undangan</label>
                                    <select id="invitation-animation" name="animation" aria-describedby="invitation-animation-help">
                                        <option value="" @selected($animation === null || $animation === '')>Ikuti pengaturan perangkat</option>
                                        <option value="1" @selected((string) $animation === '1')>{{ in_array($themeKey, [...\App\Services\WorkspaceThemeCatalog::FLOWING, 'minimalis-burgundy', 'ivory-bloom-scroll', 'olive-vow-scroll', 'sage-amour-scroll', 'roseraie-scroll', 'lentera-xi-scroll'], true) ? (in_array($themeKey, ['bleuet-jardin-scroll', 'pinto-seulanga-scroll', 'jardin-reverie-scroll', 'clair-obscur-scroll', 'perle-azure-scroll', 'maison-monochrome-scroll', 'villa-serene-scroll', 'timeless-romance', 'flower-garden', 'conte-fleuri-scroll', 'orangerie-scroll', 'ivory-swan-garden', 'paon-bordeaux-scroll', 'salvia-scroll', 'coeur-griffonne-scroll', 'swan-reverie-scroll', 'amour-lace-scroll', 'ivory-bloom-scroll', 'olive-vow-scroll', 'sage-amour-scroll', 'roseraie-scroll', 'lentera-xi-scroll'], true) ? 'Aktifkan animasi lembut saat menggulir' : 'Aktifkan animasi surat dan perpindahan slide') : 'Aktifkan animasi dan bunga jatuh' }}</option>
                                        <option value="0" @selected($animation === false || (string) $animation === '0')>Tanpa animasi</option>
                                    </select>
                                    <p id="invitation-animation-help" class="form-help">Dengan Ikuti pengaturan perangkat, tamu yang mematikan animasi di HP-nya tidak melihat gerakan.</p>
                                @else
                                    <input type="hidden" name="animation" value="0"><label class="checkbox-label"><input type="checkbox" name="animation" value="1" aria-describedby="invitation-animation-help" @checked(old('animation', $invitation->details['animation'] ?? false))> Animasi saat membuka bagian undangan</label><p id="invitation-animation-help" class="form-help">Tamu yang mematikan animasi di perangkatnya tetap melihat undangan tanpa gerakan.</p>
                                @endif
                            </x-invitation-editor-section>
                            @if($sectionSchema['extras'])
                                <x-invitation-editor-section id="extras" :visibility="$sectionVisibility['extras'] ?? []" title="Jadwal & keluarga" :fields="['rundown', 'rundown_items', 'inviting']">
                                @if($invitation->theme->isWorkspace())
                                    <x-invitation-agenda-fields :invitation="$invitation" />
                                @else
                                    <x-invitation-editor-field name="rundown" label="Susunan acara" type="textarea" :value="$invitation->details['rundown'] ?? ''" :max="3000" />
                                @endif
                                    <x-invitation-editor-field name="inviting" label="Turut mengundang" type="textarea" :value="$invitation->details['inviting'] ?? ''" :max="1500" />
                                </x-invitation-editor-section>
                            @else
                            <x-invitation-editor-section id="rundown" :visibility="$sectionVisibility['rundown'] ?? []" title="Jadwal" :fields="['rundown', 'rundown_items']">
                                @if($invitation->theme->isWorkspace())
                                    <x-invitation-agenda-fields :invitation="$invitation" />
                                @else
                                    <x-invitation-editor-field name="rundown" label="Susunan acara" type="textarea" :value="$invitation->details['rundown'] ?? ''" :max="3000" />
                                @endif
                            </x-invitation-editor-section>
                            <x-invitation-editor-section id="inviting" :visibility="$sectionVisibility['inviting'] ?? []" title="Turut mengundang" :fields="['inviting']">
                                <x-invitation-editor-field name="inviting" label="Turut mengundang" type="textarea" :value="$invitation->details['inviting'] ?? ''" :max="1500" />
                            </x-invitation-editor-section>
                            @endif
                        @endif
                        @if(in_array($themeKey, \App\Services\WorkspaceThemeCatalog::FLOWING, true) && ($limits['custom_style'] ?? false))
                            @php($rsvpSectionRendered = true)
                            <x-invitation-editor-section id="rsvp" :visibility="$sectionVisibility['rsvp'] ?? []" title="RSVP" :fields="in_array($themeKey, \App\Services\WorkspaceThemeCatalog::GUEST_DETAILS, true) ? ['rsvp_deadline', 'guest_transport', 'guest_accommodation', 'guest_notes'] : ['rsvp_deadline']">
                                <x-invitation-editor-field name="rsvp_deadline" label="Konfirmasi kehadiran paling lambat" type="date" :value="$invitation->details['rsvp_deadline'] ?? ''" />
                                <p class="form-help">Hanya pengingat. Tamu tetap bisa menjawab setelah tanggal ini.</p>
                                @if(in_array($themeKey, \App\Services\WorkspaceThemeCatalog::GUEST_DETAILS, true))
                                    <x-invitation-editor-more title="Informasi tambahan untuk tamu" note="Transportasi, penginapan, dan catatan" :fields="['guest_transport', 'guest_accommodation', 'guest_notes']">
                                    <x-invitation-editor-field name="guest_transport" label="Transportasi menuju acara" type="textarea" :value="$invitation->details['guest_transport'] ?? ''" :max="1000" :rows="3" hint="Misalnya rute atau layanan antar-jemput." />
                                    <x-invitation-editor-field name="guest_accommodation" label="Informasi penginapan" type="textarea" :value="$invitation->details['guest_accommodation'] ?? ''" :max="1000" :rows="3" />
                                    <x-invitation-editor-field name="guest_notes" label="Catatan khusus untuk tamu" type="textarea" :value="$invitation->details['guest_notes'] ?? ''" :max="1000" :rows="3" hint="Misalnya area parkir." />
                                    </x-invitation-editor-more>
                                @endif
                            </x-invitation-editor-section>
                        @endif
                        @if(in_array($themeKey, ['olive-vow-scroll', 'sage-amour-scroll', 'roseraie-scroll', 'lentera-xi-scroll'], true) && ($limits['custom_style'] ?? false))
                            <x-invitation-editor-section id="guest-info" :visibility="$sectionVisibility['guest-info'] ?? []" title="Info tamu" :fields="['guest_transport', 'guest_accommodation', 'guest_notes', 'share_message']">
                                <x-invitation-editor-field name="guest_transport" label="Transportasi menuju acara" type="textarea" :value="$invitation->details['guest_transport'] ?? ''" :max="1000" :rows="3" />
                                <x-invitation-editor-field name="guest_accommodation" label="Informasi penginapan" type="textarea" :value="$invitation->details['guest_accommodation'] ?? ''" :max="1000" :rows="3" />
                                @if(in_array($themeKey, ['sage-amour-scroll', 'roseraie-scroll', 'lentera-xi-scroll'], true))
                                    <x-invitation-editor-field name="guest_notes" label="Catatan khusus untuk tamu" type="textarea" :value="$invitation->details['guest_notes'] ?? ''" :max="1000" :rows="3" hint="Misalnya acara di luar ruangan atau saran alas kaki." />
                                @endif
                                @if(in_array($themeKey, ['lentera-xi-scroll', 'roseraie-scroll'], true))
                                    <x-invitation-editor-field name="share_message" label="Pesan saat membagikan undangan" type="textarea" :value="$invitation->details['share_message'] ?? ''" :max="1000" :rows="3" hint="Untuk tombol WhatsApp. Tautan undangan ditambahkan otomatis." />
                                @endif
                                <p class="form-help">Kosongkan informasi yang tidak ingin ditampilkan kepada tamu.</p>
                            </x-invitation-editor-section>
                            @php($rsvpSectionRendered = true)
                            <x-invitation-editor-section id="rsvp" :visibility="$sectionVisibility['rsvp'] ?? []" title="RSVP" :fields="['rsvp_deadline']">
                                <x-invitation-editor-field name="rsvp_deadline" label="Konfirmasi kehadiran paling lambat" type="date" :value="$invitation->details['rsvp_deadline'] ?? ''" />
                                <p class="form-help">Hanya pengingat. Tamu tetap bisa menjawab setelah tanggal ini.</p>
                            </x-invitation-editor-section>
                        @endif
                        @if($templateCopy)
                            <x-invitation-editor-section id="closing" :visibility="$sectionVisibility['closing'] ?? []" title="Penutup" :fields="in_array($themeKey, \App\Services\WorkspaceThemeCatalog::FLOWING, true) ? ['closing_heading', 'closing_text', 'closing_source', 'share_message'] : ['closing_heading', 'closing_text', 'closing_source']">
                                <x-invitation-editor-field name="closing_heading" label="Judul penutup" :value="$copyValue('closing_heading')" :max="150" :default-text="$templateCopy['closing']['heading']" :placeholder="$templateCopy['closing']['heading']" />
                                <x-invitation-editor-field name="closing_text" label="Pesan atau kutipan penutup" type="textarea" :value="$copyValue('closing_text')" :max="1500" :rows="4" :default-text="$templateCopy['closing']['text']" :placeholder="$templateCopy['closing']['text']" />
                                <p class="form-help">Kosongkan untuk memakai teks template.</p>
                            <x-invitation-section-photo :invitation="$invitation" :media="$media" :fields="$sectionPhotoFields" section="closing" :max-size="$photoFileLimit" />
                                <x-invitation-editor-more title="Sumber kutipan & pesan berbagi" note="Opsional" :fields="['closing_source', 'share_message']">
                                <x-invitation-editor-field name="closing_source" label="Sumber kutipan (opsional)" :value="$copyValue('closing_source')" :max="150" :default-text="$templateCopy['closing']['source']" :placeholder="$templateCopy['closing']['source']" />
                                @if(in_array($themeKey, \App\Services\WorkspaceThemeCatalog::FLOWING, true) && ($limits['custom_style'] ?? false))
                                    <x-invitation-editor-field name="share_message" label="Pesan saat membagikan undangan" type="textarea" :value="$invitation->details['share_message'] ?? ''" :max="1000" :rows="3" hint="Untuk tombol WhatsApp. Tautan undangan ditambahkan otomatis." />
                                @endif
                                </x-invitation-editor-more>
                                </x-invitation-editor-section>
                        @endif
                        @unless($rsvpSectionRendered ?? false)
                            @if($limits['custom_style'] ?? false)
                                <x-invitation-editor-section id="rsvp" title="RSVP" :visibility="$sectionVisibility['rsvp'] ?? []" :fields="['rsvp_deadline']">
                                    <x-invitation-editor-field name="rsvp_deadline" label="Konfirmasi kehadiran paling lambat" type="date" :value="$invitation->details['rsvp_deadline'] ?? ''" />
                                    <p class="form-help">Hanya pengingat. Tamu tetap bisa menjawab setelah tanggal ini.</p>
                                </x-invitation-editor-section>
                            @else
                                <x-invitation-editor-section id="rsvp" title="RSVP" :visibility="$sectionVisibility['rsvp'] ?? []">
                                    <p class="form-help">Jawaban yang sudah masuk ada di Jawaban tamu.</p>
                                </x-invitation-editor-section>
                            @endif
                        @endunless
                        @if($invitation->theme->isWorkspace())
                            <x-invitation-editor-section id="copy" title="Teks lain" group="settings" :fields="['template_text']">
                            </x-invitation-editor-section>
                        @endif
                        <p class="field-error" role="alert" tabindex="-1" data-upload-feedback hidden></p>
                        <div class="invitation-save-bar" data-editor-save><p class="editor-save-status" data-editor-save-status role="status" aria-live="polite">{{ $errors->any() || array_key_exists('title', session()->getOldInput()) ? 'Perubahan belum disimpan' : 'Data tersimpan' }}</p><button class="button" type="submit"><span data-submit-label>Simpan perubahan</span></button>@if($invitation->published_at)<span class="editor-save-help">Perubahan yang disimpan langsung tampil pada undangan yang sudah terbit.</span>@endif</div>
                    </form>
                    @foreach($media as $index => $file)
                        <form id="remove-media-{{ $index }}" method="POST" action="{{ route('invitations.media.destroy', [$invitation, hash('sha256', $file['path'])]) }}" hidden>@csrf @method('DELETE')</form>
                    @endforeach
                    <div class="customer-responses">
                        <x-invitation-editor-section id="share" title="Nama tamu" group="settings" :fields="['name', 'special']">
                            <x-invitation-share-panel :invitation="$invitation" />
                        </x-invitation-editor-section>
                        <x-invitation-editor-section id="responses" title="Jawaban tamu" group="settings" :description="$responses->total().' respons tamu'">
                            @forelse($responses as $response)
                                <article class="customer-response"><div><h3>{{ $response->name }}</h3>
                                    @if($response->attendance === 'wish')
                                        <p>Ucapan</p>
                                    @else
                                        <p>{{ ['yes' => 'Hadir', 'no' => 'Berhalangan', 'maybe' => 'Belum pasti'][$response->attendance] }} · {{ $response->guests }} tamu</p>
                                    @endif
                                    @if($response->message)<blockquote>{{ $response->message }}</blockquote>@endif
                                </div><form method="POST" action="{{ route('responses.destroy', [$invitation, $response]) }}">@csrf @method('DELETE')<button type="submit">Hapus</button></form></article>
                            @empty<p class="form-help">Belum ada jawaban. Jawaban muncul setelah undangan dibagikan.</p>@endforelse
                            @if($responses->hasPages()){{ $responses->fragment('responses')->links() }}@endif
                        </x-invitation-editor-section>
                    </div>
                </div>
                <aside class="editor-preview" aria-label="Pratinjau undangan" data-live-invitation-preview data-preview-url="{{ route('invitations.preview.live', $invitation) }}">
                    <div class="editor-preview-heading"><h2>Pratinjau langsung</h2><a class="text-link" href="{{ route('invitations.preview', $invitation) }}" target="_blank" rel="noopener">Buka versi tersimpan</a></div>
                    <iframe title="Pratinjau langsung undangan" @if($inline) data-dashboard-preview-src="{{ route('invitations.preview', [$invitation, '_contoh_editor' => 1]) }}" @else src="{{ route('invitations.preview', [$invitation, '_contoh_editor' => 1]) }}" @endif></iframe>
                    <p class="form-help" data-preview-status role="status" aria-live="polite">Pratinjau menampilkan data tersimpan. Ketik untuk melihat perubahan.</p>
                    <details class="preview-guest-options"><summary>Coba sapaan tamu</summary><label class="preview-guest-field" for="preview-guest">Nama tamu untuk pratinjau<input id="preview-guest" data-preview-guest type="text" maxlength="100" placeholder="Contoh: Joko dan keluarga" autocomplete="off" aria-describedby="preview-guest-help"></label><p id="preview-guest-help" class="form-help">Nama ini hanya untuk mencoba sapaan, tidak disimpan sebagai data undangan.</p><p class="form-help">Pratinjau memakai ukuran ponsel. Buka versi tersimpan untuk melihat tampilan desktop. Berkas baru tampil setelah disimpan.</p></details>
                    <noscript><p class="form-help">Aktifkan JavaScript untuk pratinjau langsung, atau simpan perubahan untuk memperbarui pratinjau.</p></noscript>
                    @if($invitation->published_at)
                        <details class="invitation-publication-settings"><summary>Pengaturan publikasi</summary><p class="form-help">Menyembunyikan undangan tidak menghentikan perhitungan masa aktif.</p><form method="POST" action="{{ route('invitations.unpublish', $invitation) }}">@csrf @method('DELETE')<button class="text-link" type="submit">Sembunyikan undangan</button></form></details>
                    @endif
                </aside>
            </div>

        </div>
    </section>
