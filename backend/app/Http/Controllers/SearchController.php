<?php

namespace App\Http\Controllers;

use App\Models\Document;
use App\Models\Folder;
use App\Models\Tag;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SearchController extends Controller
{
    public function search(Request $request): JsonResponse
    {
        $request->validate(['q' => 'required|string|min:2|max:255']);

        $term = $request->q;
        $user = $request->user();

        $documents = Document::query()
            ->where(fn ($q) => $q
                ->where('name', 'like', "%{$term}%")
                ->orWhere('description', 'like', "%{$term}%")
            )
            ->accessibleBy($user)
            ->with(['folder', 'tags', 'creator'])
            ->limit(10)
            ->get();

        $folders = Folder::query()
            ->where('name', 'like', "%{$term}%")
            ->where('created_by', $user->id)
            ->withCount('documents')
            ->limit(5)
            ->get();

        $tags = Tag::where('name', 'like', "%{$term}%")->limit(5)->get();

        return response()->json([
            'documents' => $documents,
            'folders'   => $folders,
            'tags'      => $tags,
            'total'     => $documents->count() + $folders->count(),
        ]);
    }
}
