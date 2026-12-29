// Ligação com a sala da página e envelope das cartas: só a dona ou o dono da mão consegue abrir.
const enc = new TextEncoder(), dec = new TextDecoder();
const b64 = u => btoa(String.fromCharCode(...new Uint8Array(u))), un = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
let pair, room; const keys = new Map();
export let pub = '';
export async function connect() {
  if (room) return room;
  const r = await window.claude?.use?.('room');
  if (!r || !globalThis.crypto?.subtle) return null;
  pair = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveKey']);
  pub = b64(await crypto.subtle.exportKey('raw', pair.publicKey));
  return room = r;
}
async function key(p) {
  if (!keys.has(p)) keys.set(p, crypto.subtle.importKey('raw', un(p), { name: 'ECDH', namedCurve: 'P-256' }, false, []).then(k => crypto.subtle.deriveKey({ name: 'ECDH', public: k }, pair.privateKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])));
  return keys.get(p);
}
export async function seal(p, v) {
  try { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(p), enc.encode(JSON.stringify(v)))); const o = new Uint8Array(12 + c.length); o.set(iv); o.set(c, 12); return b64(o); } catch { return 0; }
}
export async function open(p, s) {
  try { const u = un(s); return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, await key(p), u.slice(12)))); } catch { return null; }
}
// Identidade desta aba: sobrevive a recarregar a página, para retomar o lugar
await self.PAPO?.pronto; // a aba pode ter retomado a identidade de outra que fechou
export const cid = (() => { try { return sessionStorage.papo ??= Math.random().toString(36).slice(2, 12); } catch { return Math.random().toString(36).slice(2, 12); } })();
