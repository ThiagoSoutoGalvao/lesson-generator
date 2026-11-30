<?php

use Illuminate\Support\Facades\Route;

require __DIR__.'/auth.php';

// The placement test is public (2026-12-01): same SPA, no login. Must come before the catch-all.
Route::get('/placement', fn () => view('welcome'));

Route::middleware('auth')->get('/{any}', function () {
    return view('welcome');
})->where('any', '.*');
