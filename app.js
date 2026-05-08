// app.js - Hostinger Passenger Entry Point
// This file is used by Hostinger's Passenger to start the Next.js standalone server.
/* eslint-disable @typescript-eslint/no-require-imports */

process.on('uncaughtException', function(err) {
  console.error('UNCAUGHT:', err.message || String(err));
});

process.on('unhandledRejection', function(reason) {
  console.error('UNHANDLED:', String(reason));
});

// Set hostname for standalone server (required for external access)
process.env.HOSTNAME = process.env.HOSTNAME || '0.0.0.0';

// Start the standalone Next.js server
// Passenger automatically sets the PORT environment variable
require('./.next/standalone/server.js');
