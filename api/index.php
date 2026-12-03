<?php

// Vercel serverless entry point for Laravel.
// Vercel runs PHP via the community vercel-php runtime as a function
// under api/, so forward every request to Laravel's normal front
// controller in public/.
require __DIR__ . '/../public/index.php';
