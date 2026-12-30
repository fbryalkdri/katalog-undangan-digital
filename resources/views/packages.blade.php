<x-layout :title="__('Pilih paket')" :text-morph="false">
    <section id="package" class="site-packages package-page" aria-labelledby="package-heading">
        <div class="container">
            <x-order-steps :current="2" :theme="$selectedTheme" />
            <h1 id="package-heading">{{ __('Pilih paket') }}</h1>
            <div class="package-design">
                @if($selectedTheme->catalogPreviewUrl())<img src="{{ $selectedTheme->catalogPreviewUrl() }}" alt="" width="1080" height="1350">@endif
                <p><span>{{ __('Desain pilihan Anda') }}</span><strong>{{ $selectedTheme->name }}</strong><a class="site-link" href="{{ route('catalog') }}">{{ __('Ganti desain') }}</a></p>
            </div>
            <x-package-choices :plans="$plans" :package-features="$packageFeatures" :selected-theme="$selectedTheme" />
        </div>
    </section>
</x-layout>
