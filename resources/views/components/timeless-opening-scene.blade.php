@props(['config', 'english', 'guest', 'date', 'mode'])
@php
    // The longest word in either name sizes the script, so no name is broken in two.
    $timelessWord = max(1, ...array_map(mb_strlen(...), preg_split('/\s+/u', trim(($config['couple']['bride']['name'] ?? '').' '.($config['couple']['groom']['name'] ?? '')))));
    $timelessArt = '/assets/renderers/timeless-romance/images/';
    $timelessPhoto = $config['sectionPhotos']['cover'][0]['src'] ?? ($config['gallery'][0]['src'] ?? '');
    $timelessPhoto = is_string($timelessPhoto) && !str_contains($timelessPhoto, '\\') && ((str_starts_with($timelessPhoto, '/') && !str_starts_with($timelessPhoto, '//')) || in_array(parse_url($timelessPhoto, PHP_URL_SCHEME), ['http', 'https'], true)) ? $timelessPhoto : '';
@endphp
<div class="tro-scene" data-timeless-opening data-has-photo="{{ $timelessPhoto ? 'true' : 'false' }}">
    <div class="tro-backdrop" aria-hidden="true">
        <span class="tro-drape"><img src="{{ $timelessArt }}tr-velvet-drape.webp" width="312" height="900" alt="" decoding="async" fetchpriority="high"></span>
    </div>
    <header class="tro-heading">
        <p class="tro-label">{{ $config['coverTitle'] ?: ($english ? 'The Wedding of' : 'Undangan Pernikahan') }}</p>
        <h1 style="--word:{{ $timelessWord }}"><span>{{ $config['couple']['bride']['name'] }} &amp;</span><span>{{ $config['couple']['groom']['name'] }}</span></h1>
    </header>
    <div class="tro-frame" aria-hidden="true">
        @if($timelessPhoto)
            <span class="tro-photo"><img src="{{ $timelessPhoto }}" alt="" decoding="async" fetchpriority="high"></span>
        @endif
        <img class="tro-arch" src="{{ $timelessArt }}hero-arch.webp" width="848" height="1201" alt="" decoding="async">
        <span class="tro-candles"><img src="{{ $timelessArt }}tr-candelabra.webp" width="425" height="640" alt="" decoding="async">@foreach([1, 2, 3] as $flame)<i class="tro-flame tro-flame-{{ $flame }}"></i>@endforeach<span class="tro-smoke"><i></i><i></i><i></i></span></span>
        <span class="tro-rose"><img src="{{ $timelessArt }}tr-roses-maroon.webp" width="750" height="760" alt="" decoding="async"></span>
    </div>
    <div class="tro-details">
        <p class="tro-guest"><small>{{ $english ? 'Dear' : 'Kepada Yth.' }}</small><strong>{{ $guest }}</strong></p>
        <time class="tro-date" datetime="{{ $config['weddingDate'] ?? '' }}">{{ $date }}</time>
        <button type="button" class="tro-button" data-opening-button disabled>{{ $english ? 'Open Invitation' : 'Buka Undangan' }}</button>
        @if($mode === 'catalog')<p class="tro-demo">{{ $english ? 'Warisan preview · Fictional details' : 'Preview Warisan · Data ilustratif' }}</p>@endif
    </div>
</div>
