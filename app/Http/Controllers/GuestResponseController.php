<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreGuestResponseRequest;
use App\Models\GuestResponse;
use App\Models\Invitation;
use App\Services\AdminCustomerActivities;
use App\Services\InvitationEditorWorkspace;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class GuestResponseController extends Controller
{
    public function store(StoreGuestResponseRequest $request, Invitation $invitation): RedirectResponse|JsonResponse
    {
        $data = $request->validated();
        // A guest who sends the form again from the same browser corrects the first answer instead of being counted twice.
        $sessionKey = 'guest_responses.'.$invitation->id.'.'.sha1(mb_strtolower(trim($data['name'])));
        $previous = $data['attendance'] === 'wish' ? null : $invitation->responses()->find($request->session()->get($sessionKey));
        $response = $previous ?? $invitation->responses()->make();
        $response->fill($data)->save();
        if ($response->attendance !== 'wish') {
            $request->session()->put($sessionKey, $response->id);
        }
        if ($response->attendance === 'wish') {
            $message = 'Terima kasih. Ucapan Anda sudah dikirim kepada pasangan.';

            return $request->expectsJson()
                ? response()->json(['message' => $message], 201)
                : back()->with('status', $message);
        }
        if ($request->expectsJson()) {
            return response()->json(['message' => 'Konfirmasi kehadiran berhasil disimpan.'], 201);
        }

        return back()->with('status', 'Terima kasih. Konfirmasi dan ucapan Anda sudah disampaikan.');
    }

    public function destroy(Invitation $invitation, GuestResponse $response, AdminCustomerActivities $activities, InvitationEditorWorkspace $workspace): RedirectResponse
    {
        Gate::authorize('update', $invitation);
        abort_unless($response->invitation_id === $invitation->id, 404);
        DB::transaction(function () use ($invitation, $response, $activities): void {
            $response->delete();
            $activities->record($invitation, 'guest_response_deleted');
        });

        return $workspace->afterChange($invitation, 'responses')->with('status', 'Respons tamu dihapus.');
    }
}
