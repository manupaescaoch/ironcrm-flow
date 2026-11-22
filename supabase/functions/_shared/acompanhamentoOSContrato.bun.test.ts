import { test, expect } from 'bun:test';
import { acessoCRM, pedidoOS, respostaOS, httpOS, LEITOR_OS, ISSUER_OS, SCOPE_OS, COBERTURA_OS } from './acompanhamentoOSContrato.ts';
import { cadastroAutomatico } from './acompanhamentoOAuth.ts';
const unit = '11111111-1111-4111-8111-111111111111';
const base = {versao:'1.0',unit_id:unit,gerado_em:'2026-11-22T12:38:00Z'};
test('scope oficial somente openid, código e callback exato',()=>{
  const p=cadastroAutomatico({habilitado:true,cliente:'synthetic',issuer:ISSUER_OS,authorize:`${ISSUER_OS}/oauth/authorize`,token:`${ISSUER_OS}/oauth/token`,registration:`${ISSUER_OS}/oauth/clients/register`,revocation:null,scopes:[SCOPE_OS],scopesHomologados:true});
  expect(p.scope).toBe('openid'); expect(p.redirect_uris).toEqual(['https://ironclub-app.com/oauth/evo-os/callback']); expect(p.grant_types).toEqual(['authorization_code']);
});
test('referência estável é enviada sem e-mail ou identidade do navegador',()=>{
  expect(pedidoOS('aniversariantes',unit,'crm_ref_synthetic',null,100)).toEqual({aba:'aniversariantes',unit_id:unit,crm_user_ref:'crm_ref_synthetic',limite:100});
});
test('E0 e cursor inválido não entram no leitor',()=>{
  expect(()=>pedidoOS('E0',unit,'crm_ref_synthetic',null)).toThrow();
  expect(()=>pedidoOS('aniversariantes',unit,'crm_ref_synthetic','-1')).toThrow();
});
test('somente aniversariantes e frequência têm cobertura executável',()=>{
  expect(COBERTURA_OS).toEqual(['aniversariantes','frequencia']);
  expect(respostaOS({...base,aba:'central',status:'ok',token:'synthetic'},'central',unit,null)).toEqual({estado:'indisponivel',motivo:'sem_cobertura'});
});
test('permissões CRM cruzam papel, página, unidade e termo',()=>{
  expect(acessoCRM(['user'],['/crm'],true,true,[],unit)).toBe(true);
  expect(acessoCRM(['user'],['/dashboard'],true,true,[],unit)).toBe(false);
  expect(acessoCRM(['gerente'],null,true,false,[],unit)).toBe(false);
  expect(acessoCRM(['admin'],null,true,false,[unit],unit)).toBe(false);
  expect(acessoCRM([],null,true,true,[],unit)).toBe(false);
});
test('aniversariantes rejeitam outra unidade',()=>{
  expect(()=>respostaOS({...base,aba:'aniversariantes',fonte:'E2',status:'ok',total:1,proximo_cursor:null,itens:[{student_uid:'other:1',ativo:true}]},'aniversariantes',unit,null)).toThrow();
});
test('aniversariantes só devolvem whitelist e telefone válido',()=>{
  const r=respostaOS({...base,aba:'aniversariantes',fonte:'E2',status:'ok',total:1,proximo_cursor:null,itens:[{student_uid:`${unit}:1`,ativo:true,nome:'SINTÉTICO',telefone:'invalid',endereco:'private',token:'synthetic'}]},'aniversariantes',unit,null);
  expect(JSON.stringify(r)).not.toContain('private');expect(JSON.stringify(r)).not.toContain('synthetic');
  expect('itens' in r && r.itens?.[0].telefone).toBe(null);
});
test('frequência preserva supressão e não inventa retenção',()=>{
  const r=respostaOS({...base,aba:'frequencia',fonte:'E3',status:'ok',agregados:{faixas:[{faixa:'Até 1 km',ativos:20,ausentes:null}],lista:[{endereco:'private'}]}},'frequencia',unit,null);
  expect('faixas' in r && r.faixas?.[0].ausentes).toBe(null);expect('indicadores' in r && r.indicadores?.alertasRetencao).toBe(null);
  expect('parcial' in r && r.parcial).toBe(true);expect(JSON.stringify(r)).not.toContain('private');
});
test('transporte proíbe destino genérico',async()=>{
  await expect(httpOS('https://other.test',{},async()=>new Response('{}'))).rejects.toThrow('destino_invalido');
});
test('401 não vaza corpo remoto nem repete chamada',async()=>{
  let calls=0;
  const r=await httpOS(LEITOR_OS,{method:'POST'},async(_u,i)=>{calls++;expect(i?.redirect).toBe('error');return new Response('sensitive',{status:401});});
  expect(r).toEqual({status:401,body:null});expect(calls).toBe(1);
});