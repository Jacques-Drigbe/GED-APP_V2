<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('documents', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->text('description')->nullable();
            $table->string('file_path')->nullable();
            $table->string('file_name')->nullable();
            $table->bigInteger('file_size')->nullable();
            $table->string('mime_type')->nullable();
            $table->string('extension', 20)->nullable();
            $table->string('version', 20)->default('1.0');
            $table->enum('status', ['draft', 'published', 'under_review'])->default('draft');
            $table->boolean('is_archived')->default(false);
            $table->foreignId('folder_id')->nullable()->constrained('folders')->nullOnDelete();
            $table->foreignId('owner_id')->constrained('users')->cascadeOnDelete();
            $table->json('metadata')->nullable();
            $table->softDeletes();
            $table->timestamps();

            $table->index(['owner_id', 'is_archived']);
            $table->index(['folder_id']);
            $table->index(['status']);
            $table->fullText(['title', 'description']);
        });
    }

    public function down(): void { Schema::dropIfExists('documents'); }
};
