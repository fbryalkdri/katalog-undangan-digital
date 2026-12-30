@props(['plan', 'features', 'from' => null, 'selectedTheme' => null])
<article class="plan-card" id="package-plan-{{ $plan->id }}" aria-labelledby="plan-name-{{ $plan->id }}">
    <header>
        <h3 id="plan-name-{{ $plan->id }}">{{ $plan->name }}</h3>
        @if($plan->original_price !== null && $plan->original_price > $plan->price)
            <p class="plan-original"><span class="sr-only">{{ __('Harga sebelum diskon') }} </span><del>Rp{{ number_format($plan->original_price, 0, ',', '.') }}</del></p>
        @endif
        <p class="plan-price">Rp{{ number_format($plan->price, 0, ',', '.') }}</p>
    </header>
    <dl>
        <div><dt>{{ __('Masa aktif') }}</dt><dd>{{ $plan->duration_years ? __(':years tahun', ['years' => $plan->duration_years]) : __('Selamanya') }}</dd></div>
        <div><dt>{{ __('Galeri foto') }}</dt><dd>{{ isset($plan->limits['photos']) ? __(':count foto', ['count' => $plan->limits['photos']]) : __('Tanpa batas') }}</dd></div>
    </dl>
    @if($from)
        <p class="plan-from">{{ __('Semua isi :name, ditambah:', ['name' => $from]) }}</p>
    @endif
    @if(count($features) > 0)
        <ul>
            @foreach($features as $feature)
                <li>{{ __($feature) }}</li>
            @endforeach
        </ul>
    @endif
    <a class="site-button" href="{{ $selectedTheme ? route('checkout', ['paket' => $plan->slug, 'tema' => $selectedTheme->slug]) : route('catalog', ['paket' => $plan->slug]) }}">{{ __('Pilih') }} {{ $plan->name }}</a>
</article>
