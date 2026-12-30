@props(['plans', 'packageFeatures', 'selectedTheme' => null])
@if(count($packageFeatures['steps']) === 0 && count($packageFeatures['shared']) > 0)
<section class="package-common" aria-labelledby="package-common-title">
    <h3 id="package-common-title">{{ __('Termasuk di semua paket') }}</h3>
        <ul>
            @foreach($packageFeatures['shared'] as $feature)
                <li>{{ __($feature) }}</li>
            @endforeach
        </ul>
</section>
@endif
@if($plans->isNotEmpty())
    <div class="plan-cards" style="--plans: {{ min($plans->count(), 3) }}" role="region" aria-labelledby="package-heading" tabindex="0">
        @foreach($plans as $plan)
            @php($step = $packageFeatures['steps'][$plan->id] ?? null)
            <x-plan-card :plan="$plan" :features="$step['features'] ?? $packageFeatures['plans'][$plan->id]" :from="$step['from'] ?? null" :selected-theme="$selectedTheme" />
        @endforeach
    </div>
@else
    <p class="package-empty">{{ __('Pilihan paket sedang disiapkan.') }}</p>
@endif
@if($plans->isNotEmpty())
    <p class="package-period-note">{{ __('Masa aktif dimulai saat undangan pertama kali dipublikasikan.') }}</p>
@endif
<p class="purchase-terms">{{ __('Satu akun untuk satu undangan. Paket tidak dapat di-upgrade setelah pemesanan.') }}</p>
