@props(['config', 'english', 'guest', 'date', 'mode'])
@php
    $isgArt = '/assets/renderers/ivory-swan-garden/images/';
@endphp
{{-- The closed-envelope frame of the renderer's cover stage, drawn with the same geometry so the
     hand-off to the stage (which opens the seal and the flap) is seamless. --}}
<div class="isgo-scene" data-ivory-swan-opening style="--isgo-paper:url('{{ $isgArt }}isg-paper-pearl.webp')">
    <img class="isgo-backdrop" src="{{ $isgArt }}isg-garden-backdrop.webp" width="1080" height="1890" alt="" aria-hidden="true" fetchpriority="high" decoding="async">
    <div class="isgo-composition">
        <div class="isgo-copy">
            <p class="isgo-caps">{{ $english ? 'We invite you to' : 'Kami mengundang Anda ke' }}</p>
            <p class="isgo-caps isgo-caps-large">{{ $english ? 'The Wedding of' : 'Pernikahan' }}</p>
            <h1 class="isgo-names"><span>{{ $config['couple']['bride']['name'] }}</span><span class="isgo-amp">&amp;</span><span>{{ $config['couple']['groom']['name'] }}</span></h1>
        </div>
        <span class="isgo-env isgo-env-back" aria-hidden="true"></span>
        <span class="isgo-env isgo-env-front" aria-hidden="true"></span>
        <span class="isgo-env isgo-env-flap" aria-hidden="true"></span>
        <img class="isgo-seal" src="{{ $isgArt }}isg-wax-seal.webp" width="360" height="360" alt="" aria-hidden="true" decoding="async">
        <div class="isgo-invite">
            <p class="isgo-for">{{ $english ? 'Dear' : 'Kepada Yth.' }}</p>
            <p class="isgo-guest">{{ $guest }}</p>
            <time class="isgo-date" datetime="{{ $config['weddingDate'] ?? '' }}">{{ $date }}</time>
            <button type="button" class="isgo-button" data-opening-button disabled>{{ $english ? 'Open Invitation' : 'Buka Undangan' }}</button>
            @if($mode === 'catalog')<p class="isgo-demo">{{ $english ? 'Warisan preview · Fictional details' : 'Preview Warisan · Data ilustratif' }}</p>@endif
        </div>
    </div>
</div>
