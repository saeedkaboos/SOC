<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use App\Events\SecurityAlertCreated;
use PDO;

class ListenForAlerts extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'soc:listen-alerts';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Listen for new SecurityAlerts in PostgreSQL and broadcast them via WebSockets';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info('Starting PostgreSQL listener for new security alerts...');

        // Retrieve the underlying PDO instance from the pgsql connection
        $pdo = DB::connection('pgsql')->getPdo();

        // Execute LISTEN command on a specific channel
        // Note: You must setup a PostgreSQL Trigger that calls pg_notify('new_alert', row_to_json(NEW)::text) on INSERT
        $pdo->exec('LISTEN new_alert');

        while (true) {
            // Checks for pending notifications
            $notify = $pdo->pgsqlGetNotify(PDO::FETCH_ASSOC, 5000); // 5 second timeout
            
            if ($notify) {
                $payload = json_decode($notify['payload'], true);
                
                $this->info("Received new alert: " . ($payload['title'] ?? 'Unknown'));

                // Fire the Laravel Event which implements ShouldBroadcastNow
                // This dispatches the alert via Reverb/Pusher to the React SPA
                event(new SecurityAlertCreated($payload));
            }
        }
    }
}
