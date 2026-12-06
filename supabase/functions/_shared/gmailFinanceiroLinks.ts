// Recuperação de documentos por link, restrita a HTTPS e domínios explicitamente autorizados.
import { MIMES_ACEITOS, TAMANHO_MAX } from './gmailFinanceiroRegras.ts';

export type ResultadoUrl = { ok: true; url: string } | { ok: false; motivo: string };

export function ipPrivado(ip: string): boolean {
  const v = ip.toLowerCase().split('%')[0];
  if (v.includes(':')) {
    return v === '::' || v === '::1' || v.startsWith('fc') || v.startsWith('fd') || v.startsWith('fe8') ||
      v.startsWith('fe9') || v.startsWith('fea') || v.startsWith('feb') || v.startsWith('::ffff:127.') ||
      v.startsWith('::ffff:10.') || v.startsWith('::ffff:192.168.') || /^::ffff:172\.(1[6-9]|2\d|3[01])\./.test(v);
  }
  const p = v.split('.').map(Number);
  if (p.length !== 4 || p.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true;
  return p[0] === 0 || p[0] === 10 || p[0] === 127 || (p[0] === 169 && p[1] === 254) ||
    (p[0] === 172 && p[1] >= 16 && p[1] <= 31) || (p[0] === 192 && p[1] === 168) ||
    (p[0] === 100 && p[1] >= 64 && p[1] <= 127) || (p[0] === 192 && p[1] === 0) ||
    (p[0] === 198 && (p[1] === 18 || p[1] === 19)) || p[0] >= 224;
}

export function validarUrlDocumento(valor: string, dominios: string[]): ResultadoUrl {
  try {
    const url = new URL(valor);
    if (url.protocol !== 'https:') return { ok: false, motivo: 'Somente links HTTPS são aceitos' };
    if (url.username || url.password) return { ok: false, motivo: 'Link com credenciais não é aceito' };
    if (url.href.length > 2048) return { ok: false, motivo: 'Link extenso demais' };
    const host = url.hostname.toLowerCase().replace(/\.$/, '');
    const hostSemColchetes = host.replace(/^\[|\]$/g, '');
    const hostEhIp = /^[\d.]+$/.test(hostSemColchetes) || hostSemColchetes.includes(':');
    if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || (hostEhIp && ipPrivado(hostSemColchetes))) {
      return { ok: false, motivo: 'Destino local ou privado bloqueado' };
    }
    const permitido = dominios.some((d) => {
      const base = d.toLowerCase().replace(/^\.+|\.+$/g, '');
      return base.length > 2 && (host === base || host.endsWith(`.${base}`));
    });
    if (!permitido) return { ok: false, motivo: 'Domínio não autorizado para leitura automática' };
    return { ok: true, url: url.href };
  } catch {
    return { ok: false, motivo: 'Link inválido' };
  }
}

function decodificar(data: string): string {
  try {
    const b64 = data.replace(/-/g, '+').replace(/_/g, '/');
    return new TextDecoder().decode(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)));
  } catch { return ''; }
}

export function extrairTextoPayload(payload: any): string {
  const partes: string[] = [];
  const walk = (p: any) => {
    if (!p) return;
    if (p.body?.data) partes.push(decodificar(String(p.body.data)));
    (p.parts ?? []).forEach(walk);
  };
  walk(payload);
  return partes.join('\n').slice(0, 500000);
}

