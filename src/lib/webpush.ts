import "server-only";
import { createCipheriv, createECDH, createPrivateKey, hkdfSync, randomBytes, sign } from "node:crypto";

/**
 * Envoi de notifications Web Push (RFC 8030 / 8291 / 8292), sans dépendance externe.
 * Clés VAPID : VAPID_PUBLIC_KEY (65 octets, base64url) et VAPID_PRIVATE_KEY (32 octets, base64url).
 */

export type PushTarget = { endpoint: string; p256dh: string; auth: string };
export type PushMessage = { title: string; body: string; url?: string; tag?: string };
export type PushResult = { endpoint: string; ok: boolean; gone: boolean; status: number };

const b64u = (buf: Buffer) => buf.toString("base64url");
const fromB64u = (s: string) => Buffer.from(s, "base64url");

export function vapidPublicKey(): string | null {
  const k = process.env.VAPID_PUBLIC_KEY?.trim();
  return k && fromB64u(k).length === 65 ? k : null;
}

export function isPushConfigured(): boolean {
  const priv = process.env.VAPID_PRIVATE_KEY?.trim();
  return Boolean(vapidPublicKey() && priv && fromB64u(priv).length === 32);
}

/** Jeton VAPID signé (ES256) pour le service de push du navigateur */
function vapidAuthorization(endpoint: string): string {
  const pub = fromB64u(vapidPublicKey()!);
  const key = createPrivateKey({
    key: {
      kty: "EC",
      crv: "P-256",
      d: process.env.VAPID_PRIVATE_KEY!.trim(),
      x: b64u(pub.subarray(1, 33)),
      y: b64u(pub.subarray(33, 65)),
    },
    format: "jwk",
  });
  const header = b64u(Buffer.from(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const claims = b64u(
    Buffer.from(
      JSON.stringify({
        aud: new URL(endpoint).origin,
        exp: Math.floor(Date.now() / 1000) + 12 * 3600,
        sub: process.env.VAPID_SUBJECT?.trim() || "mailto:admin@lachor.bj",
      }),
    ),
  );
  const signature = sign("sha256", Buffer.from(`${header}.${claims}`), { key, dsaEncoding: "ieee-p1363" });
  return `vapid t=${header}.${claims}.${b64u(signature)}, k=${vapidPublicKey()}`;
}

/** Chiffrement du message (aes128gcm, RFC 8291) pour l'appareil destinataire */
export function encryptPayload(target: PushTarget, plaintext: Buffer): Buffer {
  const uaPublic = fromB64u(target.p256dh);
  const authSecret = fromB64u(target.auth);
  if (uaPublic.length !== 65 || authSecret.length < 16) throw new Error("Abonnement invalide");

  const ecdh = createECDH("prime256v1");
  const asPublic = ecdh.generateKeys();
  const shared = ecdh.computeSecret(uaPublic);

  const keyInfo = Buffer.concat([Buffer.from("WebPush: info\0"), uaPublic, asPublic]);
  const ikm = Buffer.from(hkdfSync("sha256", shared, authSecret, keyInfo, 32));
  const salt = randomBytes(16);
  const cek = Buffer.from(hkdfSync("sha256", ikm, salt, Buffer.from("Content-Encoding: aes128gcm\0"), 16));
  const nonce = Buffer.from(hkdfSync("sha256", ikm, salt, Buffer.from("Content-Encoding: nonce\0"), 12));

  const cipher = createCipheriv("aes-128-gcm", cek, nonce);
  const body = Buffer.concat([cipher.update(Buffer.concat([plaintext, Buffer.from([2])])), cipher.final(), cipher.getAuthTag()]);

  const rs = Buffer.alloc(4);
  rs.writeUInt32BE(4096);
  return Buffer.concat([salt, rs, Buffer.from([asPublic.length]), asPublic, body]);
}

export async function sendPush(target: PushTarget, message: PushMessage, timeoutMs = 5000): Promise<PushResult> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(target.endpoint, {
      method: "POST",
      headers: {
        Authorization: vapidAuthorization(target.endpoint),
        "Content-Encoding": "aes128gcm",
        "Content-Type": "application/octet-stream",
        TTL: String(24 * 3600),
        Urgency: "high",
        ...(message.tag ? { Topic: message.tag.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 32) } : {}),
      },
      body: new Uint8Array(encryptPayload(target, Buffer.from(JSON.stringify(message)))),
      signal: ctrl.signal,
    });
    return { endpoint: target.endpoint, ok: res.ok, gone: res.status === 404 || res.status === 410, status: res.status };
  } catch {
    return { endpoint: target.endpoint, ok: false, gone: false, status: 0 };
  } finally {
    clearTimeout(timer);
  }
}
