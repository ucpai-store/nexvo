/**
 * Shared utility for converting file paths to URLs that bypass Next.js static file caching.
 *
 * Files uploaded at runtime are written to the `public/` directory, but Next.js may
 * cache static files aggressively. By routing through `/api/files/`, we ensure
 * fresh responses with `Cache-Control: no-store` headers.
 */

/**
 * Patterns that indicate a dynamically uploaded file.
 * These files should be served through the /api/files/ route to avoid caching issues.
 */
const UPLOADED_FILE_PATTERNS = [
  '/site-logo-',   // Logo uploads
  '/upload-',      // General file uploads (e.g. /upload-xxx.jpg)
  '/uploads/',     // Files uploaded via /api/upload (e.g. /uploads/deposit-proof-xxx.jpg)
  '/banner-',      // Banner uploads (if any)
];

/**
 * Check if a path refers to a dynamically uploaded file.
 */
function isUploadedFilePath(path: string): boolean {
  if (!path) return false;
  return UPLOADED_FILE_PATTERNS.some(pattern => path.startsWith(pattern));
}

/**
 * Convert a file path from the database to a URL that the browser can fetch
 * with no caching issues.
 *
 * - /api/... → return as-is (already going through API)
 * - http(s)://... → return as-is (external URL)
 * - /site-logo-xxx, /upload-xxx, etc. → prefix with /api/files/
 * - /nexvo-logo.png or other static paths → return as-is
 *
 * @param path - The file path from the database or API response
 * @param addCacheBuster - Whether to add a cache buster timestamp (default: true for uploaded files)
 * @returns A URL that will serve the file without caching issues
 */
export function getFileUrl(path: string, addCacheBuster: boolean = true): string {
  if (!path) return path;

  // Already an API route or external URL - return as-is
  if (path.startsWith('/api/') || path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }

  // Dynamically uploaded files - route through /api/files/ to avoid caching
  if (isUploadedFilePath(path)) {
    // Remove leading slash: /site-logo-xxx.jpeg → site-logo-xxx.jpeg
    const filename = path.startsWith('/') ? path.slice(1) : path;
    const url = `/api/files/${filename}`;
    if (addCacheBuster) {
      return `${url}?t=${Date.now()}`;
    }
    return url;
  }

  // Static files (like /nexvo-logo.png) - return as-is
  return path;
}

/**
 * Convert a file path for display purposes (without cache buster).
 * Useful for forms where you don't want the timestamp changing on every render.
 */
export function getFileUrlStatic(path: string): string {
  return getFileUrl(path, false);
}
