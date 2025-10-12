// API Configuration
// In production, VITE_API_URL should be set to the backend URL
// In development, we use relative URLs which are proxied by Vite

export const API_BASE_URL = import.meta.env.VITE_API_URL || '';

// Helper function to construct API URLs
export function getApiUrl(path: string): string {
  // Remove leading slash if present
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_URL}${cleanPath}`;
}
