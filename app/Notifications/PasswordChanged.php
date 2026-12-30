<?php

namespace App\Notifications;

use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class PasswordChanged extends Notification
{
    /**
     * Get the notification's delivery channels.
     *
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    /**
     * Get the mail representation of the notification.
     */
    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('Kata sandi akun Contoh Anda telah diubah')
            ->line('Kata sandi akun Contoh Anda baru saja diubah.')
            ->line('Jika Anda tidak melakukan perubahan ini, segera atur ulang kata sandi dan hubungi bantuan Contoh.')
            ->action('Buka akun Contoh', route($notifiable->is_admin ? 'admin.login' : 'login'));
    }
}
