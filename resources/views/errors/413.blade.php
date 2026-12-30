<x-error-state code="413" heading="Ukuran unggahan terlalu besar" message="Total file melebihi batas server. Kurangi jumlah file atau unggah foto, musik, dan video secara bertahap." art="server">
    <div class="contoh-state-actions"><a class="contoh-state-button" href="{{ $returnUrl }}">{{ __(str_contains($returnUrl, '/edit') ? 'Buka editor undangan' : 'Kembali ke dashboard') }}</a></div>
    <p class="contoh-error-note">{{ __('Perubahan terakhir belum tersimpan. Jika formulir sebelumnya masih terbuka, gunakan tombol Kembali pada browser untuk memeriksa isian; file mungkin perlu dipilih ulang.') }}</p>
</x-error-state>
