<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\IncidentController;
use App\Http\Controllers\StatsController;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
| Here is where you can register API routes for your Laravel backend.
*/

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/user', function (Request $request) {
        return $request->user();
    });

    Route::get('/incidents', [IncidentController::class, 'index']);
    Route::post('/incidents/{id}/status', [IncidentController::class, 'updateStatus']);
    
    // Dashboard Stats Endpoint
    Route::get('/stats/dashboard', [StatsController::class, 'getDashboardStats']);
});

