<?php

namespace App\Http\Controllers;

use App\Models\Folder;
use Illuminate\Http\Request;

class FolderController extends Controller
{
    public function index(Request $request)
    {
        $folders = Folder::with(['owner', 'children'])
            ->whereNull('parent_id')
            ->where(function ($q) use ($request) {
                if (!$request->user()->hasRole('admin')) {
                    $q->where('owner_id', $request->user()->id);
                }
            })
            ->orderBy('name')
            ->get();

        return response()->json($folders);
    }

    public function store(Request $request)
    {
        $request->validate([
            'name'        => 'required|string|max:255',
            'description' => 'nullable|string',
            'parent_id'   => 'nullable|exists:folders,id',
            'color'       => 'nullable|string|max:7',
            'icon'        => 'nullable|string|max:50',
        ]);

        $folder = Folder::create([
            'name'        => $request->name,
            'description' => $request->description,
            'parent_id'   => $request->parent_id,
            'owner_id'    => $request->user()->id,
            'color'       => $request->color ?? '#2E7D32',
            'icon'        => $request->icon ?? 'folder',
        ]);

        return response()->json($folder->load('owner', 'parent'), 201);
    }

    public function show(Folder $folder)
    {
        return response()->json($folder->load('owner', 'parent', 'children', 'documents'));
    }

    public function update(Request $request, Folder $folder)
    {
        $request->validate([
            'name'        => 'sometimes|string|max:255',
            'description' => 'nullable|string',
            'color'       => 'nullable|string|max:7',
            'icon'        => 'nullable|string|max:50',
        ]);

        $folder->update($request->only('name', 'description', 'color', 'icon'));

        return response()->json($folder->fresh()->load('owner', 'parent'));
    }

    public function destroy(Folder $folder)
    {
        if ($folder->documents()->count() > 0) {
            return response()->json(['message' => 'Impossible de supprimer un dossier non vide.'], 422);
        }

        $folder->delete();

        return response()->json(['message' => 'Dossier supprimé.']);
    }

    public function tree(Folder $folder)
    {
        return response()->json($this->buildTree($folder));
    }

    private function buildTree(Folder $folder): array
    {
        return [
            'id'       => $folder->id,
            'name'     => $folder->name,
            'color'    => $folder->color,
            'icon'     => $folder->icon,
            'children' => $folder->children->map(fn($child) => $this->buildTree($child)),
        ];
    }
}
