<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Events\IncidentUpdated; 

class IncidentController extends Controller
{
    /**
     * Laravel connects to Supabase PostgreSQL database natively.
     */
    public function index()
    {
        // View Incidents
        $incidents = DB::table('incidents')
                        ->orderBy('created_at', 'desc')
                        ->limit(100)
                        ->get();
        
        return response()->json($incidents);
    }

    public function updateStatus(Request $request, $id)
    {
        $validated = $request->validate([
            'status' => 'required|in:Open,In Progress,Resolved',
            'assignee' => 'nullable|string'
        ]);

        // Update the incident tracking DB
        DB::table('incidents')->where('id', $id)->update([
            'status' => $validated['status'],
            'assignee' => $validated['assignee'] ?? 'Unassigned'
        ]);

        $incident = DB::table('incidents')->where('id', $id)->first();

        // Real-time broadcast pushed to the React Frontend (Using websockets - Reverb or Pusher)
        // broadcast(new IncidentUpdated($incident))->toOthers();

        return response()->json(['success' => true, 'incident' => $incident]);
    }
}
