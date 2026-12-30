@props(['config', 'english', 'guest', 'date', 'mode'])
@php
    $coeurArt = '/assets/renderers/coeur-griffonne-scroll/images/';
@endphp
<div class="cgo-scene" data-coeur-griffonne-opening>
    <p class="cgo-caps">{{ $english ? 'Wedding Invitation' : 'Undangan Pernikahan' }}</p>
    <div class="cgo-stage" aria-hidden="true">
        <span class="cgo-heart"><img src="{{ $coeurArt }}cg-heart-couple.webp" width="1100" height="1011" alt="" decoding="async" fetchpriority="high"></span>
        <span class="cgo-sparkles"><img src="{{ $coeurArt }}cg-sparkles.webp" width="507" height="544" alt="" decoding="async"></span>
        <p class="cgo-hooray">{{ $english ? 'Hooray!' : 'Hore!' }}</p>
    </div>
    <div class="cgo-copy">
        <h1><span>{{ $config['couple']['bride']['name'] }}</span> <span class="cgo-amp">&amp;</span> <span>{{ $config['couple']['groom']['name'] }}</span></h1>
        <time class="cgo-date" datetime="{{ $config['weddingDate'] ?? '' }}">{{ $date }}</time>
        <p class="cgo-guest"><small>{{ $english ? 'Dear' : 'Kepada Yth.' }}</small><strong>{{ $guest }}</strong></p>
        <button type="button" class="cgo-button" data-opening-button disabled>{{ $english ? 'Open Invitation' : 'Buka Undangan' }}</button>
        @if($mode === 'catalog')<p class="cgo-demo">{{ $english ? 'Warisan preview · Fictional details' : 'Preview Warisan · Data ilustratif' }}</p>@endif
    </div>
</div>
