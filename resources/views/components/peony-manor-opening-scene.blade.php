@props(['config', 'english', 'guest', 'date', 'mode'])
@php
    $pmArt = '/assets/renderers/peony-manor/images/';
    $pmBride = (string) $config['couple']['bride']['name'];
    $pmGroom = (string) $config['couple']['groom']['name'];
    // Same formula as nameSize() in CoverSection: the largest script size at which both names fit their line.
    $pmSize = min(16, ...array_map(fn (string $name): float => round(840 / (.55 + .42 * mb_strlen($name))) / 10, [$pmBride, $pmGroom]));
    // Outline length (em) of each Great Vibes glyph: the pen's path, so every letter is written at one steady speed.
    $pmPen = ['A' => 7.3, 'B' => 9.3, 'C' => 6.4, 'D' => 8.2, 'E' => 5.5, 'F' => 8, 'G' => 9.5, 'H' => 10.1, 'I' => 6.3, 'J' => 7.5, 'K' => 10.2, 'L' => 7.5, 'M' => 10.9, 'N' => 8.8, 'O' => 7.1, 'P' => 7.6, 'Q' => 8.2, 'R' => 8.6, 'S' => 5.6, 'T' => 7.1, 'U' => 7.5, 'V' => 7.5, 'W' => 9.6, 'X' => 6.4, 'Y' => 10.9, 'Z' => 7, 'a' => 2.6, 'b' => 2.5, 'c' => 1.8, 'd' => 3.3, 'e' => 2.1, 'f' => 3.8, 'g' => 4.7, 'h' => 3.2, 'i' => 1.6, 'j' => 3.6, 'k' => 3.4, 'l' => 2.9, 'm' => 3.8, 'n' => 2.6, 'o' => 2.1, 'p' => 3, 'q' => 2.9, 'r' => 1.9, 's' => 2.6, 't' => 2, 'u' => 2.6, 'v' => 2.1, 'w' => 3.4, 'x' => 2.6, 'y' => 4.8, 'z' => 2.3, '&' => 6];
    $pmClock = 6700;
    /** Words that appear one after another, 150ms apart. */
    $pmWords = function (string $text) use (&$pmClock): array {
        return array_map(function (string $word) use (&$pmClock): array {
            $at = $pmClock;
            $pmClock += 150;

            return ['text' => $word, 'at' => $at];
        }, preg_split('/\s+/u', trim($text), -1, PREG_SPLIT_NO_EMPTY) ?: []);
    };
    /** Letters written by hand: each starts just before the pen leaves the one before it. */
    $pmWrite = function (string $text) use (&$pmClock, $pmPen): array {
        return array_map(function (string $letter) use (&$pmClock, $pmPen): array {
            $length = ($pmPen[$letter] ?? (mb_strtolower($letter) === $letter ? 4 : 9)) + .4;
            $time = trim($letter) === '' ? 60 : (int) round(170 + $length * 85);
            $stroke = ['text' => $letter, 'at' => $pmClock, 'length' => $length, 'time' => $time];
            $pmClock += (int) round($time * .56);

            return $stroke;
        }, mb_str_split($text));
    };
    $pmInvite = $pmWords($english ? 'We invite you to' : 'Kami mengundang Anda ke');
    $pmTitle = $pmWords($english ? 'The Wedding of' : 'Pernikahan');
    $pmClock += 120;
    $pmNames = [['bride', '45%', '.8em', $pmWrite($pmBride)], ['amp', '50%', '2.42em', $pmWrite('&')], ['groom', '55%', '2.02em', $pmWrite($pmGroom)]];
    $pmDate = $pmWords((string) $date);
    $pmCard = $pmClock + 150;