export function extrairLinks(payload: any): string[] {
  const texto = extrairTextoPayload(payload);
  const encontrados = [...texto.matchAll(/https:\/\/[^\s<>"']+/gi)].map((m) => m[0].replace(/&amp;/gi, '&').replace(/&#38;/g, '&').replace(/[&]$/, '').replace(/[),.;\]]+$/, ''));
  return [...new Set(encontrados)].slice(0, 30);
}

function mimeEfetivo(contentType: string, url: string): string | null {
  const mime = contentType.split(';')[0].trim().toLowerCase();
  if (MIMES_ACEITOS.includes(mime)) return mime === 'text/xml' ? 'application/xml' : mime;
  const path = new URL(url).pathname.toLowerCase();
  if ((mime === 'application/octet-stream' || mime === 'binary/octet-stream' || !mime) && path.endsWith('.pdf')) return 'application/pdf';
  if ((mime === 'application/octet-stream' || mime === 'binary/octet-stream' || !mime) && path.endsWith('.xml')) return 'application/xml';
  return null;
}

function integridade(bytes: Uint8Array, mime: string): boolean {
  const ascii = (n: number) => new TextDecoder().decode(bytes.slice(0, n));
  if (mime === 'application/pdf') return ascii(5) === '%PDF-';
  if (mime === 'application/xml') return /^\s*<[^>]+>/.test(ascii(512));
  if (mime === 'image/png') return bytes.length > 8 && bytes[0] === 0x89 && ascii(4).slice(1) === 'PNG';
  if (mime === 'image/jpeg') return bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  return false;
}

async function destinoPublico(hostname: string): Promise<boolean> {
  const host = hostname.replace(/^\[|\]$/g, '');
  if ((/^[\d.]+$/.test(host) || host.includes(':')) && ipPrivado(host)) return false;
  try {
    const resolver = (Deno as any).resolveDns;
    if (typeof resolver !== 'function') return false;
    const [a, aaaa] = await Promise.all([
      resolver.call(Deno, hostname, 'A').catch(() => []),
      resolver.call(Deno, hostname, 'AAAA').catch(() => []),
    ]);
    const ips = [...a, ...aaaa];
    return ips.length > 0 && ips.every((ip: string) => !ipPrivado(ip));
  } catch { return false; }
}

async function corpoLimitado(resp: Response): Promise<Uint8Array> {
  const declarado = Number(resp.headers.get('content-length') ?? 0);
  if (declarado > TAMANHO_MAX) throw new Error('Arquivo por link maior que 10 MB');
  if (!resp.body) throw new Error('Documento por link sem conteúdo');
  const reader = resp.body.getReader();
  const partes: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > TAMANHO_MAX) { await reader.cancel(); throw new Error('Arquivo por link maior que 10 MB'); }
    partes.push(value);
  }
  const out = new Uint8Array(total);
  let pos = 0;
  for (const p of partes) { out.set(p, pos); pos += p.byteLength; }
  if (!out.length) throw new Error('Documento por link vazio');
  return out;
}

export type ResultadoLink =
  | { ok: true; bytes: Uint8Array; mime: string; urlFinal: string }
  | { ok: false; manual: boolean; motivo: string };

/** Não segue redirecionamento automaticamente: cada destino é validado e resolvido novamente. */
export async function baixarDocumentoPorLink(urlInicial: string, dominios: string[], dependencias: {
  transporte?: typeof fetch; destinoPublico?: (hostname: string) => Promise<boolean>;
} = {}): Promise<ResultadoLink> {
  let atual = urlInicial;
  try {
    for (let saltos = 0; saltos < 5; saltos++) {
      const valida = validarUrlDocumento(atual, dominios);
      if (!valida.ok) return { ok: false, manual: true, motivo: valida.motivo };
      const host = new URL(atual).hostname;
      if (!await (dependencias.destinoPublico ?? destinoPublico)(host)) return { ok: false, manual: true, motivo: 'Não foi possível confirmar um destino público seguro' };
      const resp = await (dependencias.transporte ?? fetch)(atual, { redirect: 'manual', signal: AbortSignal.timeout(20000), headers: { Accept: 'application/pdf, application/xml, text/xml, image/jpeg, image/png' } });
      if ([301, 302, 303, 307, 308].includes(resp.status)) {
        const destino = resp.headers.get('location');
        if (!destino) return { ok: false, manual: true, motivo: 'Redirecionamento sem destino' };
        atual = new URL(destino, atual).href;
        continue;
      }
      if ([401, 403, 429].includes(resp.status)) return { ok: false, manual: true, motivo: `Link exige autenticação ou está indisponível (${resp.status})` };
      if (!resp.ok) return { ok: false, manual: true, motivo: `Falha ao abrir documento por link (${resp.status})` };
      const mime = mimeEfetivo(resp.headers.get('content-type') ?? '', atual);
      if (!mime) return { ok: false, manual: true, motivo: 'Conteúdo do link não é um documento aceito; possível CAPTCHA ou página de acesso' };
      const bytes = await corpoLimitado(resp);
      if (!integridade(bytes, mime)) return { ok: false, manual: true, motivo: 'Conteúdo divergente do formato informado' };
      return { ok: true, bytes, mime, urlFinal: atual };
    }
    return { ok: false, manual: true, motivo: 'Excesso de redirecionamentos' };
  } catch (e) {
    return { ok: false, manual: true, motivo: `Falha segura ao recuperar link: ${String((e as Error).message).slice(0, 180)}` };
  }
}
