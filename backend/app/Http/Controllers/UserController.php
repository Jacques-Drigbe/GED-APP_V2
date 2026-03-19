<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class UserController extends Controller
{
    public function index()
    {
        return response()->json(User::with('roles')->paginate(20));
    }

    public function store(Request $request)
    {
        $request->validate([
            'name'       => 'required|string|max:255',
            'email'      => 'required|string|email|unique:users',
            'password'   => 'required|string|min:8',
            'department' => 'nullable|string',
            'role'       => 'required|in:admin,editor,viewer',
        ]);

        $user = User::create([
            'name'       => $request->name,
            'email'      => $request->email,
            'password'   => Hash::make($request->password),
            'department' => $request->department,
            'is_active'  => true,
        ]);

        $user->assignRole($request->role);

        return response()->json($user->load('roles'), 201);
    }

    public function show(User $user)
    {
        return response()->json($user->load('roles', 'documents'));
    }

    public function update(Request $request, User $user)
    {
        $request->validate([
            'name'       => 'sometimes|string|max:255',
            'department' => 'nullable|string',
        ]);

        $user->update($request->only('name', 'department'));

        return response()->json($user->fresh()->load('roles'));
    }

    public function destroy(User $user)
    {
        if ($user->id === auth()->id()) {
            return response()->json(['message' => 'Impossible de supprimer votre propre compte.'], 422);
        }

        $user->delete();

        return response()->json(['message' => 'Utilisateur supprimé.']);
    }

    public function assignRole(Request $request, User $user)
    {
        $request->validate(['role' => 'required|in:admin,editor,viewer']);
        $user->syncRoles([$request->role]);

        return response()->json($user->fresh()->load('roles'));
    }

    public function toggleActive(User $user)
    {
        $user->update(['is_active' => !$user->is_active]);

        return response()->json([
            'message'   => $user->is_active ? 'Compte activé.' : 'Compte désactivé.',
            'is_active' => $user->is_active,
        ]);
    }
}
