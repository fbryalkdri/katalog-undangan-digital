<?php

namespace App\Services;

class InvitationReadiness
{
    /** @param array<string, mixed> $details
     * @return array{completed: int, total: int, next: ?string, checks: array<string, bool>}
     */
    public function forDetails(array $details): array
    {
        $has = fn (string $field): bool => is_string($details[$field] ?? null) && trim($details[$field]) !== '';
        $names = $has('bride') && $has('groom');
        $needsReceptionTime = $has('reception_venue') && ($details['section_visibility']['resepsi'] ?? true);
        $checks = ['names' => $names && $has('title'), 'date' => $has('date'), 'time' => $has('time') && (! $needsReceptionTime || $has('reception_time')), 'venue' => $has('venue')];
        $next = ! $checks['names'] ? ($names ? 'cover' : 'couple') : (in_array(false, $checks, true) ? 'event' : null);

        return ['completed' => count(array_filter($checks)), 'total' => count($checks), 'next' => $next, 'checks' => $checks];
    }
}
