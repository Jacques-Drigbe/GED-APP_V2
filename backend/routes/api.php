<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\DocumentController;
use App\Http\Controllers\FolderController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\WorkflowController;
use App\Http\Controllers\ActivityController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\TagController;

// Public routes
Route::post('/auth/register', [AuthController::class, 'register']);
Route::post('/auth/login', [AuthController::class, 'login']);

// Protected routes
Route::middleware('auth:sanctum')->group(function () {

    // Auth
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::get('/auth/me', [AuthController::class, 'me']);
    Route::put('/auth/profile', [AuthController::class, 'updateProfile']);
    Route::put('/auth/password', [AuthController::class, 'changePassword']);

    // Dashboard
    Route::get('/dashboard/stats', [DashboardController::class, 'stats']);
    Route::get('/dashboard/recent', [DashboardController::class, 'recentActivity']);

    // Folders
    Route::apiResource('folders', FolderController::class);
    Route::get('/folders/{folder}/tree', [FolderController::class, 'tree']);

    // Documents
    Route::apiResource('documents', DocumentController::class);
    Route::post('/documents/{document}/upload', [DocumentController::class, 'upload']);
    Route::get('/documents/{document}/download', [DocumentController::class, 'download']);
    Route::get('/documents/{document}/preview', [DocumentController::class, 'preview']);
    Route::get('/documents/{document}/versions', [DocumentController::class, 'versions']);
    Route::post('/documents/{document}/share', [DocumentController::class, 'share']);
    Route::post('/documents/{document}/tags', [DocumentController::class, 'attachTags']);
    Route::get('/documents/search', [DocumentController::class, 'search']);
    Route::put('/documents/{document}/archive', [DocumentController::class, 'archive']);
    Route::put('/documents/{document}/restore', [DocumentController::class, 'restore']);

    // Workflows
    Route::apiResource('workflows', WorkflowController::class);
    Route::post('/workflows/{workflow}/approve', [WorkflowController::class, 'approve']);
    Route::post('/workflows/{workflow}/reject', [WorkflowController::class, 'reject']);
    Route::get('/workflows/pending', [WorkflowController::class, 'pending']);

    // Tags
    Route::apiResource('tags', TagController::class);

    // Activity log (audit)
    Route::get('/activities', [ActivityController::class, 'index']);
    Route::get('/activities/document/{document}', [ActivityController::class, 'forDocument']);

    // Users (admin only)
    Route::middleware('role:admin')->group(function () {
        Route::apiResource('users', UserController::class);
        Route::put('/users/{user}/role', [UserController::class, 'assignRole']);
        Route::put('/users/{user}/toggle-active', [UserController::class, 'toggleActive']);
    });
});
