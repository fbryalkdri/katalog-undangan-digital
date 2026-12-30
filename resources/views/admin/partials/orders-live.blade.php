<div data-admin-live="orders">
    <p class="admin-list-total">{{ number_format($orders->total(), 0, ',', '.') }} pesanan{{ $filters['q'] || $filters['publication'] || $filters['payment'] ? ' sesuai pencarian' : '' }}</p>
    <ul class="admin-orders">
        @forelse($orders as $order)
            @php($invitation = $order->invitation)
            @php($isPublic = $invitation?->published_at && !$invitation->isExpired() && $order->allowsInvitationAccess())
            @php($confirmation = $order->isManualTransfer() ? $order->latestPaymentConfirmation : null)
            @php($needsReview = $order->status === 'awaiting_confirmation' && $confirmation?->status === 'pending')
            @php($paymentLabel = !config('contoh.payments_enabled') && in_array($order->status, ['pending', 'preview']) ? 'Akses langsung' : config('contoh.admin_order_labels.'.$order->status, 'Status lainnya'))
            <li>
                <details class="admin-order" @if($confirmation && old('confirmation_id') == $confirmation->id && $errors->any()) open @endif>
                    <summary @if($needsReview) data-pending="true" @endif>
                        <span class="admin-order-name"><strong>{{ $order->user->name }}</strong><small>{{ $order->created_at->format('d/m/Y') }}</small></span>
                        <span class="admin-order-plan">{{ $order->plan_snapshot['name'] }}<small>Rp{{ number_format($order->total, 0, ',', '.') }}</small></span>
                        <span class="admin-status-group">@if($order->is_demo)<span class="admin-status" data-status="demo">Simulasi</span>@endif<span class="admin-status" data-status="{{ $order->status }}">{{ $isPublic ? 'Terbit' : $paymentLabel }}</span></span>
                        <span class="admin-order-open">{{ $needsReview ? 'Periksa pembayaran' : 'Lihat detail' }}</span>
                    </summary>
                    <div class="admin-order-body">
                        @if($confirmation)@include('admin.sections.payment-review')@endif
                        <dl class="admin-facts">
                            <div><dt>Undangan</dt><dd>{{ $invitation?->details['title'] ?? 'Belum dibuat' }}@if($invitation)<small>/u/{{ $invitation->slug }}</small>@endif</dd></div>
                            @if($invitation)<div><dt>Status undangan</dt><dd>{{ !$invitation->published_at ? 'Belum terbit' : ($invitation->isExpired() ? 'Masa aktif berakhir' : ($isPublic ? 'Terbit' : 'Akses belum aktif')) }}</dd></div>@endif
                            <div><dt>Pembayaran</dt><dd>{{ $paymentLabel }}</dd></div>
                            <div><dt>Email</dt><dd>{{ $order->user->email }}</dd></div>
                            <div><dt>Kode pesanan</dt><dd>{{ $order->reference }}</dd></div>
                        </dl>
                        @if($invitation?->published_at)
                            <div class="admin-order-links">
                                @if($isPublic)<a class="text-link" href="{{ route('invitations.show', $invitation->slug) }}" target="_blank" rel="noopener">Lihat undangan</a>@endif
                                <details class="admin-hide-confirmation"><summary>Sembunyikan undangan</summary>
                                    <p>Undangan {{ $invitation->slug }} tidak dapat dibuka tamu setelah disembunyikan.</p>
                                    <form method="POST" action="{{ route('admin.invitations.unpublish', $invitation) }}">@csrf @method('DELETE')<button class="admin-danger-button" type="submit">Ya, sembunyikan</button></form>
                                </details>
                            </div>
                        @endif
                    </div>
                </details>
            </li>
        @empty
            <li class="admin-empty">{{ $filters['q'] !== '' || $filters['publication'] !== '' || $filters['payment'] !== '' ? 'Tidak ada pesanan yang sesuai. Coba kata pencarian atau filter lain.' : 'Belum ada pesanan.' }}</li>
        @endforelse
    </ul>
    <x-admin-pagination :paginator="$orders" />
</div>
