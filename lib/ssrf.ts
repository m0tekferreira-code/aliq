import { lookup } from 'dns/promises';
import net from 'net';

/**
 * Checks whether an IP address belongs to a private / loopback / link-local /
 * reserved range that an outbound webhook must never reach (SSRF protection).
 */
function isPrivateIp(ip: string): boolean {
  const type = net.isIP(ip);

  if (type === 4) {
    const p = ip.split('.').map(Number);
    if (p[0] === 10) return true;                          // 10.0.0.0/8
    if (p[0] === 127) return true;                         // 127.0.0.0/8 loopback
    if (p[0] === 0) return true;                           // 0.0.0.0/8
    if (p[0] === 172 && p[1] >= 16 && p[1] <= 31) return true; // 172.16.0.0/12
    if (p[0] === 192 && p[1] === 168) return true;         // 192.168.0.0/16
    if (p[0] === 169 && p[1] === 254) return true;         // 169.254.0.0/16 link-local (cloud metadata!)
    if (p[0] === 100 && p[1] >= 64 && p[1] <= 127) return true; // 100.64.0.0/10 CGNAT
    if (p[0] >= 224) return true;                          // multicast / reserved
    return false;
  }

  if (type === 6) {
    const v = ip.toLowerCase();
    if (v === '::1' || v === '::') return true;            // loopback / unspecified
    if (v.startsWith('fc') || v.startsWith('fd')) return true; // fc00::/7 unique-local
    if (v.startsWith('fe80')) return true;                 // link-local
    // IPv4-mapped (::ffff:a.b.c.d)
    const m = v.match(/::ffff:(\d+\.\d+\.\d+\.\d+)/);
    if (m) return isPrivateIp(m[1]);
    return false;
  }

  return false;
}

/**
 * Validates an outbound webhook URL. Throws if the protocol is not http(s),
 * or if the hostname resolves to any private/internal address.
 * Mitigates SSRF (e.g. webhook pointed at 127.0.0.1:6379 or 169.254.169.254).
 */
export async function assertPublicUrl(raw: string): Promise<void> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error('URL inválida');
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error('Protocolo não permitido (use http ou https)');
  }

  const host = url.hostname;

  // literal IP in the URL
  if (net.isIP(host)) {
    if (isPrivateIp(host)) throw new Error('URL aponta para endereço interno — bloqueado por segurança');
    return;
  }

  // block obvious internal hostnames
  const lower = host.toLowerCase();
  if (lower === 'localhost' || lower.endsWith('.localhost') || lower.endsWith('.internal') || lower.endsWith('.local')) {
    throw new Error('URL aponta para host interno — bloqueado por segurança');
  }

  // resolve DNS and verify every returned address is public
  let addrs;
  try {
    addrs = await lookup(host, { all: true });
  } catch {
    throw new Error('Não foi possível resolver o host da URL');
  }
  if (addrs.length === 0) throw new Error('Host não resolvido');
  for (const { address } of addrs) {
    if (isPrivateIp(address)) throw new Error('URL resolve para endereço interno — bloqueado por segurança');
  }
}
