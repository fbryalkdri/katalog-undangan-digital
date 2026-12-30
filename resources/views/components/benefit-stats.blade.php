@props(['title', 'description'])
@php($captureLocale = app()->getLocale() === 'en' ? 'en' : 'id')
<section id="benefit" class="site-benefit" aria-labelledby="benefit-heading">
    <div class="container">
        <h2 id="benefit-heading">{{ $title }}</h2>
        <p class="lead">{{ $description }}</p>
        <figure class="site-dashboard">
            <picture>
                <source media="(max-width: 47.99rem)" srcset="{{ asset('assets/showcase/dashboard-ringkasan-'.$captureLocale.'.webp') }}" width="780" height="1688">
                <img src="{{ asset('assets/showcase/dashboard-desktop-'.$captureLocale.'.webp') }}" alt="{{ __('Dashboard Contoh dengan pilihan isi undangan, tampilan, tamu, dan bagikan') }}" width="1920" height="1020" loading="lazy" decoding="async">
            </picture>
            <figcaption>{{ __('Tampilan dashboard dengan data contoh.') }}</figcaption>
        </figure>
    </div>
</section>
