@props(['config', 'english', 'guest', 'date', 'mode'])
@php
    $mrArt = '/assets/renderers/merlot-reverie/images/';
    $mrBride = $config['couple']['bride']['name'] ?? '';
    $mrGroom = $config['couple']['groom']['name'] ?? '';
    // The longest word in either name sizes the script, so no name is broken in two.
    $mrWord = max(1, ...array_map(mb_strlen(...), preg_split('/\s+/u', trim($mrBride.' '.$mrGroom))));
    // An unsafe address leaves the print out.
    $mrPhoto = '';
    foreach (($config['sectionPhotos']['cover'] ?? []) ?: ($config['gallery'] ?? []) as $candidate) {
        $source = $candidate['src'] ?? '';
        if (is_string($source) && !str_contains($source, '\\') && ((str_starts_with($source, '/') && !str_starts_with($source, '//')) || in_array(parse_url($source, PHP_URL_SCHEME), ['http', 'https'], true))) {
            $mrPhoto = $source;
            break;
        }
    }
    // [art, left %, top %, width in units (negative = mirrored), turn]
    $mrLeaves = [
        ['mr-wash-corner', -24, -13, -80, 0],
        ['mr-wash-wide', -16, 78, 136, -4],
        ['mr-bouquet-two', 66, -11, 56, 92],
        ['mr-spray-merlot', -10, 72, 32, 196],
        ['mr-flecks', 70, 80, 30, 0],
        ['mr-sprig-gold', 74, 62, 28, 16],
    ];
@endphp
<div class="mr-paper" data-merlot-opening data-has-photo="{{ $mrPhoto ? 'true' : 'false' }}" style="--word:{{ $mrWord }};--long:{{ mb_strlen($mrBride.' & '.$mrGroom) }}">
    <div class="mr-leaves" aria-hidden="true">
        @foreach($mrLeaves as $index => [$art, $left, $top, $width, $turn])
            <span class="mr-leaf{{ str_starts_with($art, 'mr-wash') ? ' mr-soaked' : '' }}" style="--i:{{ $index }};left:{{ $left }}%;top:{{ $top }}%;width:calc({{ abs($width) }}*var(--u));transform:rotate({{ $turn }}deg)"><span class="mr-art{{ $width < 0 ? ' mr-mirror' : '' }}"><img src="{{ $mrArt }}{{ $art }}.webp" alt="" decoding="async"></span></span>
        @endforeach
    </div>
    <div class="mro-copy">
        <p class="mro-title">{{ ($config['coverTitle'] ?? '') ?: ($english ? 'Wedding Invitation' : 'Undangan Pernikahan') }}</p>
        <h1 class="mro-names" style="--i:1">{{ $mrBride }} &amp; {{ $mrGroom }}</h1>
        @if($mrPhoto)
            <div class="mro-print"><span class="mr-print"><span class="mr-art mr-clip" aria-hidden="true"><img src="{{ $mrArt }}mr-clip.webp" alt="" decoding="async"></span><span class="mr-print-photo"><img src="{{ $mrPhoto }}" alt="{{ $mrBride }} &amp; {{ $mrGroom }}" decoding="async" fetchpriority="high"></span></span></div>
        @else
            <p class="mro-date" style="--i:2">{{ $date }}</p>
        @endif
        <p class="mro-guest" style="--i:5">{{ $english ? 'Dear' : 'Kepada Yth.' }}<strong>{{ $guest }}</strong></p>
        <button type="button" class="mr-button" style="--i:6" data-opening-button disabled>{{ $english ? 'Open Invitation' : 'Buka Undangan' }}</button>
        @if($mode === 'catalog')<p class="mro-demo" style="--i:7">{{ $english ? 'Warisan preview · Fictional details' : 'Preview Warisan · Data ilustratif' }}</p>@endif
    </div>
</div>
