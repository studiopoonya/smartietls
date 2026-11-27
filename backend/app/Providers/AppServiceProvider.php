<?php

namespace App\Providers;

use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // Password reset links open the web app's reset page, not a page on the API server.
        ResetPassword::createUrlUsing(fn ($user, string $token) => self::resetUrl($user, $token));

        ResetPassword::toMailUsing(function ($user, string $token) {
            $minutes = config('auth.passwords.users.expire', 60);

            return (new MailMessage)
                ->subject('Reset your Smart IELTS password')
                ->greeting('Hi ' . ($user->name ?: 'there') . ',')
                ->line('We received a request to reset the password for your Smart IELTS account.')
                ->action('Choose a new password', self::resetUrl($user, $token))
                ->line("This link works for {$minutes} minutes.")
                ->line('If you did not ask for this, you can ignore this email. Your password will not change.');
        });
    }

    private static function resetUrl($user, string $token): string
    {
        return config('app.frontend_url') . '/reset-password?' . http_build_query([
            'token' => $token,
            'email' => $user->getEmailForPasswordReset(),
        ]);
    }
}
