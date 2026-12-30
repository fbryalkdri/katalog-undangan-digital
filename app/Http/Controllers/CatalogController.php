<?php

namespace App\Http\Controllers;

use App\Models\CustomerReview;
use App\Models\Plan;
use App\Models\SiteSetting;
use App\Models\Theme;
use App\Services\HomepageHeroImage;
use App\Services\PackageCatalog;
use App\Services\PrivateFilePath;
use Illuminate\Contracts\View\View;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class CatalogController extends Controller
{
    public const CATALOG_DENSITY_COOKIE = 'contoh_catalog_density';

    public function orderingGuide(Request $request): View
    {
        $selection = $request->validate(['tema' => ['nullable', 'string', 'max:80']]);
        $selectedTheme = isset($selection['tema']) ? Theme::where('is_active', true)->where('slug', $selection['tema'])->first() : null;
        $guide = array_replace(config('contoh.ordering_guide'), SiteSetting::getValue('ordering_guide'));
        $steps = array_values(array_filter(array_map('trim', preg_split('/\r\n|\r|\n/', $guide['steps_text']))));

        return view('ordering-guide', compact('guide', 'steps', 'selectedTheme'));
    }

    /**
     * Step two of ordering: the packages for one chosen design.
     */
    public function packages(Request $request, PackageCatalog $packageCatalog): View|RedirectResponse
    {
        $slug = $request->validate(['tema' => ['nullable', 'string', 'max:80']])['tema'] ?? null;
        $selectedTheme = $slug === null ? null : Theme::where('is_active', true)->where('slug', $slug)->first();
        if ($selectedTheme === null) {
            return redirect()->route('catalog');
        }
        $catalogPlans = Plan::orderBy('price')->get();

        return view('packages', [
            'plans' => $catalogPlans->where('is_active', true)->values(),
            'packageFeatures' => $packageCatalog->present($catalogPlans),
            'selectedTheme' => $selectedTheme,
        ]);
    }

    public function home(Request $request, PackageCatalog $packageCatalog, HomepageHeroImage $heroImage): View|RedirectResponse
    {
        if ($request->filled('tema')) {
            return redirect()->route('packages', $request->only('tema'));
        }
        $copy = SiteSetting::getValue('homepage', config('contoh.copy'));
        $copy['reviews'] = CustomerReview::visibleOnHomepage()->with('invitation.theme')->orderByDesc('reviewed_at')->orderByDesc('id')->limit(10)->get()
            ->map(fn (CustomerReview $review): array => ['name' => $review->display_name, 'text' => $review->text, 'rating' => $review->rating, 'theme' => $review->invitation?->theme?->name, 'theme_slug' => $review->invitation?->theme?->slug, 'theme_image' => $review->invitation?->theme?->catalogPreviewUrl()])->all();
        if (config('contoh.payments_enabled') && config('contoh.payment_method') === 'manual_transfer') {
            $copy['process'][1]['text'] = config('contoh.manual_payment_copy.process');
            foreach ($copy['faq'] as &$faq) {
                if ($faq['question'] === 'Bagaimana cara melakukan pembayaran?') {
                    $faq['answer'] = config('contoh.manual_payment_copy.faq');
                }
            }
            unset($faq);
        }
        if (app()->getLocale() === 'en') {
            foreach ($copy as $key => &$value) {
                if ($key === 'reviews') {
                    continue;
                }
                if (is_array($value)) {
                    array_walk_recursive($value, function (string &$text): void {
                        $text = __(str_replace(["\r\n", "\r"], "\n", $text));
                    });
                } else {
                    $value = __(str_replace(["\r\n", "\r"], "\n", $value));
                }
            }
            unset($value);
        }
        if (! config('contoh.payments_enabled')) {
            $copy['process'][1]['text'] = __(config('contoh.direct_process_text.1'));
            $copy['process'][2]['text'] = __(config('contoh.direct_process_text.2'));
            $copy['faq'] = array_values(array_filter($copy['faq'], fn (array $item): bool => ! preg_match('/pembayaran|qris|payment/i', $item['question'].' '.$item['answer'])));
        }

        $catalogPlans = Plan::orderBy('price')->get();
        $themes = Theme::where('is_active', true)->orderByDesc('is_popular')->orderBy('id')->get();

        return view('home', [
            'sampleTheme' => $themes->first(),
            'featuredThemes' => $themes->filter(fn (Theme $theme): bool => (bool) $theme->catalogPreviewUrl())->unique('category')->take(4),
            'plans' => $catalogPlans->where('is_active', true)->values(),
            'packageFeatures' => $packageCatalog->present($catalogPlans),
            'copy' => $copy,
            'heroImageUrl' => $heroImage->url(),
        ]);
    }

    public function heroImage(string $filename, HomepageHeroImage $heroImage, PrivateFilePath $files): BinaryFileResponse
    {
        $path = $heroImage->currentPath();
        abort_unless($path && basename($path) === $filename && Storage::disk('local')->exists($path), 404);
        $resolved = $files->resolve('homepage/hero', $path);
        abort_unless($resolved, 404);

        return response()->file($resolved, ['X-Content-Type-Options' => 'nosniff', 'Cache-Control' => 'public, max-age=3600']);
    }

    public function index(Request $request): View|RedirectResponse
    {
        $filter = $request->validate(['kategori' => ['nullable', 'in:Semua,Populer,Minimalis,Floral,Elegan,Adat']])['kategori'] ?? 'Semua';
        $themes = Theme::where('is_active', true)
            ->when($filter === 'Populer', fn ($query) => $query->where('is_popular', true))
            ->when(! in_array($filter, ['Semua', 'Populer']), fn ($query) => $query->where('category', $filter))
            ->orderBy('id')->paginate($this->catalogPageSize($request))->withQueryString();

        if ($themes->currentPage() > $themes->lastPage()) {
            return redirect($themes->url($themes->lastPage()));
        }

        $chosenPlan = $this->chosenPlan($request);
        $catalogContext = array_filter(['paket' => $chosenPlan?->slug, 'kategori' => $filter === 'Semua' ? null : $filter, 'page' => $themes->currentPage() > 1 ? $themes->currentPage() : null]);

        $hasPopularThemes = Theme::where('is_active', true)->where('is_popular', true)->exists();

        return view('catalog', compact('themes', 'filter', 'catalogContext', 'hasPopularThemes', 'chosenPlan'));
    }

    /**
     * A package picked before any design travels along as `paket` until a design is chosen.
     */
    private function chosenPlan(Request $request): ?Plan
    {
        $slug = $request->validate(['paket' => ['nullable', 'string', 'max:80']])['paket'] ?? null;

        return $slug === null ? null : Plan::where('is_active', true)->where('slug', $slug)->first();
    }

    /**
     * Phones and tablets show the catalog as two columns of three rows; desktops as four columns of two rows.
     * The browser reports which layout it is drawing through the catalog density cookie.
     */
    private function catalogPageSize(Request $request): int
    {
        return $request->cookie(self::CATALOG_DENSITY_COOKIE) === 'compact' ? 6 : 8;
    }

    public function preview(Request $request, Theme $theme): View
    {
        abort_unless($theme->is_active || ($request->routeIs('admin.themes.preview') && Gate::allows('admin')), 404);
        $request->validate([
            'to' => ['nullable', 'string', 'max:100'],
            'kategori' => ['nullable', 'in:Semua,Populer,Minimalis,Floral,Elegan,Adat'],
            'page' => ['nullable', 'integer', 'min:1'],
        ]);

        return view('invitation', ['theme' => $theme, 'guest' => $request->query('to', 'Tamu Undangan'), 'demo' => true, 'showroom' => $this->previewShowroom($request, $theme), 'details' => ['bride' => 'Hawa', 'groom' => 'Adam', 'title' => 'The Wedding of', 'date' => '2027-06-20', 'venue' => 'Taman Contoh, Jakarta', 'time' => '09:00', 'story' => 'Dari sebuah pertemuan sederhana, tumbuh sebuah cerita yang ingin kami jalani bersama. Kini, kami mengundang Anda menjadi bagian dari awal perjalanan kami.']]);
    }

    /**
     * The desktop showroom beside the phone preview: the way back to the catalog, the way to order, and the neighbouring designs in the same catalog filter.
     *
     * @return array{context: array<string, string|int>, catalogUrl: string, chooseUrl: string, previous: ?Theme, next: ?Theme}
     */
    private function previewShowroom(Request $request, Theme $theme): array
    {
        $filter = $request->query('kategori', 'Semua');
        $chosenPlan = $this->chosenPlan($request);
        $context = array_filter(['paket' => $chosenPlan?->slug, 'kategori' => $filter === 'Semua' ? null : $filter, 'page' => $request->integer('page') > 1 ? $request->integer('page') : null]);
        $neighbours = Theme::where('is_active', true)
            ->when($filter === 'Populer', fn ($query) => $query->where('is_popular', true))
            ->when(! in_array($filter, ['Semua', 'Populer'], true), fn ($query) => $query->where('category', $filter));

        return [
            'context' => $context,
            'catalogUrl' => route('catalog', $context).'#theme-'.$theme->slug,
            'chooseUrl' => $theme->chooseUrl($chosenPlan),
            'previous' => (clone $neighbours)->where('id', '<', $theme->id)->orderByDesc('id')->first(['id', 'slug', 'name']),
            'next' => (clone $neighbours)->where('id', '>', $theme->id)->orderBy('id')->first(['id', 'slug', 'name']),
        ];
    }
}
