export function getAuthRedirectUrl(origin: string): string {
  return `${origin.replace(/\/+$/, '')}/auth/callback`;
}
