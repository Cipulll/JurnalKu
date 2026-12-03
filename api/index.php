<?php

// Vercel serverless entry point for Laravel.
// Vercel runs PHP via the community vercel-php runtime as a function
// under api/, so forward every request to Laravel's normal front
// controller in public/.
// TEMPORARY DIAGNOSTIC v3: inspect bootstrap/cache manifests +
// extensions, then print request info + exception chain. The handler
// fails because the 'view' service is not bound; this checks whether
// the provider manifest / cached config is the cause.
// Revert after diagnosis.
$cacheDir = __DIR__.'/../bootstrap/cache';
$diag = [];
$diag['php_version'] = PHP_VERSION;
$diag['pdo_pgsql'] = extension_loaded('pdo_pgsql') ? 'yes' : 'no';
$diag['bootstrap/cache dir'] = is_dir($cacheDir) ? 'exists' : 'MISSING';
$diag['bootstrap/cache writable'] = is_writable($cacheDir) ? 'yes' : 'NO';
foreach (['services.php', 'config.php', 'packages.php'] as $f) {
    $diag[$f] = file_exists($cacheDir.'/'.$f) ? 'exists ('.filesize($cacheDir.'/'.$f).' bytes)' : 'absent';
}
if (file_exists($cacheDir.'/services.php')) {
    $m = include $cacheDir.'/services.php';
    $diag['services.eager count'] = isset($m['eager']) ? (string) count($m['eager']) : '?';
    $diag['services.deferred count'] = isset($m['deferred']) ? (string) count($m['deferred']) : '?';
    $diag['services.deferred has view'] = isset($m['deferred']['view']) ? 'yes -> '.$m['deferred']['view'] : 'NO';
    $diag['services.providers count'] = isset($m['providers']) ? (string) count($m['providers']) : '?';
}
if (file_exists($cacheDir.'/config.php')) {
    $c = include $cacheDir.'/config.php';
    $diag['config app.providers'] = isset($c['app']['providers']) ? count($c['app']['providers']).' providers' : 'NOT SET';
}
$GLOBALS['__diag'] = $diag;
$GLOBALS['__diag_server'] = $_SERVER;
try {
    require __DIR__.'/../public/index.php';
} catch (\Throwable $e) {
    http_response_code(500);
    header('Content-Type: text/plain; charset=utf-8');
    echo "DIAGNOSTIC CHECKS:\n";
    foreach ($GLOBALS['__diag'] as $k => $v) {
        echo $k.' = '.$v."\n";
    }
    $s = $GLOBALS['__diag_server'];
    echo "\nREQUEST_URI = ".($s['REQUEST_URI'] ?? '(not set)')."\n";
    echo "SCRIPT_FILENAME = ".($s['SCRIPT_FILENAME'] ?? '(not set)')."\n";
    $parts = [];
    $current = $e;
    while ($current) {
        $parts[] = get_class($current).': '.$current->getMessage().' in '.$current->getFile().':'.$current->getLine();
        $current = $current->getPrevious();
    }
    echo "\nDIAGNOSTIC EXCEPTION CHAIN:\n".implode("\nNEXT: ", $parts);
    echo "\n\nTRACE:\n".$e->getTraceAsString();
    exit(1);
}
