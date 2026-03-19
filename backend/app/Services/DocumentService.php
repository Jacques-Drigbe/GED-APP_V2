<?php

namespace App\Services;

use App\Models\Document;
use App\Models\DocumentVersion;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class DocumentService
{
    /**
     * Créer un nouveau document (sans fichier initial)
     */
    public function create(array $data, User $user): Document
    {
        $document = Document::create([
            'name'        => $data['name'],
            'description' => $data['description'] ?? null,
            'folder_id'   => $data['folder_id'] ?? null,
            'created_by'  => $user->id,
            'status'      => Document::STATUS_DRAFT,
            'metadata'    => $data['metadata'] ?? [],
            'file_path'   => '',
            'file_name'   => '',
            'file_size'   => 0,
            'mime_type'   => 'application/octet-stream',
            'extension'   => '',
            'version'     => 1,
        ]);

        if (isset($data['file'])) {
            $this->storeFile($document, $data['file'], $user);
        }

        if (isset($data['tag_ids'])) {
            $document->tags()->sync($data['tag_ids']);
        }

        activity('document')
            ->causedBy($user)
            ->performedOn($document)
            ->log('Document créé');

        return $document;
    }

    /**
     * Mettre à jour les métadonnées d'un document
     */
    public function update(Document $document, array $data, User $user): Document
    {
        $document->update(array_filter([
            'name'        => $data['name'] ?? null,
            'description' => $data['description'] ?? null,
            'folder_id'   => $data['folder_id'] ?? null,
            'status'      => $data['status'] ?? null,
            'metadata'    => $data['metadata'] ?? null,
            'expires_at'  => $data['expires_at'] ?? null,
        ], fn ($v) => $v !== null));

        if (isset($data['tag_ids'])) {
            $document->tags()->sync($data['tag_ids']);
        }

        return $document->fresh();
    }

    /**
     * Uploader une nouvelle version de fichier
     */
    public function uploadNewVersion(Document $document, UploadedFile $file, ?string $changeSummary, User $user): Document
    {
        // Sauvegarder l'ancienne version
        if ($document->file_path) {
            DocumentVersion::create([
                'document_id'    => $document->id,
                'version_number' => $document->version,
                'file_path'      => $document->file_path,
                'file_name'      => $document->file_name,
                'file_size'      => $document->file_size,
                'mime_type'      => $document->mime_type,
                'checksum'       => $document->checksum,
                'created_by'     => $document->created_by,
                'change_summary' => $changeSummary,
            ]);
        }

        $this->storeFile($document, $file, $user);

        $document->increment('version');

        activity('document')
            ->causedBy($user)
            ->performedOn($document)
            ->withProperties(['version' => $document->version, 'change_summary' => $changeSummary])
            ->log('Nouvelle version uploadée');

        return $document->fresh();
    }

    /**
     * Restaurer une version précédente
     */
    public function restoreVersion(Document $document, DocumentVersion $version, User $user): Document
    {
        // Archiver la version actuelle
        DocumentVersion::create([
            'document_id'    => $document->id,
            'version_number' => $document->version,
            'file_path'      => $document->file_path,
            'file_name'      => $document->file_name,
            'file_size'      => $document->file_size,
            'mime_type'      => $document->mime_type,
            'checksum'       => $document->checksum,
            'created_by'     => $document->created_by,
            'change_summary' => 'Sauvegarde avant restauration version ' . $version->version_number,
        ]);

        $document->update([
            'file_path'  => $version->file_path,
            'file_name'  => $version->file_name,
            'file_size'  => $version->file_size,
            'mime_type'  => $version->mime_type,
            'checksum'   => $version->checksum,
            'version'    => $document->version + 1,
        ]);

        activity('document')
            ->causedBy($user)
            ->performedOn($document)
            ->withProperties(['restored_version' => $version->version_number])
            ->log('Version restaurée');

        return $document->fresh();
    }

    /**
     * Copier un document
     */
    public function copy(Document $document, ?int $folderId, User $user): Document
    {
        // Copier le fichier physique
        $newPath = null;
        if ($document->file_path && Storage::exists($document->file_path)) {
            $newPath = 'documents/' . $user->id . '/' . Str::uuid() . '.' . $document->extension;
            Storage::copy($document->file_path, $newPath);
        }

        $copy = Document::create([
            'name'        => $document->name . ' (copie)',
            'description' => $document->description,
            'file_path'   => $newPath ?? $document->file_path,
            'file_name'   => $document->file_name,
            'file_size'   => $document->file_size,
            'mime_type'   => $document->mime_type,
            'extension'   => $document->extension,
            'folder_id'   => $folderId ?? $document->folder_id,
            'created_by'  => $user->id,
            'status'      => Document::STATUS_DRAFT,
            'metadata'    => $document->metadata,
            'version'     => 1,
        ]);

        // Copier les tags
        $copy->tags()->sync($document->tags->pluck('id'));

        // Mettre à jour le quota
        $user->increment('storage_used', $document->file_size);

        return $copy;
    }

    /**
     * Supprimer un document (soft delete)
     */
    public function delete(Document $document): void
    {
        // Libérer l'espace du quota utilisateur
        $creator = $document->creator;
        if ($creator) {
            $creator->decrement('storage_used', $document->file_size);
        }

        $document->delete();

        activity('document')
            ->causedBy(auth()->user())
            ->performedOn($document)
            ->log('Document supprimé');
    }

    /**
     * Stocker physiquement le fichier et mettre à jour le document
     */
    private function storeFile(Document $document, UploadedFile $file, User $user): void
    {
        $extension = $file->getClientOriginalExtension();
        $fileName  = $file->getClientOriginalName();
        $path      = $file->store('documents/' . $user->id, 'local');
        $size      = $file->getSize();
        $checksum  = hash_file('sha256', $file->getRealPath());

        // Mettre à jour l'espace utilisé
        $oldSize = $document->file_size ?? 0;
        $user->increment('storage_used', $size - $oldSize);

        $document->update([
            'file_path' => $path,
            'file_name' => $fileName,
            'file_size' => $size,
            'mime_type' => $file->getMimeType(),
            'extension' => $extension,
            'checksum'  => $checksum,
        ]);
    }
}
