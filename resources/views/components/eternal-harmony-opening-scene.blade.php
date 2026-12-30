@props(['names', 'title', 'english', 'guest', 'date', 'mode'])
@php
    $ehArt = '/assets/renderers/eternal-harmony/images/';
    // The longest word in either name sizes the lettering, so no name is broken in two.
    $ehWord = max(1, ...array_map(mb_strlen(...), preg_split('/\s+/u', trim(implode(' ', $names)))));
    $ehLong = mb_strlen(implode(' ', $names)) > 22 || mb_strlen($guest) > 34;
@endphp
<div class="ehg-scene" aria-hidden="true">
    <span class="ehg-wall" style="background-image:url({{ $ehArt }}gate-wall.webp)"></span>
    <div class="ehg-doors">
        @foreach(['left', 'right'] as $side)
            <span class="ehg-leaf ehg-leaf-{{ $side }}"><img src="{{ $ehArt }}moon-door.webp" alt="" decoding="async" fetchpriority="high"><img class="ehg-xi" src="{{ $ehArt }}double-happiness-gold.webp" alt="" decoding="async" fetchpriority="high"></span>
        @endforeach
    </div>
    <img class="ehg-ring" src="{{ $ehArt }}moon-ring.webp" alt="" decoding="async" fetchpriority="high">
    @foreach(['left', 'right'] as $side)
        <img class="ehg-flowers ehg-flowers-{{ $side }}" src="{{ $ehArt }}floral-corner-{{ $side }}.webp" alt="" decoding="async">
        <span class="ehg-lantern ehg-lantern-{{ $side }}"><img src="{{ $ehArt }}lantern-lit.webp" alt="" decoding="async"></span>
    @endforeach
    <span class="ehg-eaves" style="background-image:url({{ $ehArt }}gate-eaves.webp)"></span>
</div>
<div class="ehg-copy" data-harmony-opening @if($ehLong) data-long @endif style="--word:{{ $ehWord }}">
    <p class="ehg-title">{{ $title }}</p>
    <h1 class="ehg-names"><span>{{ $names[0] }}</span> <em>&amp;</em> <span>{{ $names[1] }}</span></h1>
    <p class="ehg-date">{{ $date }}</p>
    <p class="ehg-guest">{{ $english ? 'Dear' : 'Kepada Yth.' }}<strong>{{ $guest }}</strong></p>
    <button type="button" class="ehg-button" data-opening-button disabled>{{ $english ? 'Open Invitation' : 'Buka Undangan' }}</button>
    @if($mode === 'catalog')<p class="ehg-note">{{ $english ? 'Warisan preview · Illustrative details' : 'Preview Warisan · Data ilustratif' }}</p>@endif
</div>
