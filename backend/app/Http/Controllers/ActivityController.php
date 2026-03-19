<?php

namespace App\Http\Controllers;

use App\Models\Document;
use Illuminate\Http\Request;
use Spatie\Activitylog\Models\Activity;

class ActivityController extends Controller
{
    public function index(Request $request)
    {
        $activities = Activity::with('causer', 'subject')
            ->when($request->filled('causer_id'), fn($q) => $q->where('causer_id', $request->causer_id))
            ->when($request->filled('date_from'), fn($q) => $q->whereDate('created_at', '>=', $request->date_from))
            ->when($request->filled('date_to'), fn($q) => $q->whereDate('created_at', '<=', $request->date_to))
            ->orderByDesc('created_at')
            ->paginate(30);

        return response()->json($activities);
    }

    public function forDocument(Request $request, Document $document)
    {
        $activities = Activity::with('causer')
            ->where('subject_type', Document::class)
            ->where('subject_id', $document->id)
            ->orderByDesc('created_at')
            ->get();

        return response()->json($activities);
    }
}
