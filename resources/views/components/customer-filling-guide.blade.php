@props(['invitation', 'readiness'])
@php
    $published = $invitation->isPublic();
    $editUrl = route('invitations.edit', $invitation);
    $checks = $readiness['checks'];
    $steps = [
        ['title' => 'Isi nama mempelai', 'text' => 'Nama panggilan wajib, sisanya bisa menyusul.', 'section' => $readiness['next'] === 'cover' ? 'cover' : 'couple', 'done' => $checks['names']],
        ['title' => 'Isi acara', 'text' => 'Tanggal, jam, dan alamat lengkap.', 'section' => 'event', 'done' => $checks['date'] && $checks['time'] && $checks['venue']],
        ['title' => 'Tambahkan foto', 'text' => 'Boleh dilewati.', 'section' => 'gallery', 'done' => collect($invitation->media ?? [])->contains(fn ($file) => str_ends_with($file['kind'] ?? '', 'photo')), 'optional' => true],
        ['title' => 'Periksa, lalu terbitkan', 'text' => 'Lihat pratinjau dulu, lalu terbitkan.', 'section' => 'publication', 'done' => $published],
        ['title' => 'Bagikan ke tamu', 'text' => 'Tulis nama tamu, lalu kirim tautannya.', 'section' => 'share', 'done' => $published && filled($invitation->guest_list)],
    ];
    $current = collect($steps)->search(fn ($step) => ! $step['done'] && ! ($step['optional'] ?? false));
@endphp
@if($current !== false)
    <section class="customer-guide" aria-labelledby="customer-guide-title">
        <h2 id="customer-guide-title">{{ __('Panduan pengisian') }}</h2>
        <p>{{ __('Kerjakan berurutan, bisa dilanjutkan kapan saja.') }}</p>
        <ol>
            @foreach($steps as $index => $step)
                <li>
                    <a @class(['is-done' => $step['done'], 'is-current' => $index === $current]) href="{{ $editUrl }}#{{ $step['section'] }}" @if($index === $current) aria-current="step" @endif>
                        <span class="customer-guide-mark" aria-hidden="true">@if($step['done'])<svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>@else{{ $index + 1 }}@endif</span>
                        <span class="customer-guide-text"><strong>{{ __($step['title']) }}</strong><small>{{ __($step['done'] ? 'Selesai' : $step['text']) }}</small>@if($index === $current)<span class="customer-guide-action">{{ __('Mulai') }}</span>@endif</span>
                    </a>
                </li>
            @endforeach
        </ol>
    </section>
@endif
