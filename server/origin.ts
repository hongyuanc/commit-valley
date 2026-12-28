/** Only a bare, public-facing HTTPS origin belongs in exported Markdown.
 * Never interpolate a request Host, local preview address or secret. */
export function publicOrigin(value?: string) {
  if (!value) return ''
  if (/^https:\/\/[a-z0-9.-]+(?::\d+)?\/?$/i.test(value)) {
    const url = new URL(value)
    if (/\.[a-z]{2,}$/.test(url.hostname) && !url.hostname.endsWith('.localhost')) return url.origin
  }
  throw new Error('COMMIT_VALLEY_PUBLIC_URL must be a bare HTTPS site origin.')
}
