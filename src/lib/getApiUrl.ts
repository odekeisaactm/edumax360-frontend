// Domains that don't follow the api.{domain} convention
const EXEMPTIONS: Record<string, string> = {
  'localhost':                                    'http://localhost:8000',
  'school-saas-frontend-lyart.vercel.app':        'https://api.demo.edumax360.balablutech.com', // update when you have a staging backend
  'demo.edumax360.balablutech.com':               'https://api.demo.edumax360.balablutech.com', // update when you have a staging backend
  'demo.edumax360.com':                           'https://api.demo.edumax360.balablutech.com', // update when you have a staging backend
  'demo.edumax360.com.ng':                        'https://api.demo.edumax360.balablutech.com', // update when you have a staging backend
};

let _cachedApiUrl: string | null = null;

/**
 * The API address for a site hostname (e.g. "icsportal.com.ng" ->
 * "https://api.icsportal.com.ng"). Shared by the browser and the server
 * (the server uses it to fetch each school's name and logo for the tab).
 */
export function apiUrlForHost(rawHost: string): string {
  // Strip port and www. prefix before building API url
  const hostname = rawHost.split(':')[0].replace(/^www\./, '').toLowerCase();

  if (hostname.endsWith('.vercel.app')) return 'https://api.demo.edumax360.balablutech.com';
  if (hostname in EXEMPTIONS) return EXEMPTIONS[hostname];
  return `https://api.${hostname}`;
}

export function getApiUrl(): string {
  if (_cachedApiUrl) return _cachedApiUrl;
  if (typeof window === 'undefined') return '';
  _cachedApiUrl = apiUrlForHost(window.location.hostname);
  return _cachedApiUrl;
}


export function getAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('access_token');
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}