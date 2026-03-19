<?php

namespace App\Http\Controllers;

use App\Models\Document;
use App\Models\Folder;
use App\Models\User;
use App\Models\Workflow;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Spatie\Activitylog\Models\Activity;

class DashboardController extends Controller
{
    public function stats(Request $request)
    {
        $user = $request->user();
        $isAdmin = $user->hasRole('admin');

        $docQuery = Document::query();
        if (!$isAdmin) {
            $docQuery->where(function ($q) use ($user) {
                $q->where('owner_id', $user->id)
                  ->orWhereHas('shares', fn($sq) => $sq->where('users.id', $user->id));
            });
        }

        $stats = [
            'total_documents' => (clone $docQuery)->count(),
            'total_folders'   => $isAdmin ? Folder::count() : Folder::where('owner_id', $user->id)->count(),
            'total_users'     => $isAdmin ? User::count() : null,
            'archived'        => (clone $docQuery)->where('is_archived', true)->count(),
            'pending_workflows' => Workflow::where('assigned_to', $user->id)->where('status', 'pending')->count(),
            'by_status' => (clone $docQuery)->where('is_archived', false)
                ->select('status', DB::raw('count(*) as count'))
                ->groupBy('status')
                ->pluck('count', 'status'),
            'by_extension' => (clone $docQuery)->whereNotNull('extension')
                ->select('extension', DB::raw('count(*) as count'))
                ->groupBy('extension')
                ->orderByDesc('count')
                ->limit(5)
                ->pluck('count', 'extension'),
            'storage_used' => (clone $docQuery)->sum('file_size'),
            'recent_uploads' => (clone $docQuery)->whereNotNull('file_path')
                ->where('created_at', '>=', now()->subDays(30))
                ->count(),
        ];

        return response()->json($stats);
    }

    public function recentActivity(Request $request)
    {
        $activities = Activity::with('causer', 'subject')
            ->orderByDesc('created_at')
            ->limit(20)
            ->get();

        return response()->json($activities);
    }
}
