<?php

namespace App\Services;

use App\Models\Invitation;
use App\Models\Order;
use Illuminate\Support\Carbon;

class CustomerInvitationSummary
{
    /** Days before the end of the active period when the dashboard starts warning the customer. */
    public const EXPIRY_WARNING_DAYS = 14;

    /** @var array<string, string> */
    private const ORDER_STATUSES = [
        'pending' => 'Menunggu pembayaran', 'awaiting_confirmation' => 'Sedang diperiksa admin', 'payment_rejected' => 'Bukti transfer perlu diperbaiki',
        'preview' => 'Menunggu aktivasi', 'expired' => 'Pembayaran kedaluwarsa', 'failed' => 'Pembayaran gagal', 'refunded' => 'Dikembalikan',
    ];

    public function __construct(
        private InvitationReadiness $readiness,
        private PrivateFilePath $files,
    ) {}

    /**
     * Describe one dashboard card: the stage the invitation is in, the label shown to the customer and the facts each stage needs.
     *
     * @return array{
     *     stage: 'payment'|'draft'|'ready'|'published'|'expired'|'inactive',
     *     statusLabel: string,
     *     canEdit: bool,
     *     canPay: bool,
     *     readiness: array{completed: int, total: int, next: ?string, checks: array<string, bool>},
     *     responses: array{attending: int, attendingGuests: int, declined: int, wishes: int, total: int},
     *     guestCount: int,
     *     expiresAt: ?Carbon,
     *     daysLeft: ?int,
     *     expiringSoon: bool,
     *     coverUrl: ?string,
     *     coverIsOwnPhoto: bool,
     * }
     */
    public function forOrder(Order $order): array
    {
        $invitation = $order->invitation;
        $readiness = $this->readiness->forDetails($invitation?->details ?? []);
        $canEdit = $invitation !== null && $order->allowsInvitationAccess() && ! $invitation->isExpired();
        $stage = match (true) {
            $invitation?->isExpired() === true => 'expired',
            $canEdit && $invitation->isPublic() => 'published',
            $canEdit => $readiness['next'] === null ? 'ready' : 'draft',
            ! in_array($order->status, ['paid', 'refunded'], true) => 'payment',
            default => 'inactive',
        };
        $statusLabel = match ($stage) {
            'expired' => 'Masa aktif berakhir',
            'published' => 'Terbit',
            'draft', 'ready' => 'Draf',
            'payment' => self::ORDER_STATUSES[$order->status] ?? $order->status,
            default => $order->status === 'refunded' ? self::ORDER_STATUSES['refunded'] : 'Tidak aktif',
        };
        $expiresAt = $invitation?->expires_at;
        $daysLeft = $expiresAt && ! $invitation->isExpired() ? (int) ceil(now()->diffInSeconds($expiresAt) / 86400) : null;
        $cover = $canEdit ? $this->ownCoverIndex($invitation) : null;

        return [
            'stage' => $stage,
            'statusLabel' => $statusLabel,
            'canEdit' => $canEdit,
            'canPay' => $stage === 'payment' && (bool) config('contoh.payments_enabled'),
            'readiness' => $readiness,
            'responses' => $invitation ? $this->responses($invitation) : ['attending' => 0, 'attendingGuests' => 0, 'declined' => 0, 'wishes' => 0, 'total' => 0],
            'guestCount' => count($invitation?->guest_list ?? []),
            'expiresAt' => $expiresAt,
            'daysLeft' => $daysLeft,
            'expiringSoon' => $daysLeft !== null && $daysLeft <= self::EXPIRY_WARNING_DAYS,
            'coverUrl' => $cover !== null ? route('invitations.media', [$invitation, $cover]) : $invitation?->theme?->catalogPreviewUrl(),
            'coverIsOwnPhoto' => $cover !== null,
        ];
    }

    /** @return array{attending: int, attendingGuests: int, declined: int, wishes: int, total: int} */
    private function responses(Invitation $invitation): array
    {
        if (! array_key_exists('responses_count', $invitation->getAttributes())) {
            $invitation->loadCount(self::responseCounts())->loadSum(['responses as attending_guests' => fn ($query) => $query->where('attendance', 'yes')], 'guests');
        }

        return [
            'attending' => (int) $invitation->attending_count,
            'attendingGuests' => (int) $invitation->attending_guests,
            'declined' => (int) $invitation->declined_count,
            'wishes' => (int) $invitation->wishes_count,
            'total' => (int) $invitation->responses_count,
        ];
    }

    /**
     * Response counters for eager loading on the dashboard query.
     *
     * @return array<int|string, mixed>
     */
    public static function responseCounts(): array
    {
        return [
            'responses',
            'responses as attending_count' => fn ($query) => $query->where('attendance', 'yes'),
            'responses as declined_count' => fn ($query) => $query->where('attendance', 'no'),
            'responses as wishes_count' => fn ($query) => $query->whereNotNull('message')->where('message', '!=', ''),
        ];
    }

    private function ownCoverIndex(Invitation $invitation): ?int
    {
        $media = $invitation->media ?? [];
        foreach (['cover_photo', 'hero_photo', 'photo'] as $kind) {
            foreach ($media as $index => $item) {
                if (($item['kind'] ?? null) === $kind && is_string($item['path'] ?? null) && $this->files->resolve('invitations/'.$invitation->id, $item['path']) !== null) {
                    return (int) $index;
                }
            }
        }

        return null;
    }
}
