/** Whether a post-login redirect target is a safe in-app path (blocks open redirects). */
export function isSafeRedirect(target: unknown): target is string {
  return (
    typeof target === 'string' &&
    target.startsWith('/') &&
    !target.startsWith('//') &&
    !target.startsWith('/login')
  )
}
