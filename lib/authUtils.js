/**
 * Authentication and Redirection Utilities
 * Resolves the fully qualified URL for Supabase Auth redirect callbacks
 * (Password Reset, Magic Link, Email Verification) in both local and deployed Vercel environments.
 */

/**
 * Returns the fully qualified redirect URL for auth workflows.
 * 
 * Resolution Priority:
 * 1. NEXT_PUBLIC_SITE_URL or NEXT_PUBLIC_APP_URL (Explicitly configured domain e.g. https://cybersec-lms.vercel.app)
 * 2. NEXT_PUBLIC_VERCEL_URL (Vercel automatically sets this for deployments)
 * 3. window.location.origin (Browser runtime URL)
 * 4. Fallback to http://localhost:3000
 * 
 * @param {string} path - Subpath to append (default: '/reset-password')
 * @returns {string} Fully qualified URL (e.g. 'https://your-domain.vercel.app/reset-password')
 */
export function getAuthRedirectUrl(path = "/reset-password") {
  let siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.NEXT_PUBLIC_VERCEL_URL ? `https://${process.env.NEXT_PUBLIC_VERCEL_URL}` : "") ||
    (typeof window !== "undefined" && window.location.origin ? window.location.origin : "") ||
    "http://localhost:3000";

  // Ensure protocol is attached if missing (e.g. if VERCEL_URL is "project.vercel.app")
  if (!siteUrl.startsWith("http://") && !siteUrl.startsWith("https://")) {
    siteUrl = `https://${siteUrl}`;
  }

  // Remove trailing slashes
  siteUrl = siteUrl.replace(/\/+$/, "");

  // Format path with leading slash
  const cleanPath = path ? (path.startsWith("/") ? path : `/${path}`) : "";

  return `${siteUrl}${cleanPath}`;
}
