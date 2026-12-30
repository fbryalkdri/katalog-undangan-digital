<?php

namespace Tests\Feature;

use App\Models\CustomerReview;
use App\Models\Plan;
use App\Models\SiteSetting;
use App\Models\Theme;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MarketingRefinementTest extends TestCase
{
    use RefreshDatabase;

    public function test_the_hero_keeps_admin_copy_and_one_action_to_start_from_the_catalog(): void
    {
        SiteSetting::create(['key' => 'homepage', 'value' => array_replace(config('contoh.copy'), ['hero_title' => 'Kisah Contoh pilihan kami.'])]);
        foreach (['/', '/en'] as $url) {
            $response = $this->get($url)->assertOk()->assertSee('Kisah Contoh pilihan kami.');
            $xpath = $this->xpath($response->getContent());
            $actions = $xpath->query('//section[contains(@class,"photo-hero")]//a');
            $this->assertSame(2, $actions->length);
            $this->assertSame(route('catalog'), $actions->item(0)->getAttribute('href'));
            $this->assertSame('#package', $actions->item(1)->getAttribute('href'));
            $this->assertSame(0, $xpath->query('//a[@class="skip-link"]')->length);
            $this->assertSame(1, $xpath->query('//section[contains(@class,"photo-hero")]//h1')->length);
            $this->assertSame(1, $xpath->query('//section[@id="catalog"]//a[@href="'.route('catalog').'"]')->length);
        }
    }

    public function test_shared_features_and_guide_stay_before_the_accessible_package_choices(): void
    {
        Plan::factory()->count(3)->create();
        $html = $this->get('/')->assertOk()->getContent();
        $this->assertLessThan(strpos($html, 'class="plan-cards"'), strpos($html, 'package-common'));
        $this->assertSame(3, $this->xpath($html)->query('//article[@class="plan-card"]')->length);
        $this->assertSame(1, substr_count($html, 'Satu akun untuk satu undangan. Paket tidak dapat di-upgrade setelah pemesanan.'));
    }

    public function test_dashboard_section_shows_admin_copy_and_one_capture(): void
    {
        SiteSetting::create(['key' => 'homepage', 'value' => array_replace(config('contoh.copy'), ['benefit_title' => 'Ruang untuk <kisah> Anda.', 'benefit_description' => 'Kalimat pilihan admin Contoh.'])]);
        $response = $this->get('/')->assertOk()->assertSee('Ruang untuk <kisah> Anda.')->assertSee('Kalimat pilihan admin Contoh.');
        $this->assertSame(1, $this->xpath($response->getContent())->query('//*[@id="benefit"]//img')->length);
    }

    public function test_designs_come_before_packages_with_at_most_one_per_category(): void
    {
        foreach (['Adat', 'Adat', 'Floral', 'Elegan', 'Minimalis', 'Populer'] as $category) {
            Theme::factory()->create(['category' => $category]);
        }
        Theme::factory()->create(['category' => 'Nonaktif', 'is_active' => false]);
        $response = $this->get('/')->assertOk()->assertSeeInOrder(['id="catalog"', 'id="process"', 'id="benefit"', 'id="package"', 'id="faq"'], false)
            ->assertViewHas('featuredThemes', fn ($themes): bool => $themes->pluck('category')->values()->all() === ['Adat', 'Floral', 'Elegan', 'Minimalis']);
        $xpath = $this->xpath($response->getContent());
        $this->assertSame(4, $xpath->query('//section[@id="catalog"]//li/img')->length);
        $this->assertSame(0, $xpath->query('//section[@id="catalog"]//li//a')->length);
    }

    public function test_reviews_keep_the_customers_words_and_add_only_the_template_context(): void
    {
        $review = CustomerReview::factory()->create(['status' => 'approved', 'reviewed_at' => now(), 'text' => 'Kutipan asli <script> pelanggan.']);
        $this->get('/')->assertOk()->assertSee('Kutipan asli &lt;script&gt; pelanggan.', false)
            ->assertSee($review->invitation->theme->name)->assertDontSee('03 / THE REVIEW')->assertDontSee('<script> pelanggan.', false);
    }

    public function test_popular_filter_is_offered_only_when_available_or_explicitly_selected(): void
    {
        Theme::factory()->create(['is_popular' => false]);
        $this->assertSame(0, $this->xpath($this->get('/katalog')->assertOk()->getContent())->query('//nav[contains(@class,"filter-bar")]//a[contains(@href,"Populer")]')->length);
        Theme::factory()->create(['is_popular' => true]);
        $this->assertSame(1, $this->xpath($this->get('/katalog')->assertOk()->getContent())->query('//nav[contains(@class,"filter-bar")]//a[contains(@href,"Populer")]')->length);
    }

    public function test_review_stream_uses_approved_customer_names_ratings_and_words(): void
    {
        foreach ([['Nadia & Arif', 5], ['Dita & Fajar', 4], ['Sari & Liber', 3]] as [$name, $rating]) {
            CustomerReview::factory()->create([
                'status' => 'approved', 'reviewed_at' => now(), 'display_name' => $name, 'rating' => $rating,
                'text' => 'Contoh ulasan untuk pengujian: detail undangan mudah kami ubah dan keluarga dapat membaca informasi acara dengan jelas.',
            ]);
        }
        CustomerReview::factory()->create(['status' => 'pending', 'text' => 'Ulasan yang belum disetujui.']);

        $response = $this->get('/')->assertOk()->assertDontSee('data-review-stream', false)
            ->assertDontSee('Ulasan yang belum disetujui.')
            ->assertDontSee('Guillermo Rauch')->assertSee('Nadia &amp; Arif', false);
        $xpath = $this->xpath($response->getContent());
        $this->assertSame(3, $xpath->query('//*[@data-review-card]')->length);
        $this->assertSame(3, $xpath->query('//*[@data-review-card]//blockquote')->length);
        $this->assertSame(1, $xpath->query('//*[@data-review-card]//*[@aria-label="4 dari 5 bintang"]')->length);
        $this->assertSame(1, $xpath->query('//*[@data-review-card][contains(@class,"is-active")]')->length);
        $this->assertSame(1, $xpath->query('//*[@data-review-carousel]//*[@data-review-controls]')->length);
        $this->assertSame(0, $xpath->query('//*[@id="review"]//button')->length);
        if (getenv('CONTOH_VISUAL_FIXTURES') === '1') {
            $this->writeVisualFixture(storage_path('framework/testing/review-stream/multiple.html'), $response->getContent());
        }
    }

    public function test_review_stream_keeps_empty_and_single_review_states_honest(): void
    {
        $empty = $this->get('/')->assertOk()->assertSee('id="review"', false)->assertDontSee('data-review-card', false);
        CustomerReview::factory()->create(['status' => 'approved', 'display_name' => 'Nadia & Arif', 'rating' => 2]);
        $single = $this->get('/')->assertOk()->assertDontSee('data-review-stream', false)->assertSee('2 dari 5 bintang');
        $this->assertSame(1, $this->xpath($single->getContent())->query('//*[@data-review-card]')->length);
        $this->assertSame(0, $this->xpath($single->getContent())->query('//*[@id="review"]//button')->length);
        if (getenv('CONTOH_VISUAL_FIXTURES') === '1') {
            $this->writeVisualFixture(storage_path('framework/testing/review-stream/empty.html'), $empty->getContent());
            $this->writeVisualFixture(storage_path('framework/testing/review-stream/single.html'), $single->getContent());
        }
    }

    public function test_first_visit_stays_indonesian_and_explicit_english_remains_available(): void
    {
        $this->withHeader('Accept-Language', 'en-US,en;q=0.9')->get('/')->assertOk()->assertSee('<html lang="id"', false);
        $this->get('/en')->assertOk()->assertSee('<html lang="en"', false)->assertSee('Explore designs');
    }

    private function xpath(string $html): \DOMXPath
    {
        $document = new \DOMDocument;
        $document->loadHTML($html, LIBXML_NOERROR | LIBXML_NOWARNING);

        return new \DOMXPath($document);
    }
}
