@props(['title' => 'Undangan Digital', 'appendBrand' => true, 'bare' => false, 'language' => null, 'customerAuth' => false, 'inlineNotifications' => false, 'textMorph' => true, 'description' => null, 'socialImage' => null])
@php($pageTitle = $appendBrand ? $title.' | Contoh' : $title)
@php($siteRedesign = request()->routeIs('home', 'home.en', 'catalog', 'packages', 'ordering-guide', 'login', 'register', 'password.*', 'verification.notice', 'checkout', 'orders.show', 'orders.receipt', 'payments.demo'))
@php($formPage = $siteRedesign && !request()->routeIs('home', 'home.en', 'catalog', 'packages'))
<!DOCTYPE html>
<html lang="{{ $language ?? app()->getLocale() }}" data-site-shell @if($textMorph) data-text-morph-site @endif data-restore-language="{{ request()->routeIs('home') && !request()->attributes->get('site_locale_explicit') ? 'true' : 'false' }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{{ $pageTitle }}</title>
    <link rel="icon" type="image/png" sizes="64x64" href="{{ asset('assets/contoh-favicon.png') }}?v=2">
    <meta name="description" content="{{ $description ?? __('Undangan digital personal untuk hari istimewa Anda. Temukan desain, pilih paket, dan bagikan kisah bersama Contoh.') }}">
    <meta property="og:title" content="{{ $pageTitle }}">
    <meta property="og:image" content="{{ $socialImage['url'] ?? asset('assets/logo.png') }}">
    @if($socialImage)
        <meta property="og:image:width" content="{{ $socialImage['width'] }}">
        <meta property="og:image:height" content="{{ $socialImage['height'] }}">
    @endif
    <meta property="og:type" content="website">
    <link rel="alternate" hreflang="id" href="{{ route('home', ['lang' => 'id']) }}">
    <link rel="alternate" hreflang="en" href="{{ route('home.en') }}">
    <link rel="preload" href="{{ asset('assets/fonts/NotoSerifDisplay-latin.woff2') }}" as="font" type="font/woff2" crossorigin>
    <link rel="preload" href="{{ asset('assets/fonts/MazzardM-Regular.otf') }}" as="font" type="font/otf" crossorigin>
    @if(file_exists(public_path('hot')) || file_exists(public_path('build/manifest.json')))
        @vite(['resources/css/app.css', 'resources/js/app.js'])
    @else
        <link rel="stylesheet" href="{{ asset('assets/contoh.css') }}">
        <script src="{{ asset('assets/contoh.js') }}" defer></script>
    @endif
    <link rel="stylesheet" href="{{ asset('assets/site-states.css') }}?v={{ filemtime(public_path('assets/site-states.css')) }}">
    <link rel="stylesheet" href="{{ asset('assets/customer-guidance.css') }}?v={{ filemtime(public_path('assets/customer-guidance.css')) }}">
    <script src="{{ asset('assets/site-states.js') }}?v={{ filemtime(public_path('assets/site-states.js')) }}"></script>
    @if($textMorph)
        <link rel="stylesheet" href="{{ asset('assets/text-morph.css') }}?v={{ filemtime(public_path('assets/text-morph.css')) }}">
        <script src="{{ asset('assets/text-morph.js') }}?v={{ filemtime(public_path('assets/text-morph.js')) }}" async></script>
    @endif
    @stack('metadata')
    @if($siteRedesign)
        <link rel="stylesheet" href="{{ asset('assets/site/contoh-site.css') }}?v={{ filemtime(public_path('assets/site/contoh-site.css')) }}">
        <link rel="stylesheet" href="{{ asset('assets/site/light.css') }}?v={{ filemtime(public_path('assets/site/light.css')) }}">
    @endif
