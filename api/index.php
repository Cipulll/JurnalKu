<?php

// Vercel serverless entry point for Laravel.
// Vercel runs PHP via the community vercel-php runtime as a function
// under api/, so forward every request to Laravel's normal front
// controller in public/.
// TEMPORARY DIAGNOSTIC: print the full exception chain as plain text
// so the hidden primary error can be seen (the handler itself fails
// because the 'view' service is not bound). Revert after diagnosis.
try {
    require __DIR__.'/../public/index.php';
} catch (\Throwable $e) {
    http_response_code(500);
    header('Content-Type: text/plain; charset=utf-8');
    $parts = [];
    $current = $e;
    while ($current) {
        $parts[] = get_class($current).': '.$current->getMessage().' in '.$current->getFile().':'.$current->getLine();
        $current = $current->getPrevious();
    }
    echo "DIAGNOSTIC EXCEPTION CHAIN:\n".implode("\nNEXT: ", $parts);
    echo "\n\nTRACE:\n".$e->getTraceAsString();
    exit(1);
}
