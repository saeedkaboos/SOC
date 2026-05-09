<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class StatsController extends Controller
{
    /**
     * Returns aggregated security stats optimized for frontend charting.
     */
    public function getDashboardStats()
    {
        $last24Hours = Carbon::now()->subDay();

        // 1. Top 5 Blocked IPs
        $topBlockedIps = DB::table('incidents')
            ->select('ip', DB::raw('count(*) as incident_count'))
            ->where('created_at', '>=', $last24Hours)
            ->whereNotNull('ip')
            ->groupBy('ip')
            ->orderBy('incident_count', 'desc')
            ->limit(5)
            ->get();

        // 2. Threat Trends Over the Last 24 Hours (grouped by hour)
        // Adjust for PostgreSQL specific timezone/date truncation
        $trends = DB::table('incidents')
            ->select(
                DB::raw("DATE_TRUNC('hour', created_at) as hour"),
                DB::raw("COUNT(*) as total_alerts"),
                DB::raw("SUM(CASE WHEN severity = 'Critical' THEN 1 ELSE 0 END) as critical_count"),
                DB::raw("SUM(CASE WHEN severity = 'High' THEN 1 ELSE 0 END) as high_count")
            )
            ->where('created_at', '>=', $last24Hours)
            ->groupBy('hour')
            ->orderBy('hour', 'asc')
            ->get()
            ->map(function ($item) {
                return [
                    'time' => Carbon::parse($item->hour)->format('H:i'), // e.g., "14:00"
                    'total' => (int) $item->total_alerts,
                    'critical' => (int) $item->critical_count,
                    'high' => (int) $item->high_count,
                ];
            });

        // 3. System-Wide Counters
        $activeThreats = DB::table('incidents')
            ->whereIn('status', ['Open', 'In Progress'])
            ->count();

        $totalEvents24h = DB::table('http_traffic')
            ->where('created_at', '>=', $last24Hours)
            ->count();

        return response()->json([
            'overview' => [
                'total_events_24h' => $totalEvents24h,
                'active_threats' => $activeThreats,
            ],
            'top_attackers' => $topBlockedIps,
            'trends_24h' => $trends
        ]);
    }
}
