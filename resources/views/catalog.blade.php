<x-layout :title="__('Katalog undangan')" :text-morph="false">
    @inject('thumbnailDelivery', 'App\Services\ThemeThumbnail')
    @push('metadata')
        {{-- Phones and tablets page through six designs (two columns, three rows); desktops through eight (four columns, two rows). --}}
        <script nonce="{{ request()->attributes->get('csp_nonce') }}" data-per-page="{{ $themes->perPage() }}" data-first-item="{{ $themes->firstItem() ?? 1 }}">
            (function (script) {
                var query = window.matchMedia('(max-width: 63.99rem)');
                var remember = function () { document.cookie = 'contoh_catalog_density=' + (query.matches ? 'compact' : 'regular') + '; path=/; max-age=31536000; samesite=lax'; };
                remember();
                if (query.addEventListener) { query.addEventListener('change', remember); }
                var wanted = query.matches ? 6 : 8;
                var drawn = Number(script.dataset.perPage);
                if (wanted === drawn || document.cookie.indexOf('contoh_catalog_density=') === -1) { return; }
                try { if (sessionStorage.getItem('contoh_catalog_density_reload') === location.href) { return; } sessionStorage.setItem('contoh_catalog_density_reload', location.href); } catch (error) { return; }
                var url = new URL(location.href);
                var page = Math.ceil(Number(script.dataset.firstItem) / wanted);
                if (page > 1) { url.searchParams.set('page', page); } else { url.searchParams.delete('page'); }
                location.replace(url.toString());
            })(document.currentScript);
        </script>
    @endpush
    <div class="container catalog-page" data-catalog-page>
        <div class="catalog-head">
            <h1>{{ __('Katalog undangan') }}</h1>
            @if($chosenPlan)<p>{{ __('Paket :plan sudah dipilih. Sekarang pilih desainnya.', ['plan' => $chosenPlan->name]) }}</p>@endif
        </div>

        <nav class="filter-bar" aria-label="{{ __('Kategori desain') }}">
            <div class="filters">
                @foreach(['Semua', 'Populer', 'Minimalis', 'Floral', 'Elegan', 'Adat'] as $category)
                    @continue($category === 'Populer' && !$hasPopularThemes && $filter !== 'Populer')
                    <a class="filter {{ $filter === $category ? 'active' : '' }}" href="{{ route('catalog', ['kategori' => $category, 'paket' => $chosenPlan?->slug]) }}" @if($filter === $category) aria-current="page" @endif>
                        <span>{{ __($category) }}</span>
                    </a>
                @endforeach
            </div>
        </nav>

        <div class="theme-grid">
            @forelse($themes as $theme)
                @php($previewUrl = route('preview', ['theme' => $theme->slug, ...$catalogContext]))
                @php($previewImage = $theme->catalogPreviewUrl())
                @php($publishedImage = $thumbnailDelivery->publishedUrl($theme))
                <article class="theme-card" id="theme-{{ $theme->slug }}" aria-labelledby="theme-name-{{ $theme->slug }}">
                    <div class="theme-card-cover" id="cover-{{ $theme->slug }}">
                        @if($previewImage)
                            @if($publishedImage)<picture><source srcset="{{ $publishedImage }}">@endif
                            <img class="catalog-thumbnail" src="{{ $previewImage }}" alt="{{ __('Tampilan undangan :name', ['name' => $theme->name]) }}" width="1080" height="1350" loading="{{ $loop->index < 4 ? 'eager' : 'lazy' }}" decoding="async" @if($loop->first) fetchpriority="high" @endif>
                            @if($publishedImage)</picture>@endif
                        @elseif($theme->thumbnail_removed)
                            <span class="catalog-thumbnail-empty">{{ __('Gambar belum tersedia') }}</span>
                        @else
                            <x-theme-art :design="$theme->design" :name="$theme->name" />
                        @endif
                    </div>
                    <div class="theme-card-meta">
                        <h2 id="theme-name-{{ $theme->slug }}">{{ $theme->name }}</h2>
                    </div>
                    <div class="theme-card-actions">
                        <a class="site-link catalog-example" id="example-{{ $theme->slug }}" href="{{ $previewUrl }}" target="_blank" rel="opener" data-catalog-preview aria-label="{{ __('Lihat contoh') }} {{ $theme->name }} — {{ __('Terbuka di tab baru') }}">{{ __('Lihat contoh') }}</a>
                        <a class="site-link catalog-choose" href="{{ $theme->chooseUrl($chosenPlan) }}" data-catalog-choose aria-label="{{ __('Pilih desain :name', ['name' => $theme->name]) }}">{{ __('Pilih desain') }}</a>
                    </div>
                </article>
            @empty
                <div class="empty-state">
                    <h2>{{ __('Desain sedang disiapkan.') }}</h2>
                    <p>{{ __('Coba kategori lain untuk menemukan desain Anda.') }}</p>
                    <a class="text-link" href="{{ route('catalog') }}">{{ __('Lihat semua desain') }}</a>
                </div>
            @endforelse
        </div>

        {{ $themes->links('components.catalog-pagination') }}
    </div>
</x-layout>
