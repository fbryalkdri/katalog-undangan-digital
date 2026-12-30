<x-layout :title="__('Undangan Digital Contoh untuk Anda')" :append-brand="false" :text-morph="false">
    @push('metadata')
        @php
            $productData = ['@context' => 'https://schema.org', '@graph' => $plans->map(fn ($plan) => [
                '@type' => 'Product', 'name' => 'Contoh '.$plan->name,
                'description' => __('Undangan digital'), 'image' => asset('assets/logo.png'),
                'offers' => ['@type' => 'Offer', 'priceCurrency' => 'IDR', 'price' => $plan->price,
                    'url' => route('checkout', ['paket' => $plan->slug]), 'availability' => 'https://schema.org/InStock'],
            ])->all()];
        @endphp
        <script type="application/ld+json" nonce="{{ request()->attributes->get('csp_nonce') }}">@json($productData)</script>
    @endpush
    @php
        $heroTitle = (string) $copy['hero_title'];
        $heroBreak = mb_strpos($heroTitle, ', ');
        $heroLead = $heroBreak === false ? $heroTitle : mb_substr($heroTitle, 0, $heroBreak + 1);
        $heroAccent = $heroBreak === false ? '' : mb_substr($heroTitle, $heroBreak + 1);
    @endphp
    <section class="site-hero design-hero photo-hero" aria-labelledby="hero-heading">
        <picture @class(['site-hero-photo', 'is-uploaded' => $heroImageUrl]) data-slot="hero" data-kind="photo" data-alt="{{ __('Foto pasangan') }}">
            @if(!$heroImageUrl)<source media="(max-width:767px)" srcset="{{ asset('assets/home-opening-small.webp') }}">@endif
            <img src="{{ $heroImageUrl ?? asset('assets/home-opening.webp') }}" alt="" width="1920" height="1280" fetchpriority="high">
        </picture>
        <div class="container site-hero-copy">
            <h1 id="hero-heading"><span>{{ $heroLead }}</span>@if($heroAccent !== '') <em>{{ ltrim($heroAccent) }}</em>@endif</h1>
            <div class="site-actions">
                <a class="site-button" href="{{ route('catalog') }}">{{ __('Pilih desain undangan') }}</a>
                <a class="site-link" href="#package">{{ __('Lihat paket & harga') }}</a>
            </div>
        </div>
    </section>
    <section id="catalog" class="home-designs" aria-labelledby="catalog-heading">
        <div class="container">
            <h2 id="catalog-heading" class="preserve-lines">{{ $copy['catalog_title'] }}</h2>
            <p class="lead">{{ $copy['catalog_description'] }}</p>
            @if($featuredThemes->isNotEmpty())
                <ul class="home-designs-list">
                    @foreach($featuredThemes as $theme)
                        <li>
                            <img src="{{ $theme->catalogPreviewUrl() }}" alt="{{ __('Tampilan undangan :name', ['name' => $theme->name]) }}" width="1080" height="1350" loading="lazy" decoding="async">
                            <span>{{ $theme->name }}</span>
                        </li>
                    @endforeach
                </ul>
            @endif
            <div class="home-designs-actions">
                <a class="site-button" href="{{ route('catalog') }}">{{ __('Lihat semua desain') }}</a>
                @if($sampleTheme)
                    <a class="site-button site-button-quiet" href="{{ route('preview', ['theme' => $sampleTheme->slug]) }}" target="_blank" rel="noopener">{{ __('Buka contoh undangan') }}<span class="visually-hidden">, {{ __('terbuka di tab baru') }}</span></a>
                @endif
            </div>
        </div>
    </section>
    <section id="process" class="site-process" aria-labelledby="process-heading">
        <div class="container site-rows">
            <div class="site-rows-head">
                <h2 id="process-heading">{{ __('Cara memesan') }}</h2>
            </div>
            <ol class="site-steps">
                @foreach($copy['process'] as $item)
                    <li class="process-item"><h3>{{ $item['title'] }}</h3><p>{{ $item['text'] }}</p></li>
                @endforeach
            </ol>
        </div>
    </section>
    <x-benefit-stats :title="$copy['benefit_title']" :description="$copy['benefit_description']" />
    <x-review-stream :reviews="$copy['reviews']" />
    <section id="package" class="site-packages" aria-labelledby="package-heading">
        <div class="container">
            <div class="site-split-head">
                <h2 id="package-heading" class="preserve-lines">{{ $copy['package_title'] }}</h2>
                <p class="lead">{{ $copy['package_description'] }}</p>
            </div>
            <x-package-choices :plans="$plans" :package-features="$packageFeatures" />
        </div>
    </section>
    <x-watermelon-faq :items="$copy['faq']" />
    <section class="home-closing" aria-labelledby="closing-heading">
        <img class="home-closing-photo" src="{{ asset('assets/home-closing.webp') }}" alt="" width="1920" height="1280" loading="lazy" decoding="async">
        <div class="container">
            <h2 id="closing-heading">{{ __('Mulai dari desain yang Anda suka.') }}</h2>
            <a class="site-button" href="{{ route('catalog') }}">{{ __('Pilih desain undangan') }}</a>
        </div>
    </section>
</x-layout>