</head>
<body @class(['customer-auth-body' => $customerAuth, 'contoh-site' => $siteRedesign, 'home-light' => request()->routeIs('home', 'home.en'), 'catalog-light' => request()->routeIs('catalog'), 'package-light' => request()->routeIs('packages'), 'form-light' => $formPage])>
    <x-site-loading />
    @unless(request()->routeIs('home', 'home.en'))
        <a class="skip-link" href="#main">{{ __('Lewati ke isi halaman') }}</a>
    @endunless
    @if(!$customerAuth && !$bare)
    <header class="site-header minimal-header {{ request()->routeIs('home', 'home.en') ? 'over-hero-page' : '' }}">
        <div class="container header-inner">
            <a href="{{ route('home') }}" class="brand" aria-label="{{ __('Contoh beranda') }}"><img src="{{ asset('assets/contoh-wordmark.webp') }}" alt="Contoh" width="150" height="72"></a>
            <a class="nav-account" href="{{ auth('web')->check() ? route('dashboard') : route('login') }}" aria-label="{{ auth('web')->check() ? __('Dashboard') : __('Masuk') }}"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/></svg></a>
            <button class="menu-toggle" type="button" data-menu-toggle aria-expanded="false" aria-controls="main-nav" aria-label="{{ __('Menu utama') }}"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 8h18"/><path d="M3 16h18"/></svg></button>
            <nav id="main-nav" class="main-nav" aria-label="{{ __('Navigasi utama') }}"><a href="{{ route('home') }}#benefit">{{ __('Tentang Contoh') }}</a><a href="{{ route('catalog') }}">{{ __('Katalog') }}</a><a href="{{ route('home') }}#package">{{ __('Paket') }}</a><a href="{{ route('ordering-guide') }}">{{ __('Cara memesan') }}</a><a href="{{ route('home') }}#faq">{{ __('FAQ') }}</a></nav>
        </div>
    </header>
    @endif
    <main id="main">
        @if(!$customerAuth && !$inlineNotifications)<x-flash-notifications />@endif
        {{ $slot }}
    </main>
    @if($customerAuth)
        <footer class="customer-auth-footer">
            <div class="container">
                <span>&copy; {{ date('Y') }} Contoh</span>
                <a href="{{ $whatsappUrl ?? route('home').'#faq' }}">{{ __('Bantuan') }}</a>
                <nav class="auth-language" aria-label="{{ __('Bahasa') }}">
                    <a href="{{ request()->fullUrlWithQuery(['lang' => 'id']) }}" data-site-language="id" @if(app()->getLocale() === 'id') aria-current="page" @endif>ID</a>
                    <span aria-hidden="true">/</span>
                    <a href="{{ request()->fullUrlWithQuery(['lang' => 'en']) }}" data-site-language="en" @if(app()->getLocale() === 'en') aria-current="page" @endif>EN</a>
                </nav>
            </div>
        </footer>
    @elseif(!$bare)
    <footer id="footer" class="site-footer minimal-footer site-statement-footer"><div class="container">
        <div class="footer-content">
            <p class="site-footer-statement">{{ __(str_replace(["\r\n", "\r"], "\n", $siteCopy['footer_description'])) }}</p>
            <nav aria-label="{{ __('Navigasi footer') }}"><a href="{{ route('catalog') }}">{{ __('Katalog') }}</a><a href="{{ route('home') }}#package">{{ __('Paket') }}</a><a href="{{ route('home') }}#faq">{{ __('FAQ') }}</a><a href="{{ route('login') }}">{{ __('Akun pelanggan') }}</a>
            @if($whatsappUrl)<a href="{{ $whatsappUrl }}">{{ __('Hubungi kami') }}</a>@endif
            @if(($contacts['instagram'] ?? null))<a href="https://www.instagram.com/{{ rawurlencode(($contacts['instagram'] ?? null)) }}">Instagram</a>@endif
            @if(($contacts['tiktok'] ?? null))<a href="https://www.tiktok.com/@{{ rawurlencode(($contacts['tiktok'] ?? null)) }}">TikTok</a>@endif
            </nav>
        </div>
        <div class="footer-bottom">
            <a class="brand footer-brand" href="{{ route('home') }}" aria-label="Contoh"><img src="{{ asset('assets/contoh-wordmark.webp') }}" alt="Contoh" width="160" height="80" loading="lazy"></a>
            <span>&copy; {{ date('Y') }} Contoh. {{ __('Hak cipta dilindungi.') }}</span>
            <div class="language-switch" aria-label="{{ __('Bahasa') }}"><a href="{{ route('home', ['lang' => 'id']) }}" data-site-language="id" aria-current="{{ app()->getLocale() === 'id' ? 'true' : 'false' }}">ID</a><span aria-hidden="true">/</span><a href="{{ route('home.en') }}" data-site-language="en" aria-current="{{ app()->getLocale() === 'en' ? 'true' : 'false' }}">EN</a></div>
        </div>
    </div></footer>
    @endif
</body>
</html>
