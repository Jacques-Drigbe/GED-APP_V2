<?php

namespace App\Http\Controllers;

use App\Models\Workflow;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class WorkflowController extends Controller
{
    public function index(Request $request)
    {
        $workflows = Workflow::with(['document', 'requestedBy', 'assignedTo'])
            ->when(!$request->user()->hasRole('admin'), function ($q) use ($request) {
                $q->where('assigned_to', $request->user()->id)
                  ->orWhere('requested_by', $request->user()->id);
            })
            ->orderByDesc('created_at')
            ->paginate(15);

        return response()->json($workflows);
    }

    public function pending(Request $request)
    {
        $workflows = Workflow::with(['document', 'requestedBy'])
            ->where('assigned_to', $request->user()->id)
            ->where('status', 'pending')
            ->orderBy('due_date')
            ->get();

        return response()->json($workflows);
    }

    public function store(Request $request)
    {
        $request->validate([
            'document_id' => 'required|exists:documents,id',
            'assigned_to' => 'required|exists:users,id',
            'type'        => 'required|in:validation,approval,review',
            'comments'    => 'nullable|string',
            'due_date'    => 'nullable|date|after:today',
        ]);

        $workflow = Workflow::create([
            'document_id'  => $request->document_id,
            'requested_by' => $request->user()->id,
            'assigned_to'  => $request->assigned_to,
            'type'         => $request->type,
            'status'       => 'pending',
            'comments'     => $request->comments,
            'due_date'     => $request->due_date,
        ]);

        // Update document status
        $workflow->document->update(['status' => 'under_review']);

        return response()->json($workflow->load('document', 'requestedBy', 'assignedTo'), 201);
    }

    public function approve(Request $request, Workflow $workflow)
    {
        if ($workflow->assigned_to !== $request->user()->id && !$request->user()->hasRole('admin')) {
            abort(403, 'Non autorisé.');
        }

        $workflow->update([
            'status'       => 'approved',
            'comments'     => $request->comments,
            'completed_at' => Carbon::now(),
        ]);

        $workflow->document->update(['status' => 'published']);

        activity()->causedBy($request->user())
            ->performedOn($workflow->document)
            ->log("Workflow approuvé par {$request->user()->name}");

        return response()->json(['message' => 'Workflow approuvé.', 'workflow' => $workflow->fresh()]);
    }

    public function reject(Request $request, Workflow $workflow)
    {
        if ($workflow->assigned_to !== $request->user()->id && !$request->user()->hasRole('admin')) {
            abort(403, 'Non autorisé.');
        }

        $request->validate(['comments' => 'required|string']);

        $workflow->update([
            'status'       => 'rejected',
            'comments'     => $request->comments,
            'completed_at' => Carbon::now(),
        ]);

        $workflow->document->update(['status' => 'draft']);

        activity()->causedBy($request->user())
            ->performedOn($workflow->document)
            ->log("Workflow rejeté par {$request->user()->name}");

        return response()->json(['message' => 'Workflow rejeté.', 'workflow' => $workflow->fresh()]);
    }

    public function show(Workflow $workflow)
    {
        return response()->json($workflow->load('document', 'requestedBy', 'assignedTo'));
    }

    public function update(Request $request, Workflow $workflow)
    {
        $request->validate(['comments' => 'nullable|string', 'due_date' => 'nullable|date']);
        $workflow->update($request->only('comments', 'due_date'));
        return response()->json($workflow->fresh());
    }

    public function destroy(Workflow $workflow)
    {
        $workflow->delete();
        return response()->json(['message' => 'Workflow supprimé.']);
    }
}
