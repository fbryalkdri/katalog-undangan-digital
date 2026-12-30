<aside class="contoh-site-loader" data-site-loading hidden role="status" aria-live="polite" aria-atomic="true">
    <div class="contoh-site-loader__body">
        <img class="contoh-site-loader__art" src="{{ asset('assets/states/state-loading.webp') }}" alt="" width="144" height="144">
        <div class="contoh-site-loader__identity">
            <span class="contoh-state-wordmark" role="img" aria-label="Contoh"></span>
            <svg class="contoh-journey" viewBox="0 0 200 24" fill="none" aria-hidden="true"><path d="M2 17C34 17 39 4 75 4s43 16 77 16 32-12 46-12" pathLength="1"/><circle r="2.5"/></svg>
            <span class="contoh-site-loader__journey" aria-hidden="true">your journey</span>
            <p data-site-loading-label>{{ __('Memuat halaman Anda…') }}</p>
        </div>
        <button class="contoh-loader-dismiss" type="button" data-dismiss-site-loading hidden>{{ __('Tutup indikator') }}</button>
    </div>
</aside>
