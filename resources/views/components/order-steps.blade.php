@props(['current', 'theme' => null, 'locked' => false])
{{-- The four ordering steps; finished ones link back until the order exists. --}}
@php($steps = ['Desain' => route('catalog'), 'Paket' => $theme ? route('packages', ['tema' => $theme->slug]) : route('catalog'), 'Data acara' => null])
@if(config('contoh.payments_enabled'))@php($steps['Pembayaran'] = null)@endif
<nav class="order-steps" aria-label="{{ __('Langkah pemesanan') }}">
    <ol>
        @foreach($steps as $label => $url)
            <li @class(['is-done' => $loop->iteration < $current, 'is-current' => $loop->iteration === $current]) @if($loop->iteration === $current) aria-current="step" @endif>
                <span class="order-steps-mark" aria-hidden="true">@if($loop->iteration < $current)<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.75"><path d="m3.5 8.5 3 3 6-7"/></svg>@else{{ $loop->iteration }}@endif</span>
                @if($url && ! $locked && $loop->iteration < $current)<a href="{{ $url }}">{{ __($label) }}</a>@else<span>{{ __($label) }}</span>@endif
                @if($loop->iteration < $current)<span class="visually-hidden">{{ __('Selesai') }}</span>@endif
            </li>
        @endforeach
    </ol>
</nav>
