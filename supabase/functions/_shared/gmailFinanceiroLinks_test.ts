import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { extrairLinks, ipPrivado, validarUrlDocumento } from './gmailFinanceiroLinks.ts';

const dominios = ['w12.com.br', 'abcevo.com.br'];

Deno.test('link HTTPS de fornecedor autorizado é aceito', () => {
  assertEquals(validarUrlDocumento('https://docs.w12.com.br/boleto/599093375', dominios), { ok: true, url: 'https://docs.w12.com.br/boleto/599093375' });
});
Deno.test('domínio parecido não se passa por fornecedor autorizado', () => {
  assertEquals(validarUrlDocumento('https://w12.com.br.evil.example/boleto', dominios).ok, false);
});
Deno.test('HTTP, credenciais e destino local são bloqueados', () => {
  assertEquals(validarUrlDocumento('http://w12.com.br/boleto', dominios).ok, false);
  assertEquals(validarUrlDocumento('https://user:senha@w12.com.br/boleto', dominios).ok, false);
  assertEquals(validarUrlDocumento('https://localhost/boleto', ['localhost']).ok, false);
});
Deno.test('IPs privados, de loopback e de serviços internos são reconhecidos', () => {
  for (const ip of ['127.0.0.1', '10.0.0.2', '172.16.0.2', '192.168.1.2', '169.254.169.254', '100.64.0.1', '::1', 'fd00::1']) assertEquals(ipPrivado(ip), true);
  assertEquals(ipPrivado('8.8.8.8'), false);
});
Deno.test('links no corpo do Gmail são decodificados sem repetição', () => {
  const html = '<a href="https://w12.com.br/boleto/1">Boleto</a><p>https://w12.com.br/boleto/1</p>';
  const data = btoa(html).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  assertEquals(extrairLinks({ mimeType: 'text/html', body: { data } }), ['https://w12.com.br/boleto/1']);
});
Deno.test('link HTML preserva os parâmetros sem amp duplicado', () => {
  const html = '<a href="https://w12.com.br/boleto/1?a=1&amp;b=2">Boleto</a>';
  assertEquals(extrairLinks({ body: { data: btoa(html) } }), ['https://w12.com.br/boleto/1?a=1&b=2']);
});
