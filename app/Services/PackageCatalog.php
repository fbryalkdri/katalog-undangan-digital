<?php

namespace App\Services;

use App\Models\Plan;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;

class PackageCatalog
{
    /** @param list<string> $features
     * @return list<string>
     */
    public function availableFeatures(array $features): array
    {
        return array_values(array_filter($features, fn (string $feature): bool => ! in_array(Str::lower(trim($feature)), ['rsvp reminder', 'whatsapp blast'], true)));
    }

    /**
     * @param  Collection<int, Plan>  $plans
     * @return array{shared: list<string>, plans: array<int, list<string>>, steps: array<int, array{from: ?string, features: list<string>}>}
     */
    public function present(Collection $plans): array
    {
        $features = [];
        foreach ($plans->where('is_active', true) as $plan) {
            $features[$plan->id] = $this->resolveFeatures($plan, $plans);
        }

        $shared = count($features) > 1 ? array_values(array_intersect(...array_values($features))) : [];
        $individual = [];
        foreach ($features as $id => $items) {
            $individual[$id] = $this->groupFeatures(array_values(array_diff($items, $shared)));
        }

        return ['shared' => $this->groupFeatures($shared), 'plans' => $individual, 'steps' => $this->steps($plans, $features)];
    }

    /**
     * What each package adds to the one before it. Empty unless every package contains the previous one and more.
     *
     * @param  Collection<int, Plan>  $plans
     * @param  array<int, list<string>>  $features
     * @return array<int, array{from: ?string, features: list<string>}>
     */
    private function steps(Collection $plans, array $features): array
    {
        if (count($features) < 2) {
            return [];
        }

        $steps = [];
        $previousId = null;
        foreach ($features as $id => $items) {
            $previous = $previousId === null ? [] : $features[$previousId];
            $added = array_values(array_diff($items, $previous));
            if ($added === [] || array_diff($previous, $items) !== []) {
                return [];
            }
            $steps[$id] = ['from' => $previousId === null ? null : $plans->firstWhere('id', $previousId)->name, 'features' => $this->groupFeatures($added)];
            $previousId = $id;
        }

        return $steps;
    }

    /**
     * @param  Collection<int, Plan>  $plans
     * @param  list<int>  $visited
     * @return list<string>
     */
    private function resolveFeatures(Plan $plan, Collection $plans, array $visited = []): array
    {
        $visited[] = $plan->id;
        $features = [];
        foreach ($plan->features ?? [] as $feature) {
            $feature = trim($feature);
            if (preg_match('/^Semua fitur (.+)$/iu', $feature, $matches)) {
                $reference = Str::slug($matches[1]);
                $parent = $plans->firstWhere('slug', $reference)
                    ?? $plans->first(fn (Plan $candidate): bool => Str::slug($candidate->name) === $reference);
                if ($parent !== null) {
                    if (! in_array($parent->id, $visited, true)) {
                        array_push($features, ...$this->resolveFeatures($parent, $plans, $visited));
                    }

                    continue;
                }
            }

            if ($feature !== '') {
                $features[] = $feature;
            }
        }

        $gates = [
            'Unggah lagu sendiri' => 'custom_music', 'Love story' => 'story', '1 video' => 'video',
            'Akad & resepsi terpisah' => 'story', 'Dresscode' => 'story', 'Personalized loading screen' => 'story',
            'Ganti warna & font' => 'custom_style', 'Turut mengundang' => 'custom_style',
            'Fitur animasi' => 'custom_style', 'Rundown acara' => 'custom_style',
        ];

        return array_values(array_unique(array_filter($this->availableFeatures($features), function (string $feature) use ($plan, $gates): bool {
            if (preg_match('/^(?:\d+\s+(?:galeri\s+)?foto|Galeri foto unlimited)$/iu', $feature)) {
                return false;
            }

            return ! isset($gates[$feature]) || ($plan->limits[$gates[$feature]] ?? false);
        })));
    }

    /**
     * @param  list<string>  $features
     * @return list<string>
     */
    private function groupFeatures(array $features): array
    {
        $groups = [
            'Dashboard dan edit mandiri' => ['Unlimited edit', 'Dashboard pelanggan'],
            'Lokasi, countdown, dan kalender' => ['Maps lokasi acara', 'Countdown timer', 'Add to calendar'],
            'RSVP serta ucapan tamu' => ['RSVP kehadiran', 'Ucapan & doa'],
            'Semua tema, tautan personal, dan ID/EN' => ['Semua pilihan tema', 'Link undangan personal', 'Bahasa Indonesia / Inggris'],
            'Love story, dresscode, dan loading personal' => ['Love story', 'Dresscode', 'Personalized loading screen'],
            'Warna, huruf, dan animasi' => ['Ganti warna & font', 'Fitur animasi'],
            'Turut mengundang dan rundown acara' => ['Turut mengundang', 'Rundown acara'],
        ];
        $grouped = [];
        foreach ($groups as $label => $members) {
            if (array_diff($members, $features) === []) {
                $grouped[] = $label;
                $features = array_values(array_diff($features, $members));
            }
        }

        return array_values(array_unique([...$grouped, ...$features]));
    }
}
