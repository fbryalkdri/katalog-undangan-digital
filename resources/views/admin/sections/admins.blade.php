<section id="admins" class="admin-section">
    <div class="table-wrap"><table class="admin-table"><caption class="visually-hidden">Daftar akun admin</caption>
        <thead><tr><th scope="col">Nama</th><th scope="col">Email</th><th scope="col">Peran</th><th scope="col">Akses</th></tr></thead>
        <tbody>@foreach($admins as $admin)<tr>
            <td data-label="Nama"><strong>{{ $admin->name }}</strong></td>
            <td data-label="Email">{{ $admin->email }}</td>
            <td data-label="Peran">{{ $admin->is_master_admin ? 'Master admin' : 'Admin' }}</td>
            <td data-label="Akses">@if($admin->is_master_admin)<small>Diatur dari server</small>@else
                <details class="admin-hide-confirmation"><summary>Cabut akses</summary>
                    <p class="form-help">{{ $admin->name }} tidak bisa lagi masuk ke dashboard admin. Akunnya tetap ada sebagai akun pelanggan.</p>
                    <form method="POST" action="{{ route('admin.admins.revoke', $admin) }}">@csrf @method('DELETE')<button class="admin-danger-button" type="submit">Ya, cabut akses</button></form>
                </details>
            @endif</td>
        </tr>@endforeach</tbody>
    </table></div>
    <form class="form-panel form-stack admin-narrow-form" method="POST" action="{{ route('admin.admins.store') }}" data-submit-once data-pending-label="Menambahkan…">
        @csrf
        <h2>Tambah admin</h2>
        <label>Nama<input name="name" value="{{ old('name') }}" required maxlength="100" autocomplete="off"></label>
        <label>Email<input type="email" name="email" value="{{ old('email') }}" required maxlength="255" autocomplete="off"></label>
        <label>Kata sandi<input type="password" name="password" required minlength="10" maxlength="128" autocomplete="new-password" aria-describedby="admin-password-help"></label>
        <p id="admin-password-help" class="form-help">Minimal 10 karakter, berisi huruf dan angka.@if(app(\App\Auth\AdminTotp::class)->required()) Sebelum bisa masuk, admin baru perlu dipasangi autentikator dari server: <code>php artisan contoh:admin-totp email-admin</code>@endif</p>
        <button class="button" type="submit"><span data-submit-label>Tambah admin</span></button>
    </form>
</section>
