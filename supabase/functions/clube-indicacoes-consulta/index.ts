import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { consultar, UNIDADES, acessoPermitido } from './contrato.ts';
import { registrarVerificacao } from '../_shared/retratoIntegracao.ts';
Deno.serve(async req=>{
 const respond=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...corsHeaders,'Content-Type':'application/json','Cache-Control':'no-store'}});
 if(req.method==='OPTIONS') return new Response('ok',{headers:corsHeaders});
 if(req.method!=='POST') return respond({estado:'erro'},405);
 const auth=req.headers.get('Authorization')||'';
 if(!auth.startsWith('Bearer ')) return respond({estado:'sem_acesso'},401);
 const url=Deno.env.get('SUPABASE_URL')||'';
 const client=createClient(url,Deno.env.get('SUPABASE_ANON_KEY')||'',{global:{headers:{Authorization:auth}}});
 const {data:user,error:authError}=await client.auth.getUser();
 if(authError||!user.user) return respond({estado:'sem_acesso'},401);
 let body;try{body=await req.json();}catch{return respond({estado:'erro'},400);}
 const unidadeId=body?.unidade_id;
 if(typeof unidadeId!=='string'||!Object.hasOwn(UNIDADES,unidadeId)) return respond({estado:'sem_acesso'},403);
 // RLS validates persisted roles/unit membership; the security RPC uses this JWT's session.
 const [unit,blocked,pages,roles]=await Promise.all([
  client.from('unidades').select('id').eq('id',unidadeId).eq('ativo',true).maybeSingle(),
  client.rpc('termo_unidades_bloqueadas'),
  client.from('user_paginas_permitidas').select('paginas').eq('user_id',user.user.id).maybeSingle(),
  client.from('user_roles').select('role').eq('user_id',user.user.id),
 ]);
 if(unit.error||blocked.error||pages.error||roles.error) return respond({estado:'indisponivel'},503);
 if(!acessoPermitido(unidadeId,!!unit.data,(roles.data??[]).map(r=>r.role),blocked.data??[],pages.data?.paginas??null)) return respond({estado:'sem_acesso'},403);
 const key=Deno.env.get('EVO_OS_INDICACOES_KEY')||'';
 const start=Date.now();
 const result=await consultar(UNIDADES[unidadeId],key);
 const admin=createClient(url,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')||'');
 await registrarVerificacao(admin,{integracao:'clube-indicacoes-os',modo:'verificacao',configurada:!!key,status_http:result.estado==='ok'||result.estado==='sem_conferencia'?200:result.estado==='chave_invalida'?401:result.estado==='chave_sem_unidade'?403:503,motivo:result.estado,duracao_ms:Date.now()-start});
 return respond(result);
});
