<?php
/*
 * Chain-IQ Main Server
 * 
 * ROUTING STRUCTURE:
 * / or /index.php -> Login page
 * /dashboard -> Main user dashboard (Chain-IQ.html) - requires login
 * /admin -> Admin panel (Backoffice.html) - requires admin login
 * /api/* -> Backend API endpoints
 * /register -> User registration page
 * /forgot-password -> Password reset page
 * 
 * LOGIN CREDENTIALS:
 * Demo User: user@demo.com / password123
 * Admin User: admin@chainiq.com / admin123
 * 
 * New users can register through /register
 * Admins can manage user passwords through admin panel
 */

session_start();

// Get the request URI
$request_uri = $_SERVER['REQUEST_URI'];
$path = parse_url($request_uri, PHP_URL_PATH);

// Remove query parameters and trailing slashes
$path = rtrim($path, '/');
if ($path === '') $path = '/';

// Route handling
switch ($path) {
    case '/':
    case '/login':
        // Show login page
        include 'frontend/login.html';
        break;
        
    case '/register':
        // Show registration page
        include 'frontend/register.html';
        break;
        
    case '/dashboard':
        // Check if user is logged in
        if (!isset($_SESSION['user_id'])) {
            header('Location: /login');
            exit;
        }
        include 'frontend/Chain-IQ.html';
        break;
        
    case '/admin':
        // Check if admin is logged in
        if (!isset($_SESSION['admin_id'])) {
            header('Location: /login');
            exit;
        }
        include 'frontend/Backoffice.html';
        break;
        
    case '/logout':
        session_destroy();
        header('Location: /login');
        exit;
        break;
        
    default:
        // Handle API routes
        if (strpos($path, '/api/') === 0) {
            include 'backend/api.php';
        }
        // Handle static files
        elseif (strpos($path, '/frontend/') === 0) {
            $file_path = '.' . $path;
            if (file_exists($file_path)) {
                $mime_type = mime_content_type($file_path);
                header('Content-Type: ' . $mime_type);
                readfile($file_path);
            } else {
                http_response_code(404);
                echo "File not found";
            }
        }
        else {
            http_response_code(404);
            echo "Page not found";
        }
        break;
}
?>