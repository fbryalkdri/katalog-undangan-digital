<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Theme;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\TestWith;
use Tests\TestCase;

class IvorySwanGardenIntegrationTest extends TestCase
{
    use RefreshDatabase;

    private function theme(): Theme
    {
        config(['contoh.react_renderers' => []]);
        $this->artisan('contoh:themes-sync', ['--theme' => ['ivory-swan-garden']])->assertSuccessful();

        return Theme::where('slug', 'ivory-swan-garden')->firstOrFail();
    }

    /** @return array<string, mixed> */
    private function bridge(string $html): array
    {
        $document = new \DOMDocument;
        $document->loadHTML($html, LIBXML_NOERROR | LIBXML_NOWARNING);
        $script = $document->getElementById('contoh-renderer-config');
        $this->assertNotNull($script);

        return json_decode($script->textContent, true, flags: JSON_THROW_ON_ERROR);
    }

    public function test_catalog_preview_opens_on_the_closed_envelope_of_the_garden_stage(): void
    {
        $theme = $this->theme();
        $this->assertSame('Elegan', $theme->category);
        $this->get('/katalog?kategori=Elegan')->assertOk()->assertSee('Ivory Swan Garden');
        $html = $this->get('/preview/ivory-swan-garden?to=Tamu+%26+Keluarga')->assertOk()->getContent();
        $settings = $this->bridge($html);

        $this->assertSame('ivory-swan-garden', $settings['config']['templateId']);
        $this->assertSame('warisan', $settings['config']['previewPackage']);
        foreach (['cover', 'greeting', 'couple', 'akad', 'resepsi', 'dresscode', 'rundown', 'gallery', 'lovestory', 'video', 'rsvp', 'gift', 'turut', 'closing'] as $id) {
            $this->assertTrue($settings['config']['sections']['enabled'][$id], $id);
        }
        $this->assertStringContainsString('data-cover="ivory-swan-garden"', $html);
        $this->assertStringContainsString('data-cover-motion="authored"', $html);
        $this->assertStringContainsString('/assets/renderers/ivory-swan-garden/opening.css', $html);
        $this->assertStringContainsString('data-ivory-swan-opening', $html);
        $this->assertStringContainsString('/assets/renderers/ivory-swan-garden/images/isg-garden-backdrop.webp', $html);
        $this->assertStringContainsString('/assets/renderers/ivory-swan-garden/images/isg-wax-seal.webp', $html);
        $this->assertStringNotContainsString('contoh-opening-art', $html, 'The envelope opening shows its own garden, not the shared cover art');
        $this->assertStringContainsString('Tamu &amp; Keluarga', $html);
        $this->assertStringContainsString('/ivory-swan-garden/', $settings['videoUrl']);
        $this->assertNull($settings['rsvpEndpoint']);
        foreach (['renderer.js', 'renderer.css', 'opening.css', 'images/isg-garden-backdrop.webp', 'images/isg-lace-card.webp', 'images/isg-oval-frame.webp', 'images/isg-calendar-plaque.webp', 'images/isg-swans.webp', 'audio/isg-spring-path.wav', 'video/isg-pre-wedding.webm'] as $file) {
            $this->assertFileExists(public_path('assets/renderers/ivory-swan-garden/'.$file));
        }
    }

    #[TestWith([false])]
    #[TestWith([true])]
    public function test_customer_invitation_follows_the_package_and_accepts_rsvp_with_wishes(bool $premium): void
    {
        $theme = $this->theme();
        $invitation = Invitation::factory()->create();
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['limits'] = array_replace($snapshot['limits'], ['story' => $premium, 'video' => $premium, 'custom_style' => $premium, 'photos' => $premium ? null : 15]);
        $invitation->order->update(['plan_snapshot' => $snapshot]);
        $this->actingAs($invitation->user);
        $this->put('/invitations/'.$invitation->id.'/template', ['theme_id' => $theme->id])->assertRedirect()->assertSessionHasNoErrors();
        $input = array_replace($invitation->fresh()->details, ['bride' => 'Nara', 'groom' => 'Dimas', 'title' => 'Undangan Nara dan Dimas']);
        if ($premium) {
            $input += ['rundown' => '09.00 Akad nikah', 'inviting' => 'Keluarga Besar', 'gift_address' => 'Alamat keluarga', 'gift_recipient' => 'Nara'];
        }
        $this->put('/invitations/'.$invitation->id, $input)->assertRedirect()->assertSessionHasNoErrors();
        $saved = $this->bridge($this->get('/invitations/'.$invitation->id.'/preview')->assertOk()->getContent());

        $this->assertSame('ivory-swan-garden', $saved['config']['templateId']);
        $this->assertSame('Nara', $saved['config']['couple']['bride']['name']);
        $this->assertSame($premium, $saved['config']['entitlements']['customStyle']);
        $this->assertSame($premium, $saved['config']['sections']['enabled']['rundown']);
        $this->assertSame([], $saved['config']['gallery'], 'Customer invitations never inherit demo photographs');
        $this->assertSame('', $saved['config']['music']['src']);

        $this->post('/invitations/'.$invitation->id.'/publish')->assertRedirect()->assertSessionHasNoErrors();
        $public = $this->bridge($this->get('/u/'.$invitation->slug)->assertOk()->getContent());
        $this->assertTrue($public['config']['sections']['enabled']['rsvp']);
        $this->postJson($public['rsvpEndpoint'], ['name' => 'Tamu Taman Angsa', 'attendance' => 'yes', 'guests' => 2, 'message' => 'Selamat berbahagia.'])->assertCreated();
        $this->assertDatabaseHas('guest_responses', ['invitation_id' => $invitation->id, 'name' => 'Tamu Taman Angsa', 'message' => 'Selamat berbahagia.']);
    }
}
