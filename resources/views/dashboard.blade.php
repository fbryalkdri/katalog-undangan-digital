<x-customer-workspace title="Dashboard">
    <section class="customer-dashboard">
        @php
            $confirmedPayment = (request()->query('payment') === 'confirmed' || session('payment_confirmed'))
                ? $orders->first(fn ($order) => $order->isPaid()) : null;
            $customerName = trim(strtok((string) auth()->user()->name, ' ') ?: '');
        @endphp
        @if($confirmedPayment)
            <section class="contoh-payment-success" data-payment-success role="status" aria-live="polite">
                <x-payment-art state="paid" />
                <div><h2>{{ __($confirmedPayment->is_demo ? 'Simulasi pembayaran berhasil.' : 'Pembayaran berhasil.') }}</h2><p>{{ __($confirmedPayment->is_demo ? 'Simulasi selesai tanpa memindahkan uang. Anda dapat mencoba editor undangan.' : 'Terima kasih. Undangan Anda sudah aktif dan siap dilengkapi melalui editor.') }}</p></div>
            </section>
        @endif
        <div class="customer-page-heading customer-dashboard-heading">
            <div>
                @if($customerName !== '')<p class="customer-greeting">{{ __('Halo, :name.', ['name' => $customerName]) }}</p>@endif
                <h1>{{ __('Undangan Anda') }}</h1>
            </div>
        </div>
        @unless(auth()->user()->hasVerifiedEmail())
            <div class="notice"><p>{{ __('Verifikasi email Anda sebelum melakukan pemesanan.') }}</p><a class="text-link" href="{{ route('verification.notice') }}">{{ __('Verifikasi email') }}</a></div>
        @endunless
        <div class="customer-invitations">
            @forelse($orders as $order)
                @php
                    $invitation = $order->invitation;
                    $summary = $summaries[$order->id];
                    $canEdit = $summary['canEdit'];
                    $readiness = $summary['readiness'];
                    $editUrl = $invitation ? route('invitations.edit', $invitation) : null;
                    $responses = $summary['responses'];
                    $missing = match ($readiness['next']) {
                        null => null,
                        'couple' => 'Lengkapi nama pasangan untuk memulai.',
                        'cover' => 'Lengkapi judul undangan Anda.',
                        default => match (true) {
                            ! $readiness['checks']['date'] && ! $readiness['checks']['venue'] => 'Lengkapi tanggal dan lokasi acara.',
                            ! $readiness['checks']['date'] => 'Lengkapi tanggal acara.',
                            ! $readiness['checks']['venue'] => 'Lengkapi lokasi acara.',
                            default => 'Lengkapi jam acara.',
                        },
                    };
                @endphp
                <article @class(['customer-invitation', 'has-tabbar' => $canEdit && ($inlineEditor['invitation'] ?? null)?->is($invitation)]) data-stage="{{ $summary['stage'] }}">
                    @if($summary['coverUrl'])
                        <figure @class(['customer-template-preview', 'is-own-photo' => $summary['coverIsOwnPhoto']])>
                            <img class="customer-invitation-cover" src="{{ $summary['coverUrl'] }}" alt="" width="1080" height="1350" decoding="async" @unless($loop->first) loading="lazy" @endunless>
                            @unless($summary['coverIsOwnPhoto'])
                                <figcaption><span>{{ __('Contoh desain') }}</span><strong>{{ $invitation->theme->name }}</strong></figcaption>
                            @endunless
                        </figure>
                    @endif
                    <div class="customer-invitation-detail">
                        <header class="customer-invitation-heading">
                            <p class="customer-status" data-stage="{{ $summary['stage'] }}">
                                @if($order->is_demo){{ __('Simulasi') }} · @endif{{ __($summary['statusLabel']) }}
                            </p>
                            <h2>{{ $invitation?->details['title'] ?? __('Undangan Anda') }}</h2>
                            @if($canEdit && $readiness['checks']['date'])<p class="customer-event-date">{{ \Illuminate\Support\Carbon::parse($invitation->details['date'])->locale(app()->getLocale())->translatedFormat('j F Y') }}</p>@endif
                            @if($summary['expiringSoon'] || ($summary['stage'] === 'expired' && $summary['expiresAt']))
                                <p @class(['customer-expiry', 'is-warning' => $summary['expiringSoon']])>{{ $summary['stage'] === 'expired'
                                    ? __('Berakhir :date', ['date' => $summary['expiresAt']->format('d/m/Y')])
                                    : __('Berakhir dalam :days hari (:date)', ['days' => $summary['daysLeft'], 'date' => $summary['expiresAt']->format('d/m/Y')]) }}</p>
                            @endif
                        </header>

                        @if($canEdit)
                            @php
                                $published = $summary['stage'] === 'published';
                                $publicUrl = route('invitations.show', $invitation->slug);
                                $responsesNote = $responses['total'] > 0 ? __(':attending hadir (:guests orang), :declined tidak hadir, :wishes ucapan', ['attending' => $responses['attending'], 'guests' => $responses['attendingGuests'], 'declined' => $responses['declined'], 'wishes' => $responses['wishes']]) : null;
                                $icons = ['data' => 'M5 20h14M7 16l1-4 8-8 3 3-8 8z', 'appearance' => 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01', 'guests' => 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M3 20c0-3.5 2.500-6 6-6s6 2.500 6 6M16 4.500a3.500 3.500 0 0 1 0 6M18 14.500c2 .8 3 2.800 3 5.500', 'publish' => 'M4 12 20 4l-5 16-3.500-6.500zM11.500 13.500 20 4'];
                                $tasks = [
                                    ['label' => 'Isi undangan', 'group' => 'data', 'note' => __($missing ?? 'Nama, acara, foto, dan cerita'), 'section' => $readiness['next'] ?? 'couple', 'next' => $missing !== null],
                                    ['label' => 'Tampilan', 'group' => 'appearance', 'note' => __('Desain, warna, dan musik'), 'section' => 'template', 'next' => false],
                                    ['label' => 'Tamu', 'group' => 'guests', 'note' => $responsesNote ?? __('Nama tamu, tautan, dan jawaban'), 'section' => $responsesNote ? 'responses' : 'share', 'next' => false],
                                ];
                                if (! $published) {
                                    $tasks[] = ['label' => 'Terbitkan', 'group' => 'publish', 'note' => __($missing ? 'Setelah data utama lengkap' : 'Siap diterbitkan untuk tamu'), 'section' => 'publication', 'next' => $missing === null];
                                }
                            @endphp
                            @if(($inlineEditor['invitation'] ?? null)?->is($invitation))
                                @php
                                    $tabs = array_map(fn ($task) => ['label' => $task['label'], 'url' => $editUrl.'#'.$task['section'], 'task' => $task['group'], 'icon' => $icons[$task['group']]], $tasks);
                                    if ($published) {
                                        $tabs[] = ['label' => 'Bagikan', 'share' => $publicUrl, 'title' => $invitation->details['title'] ?? '', 'icon' => $icons['publish']];
                                    }
                                @endphp
                            @endif
                            <div class="customer-invitation-panel" data-invitation-share>
                                <div class="customer-invitation-actions">
                                    <a class="button button-outline" href="{{ $published ? $publicUrl : route('invitations.preview', $invitation) }}" target="_blank" rel="noopener">{{ __($published ? 'Lihat undangan' : 'Lihat pratinjau') }}<span class="sr-only"> {{ __('Terbuka di tab baru') }}</span></a>
                                    @if($published)<button type="button" class="text-link" data-copy-text="{{ $publicUrl }}">{{ __('Salin tautan') }}</button>@endif
                                </div>
                                <nav class="customer-tasks" aria-label="{{ __('Kelola undangan') }}">
                                    @foreach($tasks as $task)
                                        <a @class(['customer-task', 'is-next' => $task['next']]) href="{{ $editUrl }}#{{ $task['section'] }}"><svg class="customer-task-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="{{ $icons[$task['group']] }}"/></svg><span><strong>{{ __($task['label']) }}</strong><small>{{ $task['note'] }}</small></span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></a>
                                    @endforeach
                                    @if($published)
                                        <button type="button" @class(['customer-task', 'is-next' => $missing === null]) data-native-share data-share-url="{{ $publicUrl }}" data-share-title="{{ $invitation->details['title'] ?? '' }}"><svg class="customer-task-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="{{ $icons['publish'] }}"/></svg><span><strong data-share-label>{{ __('Bagikan') }}</strong><small>{{ __('Kirim tautan undangan ke tamu') }}</small></span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></button>
                                    @endif
                                </nav>
                                @if($published)<p class="customer-share-feedback" data-share-feedback role="status" aria-live="polite"></p>@endif
                            </div>
                        @elseif($summary['stage'] === 'expired')
                            <p class="customer-stage-note">{{ __('Undangan tidak lagi tampil untuk tamu. Data dan respons tamu tetap tersimpan.') }}</p>
                        @elseif($summary['canPay'])
                            @php([$paymentNote, $paymentAction] = match ($order->status) {
                                'pending', 'preview' => ['Selesaikan pembayaran agar undangan bisa mulai diisi.', 'Bayar sekarang'],
                                'awaiting_confirmation' => ['Bukti transfer sudah kami terima. Undangan bisa diisi setelah admin menyetujui pembayaran.', 'Lihat status pembayaran'],
                                'payment_rejected' => ['Admin belum bisa menyetujui bukti transfer Anda. Lihat alasannya, lalu kirim bukti yang benar.', 'Perbaiki bukti transfer'],
                                default => ['Pembayaran ini sudah tidak aktif.', 'Lihat pembayaran'],
                            })
                            <p class="customer-stage-note">{{ __($paymentNote) }}</p>
                            <div class="customer-invitation-actions">
                                <a @class(['button', 'button-outline' => ! in_array($order->status, ['pending', 'preview', 'payment_rejected'], true)]) href="{{ route('orders.show', $order->reference) }}">{{ __($paymentAction) }}</a>
                            </div>
                        @else
                            <p class="customer-stage-note">{{ __($order->is_demo ? 'Pesanan simulasi ini tidak lagi aktif.' : 'Undangan tidak aktif.') }}</p>
                        @endif

                        <details class="customer-invitation-info"><summary>{{ __('Detail undangan & paket') }}</summary>
                            <dl class="customer-invitation-facts">
                                <div><dt>{{ __('Paket') }}</dt><dd>{{ $order->plan_snapshot['name'] }}</dd></div>
                                <div><dt>{{ __('Template') }}</dt><dd>{{ $invitation->theme->name }}</dd></div>
                                <div><dt>{{ __('Masa aktif') }}</dt><dd>{{ $invitation->first_published_at ? ($summary['expiresAt'] ? __('Aktif sampai :date', ['date' => $summary['expiresAt']->format('d/m/Y')]) : __('Masa aktif selamanya')) : __('Masa aktif belum dimulai.') }}</dd></div>
                            </dl>
                            @if($order->isPaid() || $canEdit)
                                <div class="customer-secondary-actions">
                                    @if($canEdit)<a class="text-link" href="{{ $editUrl }}#publication">{{ __('Hak edit paket') }}</a>@endif
                                    @if($order->isPaid())<a class="text-link" href="{{ route('orders.receipt', $order->reference) }}">{{ __('Struk') }}</a>@endif
                                </div>
                            @endif
                        </details>
                    </div>
                </article>
                @if($canEdit && ($inlineEditor['invitation'] ?? null)?->is($invitation))
                    <x-customer-filling-guide :invitation="$invitation" :readiness="$readiness" />
                @endif
            @empty
                <div class="empty-state customer-first-order"><h2>{{ __('Cerita Anda dimulai di sini.') }}</h2><p>{{ __('Pilih desain, lanjutkan ke paket, lalu lengkapi pesanan. Setelah akses aktif, isi undangan dan bagikan tautannya kepada tamu.') }}</p><div class="customer-invitation-actions"><a class="button" href="{{ route('catalog') }}">{{ __('Pilih desain') }}</a><a class="text-link" href="{{ route('ordering-guide') }}">{{ __('Cara memesan') }}</a></div></div>
            @endforelse
        </div>
        @if($orders->hasPages())<div class="pagination">{{ $orders->links() }}</div>@endif
        @if($inlineEditor)
            <dialog id="customer-editor-dialog" class="customer-editor-modal" data-dashboard-editor-dialog aria-labelledby="dashboard-editor-title">
                <x-invitation-editor-workspace :invitation="$inlineEditor['invitation']" :themes="$inlineEditor['themes']" :tracks="$inlineEditor['tracks']" :responses="$inlineEditor['responses']" :upload-max-bytes="$inlineEditor['uploadMaxBytes']" :post-max-bytes="$inlineEditor['postMaxBytes']" :upload-max-files="$inlineEditor['uploadMaxFiles']" :inline="true" />
                @isset($tabs)<x-customer-tabbar :tabs="$tabs" :in-editor="true" />@endisset
            </dialog>
            @isset($tabs)<x-customer-tabbar :tabs="$tabs" />@endisset
        @endif
        @if($reviewInvitation)
            <p class="customer-review-prompt">{{ __('Bagaimana pengalaman Anda bersama Contoh?') }} <a class="text-link" href="#review" data-customer-review-trigger>{{ __($canReview ? ($customerReview ? 'Lihat penilaian' : 'Beri penilaian') : 'Info penilaian') }}</a></p>
        @endif
        @if($canReview)
            <x-customer-review-form :invitation="$reviewInvitation" :review="$customerReview" />
        @elseif($reviewInvitation)
            <section id="review" class="customer-review-section" aria-labelledby="customer-review-title">
                <h2 id="customer-review-title">{{ __('Penilaian pelanggan') }}</h2>
                @if($reviewInvitation->order->is_demo)
                    <p>{{ __('Pesanan simulasi tidak dapat mengirim ulasan pelanggan.') }} {{ __('Penilaian tersedia untuk pesanan pelanggan yang lunas dan pernah diterbitkan.') }}</p>
                @elseif(!auth()->user()->hasVerifiedEmail())
                    <p>{{ __('Verifikasi akun Anda untuk mengirim penilaian.') }}</p><a class="text-link" href="{{ route('verification.notice') }}">{{ __('Verifikasi email') }}</a>
                @else
                    <p>{{ __('Penilaian tersedia untuk pesanan pelanggan yang lunas dan pernah diterbitkan.') }}</p>
                @endif
            </section>
        @endif
    </section>
</x-customer-workspace>
