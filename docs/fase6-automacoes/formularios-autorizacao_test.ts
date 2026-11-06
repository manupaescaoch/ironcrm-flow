import { assertEquals, assert } from 'jsr:@std/assert@1';
const A='11111111-1111-4111-8111-111111111111', B='22222222-2222-4222-8222-222222222222';
const secret='fixture-internal-cron-00000000', internal='fixture-internal-notify-000000';
let handler: ((req:Request)=>Promise<Response>) | undefined;
let role='user', member=true, rowUnit='MADALENA', operational=0;
const b64=(v:unknown)=>btoa(JSON.stringify(v)).replaceAll('=','').replaceAll('+','-').replaceAll('/','_');
const token = `${b64({alg:'HS256',typ:'JWT'})}.${b64({sub:A,role:'authenticated',exp:4102444800,iss:'http://fixture.invalid/auth/v1'})}.fictitioussignature`;
for (const name of ['notify-anamnese-experimental','notify-formulario-encerramento']) {
 Deno.test(`${name}: persisted authorization, internal bridge and zero real transport`, async()=>{
  const oldFetch=globalThis.fetch, oldServe=Deno.serve;
  const keys=['SUPABASE_URL','SUPABASE_SERVICE_ROLE_KEY','SUPABASE_ANON_KEY','CRON_JOB_SECRET','BACKUP_CRON_SECRET','INTERNAL_NOTIFY_SECRET'];
  const previous=keys.map(k=>Deno.env.get(k));
  ['http://fixture.invalid','fixture-service','fixture-anon',secret,secret,internal].forEach((v,i)=>Deno.env.set(keys[i],v));
  globalThis.fetch=async(input,init)=>{
   const u=new URL(input instanceof Request?input.url:String(input));
   assertEquals(u.hostname,'fixture.invalid','Real transport is forbidden');
   if(u.pathname.includes('/auth/v1/'))return Response.json({id:A,role:'authenticated',app_metadata:{},user_metadata:{}});
   if(u.pathname.endsWith('/has_role'))return Response.json(role==='admin');
   if(u.pathname.endsWith('/user_roles'))return Response.json([{role}]);
   if(u.pathname.endsWith('/user_unidades'))return Response.json(member?[{unidade_id:A}]:[]);
   if(u.pathname.endsWith('/anamneses_experimental'))return Response.json({id:A,lead_id:A,unidade_id:A});
   if(u.pathname.endsWith('/leads'))return Response.json({id:A,nome:'FICTICIO',unidade_id:A});
   if(u.pathname.endsWith('/unidades'))return Response.json([{id:A,nome:'EVO MADALENA'}]);
   if(u.pathname.endsWith('/encerramento_turno_respostas'))return Response.json({id:A,unidade:rowUnit,nome:'FICTICIO',created_at:new Date().toISOString()});
   operational++;
   return Response.json([]);
  };
  (Deno as any).serve=(fn:any)=>{handler=fn;};
  try{
   handler=undefined;
   await import(`../../supabase/functions/${name}/index.ts`);
   const run=handler;assert(run);
   const invoke=(headers:Record<string,string>,body:object)=>run(new Request('http://fixture.invalid/test',{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)}));
   const body=name==='notify-anamnese-experimental'?{anamnese_id:A}:{tipo_formulario:'estagiario_lider',unidade:'MADALENA',unidade_id:A,mode:'test'};
   operational=0;assertEquals((await invoke({},body)).status,401);assertEquals(operational,0);
   assertEquals((await invoke({Authorization:'Bearer fixture-anon'},body)).status,401);
   member=false;role='user';operational=0;
   assertEquals((await invoke({Authorization:`Bearer ${token}`},body)).status,403,'Other unit must be denied');assertEquals(operational,0);
   member=true;
   for(const r of name==='notify-anamnese-experimental'?['admin','user','moderator','coordenador','gerente']:['admin','user','moderator','coordenador']){
    role=r;const result=await invoke({Authorization:`Bearer ${token}`},body);assert(![401,403,500].includes(result.status),`Legitimate ${r} blocked`);
   }
   if(name==='notify-formulario-encerramento'){
    role='gerente';assertEquals((await invoke({Authorization:`Bearer ${token}`},body)).status,403);
    role='admin';assertEquals((await invoke({Authorization:`Bearer ${token}`},{...body,unidade_id:B})).status,403);
    const bridge={tipo_formulario:'estagiario_lider',unidade:'MADALENA',resposta_id:A,row:{unidade:'BOA VIAGEM',nome:'CLIENT CONTENT'}};
    rowUnit='MADALENA';assert(![401,403,500].includes((await invoke({'x-internal-call':internal,'x-cron-secret':secret,Authorization:'Bearer fixture-anon'},bridge)).status));
    rowUnit='BOA VIAGEM';operational=0;assertEquals((await invoke({'x-internal-call':internal,'x-cron-secret':secret},bridge)).status,403);assertEquals(operational,0);
   }else{
    member=false;assertEquals((await invoke({'x-cron-secret':secret},body)).status,200);
   }
  }finally{
   globalThis.fetch=oldFetch;(Deno as any).serve=oldServe;
   keys.forEach((k,i)=>{const v=previous[i];if(v===undefined)Deno.env.delete(k);else Deno.env.set(k,v);});
   role='user';member=true;rowUnit='MADALENA';
  }
 });
}