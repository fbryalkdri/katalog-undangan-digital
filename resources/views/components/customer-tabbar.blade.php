@props(['tabs', 'inEditor' => false])
<nav class="customer-tabbar" aria-label="{{ __('Menu undangan') }}" data-invitation-share>
    <p class="customer-tabbar-feedback" data-share-feedback role="status" aria-live="polite"></p>
    @if($inEditor)
        <button type="button" data-dashboard-home><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 11 8-7 8 7v9h-5v-6H9v6H4z"/></svg><span>{{ __('Beranda') }}</span></button>
    @else
        <a href="{{ route('dashboard') }}" aria-current="page"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 11 8-7 8 7v9h-5v-6H9v6H4z"/></svg><span>{{ __('Beranda') }}</span></a>
    @endif
    @foreach($tabs as $tab)
        @if(isset($tab['share']))
            <button type="button" data-native-share data-share-url="{{ $tab['share'] }}" data-share-title="{{ $tab['title'] }}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="{{ $tab['icon'] }}"/></svg><span data-share-label>{{ __($tab['label']) }}</span></button>
        @else
            <a href="{{ $tab['url'] }}" data-task="{{ $tab['task'] }}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="{{ $tab['icon'] }}"/></svg><span>{{ __($tab['label']) }}</span></a>
        @endif
    @endforeach
</nav>
