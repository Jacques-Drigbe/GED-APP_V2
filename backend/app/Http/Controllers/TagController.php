<?php

namespace App\Http\Controllers;

use App\Models\Tag;
use Illuminate\Http\Request;

class TagController extends Controller
{
    public function index()
    {
        return response()->json(Tag::withCount('documents')->orderBy('name')->get());
    }

    public function store(Request $request)
    {
        $request->validate([
            'name'        => 'required|string|max:50|unique:tags',
            'color'       => 'nullable|string|max:7',
            'description' => 'nullable|string',
        ]);

        $tag = Tag::create([
            'name'        => $request->name,
            'color'       => $request->color ?? '#' . substr(md5($request->name), 0, 6),
            'description' => $request->description,
        ]);

        return response()->json($tag, 201);
    }

    public function show(Tag $tag)
    {
        return response()->json($tag->load('documents'));
    }

    public function update(Request $request, Tag $tag)
    {
        $request->validate([
            'name'  => 'sometimes|string|max:50|unique:tags,name,' . $tag->id,
            'color' => 'nullable|string|max:7',
        ]);

        $tag->update($request->only('name', 'color', 'description'));

        return response()->json($tag->fresh());
    }

    public function destroy(Tag $tag)
    {
        $tag->documents()->detach();
        $tag->delete();

        return response()->json(['message' => 'Tag supprimé.']);
    }
}
