<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Theme;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\TestWith;
use Tests\TestCase;

class RoseHourIntegrationTest extends TestCase
{
    use RefreshDatabase;

    private function theme(): Theme
    {
        config(['contoh.react_renderers' => []]);
        $this->artisan('contoh:themes-sync', ['--theme' => ['rose-hour']])->assertSuccessful();

        return Theme::where('slug', 'rose-hour')->firstOrFail();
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

    public function test_catalog_preview_opens_on_the_first_scene_of_the_rose_garden(): void
    {
        $theme = $this->theme();
        $this->assertSame('Floral', $theme->category);
        $this->get('/katalog?kategori=Floral')->assertOk()->assertSee('Rose Hour');
        $html = $this->get('/preview/rose-hour?to=Tamu+%26+Keluarga')->assertOk()->getContent();
        $settings = $this->bridge($html);

        $this->assertSame('rose-hour', $settings['config']['templateId']);
        $this->assertSame('warisan', $settings['config']['previewPackage']);
        foreach (['cover', 'greeting', 'couple', 'akad', 'resepsi', 'dresscode', 'rundown', 'gallery', 'lovestory', 'video', 'rsvp', 'gift', 'turut', 'closing'] as $id) {
            $this->assertTrue($settings['config']['sections']['enabled'][$id], $id);
        }
        $this->assertStringContainsString('data-cover="rose-hour"', $html);
        $this->assertStringContainsString('data-cover-motion="authored"', $html);
        $this->assertStringContainsString('/assets/renderers/rose-hour/opening.css', $html);
        $this->assertStringContainsString('data-rose-hour-opening', $html);
        $this->assertStringContainsString('/assets/renderers/rose-hour/images/rh-crown.webp', $html);
        $this->assertStringNotContainsString('contoh-opening-art', $html, 'The opening shows its own garden, not the shared cover art');
        $this->assertStringContainsString('Tamu &amp; Keluarga', $html);
        $this->assertStringContainsString('Kirana &amp; Bagas', $html);
        $this->assertStringContainsString('/rose-hour/', $settings['videoUrl']);
        $this->assertNull($settings['rsvpEndpoint']);
        foreach (['renderer.js', 'renderer.css', 'opening.css', 'catalog-thumbnail.jpg', 'images/rh-garden.webp', 'images/rh-door.webp', 'images/rh-door-mask.webp', 'images/rh-watch.webp', 'images/rh-crown.webp', 'audio/rh-garden-waltz.wav', 'video/rh-pre-wedding.webm'] as $file) {
            $this->assertFileExists(public_path('assets/renderers/rose-hour/'.$file));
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

        $this->assertSame('rose-hour', $saved['config']['templateId']);
        $this->assertSame('Nara', $saved['config']['couple']['bride']['name']);
        $this->assertSame($premium, $saved['config']['entitlements']['customStyle']);
        $this->assertSame($premium, $saved['config']['sections']['enabled']['rundown']);
        $this->assertSame([], $saved['config']['gallery'], 'Customer invitations never inherit demo photographs');
        $this->assertSame('', $saved['config']['music']['src']);

        $this->post('/invitations/'.$invitation->id.'/publish')->assertRedirect()->assertSessionHasNoErrors();
        $public = $this->bridge($this->get('/u/'.$invitation->slug)->assertOk()->getContent());
        $this->assertTrue($public['config']['sections']['enabled']['rsvp']);
        $this->postJson($public['rsvpEndpoint'], ['name' => 'Tamu Taman Mawar', 'attendance' => 'yes', 'guests' => 2, 'message' => 'Selamat berbahagia.'])->assertCreated();
        $this->assertDatabaseHas('guest_responses', ['invitation_id' => $invitation->id, 'name' => 'Tamu Taman Mawar', 'message' => 'Selamat berbahagia.']);
    }
}
