import { describe, expect, it } from 'vitest';
import {
  createSessionToken,
  parseCookieHeader,
  verifyPasscode,
  verifySessionToken,
} from './auth';

describe('server auth (RED -> GREEN -> REFACTOR)', () => {
  it('verifies owner passcode safely using timing-safe comparison', () => {
    expect(verifyPasscode('alderwood-pang', 'alderwood-pang')).toBe(true);
    expect(verifyPasscode('wrong-pass', 'alderwood-pang')).toBe(false);
    expect(verifyPasscode('', 'alderwood-pang')).toBe(false);
  });

  it('creates and verifies HMAC-signed session tokens', () => {
    const secret = 'test-session-secret';
    const token = createSessionToken(secret, 60_000);
    expect(verifySessionToken(token, secret)).toBe(true);
    expect(verifySessionToken(token, 'wrong-secret')).toBe(false);
    expect(verifySessionToken(`${token}tampered`, secret)).toBe(false);
  });

  it('rejects expired session tokens', () => {
    const secret = 'test-session-secret';
    const expired = createSessionToken(secret, -1000);
    expect(verifySessionToken(expired, secret)).toBe(false);
  });

  it('parses cookie headers cleanly', () => {
    const cookies = parseCookieHeader('foo=bar; alderwood_owner=abc.123; theme=violet');
    expect(cookies.alderwood_owner).toBe('abc.123');
    expect(cookies.theme).toBe('violet');
  });
});
