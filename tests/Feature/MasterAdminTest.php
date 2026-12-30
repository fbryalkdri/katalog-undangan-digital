<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class MasterAdminTest extends TestCase
{
    use RefreshDatabase;

    public function test_master_admin_adds_and_revokes_an_admin(): void
    {
        $master = User::factory()->create(['is_admin' => true, 'is_master_admin' => true]);
        $this->asAdmin($master)->get('/admin')->assertOk()->assertSee('Akun admin')->assertSee('Master admin');
        $this->post('/admin/admins', ['name' => 'Rani', 'email' => ' Rani@Example.test ', 'password' => 'rahasia12345'])
            ->assertRedirect('/admin/admins')->assertSessionHasNoErrors();
        $admin = User::where('email', 'rani@example.test')->firstOrFail();
        $this->assertTrue($admin->is_admin);
        $this->assertFalse($admin->is_master_admin);
        $this->assertTrue(Hash::check('rahasia12345', $admin->password));
        $this->get('/admin/admins')->assertOk()->assertSee('rani@example.test');

        $this->delete('/admin/admins/'.$admin->id)->assertRedirect('/admin/admins');
        $this->assertFalse($admin->fresh()->is_admin);
        $this->asAdmin($admin->fresh())->get('/admin')->assertRedirect('/admin/login');
    }

    public function test_ordinary_admin_cannot_see_or_manage_admin_accounts(): void
    {
        $other = User::factory()->create(['is_admin' => true]);
        $this->asAdmin(User::factory()->create(['is_admin' => true]));
        $this->get('/admin')->assertOk()->assertDontSee('Akun admin');
        $this->get('/admin/admins')->assertForbidden();
        $this->post('/admin/admins', ['name' => 'Rani', 'email' => 'rani@example.test', 'password' => 'rahasia12345'])->assertForbidden();
        $this->delete('/admin/admins/'.$other->id)->assertForbidden();
        $this->assertTrue($other->fresh()->is_admin);
        $this->assertDatabaseMissing('users', ['email' => 'rani@example.test']);
    }

    public function test_master_accounts_and_customers_cannot_be_revoked_and_roles_cannot_be_injected(): void
    {
        $master = User::factory()->create(['is_admin' => true, 'is_master_admin' => true]);
        $customer = User::factory()->create();
        $this->asAdmin($master);
        $this->delete('/admin/admins/'.$master->id)->assertNotFound();
        $this->delete('/admin/admins/'.$customer->id)->assertNotFound();
        $this->post('/admin/admins', ['name' => 'Rani', 'email' => $customer->email, 'password' => 'rahasia12345'])->assertSessionHasErrors('email');
        $this->post('/admin/admins', ['name' => 'Rani', 'email' => 'rani@example.test', 'password' => 'rahasia12345', 'is_master_admin' => 1]);
        $this->assertFalse(User::where('email', 'rani@example.test')->firstOrFail()->is_master_admin);
        $this->assertTrue($master->fresh()->is_master_admin);
    }

    public function test_terminal_command_creates_a_master_admin(): void
    {
        $this->artisan('contoh:admin', ['email' => 'pemilik@example.test', '--master' => true])
            ->expectsQuestion('Nama admin', 'Pemilik')
            ->expectsQuestion('Kata sandi baru (minimal 10 karakter, huruf dan angka)', 'rahasia12345')
            ->assertSuccessful();
        $this->assertTrue(User::where('email', 'pemilik@example.test')->firstOrFail()->is_master_admin);
    }
}
