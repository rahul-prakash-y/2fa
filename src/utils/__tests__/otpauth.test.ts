/**
 * Unit tests for the OTPAuth URI parser.
 */

import { parseOTPAuthURI, OTPAuthError } from '../otpauth';

describe('parseOTPAuthURI', () => {
  it('parses a standard otpauth URI', () => {
    const uri = 'otpauth://totp/Example%3Aalice%40example.com?secret=JBSWY3DPEHPK3PXP&issuer=Example';
    const result = parseOTPAuthURI(uri);

    expect(result.issuer).toBe('Example');
    expect(result.account).toBe('alice@example.com');
    expect(result.secret).toBe('JBSWY3DPEHPK3PXP');
    expect(result.algorithm).toBe('SHA1');
    expect(result.digits).toBe(6);
    expect(result.period).toBe(30);
  });

  it('uses defaults for optional params', () => {
    const uri = 'otpauth://totp/Issuer%3Aaccount?secret=JBSWY3DPEHPK3PXP';
    const result = parseOTPAuthURI(uri);

    expect(result.algorithm).toBe('SHA1');
    expect(result.digits).toBe(6);
    expect(result.period).toBe(30);
  });

  it('parses custom algorithm and digits', () => {
    const uri = 'otpauth://totp/Test?secret=JBSWY3DPEHPK3PXP&algorithm=SHA256&digits=8&period=60';
    const result = parseOTPAuthURI(uri);

    expect(result.algorithm).toBe('SHA256');
    expect(result.digits).toBe(8);
    expect(result.period).toBe(60);
  });

  it('throws for non-otpauth URIs', () => {
    expect(() => parseOTPAuthURI('https://example.com')).toThrow(OTPAuthError);
    expect(() => parseOTPAuthURI('')).toThrow(OTPAuthError);
  });

  it('throws for HOTP URIs (only TOTP supported)', () => {
    expect(() => parseOTPAuthURI('otpauth://hotp/test?secret=JBSWY3DPEHPK3PXP&counter=1')).toThrow(OTPAuthError);
  });

  it('throws when secret is missing', () => {
    expect(() => parseOTPAuthURI('otpauth://totp/Issuer:account')).toThrow(OTPAuthError);
  });

  it('falls back to path issuer when issuer param is absent', () => {
    const uri = 'otpauth://totp/MyService%3Auser%40mail.com?secret=JBSWY3DPEHPK3PXP';
    const result = parseOTPAuthURI(uri);
    expect(result.issuer).toBe('MyService');
    expect(result.account).toBe('user@mail.com');
  });

  it('normalizes secret to uppercase without spaces', () => {
    const uri = 'otpauth://totp/Test?secret=jbswy3dpehpk3pxp';
    const result = parseOTPAuthURI(uri);
    expect(result.secret).toBe('JBSWY3DPEHPK3PXP');
  });

  it('handles URI without issuer in path', () => {
    const uri = 'otpauth://totp/justaccount?secret=JBSWY3DPEHPK3PXP&issuer=ServiceName';
    const result = parseOTPAuthURI(uri);
    expect(result.issuer).toBe('ServiceName');
    expect(result.account).toBe('justaccount');
  });
});
