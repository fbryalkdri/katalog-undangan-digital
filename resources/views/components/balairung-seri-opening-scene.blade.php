@props(['config', 'english', 'guest', 'date', 'mode'])
@php
    $bsArt = '/assets/renderers/balairung-seri/images/';
    $bsBride = $config['couple']['bride']['name'] ?? '';
    $bsGroom = $config['couple']['groom']['name'] ?? '';
    // The longest word in either name sizes the lettering, so no name is broken in two.
    $bsWord = max(1, ...array_map(mb_strlen(...), preg_split('/\s+/u', trim($bsBride.' '.$bsGroom))));
@endphp
<div class="bso-hinge bso-hinge-left" aria-hidden="true"><span class="bso-door" style="background-image:url({{ $bsArt }}bs-door.webp)"></span></div>
<div class="bso-hinge bso-hinge-right" aria-hidden="true"><span class="bso-door bso-door-right" style="background-image:url({{ $bsArt }}bs-door.webp)"></span></div>
<div class="bso-copy" data-balairung-opening>
    <div class="bso-panel" style="--word:{{ $bsWord }}">
        <img src="{{ $bsArt }}bs-crest.webp" alt="" aria-hidden="true" decoding="async" fetchpriority="high">
        <p class="bso-title">{{ ($config['coverTitle'] ?? '') ?: ($english ? 'Wedding Invitation' : 'Undangan Pernikahan') }}</p>
        <h1 class="bso-names"><span>{{ $bsBride }}</span> <i>&amp;</i> <span>{{ $bsGroom }}</span></h1>
        <p class="bso-guest">{{ $english ? 'Dear' : 'Kepada Yth.' }}<strong>{{ $guest }}</strong></p>
        <button type="button" class="bs-button" data-opening-button disabled>{{ $english ? 'Open Invitation' : 'Buka Undangan' }}</button>
    </div>
    @if($mode === 'catalog')<p class="bso-demo">{{ $english ? 'Warisan preview · Fictional details' : 'Preview Warisan · Data ilustratif' }}</p>@endif
</div>
