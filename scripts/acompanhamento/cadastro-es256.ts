/** Local-only procedure: the private JWK goes to the supplied secure sink, never the return value. */
export async function prepararCadastroES256(copiarPrivada: (valor: string) => Promise<void>) {
  const par = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const publica = await crypto.subtle.exportKey('jwk', par.publicKey);
  const canonica = JSON.stringify({ crv: publica.crv, kty: publica.kty, x: publica.x, y: publica.y });
  const thumbprint_sha256 = Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonica))).toString('base64url');
  const kid = `crm-acomp-${thumbprint_sha256.slice(0, 22)}`;
  const privada = await crypto.subtle.exportKey('jwk', par.privateKey);
  await copiarPrivada(JSON.stringify({ ...privada, alg: 'ES256', kid }));
  return { public_jwk: { kty: publica.kty, crv: publica.crv, x: publica.x, y: publica.y, alg: 'ES256', use: 'sig', kid }, kid, thumbprint_sha256 };
}