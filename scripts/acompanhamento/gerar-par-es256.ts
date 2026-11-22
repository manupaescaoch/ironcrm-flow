// NÃO EXECUTAR sem aprovação. Gera par ES256 P-256 exclusivo da API direta CRM→OS.
// Uso aprovado: `bun scripts/acompanhamento/gerar-par-es256.ts > /tmp/par.json` em máquina confiável;
// colar `private_jwk` SOMENTE no formulário seguro EVO_OS_CRM_ES256_PRIVATE_JWK e apagar o arquivo.
// Enviar ao OS apenas `public_jwk`, `kid` e `thumbprint_sha256`.
const b64 = (b: ArrayBuffer) => Buffer.from(b).toString('base64url');
const par = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']) as CryptoKeyPair;
const priv = await crypto.subtle.exportKey('jwk', par.privateKey) as JsonWebKey;
const pub = await crypto.subtle.exportKey('jwk', par.publicKey) as JsonWebKey;
// RFC 7638 thumbprint: membros obrigatórios em ordem lexicográfica.
const thumb = b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify({ crv: pub.crv, kty: pub.kty, x: pub.x, y: pub.y }))));
const kid = `crm-acomp-${thumb.slice(0, 22)}`; // [A-Za-z0-9_-]{8,64}
const publico = { kty: pub.kty, crv: pub.crv, x: pub.x, y: pub.y, alg: 'ES256', use: 'sig', kid };
console.log(JSON.stringify({ kid, thumbprint_sha256: thumb, public_jwk: publico, private_jwk: { ...priv, alg: 'ES256', kid } }, null, 2));
