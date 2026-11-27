<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/** "Forgot password": an emailed link to a page where the learner sets a new password. */
class PasswordResetController extends Controller
{
    public function sendLink(Request $request): JsonResponse
    {
        $data = $request->validate(['email' => 'required|email|max:255']);

        try {
            Password::sendResetLink(['email' => $data['email']]);
        } catch (\Throwable $e) {
            // A mail server problem must not tell anyone which emails have an account.
            Log::error('Password reset email failed: ' . $e->getMessage());
        }

        // The same answer whether or not the email has an account, so the form cannot be used to look up accounts.
        return response()->json([
            'message' => 'If an account exists for this email, we have sent a link to reset the password.',
        ]);
    }

    public function reset(Request $request): JsonResponse
    {
        $data = $request->validate([
            'token'    => 'required|string',
            'email'    => 'required|email',
            'password' => 'required|string|min:8|confirmed',
        ]);

        $status = Password::reset($data, function (User $user, string $password) {
            $user->forceFill(['password' => $password, 'remember_token' => Str::random(60)])->save();
            // Signed-in devices are logged out, in case someone else knew the old password.
            $user->tokens()->delete();
            event(new PasswordReset($user));
        });

        if ($status !== Password::PASSWORD_RESET) {
            throw ValidationException::withMessages([
                'email' => [$status === Password::RESET_THROTTLED
                    ? 'Please wait a moment before trying again.'
                    : 'This reset link is invalid or has expired. Please ask for a new one.'],
            ]);
        }

        return response()->json(['message' => 'Your password has been changed. You can log in now.']);
    }
}
