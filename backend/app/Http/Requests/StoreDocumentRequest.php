<?php
namespace App\Http\Requests;
use App\Models\Document;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreDocumentRequest extends FormRequest {
    public function authorize(): bool { return true; }
    public function rules(): array {
        return [
            'name'        => 'required|string|max:255',
            'description' => 'nullable|string|max:2000',
            'folder_id'   => 'nullable|exists:folders,id',
            'file'        => 'nullable|file|max:51200',
            'tag_ids'     => 'nullable|array',
            'tag_ids.*'   => 'exists:tags,id',
            'metadata'    => 'nullable|array',
            'expires_at'  => 'nullable|date|after:now',
        ];
    }
}

class UpdateDocumentRequest extends FormRequest {
    public function authorize(): bool { return true; }
    public function rules(): array {
        return [
            'name'        => 'sometimes|string|max:255',
            'description' => 'nullable|string|max:2000',
            'folder_id'   => 'nullable|exists:folders,id',
            'status'      => ['sometimes', Rule::in(array_keys(['draft'=>1,'review'=>1,'approved'=>1,'rejected'=>1,'published'=>1,'archived'=>1]))],
            'tag_ids'     => 'nullable|array',
            'tag_ids.*'   => 'exists:tags,id',
            'metadata'    => 'nullable|array',
            'expires_at'  => 'nullable|date|after:now',
        ];
    }
}

class UpdateProfileRequest extends FormRequest {
    public function authorize(): bool { return true; }
    public function rules(): array {
        return [
            'name'       => 'sometimes|string|max:255',
            'department' => 'nullable|string|max:255',
            'position'   => 'nullable|string|max:255',
            'avatar'     => 'nullable|image|max:2048',
        ];
    }
}
