import { createClient } from 'npm:@supabase/supabase-js@2.119.2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2.119.2/cors';
import { z } from 'npm:zod@3.25.76';
import { createRemoteJWKSet, jwtVerify } from 'npm:jose@5';
import { decifrar, iniciar, receber, type Deps, type Tokens } from '../_shared/acompanhamentoOAuth.ts';
import { ABAS_DIRETAS, assinarDeclaracao, criarLimitador, erroDireto, importarChavePrivada, pedidoDireto, respostaDiretaV2, emissorCRM, escopoDireto, sha256Hex, statusLeituraDireta } from '../_shared/acompanhamentoDireto.ts';
import { ISSUER_OS, LEITOR_OS, ABAS_OS, COBERTURA_OS, acessoCRM, pedidoOS, respostaOS, httpOS } from '../_shared/acompanhamentoOSContrato.ts';
import { apiKeyHabilitada, escopoApiKey, pedidoApiKey, usuarioAtivoCRM } from '../_shared/acompanhamentoApiKey.ts';

const Body = z.discriminatedUnion('acao', [
  z.object({ acao:z.literal('status'), unidade_id:z.string().uuid() }).strict(),
  z.object({ acao:z.literal('iniciar'), unidade_id:z.string().uuid() }).strict(),
  z.object({ acao:z.literal('retorno'), state:z.string().max(128), code:z.string().min(1).max(4096).optional(), error:z.literal('access_denied').optional() }).strict(),
  z.object({ acao:z.literal('revogar'), unidade_id:z.string().uuid() }).strict(),
  z.object({ acao:z.literal('ler_direto'), unidade_id:z.string().uuid(), aba:z.enum(ABAS_DIRETAS), cursor:z.string().max(10).nullable().default(null), limite:z.number().int().min(1).max(200).default(100), dias:z.number().int().optional(), inicio:z.string().optional(), fim:z.string().optional() }).strict(),
  z.object({ acao:z.literal('ler'), unidade_id:z.string().uuid(), aba:z.enum(ABAS_OS), cursor:z.string().max(10).nullable().default(null), limite:z.number().int().min(1).max(200).default(100) }).strict(),
]);
const jwks = createRemoteJWKSet(new URL(`${ISSUER_OS}/.well-known/jwks.json`), { timeoutDuration: 10000 });
const limitar = criarLimitador();
const vars = (name:string) => Deno.env.get(name) ?? '';

