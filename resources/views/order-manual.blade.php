<x-layout :title="__('Pembayaran transfer rekening')" :text-morph="false">
    @push('metadata')<script defer src="{{ asset('assets/invitation-share.js') }}?v={{ filemtime(public_path('assets/invitation-share.js')) }}"></script>@endpush
    @php($confirmation = $order->latestPaymentConfirmation)
    <section class="payment-workspace">
        <x-order-steps :current="4" locked />
        <header class="customer-page-heading"><h1>{{ __('Pembayaran transfer rekening') }}</h1><p>{{ __('Paket :plan', ['plan' => $order->plan_snapshot['name']]) }} · {{ $order->invitation?->details['title'] ?? __('Undangan digital') }}</p></header>
        <article class="payment-status-card">
            <x-payment-art :state="$order->status" />
            <p class="form-help">{{ __('Nomor pesanan: :reference', ['reference' => $order->reference]) }}</p>
            <h2 data-payment-status data-current-status="{{ $order->status }}" data-status-url="{{ route('orders.status', $order->reference) }}" data-dashboard-url="{{ route('dashboard', ['payment' => 'confirmed']) }}">{{ __(config('contoh.admin_order_labels.'.$order->status, 'Status pembayaran')) }}</h2>
            <p class="payment-total">Rp{{ number_format($order->total, 0, ',', '.') }}</p>
            <p class="form-help" data-payment-feedback data-session-ended="{{ __('Sesi Anda berakhir. Masuk kembali untuk melihat status pembayaran.') }}" data-offline="{{ __('Koneksi pemeriksaan status terputus. Kami akan mencoba lagi otomatis. Anda juga dapat memperbarui halaman pembayaran.') }}" role="status" aria-live="polite">{{ __('Akses editor aktif setelah pembayaran disetujui admin. Halaman ini memperbarui status secara otomatis.') }}</p>

            @if($order->status === 'awaiting_confirmation')
                <p>{{ __('Konfirmasi pembayaran Anda sudah diterima. Admin akan mencocokkan bukti transfer dengan dana yang masuk ke rekening.') }}</p>
                @if($confirmation)
                    <p>{{ __('Pengirim') }}: <strong>{{ $confirmation->sender_name }}</strong> · {{ __('Tanggal transfer') }}: {{ $confirmation->transferred_at->format('d/m/Y') }}</p>
                    <a class="text-link" href="{{ route('orders.payment-proof', [$order->reference, $confirmation]) }}" download>{{ __('Unduh bukti yang dikirim') }}</a>
                @endif
                <p>{{ __('Anda dapat menutup halaman ini dan kembali melalui dashboard. Setelah disetujui, Anda bisa langsung mengedit undangan.') }}</p>
            @elseif(in_array($order->status, ['pending', 'preview', 'payment_rejected'], true))
                @if($order->status === 'payment_rejected')
                    <div class="notice" role="alert"><strong>{{ __('Konfirmasi pembayaran perlu diperbaiki.') }}</strong><p>{{ $confirmation?->review_note }}</p></div>
                    <p>{{ __('Jika Anda sudah transfer, jangan membayar ulang. Periksa alasan admin dan kirim bukti yang benar atau hubungi bantuan.') }}</p>
                @endif
                @if($accountReady && ! $order->payment_account)
                    <p>{{ __('Tampilkan rekening tujuan untuk melanjutkan pembayaran.') }}</p>
                    <form method="POST" action="{{ route('orders.prepare-payment', $order->reference) }}" data-submit-once data-pending-label="{{ __('Menyiapkan rekening…') }}">
                        @csrf
                        <button class="button" type="submit"><span data-submit-label>{{ __('Tampilkan rekening transfer') }}</span></button>
                    </form>
                @elseif($accountReady)
                    <dl class="payment-transfer-details">
                        <div class="summary-row"><dt>{{ __('Bank tujuan') }}</dt><dd><strong>{{ $account['bank_name'] }}</strong></dd></div>
                        <div class="summary-row"><dt>{{ __('Nomor rekening') }}</dt><dd><strong>{{ $account['account_number'] }}</strong><button class="payment-copy" type="button" data-copy-text="{{ $account['account_number'] }}" data-copied-label="{{ __('Tersalin') }}"><span data-share-label aria-live="polite">{{ __('Salin nomor') }}</span></button></dd></div>
                        <div class="summary-row"><dt>{{ __('Atas nama') }}</dt><dd><strong>{{ $account['account_holder'] }}</strong></dd></div>
                    </dl>
                    <ol><li>{{ __('Transfer sesuai total pesanan ke rekening di atas.') }}</li><li>{{ __('Periksa nama penerima dan simpan bukti transfer.') }}</li><li>{{ __('Isi konfirmasi berikut. Admin akan memeriksa pembayaran secara manual.') }}</li></ol>
                    @if(filled($account['instructions'] ?? null))<p>{{ $account['instructions'] }}</p>@endif
                    <form method="POST" action="{{ route('orders.confirm-payment', $order->reference) }}" enctype="multipart/form-data" class="form-stack payment-confirmation-form" data-submit-once data-pending-label="{{ __('Mengirim konfirmasi…') }}">
                        @csrf
                        <h3>{{ __('Konfirmasi pembayaran') }}</h3>
                        <label for="payment-sender">{{ __('Nama pemilik rekening pengirim') }}</label>
                        <input id="payment-sender" name="sender_name" value="{{ old('sender_name', auth()->user()->name) }}" required maxlength="100" autocomplete="name" @error('sender_name') aria-invalid="true" aria-describedby="payment-sender-error" @enderror>
                        @error('sender_name')<span id="payment-sender-error" class="field-error">{{ $message }}</span>@enderror
                        <label for="payment-date">{{ __('Tanggal transfer') }}</label>
                        <input id="payment-date" type="date" name="transferred_at" value="{{ old('transferred_at') }}" max="{{ today()->format('Y-m-d') }}" required @error('transferred_at') aria-invalid="true" aria-describedby="payment-date-error" @enderror>
                        @error('transferred_at')<span id="payment-date-error" class="field-error">{{ $message }}</span>@enderror
                        <label for="payment-proof">{{ __('Bukti transfer') }}</label>
                        <input id="payment-proof" type="file" name="proof" accept="image/jpeg,image/png,image/webp" required aria-describedby="payment-proof-help{{ $errors->has('proof') ? ' payment-proof-error' : '' }}" @error('proof') aria-invalid="true" @enderror>
                        <p id="payment-proof-help" class="form-help">{{ __('JPG, PNG, atau WebP, maksimal 5 MB. Bukti hanya dapat diakses oleh Anda dan admin. Pilih ulang file jika konfirmasi belum berhasil dikirim.') }}</p>
                        @error('proof')<span id="payment-proof-error" class="field-error">{{ $message }}</span>@enderror
                        <button class="button" type="submit"><span data-submit-label>{{ __('Kirim konfirmasi pembayaran') }}</span></button>
                    </form>
                @else
                    <p>{{ __('Rekening pembayaran sedang disiapkan. Pesanan Anda sudah tersimpan. Hubungi layanan Contoh sebelum melakukan transfer.') }}</p>
                @endif
            @else
                <p>{{ __('Pesanan ini tidak menerima konfirmasi pembayaran baru. Hubungi layanan Contoh untuk bantuan.') }}</p>
            @endif
            <div class="card-actions"><a class="text-link" href="{{ route('orders.show', $order->reference) }}">{{ __('Perbarui status') }}</a>
                @if(filled($contacts['whatsapp'] ?? null))<a class="text-link" href="{{ $whatsappUrl }}?text={{ rawurlencode('Halo Contoh, saya membutuhkan bantuan konfirmasi transfer pesanan '.$order->reference) }}">{{ __('Hubungi bantuan') }}</a>@endif
            </div>
        </article>
        <div class="card-actions"><a class="text-link" href="{{ route('dashboard') }}">{{ __('Kembali ke dashboard') }}</a></div>
    </section>
</x-layout>
