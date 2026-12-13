import { describe, expect, it } from 'vitest';
import { getAuthRedirectUrl } from './redirect';

describe('getAuthRedirectUrl', () => {
  it('returns the Opendora callback route for the production origin', () => {
    expect(getAuthRedirectUrl('https://opendora.vercel.app')).toBe('https://opendora.vercel.app/auth/callback');
  });

  it('removes trailing slashes before appending the callback route', () => {
    expect(getAuthRedirectUrl('https://opendora.vercel.app///')).toBe('https://opendora.vercel.app/auth/callback');
  });

  it('supports local development origins', () => {
    expect(getAuthRedirectUrl('http://localhost:4173')).toBe('http://localhost:4173/auth/callback');
  });
});