Deno.serve(async req => {
  const headers = { ...corsHeaders, 'Cache-Control':'no-store', 'Referrer-Policy':'no-referrer' };
  const json = (body:unknown,status=200) => new Response(JSON.stringify(body),{status,headers:{...headers,'Content-Type':'application/json'}});
  if (req.method==='OPTIONS') return new Response('ok',{headers});
  if (req.method!=='POST') return json({estado:'erro'},405);
  let etapa='autenticacao';
  try {
    const auth = req.headers.get('Authorization') ?? '';
    if (!auth.startsWith('Bearer ')) return json({estado:'sem_acesso'},401);
    const db = createClient(vars('SUPABASE_URL'),vars('SUPABASE_ANON_KEY'),{global:{headers:{Authorization:auth}},auth:{persistSession:false,autoRefreshToken:false}});
    const admin = createClient(vars('SUPABASE_URL'),vars('SUPABASE_SERVICE_ROLE_KEY'),{auth:{persistSession:false,autoRefreshToken:false}});
    const {data:user,error:ue} = await db.auth.getUser();
    const {data:claims,error:ce} = await db.auth.getClaims(auth.slice(7));
    const sessionId = claims?.claims?.session_id;
    if (ue || ce || !user.user || typeof sessionId!=='string') return json({estado:'sem_acesso'},401);
    const userId = user.user.id;
    // getUser + current persisted session: a still-valid JWT from a revoked session is not enough.
    const sessaoCRM = async (unidade?:string) => {
      const [s,roles,pages,blocked,conta] = await Promise.all([
        admin.rpc('acompanhamento_oauth_sessao',{p_usuario:userId,p_sessao:sessionId}),
        db.from('user_roles').select('role').eq('user_id',userId),
        db.from('user_paginas_permitidas').select('paginas').eq('user_id',userId).maybeSingle(),
        db.rpc('termo_unidades_bloqueadas'),
        admin.auth.admin.getUserById(userId),
      ]);
      if (s.error||!s.data||roles.error||pages.error||blocked.error||conta.error||!usuarioAtivoCRM(conta.data.user,userId)) throw new Error('sessao_invalida');
      const links = await db.from('user_unidades').select('unidade_id').eq('user_id',userId);
      const units = await db.from('unidades').select('id').eq('ativo',true);
      if (links.error||units.error) throw new Error('sessao_invalida');
      const autorizadas = (units.data??[]).filter(u=>acessoCRM((roles.data??[]).map(r=>r.role),pages.data?.paginas??null,true,
        (links.data??[]).some(l=>l.unidade_id===u.id),blocked.data??[],u.id)).map(u=>u.id);
      if (unidade && !autorizadas.includes(unidade)) throw new Error('sessao_invalida');
      return {usuario:userId,sessao:sessionId,unidades:autorizadas,permitido:autorizadas.length>0};
    };
    // Bound request body before parsing; callback codes never enter logs/storage in plaintext.
    const reader=req.body?.getReader(); if (!reader) return json({estado:'erro'},400);
    let count=0,text=''; const decoder=new TextDecoder();
    while(true){ const part=await reader.read(); if(part.done) break; count+=part.value.length; if(count>8192){await reader.cancel();return json({estado:'erro'},400);} text+=decoder.decode(part.value,{stream:true}); }
    const parsed=Body.safeParse(JSON.parse(text+decoder.decode())); if(!parsed.success)return json({estado:'erro'},400);
    const b=parsed.data;
    etapa='sessao_crm';
    const sessaoAtual = await sessaoCRM('unidade_id' in b ? b.unidade_id : undefined);
    if(b.acao==='ler_direto'){
      const jsonLeitura = (body:unknown,status=200) => json(body,statusLeituraDireta(body,status));
      const modo=vars('EVO_OS_CRM_AUTH_MODO')||'api_key';
      if(modo==='api_key'){
        // Independent default-off control: the earlier ES256 activation grants nothing here.
        const chave=vars('EVO_OS_API_KEY');
        if(!apiKeyHabilitada(vars('EVO_OS_DIRETO_HABILITADO'),vars('EVO_OS_API_KEY_HABILITADO'),chave))return jsonLeitura({estado:'indisponivel',motivo:'integracao_desligada'},409);
        if(!limitar(userId))return json({estado:'limite',tentarEmSegundos:60},429);
        try{escopoApiKey(sessaoAtual.unidades,b.unidade_id);}catch{return jsonLeitura({estado:'indisponivel',motivo:'sem_cobertura'},409);}
        etapa='pedido_api_key';
        let preparado;
        try{preparado=await pedidoApiKey(chave,userId,sessionId,sessaoAtual.unidades,b.unidade_id,b.aba,b.cursor,b.limite,b.dias,b.inicio,b.fim);}catch{return json({estado:'erro'},400);}
        etapa='envio_os';
        const r=await httpOS(LEITOR_OS,preparado.init);
        console.log('[acompanhamento-oauth] resposta_os',{status:r.status});
        if(r.status!==200){const e=erroDireto(r.status,null);return jsonLeitura(e.corpo,e.http);}
        etapa='resposta_os';
        const result=respostaDiretaV2(r.body,b.aba,preparado.escopo.unidadeOS,b.cursor,(preparado.pedido as {dias?:number}).dias);
        etapa='sessao_crm_final';
        const final=escopoApiKey((await sessaoCRM(b.unidade_id)).unidades,b.unidade_id);
        if(preparado.escopo.unidadesOS.some(id=>!final.unidadesOS.includes(id))||!apiKeyHabilitada(vars('EVO_OS_DIRETO_HABILITADO'),vars('EVO_OS_API_KEY_HABILITADO'),vars('EVO_OS_API_KEY')))return json({estado:'sem_acesso'},403);
        return json({...result,unidadeId:b.unidade_id});
      }
      if(modo!=='es256')return jsonLeitura({estado:'indisponivel',motivo:'integracao_desligada'},409);
      // Direct v2: off unless explicitly enabled AND a private key is stored; no OAuth/callback involved.
      if(vars('EVO_OS_DIRETO_HABILITADO')!=='true'||!vars('EVO_OS_CRM_ES256_PRIVATE_JWK')||!vars('EVO_OS_CRM_ES256_KID')||!vars('EVO_OS_CRM_ISSUER')||!vars('EVO_OS_CRM_AUDIENCE'))return jsonLeitura({estado:'indisponivel',motivo:'integracao_desligada'},409);
      if(!limitar(userId))return json({estado:'limite',tentarEmSegundos:60},429);
      // OS collective v2: no per-user OAuth links/grants. Scope comes only from current CRM permissions.
      let escopo;try{escopo=escopoDireto(sessaoAtual.unidades,b.unidade_id);}catch{return jsonLeitura({estado:'indisponivel',motivo:'sem_cobertura'},409);}
      const crmUserRef=await sha256Hex(`evo-crm:usuario:${userId}`);
      let pedido;try{pedido=pedidoDireto(b.aba,escopo.unidadeOS,crmUserRef,b.cursor,b.limite,b.dias,b.inicio,b.fim);}catch{return json({estado:'erro'},400);}
      const corpo=JSON.stringify(pedido);
      etapa='chave_importacao';
      const chaveOS=await importarChavePrivada(vars('EVO_OS_CRM_ES256_PRIVATE_JWK'));
      etapa='assinatura';
      const {token}=await assinarDeclaracao(chaveOS,{kid:vars('EVO_OS_CRM_ES256_KID'),emissor:emissorCRM(vars('EVO_OS_CRM_ISSUER')),audiencia:vars('EVO_OS_CRM_AUDIENCE'),crmUserRef,sessao:sessionId,unidadeOS:escopo.unidadeOS,unidadesOS:escopo.unidadesOS,aba:b.aba,corpo});
      etapa='envio_os';
      const r=await httpOS(LEITOR_OS,{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:corpo});
      console.log('[acompanhamento-oauth] resposta_os',{status:r.status});
      if(r.status!==200){const e=erroDireto(r.status,null);return jsonLeitura(e.corpo,e.http);}
      etapa='resposta_os';
      const result=respostaDiretaV2(r.body,b.aba,escopo.unidadeOS,b.cursor,(pedido as {dias?:number}).dias);
      etapa='sessao_crm_final';
      const final=escopoDireto((await sessaoCRM(b.unidade_id)).unidades,b.unidade_id);
      if(escopo.unidadesOS.some(id=>!final.unidadesOS.includes(id)))return json({estado:'sem_acesso'},403);
      return json({...result,unidadeId:b.unidade_id});
    }
    const config = await admin.from('acompanhamento_oauth_config').select('*').eq('singleton',true).maybeSingle();
    if(config.error) return json({estado:'indisponivel'},503);
    if(b.acao==='status') return json({estado:config.data?.oauth_habilitado?'configurada':'indisponivel',oauthHabilitado:!!config.data?.oauth_habilitado,leitoresAtivos:!!config.data?.leitura_habilitada,callbackHomologado:!!config.data?.callback_homologado});
    if(b.acao==='revogar') {
      const r=await admin.from('acompanhamento_oauth_concessoes').update({cifra:null,revogada_em:new Date().toISOString()}).eq('usuario',userId).eq('unidade',b.unidade_id);
      if(r.error)throw new Error('persistencia');
      // No discovery revocation endpoint exists; purge locally, provider-wide revocation is OS-admin work.
      return json({estado:'revogada_no_crm',revogacaoOSConfirmada:false,leitoresAtivos:false});
    }
    if(!config.data?.oauth_habilitado || !config.data.callback_homologado || !config.data.client_id) return json({estado:'indisponivel',motivo:'delegacao_pendente',leitoresAtivos:false},409);
    const secret=vars('EVO_OS_ACOMPANHAMENTO_ENCRYPTION_KEY'); if(!secret)throw new Error('criptografia');
    const chave=await crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',new TextEncoder().encode(secret)),'AES-GCM',false,['encrypt','decrypt']);
    const vinculos=async(unidade:string)=>{
      const [p,u]=await Promise.all([
        admin.from('acompanhamento_oauth_usuarios').select('crm_user_ref,usuario_os').eq('usuario_crm',userId).eq('ativo',true).maybeSingle(),
        admin.from('acompanhamento_oauth_unidades').select('unidade_os').eq('unidade_crm',unidade).eq('ativo',true).maybeSingle(),
      ]);
      if(p.error||u.error||!p.data||!u.data)throw new Error('vinculo_pendente');
      return {ref:p.data.crm_user_ref,osUser:p.data.usuario_os,osUnit:u.data.unidade_os};
    };
    const identidadeOS=async(token:string,unidade:string)=>{
      const v=await vinculos(unidade);
      const {payload}=await jwtVerify(token,jwks,{issuer:ISSUER_OS,requiredClaims:['sub','exp','client_id']});
      if(payload.sub!==v.osUser||payload.client_id!==config.data?.client_id||typeof payload.scope!=='string'||!payload.scope.split(' ').includes('openid'))throw new Error('concessao_invalida');
      return v;
    };
    const deps:Deps={
      config:{habilitado:true,cliente:config.data.client_id,issuer:ISSUER_OS,authorize:`${ISSUER_OS}/oauth/authorize`,token:`${ISSUER_OS}/oauth/token`,registration:`${ISSUER_OS}/oauth/clients/register`,revocation:null,scopes:['openid'],scopesHomologados:true},
      chave,agora:Date.now,sessao:()=>sessaoCRM(),
      inserir:async p=>{const r=await admin.from('acompanhamento_oauth_estados').insert({...p,expira:new Date(p.expira).toISOString()});if(r.error)throw new Error('persistencia');},
      consumir:async(h,u,s)=>{const r=await admin.rpc('acompanhamento_oauth_consumir',{p_hash:h,p_usuario:u,p_sessao:s});if(r.error)throw new Error('persistencia');const p=r.data?.[0];return p?{...p,expira:Date.parse(p.expira)}:null;},
      trocar:async(p,destino)=>{const r=await httpOS(destino,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:p});if(r.status!==200)throw new Error('concessao_invalida');return r.body as Tokens;},
      direitos:async(token,_usuario,unidade)=>{const v=await identidadeOS(token,unidade);
        const r=await httpOS(LEITOR_OS,{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify(pedidoOS('aniversariantes',v.osUnit,v.ref,null,1))});
        if(r.status!==200) return null;
        respostaOS(r.body,'aniversariantes',v.osUnit,null);
        return {usuario:v.osUser,unidade:v.osUnit,ativo:true,permitido:true,instinct:false};},
      salvar:async g=>{
        const v=await vinculos(g.unidade);
        const atual=await admin.from('acompanhamento_oauth_config').select('oauth_habilitado,callback_homologado,client_id').eq('singleton',true).maybeSingle();
        if(atual.error||!atual.data?.oauth_habilitado||!atual.data.callback_homologado||atual.data.client_id!==config.data?.client_id||v.osUser!==g.usuarioOS||v.osUnit!==g.unidadeOS)throw new Error('vinculo_pendente');
        const r=await admin.from('acompanhamento_oauth_concessoes').upsert({usuario:g.usuario,unidade:g.unidade,usuario_os:g.usuarioOS,unidade_os:g.unidadeOS,cifra:g.cifra,expira:new Date(g.expira).toISOString(),revogada_em:null},{onConflict:'usuario,unidade'});if(r.error)throw new Error('persistencia');
      },
    };
    if(b.acao==='iniciar'){await vinculos(b.unidade_id);return json(await iniciar(b.unidade_id,deps));}
    if(b.acao==='retorno')return json(await receber({state:b.state,...(b.code?{code:b.code}:{error:b.error})},deps));
    if(!config.data.leitura_habilitada)return json({estado:'indisponivel',motivo:'delegacao_pendente'},409);
    if(!COBERTURA_OS.includes(b.aba))return json({estado:'indisponivel',motivo:'sem_cobertura'});
    const g=await admin.from('acompanhamento_oauth_concessoes').select('*').eq('usuario',userId).eq('unidade',b.unidade_id).maybeSingle();
    if(g.error||!g.data?.cifra||g.data.revogada_em)return json({estado:'sem_acesso',motivo:'autorizacao'},403);
    const apagar=async()=>{const r=await admin.from('acompanhamento_oauth_concessoes').update({cifra:null,revogada_em:new Date().toISOString()}).eq('usuario',userId).eq('unidade',b.unidade_id).eq('cifra',g.data?.cifra);if(r.error)throw new Error('persistencia');};
    if(Date.parse(g.data.expira)<=Date.now()){await apagar();return json({estado:'indisponivel',motivo:'concessao_expirada'},401);}
    const tokens=await decifrar(g.data.cifra,chave,`evo-os:v1:${userId}:${b.unidade_id}`) as Tokens;
    let v;try{v=await identidadeOS(tokens.access_token,b.unidade_id);}catch{await apagar();return json({estado:'sem_acesso',motivo:'autorizacao'},403);}
    if(g.data.usuario_os!==v.osUser||g.data.unidade_os!==v.osUnit){await apagar();return json({estado:'sem_acesso'},403);}
    const r=await httpOS(LEITOR_OS,{method:'POST',headers:{Authorization:`Bearer ${tokens.access_token}`,'Content-Type':'application/json'},body:JSON.stringify(pedidoOS(b.aba,v.osUnit,v.ref,b.cursor,b.limite))});
    if(r.status===401||r.status===403){await apagar();return json({estado:'sem_acesso',motivo:'autorizacao'},r.status);}
    if(r.status!==200)return json({estado:'indisponivel',motivo:'falha_leitura'},503);
    const result=respostaOS(r.body,b.aba,v.osUnit,b.cursor);
    await sessaoCRM(b.unidade_id);
    const atualizado=await vinculos(b.unidade_id);
    if(atualizado.ref!==v.ref||atualizado.osUser!==v.osUser||atualizado.osUnit!==v.osUnit) return json({estado:'sem_acesso'},403);
    const [concessaoFinal,controleFinal]=await Promise.all([
      admin.from('acompanhamento_oauth_concessoes').select('cifra,revogada_em,expira').eq('usuario',userId).eq('unidade',b.unidade_id).maybeSingle(),
      admin.from('acompanhamento_oauth_config').select('oauth_habilitado,leitura_habilitada,client_id').eq('singleton',true).maybeSingle(),
    ]);
    if(concessaoFinal.error||controleFinal.error||!concessaoFinal.data||concessaoFinal.data.cifra!==g.data.cifra||concessaoFinal.data.revogada_em||Date.parse(concessaoFinal.data.expira)<=Date.now()||!controleFinal.data?.oauth_habilitado||!controleFinal.data.leitura_habilitada||controleFinal.data.client_id!==config.data.client_id)return json({estado:'sem_acesso'},403);
    return json(result);
  }catch(e){
    // Stage + error category only: never keys, tokens, bodies or student data.
    const nome=e instanceof Error?e.name:'desconhecido',msg=e instanceof Error?e.message:'';
    console.error('[acompanhamento-oauth] falha',{etapa,tipo:/^[A-Za-z]{1,40}$/.test(nome)?nome:'outro',codigo:/^[a-z_]{3,40}$/.test(msg)?msg:'outro'});
    return json({estado:'indisponivel',motivo:'verificacao_falhou',leitoresAtivos:false},503);}
});