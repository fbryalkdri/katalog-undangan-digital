<?php

namespace App\Services;

use App\Models\Invitation;

class InvitationEditorNavigation
{
    /** @return array<string, array{label: string, description: string}> */
    public function sections(Invitation $invitation): array
    {
        $limits = $invitation->order->plan_snapshot['limits'];
        $schema = app(InvitationTemplateContent::class)->schema($invitation->theme);
        $sections = [
            'template' => ['label' => 'Ganti desain', 'description' => $invitation->theme->name],
            $schema['profileEmbedded'] ? 'greeting' : 'couple' => ['label' => 'Data pasangan', 'description' => 'Nama, foto & orang tua'],
            'cover' => ['label' => 'Sampul undangan', 'description' => 'Judul & sambutan awal'],
            'event' => ['label' => 'Acara & lokasi', 'description' => 'Tanggal, jam & lokasi'],
            'gallery' => ['label' => 'Galeri foto', 'description' => 'Kenangan dalam foto'],
            'sound' => ['label' => 'Musik undangan', 'description' => 'Lagu latar undangan'],
        ];
        foreach (['video' => ['Video pernikahan', 'Tautan video YouTube'], 'story' => ['Kisah kami', 'Bab cerita & foto'], 'dresscode' => ['Dresscode', 'Busana & palet warna']] as $id => [$label, $description]) {
            if ($limits[$id === 'video' ? 'video' : 'story'] ?? false) {
                $sections[$id] = compact('label', 'description');
            }
        }
        $sections['gift'] = ['label' => 'Amplop digital', 'description' => 'Informasi tanda kasih'];
        if (! $schema['profileEmbedded']) {
            $sections['greeting'] = ['label' => 'Salam pembuka', 'description' => 'Sapaan untuk tamu'];
        }
        if (isset(app(InvitationTemplateContent::class)->photos($invitation->theme, $limits)['hero_photo'])) {
            $sections['hero'] = ['label' => 'Foto pembuka', 'description' => 'Foto utama undangan'];
        }
        if ($invitation->theme->isWorkspace()) {
            $sections['copy'] = ['label' => 'Teks lainnya', 'description' => 'Teks & label khas desain'];
        }
        if ($limits['custom_style'] ?? false) {
            $sections['style'] = ['label' => 'Warna & tampilan', 'description' => 'Warna, font & animasi'];
            $sections[$schema['extras'] ? 'extras' : 'rundown'] = ['label' => 'Susunan acara', 'description' => 'Rundown & keluarga'];
            if (! $schema['extras']) {
                $sections['inviting'] = ['label' => 'Turut mengundang', 'description' => 'Keluarga & kerabat'];
            }
        }
        $sections += [
            'closing' => ['label' => 'Penutup undangan', 'description' => 'Ucapan terima kasih'],
            'rsvp' => ['label' => 'Pengaturan RSVP', 'description' => 'Formulir konfirmasi kehadiran'],
            'responses' => ['label' => 'Jawaban tamu', 'description' => 'Kehadiran & ucapan'],
            'share' => ['label' => 'Nama tamu & tautan', 'description' => 'Tamu biasa & tamu spesial'],
            'publication' => ['label' => 'Periksa & terbitkan', 'description' => 'Kelengkapan & publikasi'],
        ];

        return $sections;
    }
}
