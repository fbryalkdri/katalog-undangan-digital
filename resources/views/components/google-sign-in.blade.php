@push('metadata')
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Google+Sans:wght@500&display=swap">
    <link rel="stylesheet" href="{{ asset('assets/google-auth.css') }}?v={{ app(\App\Services\InvitationAssetVersion::class)->file(public_path('assets/google-auth.css')) }}">
@endpush
<div class="auth-social" data-text-morph-ignore>
    <p class="auth-method-separator">{{ __('atau lanjutkan dengan') }}</p>
    <a class="google-signin" href="{{ route('google.redirect') }}" data-google-login>
        <span class="google-signin-mark" aria-hidden="true"></span>
        <span>{{ __('Lanjutkan dengan Google') }}</span>
    </a>
</div>
