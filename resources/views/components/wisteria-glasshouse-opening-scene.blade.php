@props(['config', 'english', 'guest', 'date', 'mode'])
@php
    $wgArt = '/assets/renderers/wisteria-glasshouse/images/';
@endphp
{{-- The first frame of the renderer's cover stage: the garden by the fountain and a frosted, arched glass pane
     carrying the invitation, with the same geometry as the stage's pane, so the hand-off to the stage (which
     then dollies back into the conservatory) is seamless. Here the pane also holds the button. --}}
<div class="wgo-scene" data-wisteria-glasshouse-opening>
    <img class="wgo-garden" src="{{ $wgArt }}wg-garden.webp" width="1080" height="1890" alt="" aria-hidden="true" fetchpriority="high" decoding="async">
    <div class="wgo-composition">
        <div class="wgo-pane">
            <img class="wgo-sprig wgo-sprig-left" src="{{ $wgArt }}wg-wisteria-sprig.webp" width="300" height="565" alt="" aria-hidden="true" decoding="async">
            <img class="wgo-sprig wgo-sprig-right" src="{{ $wgArt }}wg-wisteria-sprig.webp" width="300" height="565" alt="" aria-hidden="true" decoding="async">
            <img class="wgo-butterfly" src="{{ $wgArt }}wg-butterfly.webp" width="220" height="233" alt="" aria-hidden="true" decoding="async">
            <p class="wgo-caps">{{ $english ? 'We invite you to' : 'Kami mengundang Anda ke' }}</p>
            <p class="wgo-caps wgo-caps-large">{{ $english ? 'The Wedding of' : 'Pernikahan' }}</p>
            <span class="wgo-flourish" aria-hidden="true"><i></i></span>
            <h1 class="wgo-names"><span>{{ $config['couple']['bride']['name'] }}</span><span class="wgo-amp">&amp;</span><span>{{ $config['couple']['groom']['name'] }}</span></h1>
            <span class="wgo-flourish" aria-hidden="true"><i></i></span>
            <time class="wgo-date" datetime="{{ $config['weddingDate'] ?? '' }}">{{ $date }}</time>
            <p class="wgo-guest"><small>{{ $english ? 'Dear' : 'Kepada Yth.' }}</small>{{ $guest }}</p>
            <button type="button" class="wgo-button" data-opening-button disabled>{{ $english ? 'Open Invitation' : 'Buka Undangan' }}</button>
            @if($mode === 'catalog')<p class="wgo-demo">{{ $english ? 'Warisan preview · Fictional details' : 'Preview Warisan · Data ilustratif' }}</p>@endif
            <img class="wgo-cluster" src="{{ $wgArt }}wg-hydrangea-cluster.webp" width="900" height="330" alt="" aria-hidden="true" decoding="async">
        </div>
    </div>
</div>
