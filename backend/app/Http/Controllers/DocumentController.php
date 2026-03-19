<?php

namespace App\Http\Controllers;

use App\Models\Document;
use App\Models\DocumentVersion;
use App\Models\Folder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Spatie\Activitylog\Facades\Activity;

class DocumentController extends Controller
{
    public function index(Request $request)
    {
        $query = Document::with(['owner', 'folder', 'tags'])
            ->where('is_archived', false);

        if ($request->filled('folder_id')) {
            $query->where('folder_id', $request->folder_id);
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        // Non-admin users see only their docs + shared docs
        if (!$request->user()->hasRole('admin')) {
            $query->where(function ($q) use ($request) {
                $q->where('owner_id', $request->user()->id)
                  ->orWhereHas('shares', fn($sq) => $sq->where('users.id', $request->user()->id));
            });
        }

        $documents = $query->orderByDesc('updated_at')
            ->paginate($request->get('per_page', 15));

        return response()->json($documents);
    }

    public function store(Request $request)
    {
        $request->validate([
            'title'       => 'required|string|max:255',
            'description' => 'nullable|string',
            'folder_id'   => 'nullable|exists:folders,id',
            'status'      => 'in:draft,published,under_review',
        ]);

        $document = Document::create([
            'title'       => $request->title,
            'description' => $request->description,
            'folder_id'   => $request->folder_id,
            'owner_id'    => $request->user()->id,
            'status'      => $request->status ?? 'draft',
            'version'     => '1.0',
            'metadata'    => $request->metadata ?? [],
        ]);

        activity()->causedBy($request->user())
            ->performedOn($document)
            ->log('Document créé');

        return response()->json($document->load('owner', 'folder', 'tags'), 201);
    }

    public function show(Request $request, Document $document)
    {
        $this->authorizeDocumentAccess($request->user(), $document);

        activity()->causedBy($request->user())
            ->performedOn($document)
            ->log('Document consulté');

        return response()->json($document->load('owner', 'folder', 'tags', 'versions.changedBy', 'shares'));
    }

    public function update(Request $request, Document $document)
    {
        $this->authorizeDocumentEdit($request->user(), $document);

        $request->validate([
            'title'       => 'sometimes|string|max:255',
            'description' => 'nullable|string',
            'folder_id'   => 'nullable|exists:folders,id',
            'status'      => 'in:draft,published,under_review',
            'metadata'    => 'nullable|array',
        ]);

        $document->update($request->only('title', 'description', 'folder_id', 'status', 'metadata'));

        return response()->json($document->fresh()->load('owner', 'folder', 'tags'));
    }

    public function destroy(Request $request, Document $document)
    {
        $this->authorizeDocumentEdit($request->user(), $document);

        activity()->causedBy($request->user())
            ->performedOn($document)
            ->log('Document supprimé');

        if ($document->file_path) {
            Storage::delete($document->file_path);
        }

        $document->delete();

        return response()->json(['message' => 'Document supprimé.']);
    }

    public function upload(Request $request, Document $document)
    {
        $this->authorizeDocumentEdit($request->user(), $document);

        $request->validate([
            'file'         => 'required|file|max:51200', // 50MB max
            'change_notes' => 'nullable|string',
        ]);

        $file = $request->file('file');
        $filename = Str::uuid() . '.' . $file->getClientOriginalExtension();
        $path = $file->storeAs('documents', $filename, 'local');

        // Save version if file already existed
        if ($document->file_path) {
            [$major, $minor] = explode('.', $document->version ?? '1.0');
            DocumentVersion::create([
                'document_id'    => $document->id,
                'version_number' => $document->version,
                'file_path'      => $document->file_path,
                'file_size'      => $document->file_size,
                'changed_by'     => $request->user()->id,
                'change_notes'   => $request->change_notes ?? 'Mise à jour du fichier',
            ]);

            $newVersion = $major . '.' . ($minor + 1);
        } else {
            $newVersion = '1.0';
        }

        $document->update([
            'file_path' => $path,
            'file_name' => $file->getClientOriginalName(),
            'file_size' => $file->getSize(),
            'mime_type' => $file->getMimeType(),
            'extension' => strtolower($file->getClientOriginalExtension()),
            'version'   => $newVersion,
        ]);

        activity()->causedBy($request->user())
            ->performedOn($document)
            ->log("Fichier téléversé - version {$newVersion}");

        return response()->json($document->fresh()->load('owner', 'folder', 'tags', 'versions'));
    }

    public function download(Request $request, Document $document)
    {
        $this->authorizeDocumentAccess($request->user(), $document);

        if (!$document->file_path || !Storage::exists($document->file_path)) {
            return response()->json(['message' => 'Fichier non trouvé.'], 404);
        }

        activity()->causedBy($request->user())
            ->performedOn($document)
            ->log('Document téléchargé');

        return Storage::download($document->file_path, $document->file_name);
    }

    public function preview(Request $request, Document $document)
    {
        $this->authorizeDocumentAccess($request->user(), $document);

        if (!$document->file_path || !Storage::exists($document->file_path)) {
            return response()->json(['message' => 'Fichier non trouvé.'], 404);
        }

        return response()->file(Storage::path($document->file_path));
    }

    public function versions(Request $request, Document $document)
    {
        $this->authorizeDocumentAccess($request->user(), $document);
        return response()->json($document->versions()->with('changedBy')->get());
    }

    public function search(Request $request)
    {
        $request->validate(['q' => 'required|string|min:2']);

        $query = Document::with(['owner', 'folder', 'tags'])
            ->where('is_archived', false)
            ->where(function ($q) use ($request) {
                $q->where('title', 'LIKE', "%{$request->q}%")
                  ->orWhere('description', 'LIKE', "%{$request->q}%");
            });

        if ($request->filled('tags')) {
            $query->whereHas('tags', fn($q) => $q->whereIn('name', explode(',', $request->tags)));
        }

        if ($request->filled('extension')) {
            $query->where('extension', $request->extension);
        }

        if ($request->filled('date_from')) {
            $query->whereDate('created_at', '>=', $request->date_from);
        }

        if (!$request->user()->hasRole('admin')) {
            $query->where(function ($q) use ($request) {
                $q->where('owner_id', $request->user()->id)
                  ->orWhereHas('shares', fn($sq) => $sq->where('users.id', $request->user()->id));
            });
        }

        return response()->json($query->paginate(20));
    }

    public function share(Request $request, Document $document)
    {
        $this->authorizeDocumentEdit($request->user(), $document);

        $request->validate([
            'user_ids'   => 'required|array',
            'user_ids.*' => 'exists:users,id',
            'permission' => 'required|in:view,edit',
        ]);

        foreach ($request->user_ids as $userId) {
            $document->shares()->syncWithoutDetaching([
                $userId => ['permission' => $request->permission]
            ]);
        }

        activity()->causedBy($request->user())
            ->performedOn($document)
            ->log('Document partagé');

        return response()->json(['message' => 'Document partagé avec succès.']);
    }

    public function attachTags(Request $request, Document $document)
    {
        $this->authorizeDocumentEdit($request->user(), $document);

        $request->validate([
            'tag_ids'   => 'required|array',
            'tag_ids.*' => 'exists:tags,id',
        ]);

        $document->tags()->sync($request->tag_ids);

        return response()->json($document->fresh()->load('tags'));
    }

    public function archive(Request $request, Document $document)
    {
        $this->authorizeDocumentEdit($request->user(), $document);
        $document->update(['is_archived' => true]);

        activity()->causedBy($request->user())
            ->performedOn($document)
            ->log('Document archivé');

        return response()->json(['message' => 'Document archivé.']);
    }

    public function restore(Request $request, Document $document)
    {
        $this->authorizeDocumentEdit($request->user(), $document);
        $document->update(['is_archived' => false]);

        activity()->causedBy($request->user())
            ->performedOn($document)
            ->log('Document restauré');

        return response()->json(['message' => 'Document restauré.']);
    }

    private function authorizeDocumentAccess($user, Document $document)
    {
        if ($user->hasRole('admin') || $document->owner_id === $user->id) return;
        if ($document->shares()->where('users.id', $user->id)->exists()) return;
        abort(403, 'Accès non autorisé.');
    }

    private function authorizeDocumentEdit($user, Document $document)
    {
        if ($user->hasRole('admin') || $document->owner_id === $user->id) return;
        if ($document->shares()->where('users.id', $user->id)->wherePivot('permission', 'edit')->exists()) return;
        abort(403, 'Modification non autorisée.');
    }
}
