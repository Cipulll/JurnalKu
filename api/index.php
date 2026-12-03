<?php

// Vercel serverless entry point for Laravel.
// Vercel runs PHP via the community vercel-php runtime as a function
// under api/, so forward every request to Laravel's normal front
// controller in public/.
// TEMPORARY DIAGNOSTIC: print request info + full exception chain as
// plain text so the hidden primary error can be seen (the handler
// itself fails because the 'view' service is not bound).
// Revert after diagnosis.
$GLOBALS['__diag_server'] = $_SERVER;
try {
    require __DIR__.'/../public/index.php';
} catch (\Throwable $e) {
    http_response_code(500);
    header('Content-Type: text/plain; charset=utf-8');
    $s = $GLOBALS['__diag_server'];
    $keys = ['REQUEST_METHOD', 'REQUEST_URI', 'QUERY_STRING', 'SCRIPT_NAME', 'SCRIPT_FILENAME', 'PATH_INFO', 'PHP_SELF', 'DOCUMENT_ROOT', 'HTTP_HOST', 'SERVER_SOFTWARE', 'SERVER_PROTOCOL'];
    echo "DIAGNOSTIC SERVER VARS:\n";
    foreach ($keys as $k) {
        echo $k.' = '.(isset($s[$k]) ? $s[$k] : '(not set)')."\n";
    }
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
