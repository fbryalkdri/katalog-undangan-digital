<?php

namespace Tests\Feature;

use App\Models\GuestResponse;
use App\Models\Invitation;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class CustomerDashboardSummaryTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_paid_simulation_that_no_longer_has_access_is_not_labelled_paid_or_sent_to_payment(): void
    {
        $invitation = Invitation::factory()->create();
        $invitation->order->update(['is_demo' => true, 'status' => 'paid']);

        $this->actingAs($invitation->user, 'web')->get('/dashboard')->assertOk()
            ->assertSee('Simulasi · Tidak aktif')->assertSee('Pesanan simulasi ini tidak lagi aktif.')
            ->assertDontSee('Lunas')->assertDontSee('Lihat pembayaran')
            ->assertDontSee('customer-task', false);
    }

    #[DataProvider('paymentStates')]
    public function test_each_payment_state_says_what_happens_next_with_one_action(string $status, string $label, string $note, string $action, bool $isPrimary): void
    {
        config(['contoh.payments_enabled' => true]);
        $invitation = Invitation::factory()->create();
        $invitation->order->update(['status' => $status, 'paid_at' => null]);

        $response = $this->actingAs($invitation->user, 'web')->get('/dashboard')->assertOk()->assertSee($label)->assertSee($note)
            ->assertDontSee('customer-task', false);
        $links = $this->xpath($response->getContent())->query('//article//a[@href="'.route('orders.show', $invitation->order->reference).'"]');
        $this->assertSame(1, $links->length);
        $this->assertSame($action, trim($links->item(0)->textContent));
        $this->assertSame($isPrimary, ! str_contains($links->item(0)->getAttribute('class'), 'button-outline'));
    }

    /** @return array<string, array{string, string, string, string, bool}> */
    public static function paymentStates(): array
    {
        return [
            'unpaid' => ['pending', 'Menunggu pembayaran', 'Selesaikan pembayaran', 'Bayar sekarang', true],
            'under review' => ['awaiting_confirmation', 'Sedang diperiksa admin', 'Bukti transfer sudah kami terima.', 'Lihat status pembayaran', false],
            'rejected' => ['payment_rejected', 'Bukti transfer perlu diperbaiki', 'Lihat alasannya', 'Perbaiki bukti transfer', true],
            'expired' => ['expired', 'Pembayaran kedaluwarsa', 'Pembayaran ini sudah tidak aktif.', 'Lihat pembayaran', false],
        ];
    }

    public function test_a_draft_offers_four_choices_and_highlights_the_next_one(): void
    {
        $invitation = Invitation::factory()->create();
        $complete = $invitation->details;
        foreach ([[['venue' => ''], 'Lengkapi lokasi acara.', '#event'], [['date' => ''], 'Lengkapi tanggal acara.', '#event'], [['time' => ''], 'Lengkapi jam acara.', '#event'], [[], 'Siap diterbitkan untuk tamu', '#publication']] as [$missing, $text, $anchor]) {
            $invitation->update(['details' => array_replace($complete, $missing)]);
            $xpath = $this->xpath($this->actingAs($invitation->user, 'web')->get('/dashboard')->assertOk()->assertSee($text)->getContent());
            $primary = $xpath->query('//article//a[@class="customer-task is-next"]');
            $this->assertSame(1, $primary->length);
            $this->assertStringEndsWith($anchor, $primary->item(0)->getAttribute('href'));
            $choices = array_map(fn ($node) => $node->textContent, iterator_to_array($xpath->query('//nav[@class="customer-tasks"]//strong')));
            $this->assertSame(['Isi undangan', 'Tampilan', 'Tamu', 'Terbitkan'], $choices);
            $steps = $xpath->query('//section[@class="customer-guide"]//a[@aria-current="step"]');
            $this->assertSame(1, $steps->length);
            $this->assertStringEndsWith($anchor, $steps->item(0)->getAttribute('href'));
            foreach (['//dialog//nav[@class="customer-tabbar"]', '//nav[@class="customer-tabbar"][not(ancestor::dialog)]'] as $bar) {
                $labels = array_map(fn ($node) => $node->textContent, iterator_to_array($xpath->query($bar.'//span')));
                $this->assertSame(['Beranda', 'Isi undangan', 'Tampilan', 'Tamu', 'Terbitkan'], $labels);
            }
        }
    }

    public function test_a_published_invitation_that_lost_required_data_says_what_is_missing(): void
    {
        $invitation = Invitation::factory()->create(['published_at' => now(), 'first_published_at' => now()]);
        $invitation->update(['details' => array_replace($invitation->details, ['venue' => ''])]);

        $xpath = $this->xpath($this->actingAs($invitation->user, 'web')->get('/dashboard')->assertOk()->assertSee('Lengkapi lokasi acara.')->getContent());
        $this->assertSame(1, $xpath->query('//article//a[contains(@href,"#event")]')->length);
    }

    public function test_a_published_invitation_shows_guest_responses_share_actions_and_its_active_period(): void
    {
        $invitation = Invitation::factory()->create(['published_at' => now(), 'first_published_at' => now(), 'expires_at' => now()->addDays(10)]);
        GuestResponse::factory()->for($invitation)->create(['attendance' => 'yes', 'guests' => 3]);
        GuestResponse::factory()->for($invitation)->create(['attendance' => 'yes', 'guests' => 1, 'message' => null]);
        GuestResponse::factory()->for($invitation)->create(['attendance' => 'no']);

        $response = $this->actingAs($invitation->user, 'web')->get('/dashboard')->assertOk()
            ->assertSee('Kirim tautan undangan ke tamu')->assertSee('Salin tautan')->assertDontSee('Siap diterbitkan')
            ->assertSee('data-copy-text="'.route('invitations.show', $invitation->slug).'"', false)
            ->assertSee('Berakhir dalam 10 hari')
            ->assertSee('2 hadir (4 orang), 1 tidak hadir, 2 ucapan')->assertSee(route('invitations.edit', $invitation).'#responses');
    }

    public function test_the_card_uses_the_customers_own_photo_when_one_exists(): void
    {
        Storage::fake('local');
        $invitation = Invitation::factory()->create();
        Storage::disk('local')->put('invitations/'.$invitation->id.'/first.jpg', 'photo');
        $invitation->update(['media' => [
            ['kind' => 'cover_photo', 'path' => 'invitations/'.$invitation->id.'/missing.jpg'],
            ['kind' => 'video', 'path' => 'invitations/'.$invitation->id.'/clip.mp4'],
            ['kind' => 'photo', 'path' => 'invitations/'.$invitation->id.'/first.jpg'],
        ]]);

        $response = $this->actingAs($invitation->user, 'web')->get('/dashboard')->assertOk()->assertDontSee('Contoh desain');
        $image = $this->xpath($response->getContent())->query('//img[contains(@class,"customer-invitation-cover")]')->item(0);
        $this->assertSame(route('invitations.media', [$invitation, 2]), $image->getAttribute('src'), 'a photo whose file is missing is skipped');
    }

    public function test_the_card_falls_back_to_the_design_sample_when_no_photo_file_exists(): void
    {
        Storage::fake('local');
        $invitation = Invitation::factory()->create();
        $invitation->update(['media' => [['kind' => 'cover_photo', 'path' => 'invitations/'.$invitation->id.'/missing.jpg']]]);

        $response = $this->actingAs($invitation->user, 'web')->get('/dashboard')->assertOk()->assertSee('Contoh desain');
        $image = $this->xpath($response->getContent())->query('//img[contains(@class,"customer-invitation-cover")]')->item(0);
        $this->assertSame($invitation->theme->catalogPreviewUrl(), $image?->getAttribute('src'));
    }

    public function test_returning_customers_are_not_offered_a_second_order_and_find_the_review_below_their_invitations(): void
    {
        $invitation = Invitation::factory()->create(['published_at' => now(), 'first_published_at' => now()]);

        // One account owns one invitation (OrderController::store), so the dashboard must not lead to a checkout that refuses them.
        $response = $this->actingAs($invitation->user, 'web')->get('/dashboard')->assertOk()->assertDontSee('Pesan undangan baru')
            ->assertDontSee('href="'.route('catalog').'"', false);
        $xpath = $this->xpath($response->getContent());
        $this->assertSame(0, $xpath->query('//*[contains(@class,"customer-dashboard-heading")]//a[@href="#review"]')->length);
        $this->assertSame(1, $xpath->query('//*[contains(@class,"customer-review-prompt")]/a[@href="#review"]')->length);
    }

    private function xpath(string $html): \DOMXPath
    {
        $document = new \DOMDocument;
        $document->loadHTML($html, LIBXML_NOERROR | LIBXML_NOWARNING);

        return new \DOMXPath($document);
    }
}
