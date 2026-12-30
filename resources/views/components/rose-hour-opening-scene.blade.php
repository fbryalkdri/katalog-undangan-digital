@props(['config', 'english', 'guest', 'date', 'mode'])
@php
    $rhArt = '/assets/renderers/rose-hour/images/';
    $rhBride = $config['couple']['bride']['name'] ?? '';
    $rhGroom = $config['couple']['groom']['name'] ?? '';
    // The longest word in either name sizes the script, so no name is broken in two.
    $rhWord = max(1, ...array_map(mb_strlen(...), preg_split('/\s+/u', trim($rhBride.' '.$rhGroom))));
    // The same photograph the first scene of the cover shows; an unsafe address leaves the door out, as it does there.
    $rhPhotos = $config['sectionPhotos']['cover'] ?? [];
    $rhPhoto = '';
    foreach ($rhPhotos ?: ($config['gallery'] ?? []) as $candidate) {
        $source = $candidate['src'] ?? '';
        if (is_string($source) && !str_contains($source, '\\') && ((str_starts_with($source, '/') && !str_starts_with($source, '//')) || in_array(parse_url($source, PHP_URL_SCHEME), ['http', 'https'], true))) {
            $rhPhoto = $source;
            break;
        }
    }
@endphp
<div class="rh-stage" data-rose-hour-opening data-stage="cover" data-has-photo="{{ $rhPhoto ? 'true' : 'false' }}" style="--word:{{ $rhWord }};--line:{{ mb_strlen($rhBride.' & '.$rhGroom) }}">
    <img class="rh-stage-sky" src="{{ $rhArt }}rh-sky.webp" alt="" aria-hidden="true" decoding="async">
    <div class="rh-scene">
        <img class="rh-stage-garden" src="{{ $rhArt }}rh-garden.webp" alt="" aria-hidden="true" decoding="async" fetchpriority="high">
        @if($rhPhoto)
            <div class="rh-stage-door" aria-hidden="true"><figure class="rh-door"><span class="rh-door-window"><img src="{{ $rhPhoto }}" alt="" decoding="async" fetchpriority="high"></span><span class="rh-art rh-door-frame"><img src="{{ $rhArt }}rh-door.webp" alt="" decoding="async"></span></figure></div>
        @endif
        <span class="rh-art rh-stage-corner rh-stage-corner-right" aria-hidden="true"><img src="{{ $rhArt }}rh-corner.webp" alt="" decoding="async"></span>
        <span class="rh-art rh-stage-crown" aria-hidden="true"><img src="{{ $rhArt }}rh-crown.webp" alt="" decoding="async" fetchpriority="high"></span>
        <span class="rh-art rh-stage-key" aria-hidden="true"><img src="{{ $rhArt }}rh-key.webp" alt="" decoding="async"></span>
        <div class="rh-stage-copy">
            <p class="rh-stage-title">{{ ($config['coverTitle'] ?? '') ?: ($english ? 'Wedding Invitation' : 'Undangan Pernikahan') }}</p>
            <h1 class="rh-stage-names">{{ $rhBride }} &amp; {{ $rhGroom }}</h1>
            <p class="rh-stage-date">{{ $date }}</p>
        </div>
    </div>
    <div class="rho-foot">
        <p>{{ $english ? 'Dear' : 'Kepada Yth.' }}<strong>{{ $guest }}</strong></p>
        <button type="button" class="rho-button" data-opening-button disabled><span>{{ $english ? 'Open Invitation' : 'Buka Undangan' }}</span></button>
        @if($mode === 'catalog')<p class="rho-demo">{{ $english ? 'Warisan preview · Fictional details' : 'Preview Warisan · Data ilustratif' }}</p>@endif
    </div>
</div>
