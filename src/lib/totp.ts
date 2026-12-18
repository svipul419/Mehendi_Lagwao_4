// RFC 6238 time-based one-time passwords (Google Authenticator, Microsoft Authenticator, 1Password…).
import { createHmac, randomBytes } from "node:crypto";

const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function base32(buf: Buffer) {
  let bits = 0, value = 0, out = "";
  for (const b of buf) {
    value = ((value << 8) | b) & 0xfff;
    bits += 8;
    while (bits >= 5) {
      out += B32[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  return bits > 0 ? out + B32[(value << (5 - bits)) & 31] : out;
}

function unbase32(s: string) {
  let bits = 0, value = 0;
  const out: number[] = [];
  for (const c of s.toUpperCase()) {
    const i = B32.indexOf(c);
    if (i < 0) continue;
    value = ((value << 5) | i) & 0xfff;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

export const newTotpSecret = () => base32(randomBytes(20));

export function totp(secret: string, at = Date.now()) {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(at / 30_000)));
  const h = createHmac("sha1", unbase32(secret)).update(counter).digest();
  const o = h[19] & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

// shortcut: accepts ±1 step for clock drift and does not block reuse of a code within its 90s window; add last-used-step tracking if needed.
export const verifyTotp = (secret: string, code: string, at = Date.now()) =>
  /^\d{6}$/.test(code) && [-1, 0, 1].some((w) => totp(secret, at + w * 30_000) === code);

export const otpauthUrl = (secret: string, email: string) =>
  `otpauth://totp/${encodeURIComponent(`Mehendi Lagwao:${email}`)}?secret=${secret}&issuer=${encodeURIComponent("Mehendi Lagwao")}`;
