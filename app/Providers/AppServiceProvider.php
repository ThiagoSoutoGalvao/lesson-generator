<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // Public placement test (2026-12-01). Named limiters, each with its own counter per visitor: a plain
        // throttle:N,1 shares one counter across every throttled route, so the questions + level checks used up
        // the hand-in's allowance.
        RateLimiter::for('placement-read', fn (Request $r) => Limit::perMinute(40)->by('placement-read|' . $r->ip()));
        RateLimiter::for('placement-submit', fn (Request $r) => Limit::perMinute(5)->by('placement-submit|' . $r->ip()));
    }
}
