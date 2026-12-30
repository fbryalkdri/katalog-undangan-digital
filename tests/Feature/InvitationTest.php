<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\User;
use App\Services\InvitationThemeConfig;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class InvitationTest extends TestCase
{
    use RefreshDatabase;

    public function test_draft_is_private(): void
    {
        $invitation = Invitation::factory()->create();
        $this->get('/u/'.$invitation->slug)->assertNotFound();
        $this->actingAs(User::factory()->create())->get('/invitations/'.$invitation->id.'/edit')->assertNotFound();
    }

    public function test_unpaid_order_cannot_edit_or_publish(): void
    {
        $invitation = Invitation::factory()->create();
        $invitation->order->update(['status' => 'pending', 'paid_at' => null]);
        $this->actingAs($invitation->user)->get('/invitations/'.$invitation->id.'/edit')->assertForbidden();
        $this->post('/invitations/'.$invitation->id.'/publish')->assertForbidden();
        $this->assertNull($invitation->fresh()->first_published_at);
    }

    public function test_first_publication_starts_term_once(): void
    {
        $this->travelTo(now()->startOfSecond());
        $invitation = Invitation::factory()->create();
        $this->actingAs($invitation->user)->post('/invitations/'.$invitation->id.'/publish')->assertRedirect();
        $invitation->refresh();
        $first = $invitation->first_published_at->toISOString();
        $expiry = $invitation->expires_at->toISOString();
        $this->assertTrue($invitation->expires_at->equalTo(now()->addYear()));
        $this->travel(2)->days();
        $this->post('/invitations/'.$invitation->id.'/publish')->assertRedirect();
        $invitation->refresh();
        $this->assertSame($first, $invitation->first_published_at->toISOString());
        $this->assertSame($expiry, $invitation->expires_at->toISOString());
    }

    public function test_rsvp_requires_public_invitation(): void
    {
        $invitation = Invitation::factory()->create();
        $data = ['name' => 'Tamu', 'attendance' => 'yes', 'guests' => 2, 'message' => 'Selamat!'];
        $this->post('/u/'.$invitation->slug.'/rsvp', $data)->assertNotFound();
        $this->actingAs($invitation->user)->post('/invitations/'.$invitation->id.'/publish');
        $this->post('/u/'.$invitation->slug.'/rsvp', $data)->assertRedirect();
        $this->assertDatabaseHas('guest_responses', ['invitation_id' => $invitation->id, 'name' => 'Tamu', 'guests' => 2]);
    }

    public function test_a_guest_who_answers_again_updates_the_first_answer(): void
    {
        $invitation = Invitation::factory()->create(['published_at' => now(), 'expires_at' => now()->addYear()]);
        $url = '/u/'.$invitation->slug.'/rsvp';
        $this->post($url, ['name' => 'Budi', 'attendance' => 'yes', 'guests' => 2])->assertRedirect();
        $this->post($url, ['name' => ' budi ', 'attendance' => 'yes', 'guests' => 3])->assertRedirect();
        $this->assertSame([3], $invitation->responses()->pluck('guests')->all());
        $this->post($url, ['name' => 'Ani', 'attendance' => 'yes', 'guests' => 1])->assertRedirect();
        $this->assertSame(2, $invitation->responses()->count());
        $this->flushSession();
        $this->post($url, ['name' => 'Budi', 'attendance' => 'no', 'guests' => 1])->assertRedirect();
        $this->assertSame(3, $invitation->responses()->count(), 'Another visitor must never overwrite an answer by typing the same name.');
    }

    public function test_publishing_needs_the_event_time(): void
    {
        $invitation = Invitation::factory()->create();
        $invitation->update(['details' => ['time' => null] + $invitation->details]);
        $this->actingAs($invitation->user)->post('/invitations/'.$invitation->id.'/publish')->assertSessionHasErrors('publication');
        $this->assertNull($invitation->fresh()->published_at);
        $event = app(InvitationThemeConfig::class)->forInvitation($invitation)['events']['akad'];
        $this->assertSame('Waktu akan diumumkan', $event['time']);
    }

    public function test_the_event_keeps_its_own_time_zone(): void
    {
        $invitation = Invitation::factory()->create();
        foreach ([null => ['09:00 WIB', '+07:00'], 'WITA' => ['09:00 WITA', '+08:00'], 'WIT' => ['09:00 WIT', '+09:00']] as $zone => [$label, $offset]) {
            $invitation->details = ['timezone' => $zone ?: null] + $invitation->details;
            $config = app(InvitationThemeConfig::class)->forInvitation($invitation);
            $this->assertSame($label, $config['events']['akad']['time']);
            $this->assertSame('2027-06-20T09:00:00'.$offset, $config['events']['akad']['startISO']);
            $this->assertSame('2027-06-20T09:00:00'.$offset, $config['weddingDate']);
        }
        $this->actingAs($invitation->user)->put(route('invitations.update', $invitation), ['timezone' => 'UTC'] + $invitation->details)->assertSessionHasErrors('timezone');
        $this->put(route('invitations.update', $invitation), ['timezone' => 'WITA'] + $invitation->details)->assertSessionHasNoErrors();
        $this->assertSame('WITA', $invitation->fresh()->details['timezone']);
    }

    public function test_a_hundred_year_package_can_be_published_beyond_2038(): void
    {
        $this->travelTo(Carbon::parse('2026-10-31 12:00:00'));
        $invitation = Invitation::factory()->create();
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['duration_years'] = 100;
        $invitation->order->update(['plan_snapshot' => $snapshot]);

        $this->actingAs($invitation->user)->post('/invitations/'.$invitation->id.'/publish')->assertRedirect()->assertSessionHasNoErrors();

        $this->assertSame('2126-10-31 12:00:00', $invitation->fresh()->expires_at->format('Y-m-d H:i:s'));
        $this->get('/u/'.$invitation->slug)->assertOk();
    }
}