@endphp
{{-- The cover assembles itself once the renderer is ready (`data-arrival`): clouds from both sides, the garden, the
     trees, the house zooming in, fence, pillars and gate leaves one by one from the sides, the peonies, the doves, and
     last the words, with the names written by hand. A tap anywhere (or moving focus to the button) completes it at
     once. Its last frame is the first frame of the renderer's cover stage, in the same geometry. --}}
<div class="pmo-scene" data-peony-manor-opening data-opening-assembles>
    <img class="pmo-sky" src="{{ $pmArt }}pm-sky-clear.webp" alt="" aria-hidden="true" fetchpriority="high" decoding="async">
    <div class="pmo-composition">
        <span class="pmo-in pmo-stage-cloud-left" aria-hidden="true"><img class="pmo-drift" src="{{ $pmArt }}pm-cloud-left.webp" alt=""></span>
        <span class="pmo-in pmo-stage-cloud-right" aria-hidden="true"><img class="pmo-drift" src="{{ $pmArt }}pm-cloud-left.webp" alt=""></span>
        <span class="pmo-in pmo-stage-cloud-small" aria-hidden="true"><img class="pmo-drift" src="{{ $pmArt }}pm-cloud-small.webp" alt=""></span>
        <span class="pmo-in pmo-stage-manor" aria-hidden="true"><img src="{{ $pmArt }}pm-manor.webp" alt=""></span>
        <span class="pmo-in pmo-stage-garden" aria-hidden="true"><img src="{{ $pmArt }}pm-garden.webp" alt=""></span>
        <span class="pmo-in pmo-stage-tree pmo-stage-tree-left" aria-hidden="true"><img class="pmo-sway" src="{{ $pmArt }}pm-tree.webp" alt=""></span>
        <span class="pmo-in pmo-stage-tree pmo-stage-tree-right" aria-hidden="true"><img class="pmo-sway" src="{{ $pmArt }}pm-tree.webp" alt=""></span>
        <span class="pmo-in pmo-stage-fountain" aria-hidden="true"><img src="{{ $pmArt }}pm-fountain.webp" alt=""></span>
        <div class="pmo-gate" aria-hidden="true">
            <span class="pmo-in pmo-gate-fence pmo-gate-fence-left"><img src="{{ $pmArt }}pm-fence.webp" alt=""></span>
            <span class="pmo-in pmo-gate-fence pmo-gate-fence-right"><img src="{{ $pmArt }}pm-fence.webp" alt=""></span>
            <span class="pmo-in pmo-gate-leaf pmo-gate-leaf-left"><img src="{{ $pmArt }}pm-gate-leaf.webp" alt=""></span>
            <span class="pmo-in pmo-gate-leaf pmo-gate-leaf-right"><img src="{{ $pmArt }}pm-gate-leaf.webp" alt=""></span>
            <span class="pmo-in pmo-gate-pillar pmo-gate-pillar-left"><img src="{{ $pmArt }}pm-gate-pillar.webp" alt=""></span>
            <span class="pmo-in pmo-gate-pillar pmo-gate-pillar-right"><img src="{{ $pmArt }}pm-gate-pillar.webp" alt=""></span>
        </div>
        <span class="pmo-in pmo-stage-border" aria-hidden="true"><img class="pmo-sway" src="{{ $pmArt }}pm-peony-border.webp" alt=""></span>
        <span class="pmo-in pmo-stage-cluster pmo-stage-cluster-left" aria-hidden="true"><img class="pmo-sway" src="{{ $pmArt }}pm-peony-cluster.webp" alt=""></span>
        <span class="pmo-in pmo-stage-cluster pmo-stage-cluster-right" aria-hidden="true"><img class="pmo-sway" src="{{ $pmArt }}pm-peony-cluster.webp" alt=""></span>
        @foreach([1, 2, 3] as $pmDove)
            <span class="pmo-dove pmo-stage-dove pmo-stage-dove-{{ $pmDove }}" aria-hidden="true"><i><b><img src="{{ $pmArt }}pm-dove-flight.webp" alt=""></b></i></span>
        @endforeach
        <div class="pmo-stage-copy">
            <p class="pmo-stage-invite">@foreach($pmInvite as $word)<span class="pmo-word" style="--at:{{ $word['at'] }}ms">{{ $word['text'] }}</span> @endforeach</p>
            <p class="pmo-stage-title">@foreach($pmTitle as $word)<span class="pmo-word" style="--at:{{ $word['at'] }}ms">{{ $word['text'] }}</span> @endforeach</p>
            <h1 class="pmo-stage-names" aria-label="{{ $pmBride }} &amp; {{ $pmGroom }}">
                <svg class="pmo-names" aria-hidden="true" style="--size:{{ $pmSize }}cqw">
                    @foreach($pmNames as [$who, $x, $y, $letters])
                        <mask id="pmo-pen-{{ $who }}" maskUnits="userSpaceOnUse" x="-50%" y="-50%" width="200%" height="200%"><text @class(['pmo-pen', 'pmo-names-amp' => $who === 'amp']) x="{{ $x }}" y="{{ $y }}">@foreach($letters as $letter)<tspan style="--at:{{ $letter['at'] }}ms;--time:{{ $letter['time'] }}ms;--length:{{ $letter['length'] }}em">{{ $letter['text'] }}</tspan>@endforeach</text></mask>
                        <g mask="url(#pmo-pen-{{ $who }})"><text @class(['pmo-names-amp' => $who === 'amp']) x="{{ $x }}" y="{{ $y }}">{{ $who === 'bride' ? $pmBride : ($who === 'groom' ? $pmGroom : '&') }}</text></g>
                    @endforeach
                </svg>
            </h1>
            <time class="pmo-stage-date" datetime="{{ $config['weddingDate'] ?? '' }}">@foreach($pmDate as $word)<span class="pmo-word" style="--at:{{ $word['at'] }}ms">{{ $word['text'] }}</span> @endforeach</time>
        </div>
        <div class="pmo-card" style="--at:{{ $pmCard }}ms">
            <p class="pmo-guest"><small>{{ $english ? 'Dear' : 'Kepada Yth.' }}</small>{{ $guest }}</p>
            <button type="button" class="pmo-button" data-opening-button disabled>{{ $english ? 'Open Invitation' : 'Buka Undangan' }}</button>
            @if($mode === 'catalog')<p class="pmo-demo">{{ $english ? 'Warisan preview · Fictional details' : 'Preview Warisan · Data ilustratif' }}</p>@endif
        </div>
    </div>
</div>
