<x-error-state code="404" heading="Halaman belum ditemukan." message="Mungkin tautannya berubah, atau alamatnya belum tepat. Mari kembali menemukan jalan menuju hari istimewa Anda." art="missing">
    <div class="contoh-state-actions"><a class="contoh-state-button" href="/">{{ __('Kembali ke beranda') }}</a><a class="contoh-state-link" href="{{ route('catalog') }}">{{ __('Lihat koleksi undangan') }}</a></div>
    <p class="contoh-error-note">{{ __('Mencari undangan? Periksa kembali tautan yang dibagikan oleh pasangan.') }}</p>
</x-error-state>
