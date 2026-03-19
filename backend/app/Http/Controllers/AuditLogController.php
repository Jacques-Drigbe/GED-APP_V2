<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Spatie\Activitylog\Models\Activity;

class AuditLogController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $logs = Activity::with('causer', 'subject')
            ->when($request->log_name, fn ($q) => $q->where('log_name', $request->log_name))
            ->when($request->user_id, fn ($q) => $q->where('causer_id', $request->user_id))
            ->when($request->date_from, fn ($q) => $q->whereDate('created_at', '>=', $request->date_from))
            ->when($request->date_to, fn ($q) => $q->whereDate('created_at', '<=', $request->date_to))
            ->orderByDesc('created_at')
            ->paginate($request->get('per_page', 25));

        return response()->json($logs);
    }

    public function show(Activity $log): JsonResponse
    {
        return response()->json($log->load('causer', 'subject'));
    }

    public function export(Request $request): \Symfony\Component\HttpFoundation\StreamedResponse
    {
        $logs = Activity::with('causer')
            ->orderByDesc('created_at')
            ->get();

        $headers = [
            'Content-Type'        => 'text/csv',
            'Content-Disposition' => 'attachment; filename="audit-log-' . now()->format('Y-m-d') . '.csv"',
        ];

        return response()->stream(function () use ($logs) {
            $handle = fopen('php://output', 'w');
            fputcsv($handle, ['Date', 'Utilisateur', 'Action', 'Module', 'Détails']);

            foreach ($logs as $log) {
                fputcsv($handle, [
                    $log->created_at->format('Y-m-d H:i:s'),
                    $log->causer?->name ?? 'Système',
                    $log->description,
                    $log->log_name,
                    json_encode($log->properties),
                ]);
            }

            fclose($handle);
        }, 200, $headers);
    }
}
