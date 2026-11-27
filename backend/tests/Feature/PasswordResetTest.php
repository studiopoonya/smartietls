<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class PasswordResetTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_learner_can_reset_a_forgotten_password(): void
    {
        Notification::fake();
        config(['app.frontend_url' => 'https://smartietls.online']);
        $user = User::factory()->create(['email' => 'fina@example.com', 'password' => 'old-password']);
        $user->createToken('phone');

        $this->postJson('/api/forgot-password', ['email' => 'fina@example.com'])->assertOk()->assertJsonStructure(['message']);

        $token = null;
        Notification::assertSentTo($user, ResetPassword::class, function (ResetPassword $notification) use ($user, &$token) {
            $token = $notification->token;
            $mail = $notification->toMail($user);
            $this->assertSame('Reset your Smart IELTS password', $mail->subject);
            $this->assertStringStartsWith('https://smartietls.online/reset-password?token=', $mail->actionUrl);
            $this->assertStringContainsString('email=fina%40example.com', $mail->actionUrl);
            return true;
        });

        // Passwords must match and be long enough.
        $this->postJson('/api/reset-password', ['token' => $token, 'email' => 'fina@example.com', 'password' => 'short', 'password_confirmation' => 'short'])->assertStatus(422);

        $this->postJson('/api/reset-password', ['token' => $token, 'email' => 'fina@example.com', 'password' => 'new-password-1', 'password_confirmation' => 'new-password-1'])->assertOk();

        $this->assertTrue(Hash::check('new-password-1', $user->fresh()->password));
        $this->assertSame(0, $user->tokens()->count(), 'Other devices are logged out.');
        $this->postJson('/api/login', ['email' => 'fina@example.com', 'password' => 'new-password-1'])->assertOk();

        // A link works once.
        $this->postJson('/api/reset-password', ['token' => $token, 'email' => 'fina@example.com', 'password' => 'another-pass-2', 'password_confirmation' => 'another-pass-2'])
            ->assertStatus(422)->assertJsonValidationErrors('email');
    }

    public function test_unknown_emails_get_the_same_answer_and_bad_tokens_fail(): void
    {
        Notification::fake();
        $known = User::factory()->create(['email' => 'known@example.com']);

        $a = $this->postJson('/api/forgot-password', ['email' => 'nobody@example.com'])->assertOk()->json('message');
        $b = $this->postJson('/api/forgot-password', ['email' => 'known@example.com'])->assertOk()->json('message');
        $this->assertSame($a, $b);
        Notification::assertSentTimes(ResetPassword::class, 1);

        $this->postJson('/api/reset-password', ['token' => 'wrong', 'email' => 'known@example.com', 'password' => 'new-password-1', 'password_confirmation' => 'new-password-1'])
            ->assertStatus(422);
        $this->assertFalse(Hash::check('new-password-1', $known->fresh()->password));
    }
}
