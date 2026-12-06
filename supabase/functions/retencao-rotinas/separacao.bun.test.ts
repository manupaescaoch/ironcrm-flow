import { afterAll, expect, mock, setSystemTime, test } from 'bun:test';
// Full handler with synthetic credentials/reads and injected Telegram, never production.
let handler: ((req: Request) => Promise<Response>) | undefined;
let activation = true, group = true, duplicate = false, active = true;
const reads: string[] = [], sends: any[] = [];
const admin = { from(table: string) {
 reads.push(table);
 if (!['app_config','retencao_execucoes','unidades'].includes(table)) throw new Error('Employee or PI dependency forbidden for notice sending');
 const q: any = { select:()=>q,eq:()=>q,update:()=>q,
  insert:()=>{if(duplicate) q.failed=true;return q;},
  maybeSingle:async()=>table==='app_config'?{data:activation?{valor:'{"aniversariantes":"2026-11-23"}'}:null}:table==='unidades'?{data:{ativo:active},error:null}:{data:q.failed?null:{id:'00000000-0000-0000-0000-000000000003'},error:q.failed?{code:'23505'}:null},
  then:(resolve:any)=>Promise.resolve({error:null}).then(resolve) };
 return q;
} };
mock.module('../_shared/cronAuth.ts',()=>({CRON_CORS_HEADERS:{},authorizeCronOnly:async()=>({ok:true})}));
mock.module('../_shared/telegram.ts',()=>({adminClient:()=>admin,resolveGrupoUnidade:async(_a:any,u:string,types:string[])=>{
 expect(types).toEqual(['comercial']); return group?{id:'fake-group',telegram_chat_id:-456}:null;
},sendTelegramMessage:async(body:any)=>{sends.push(body);return {ok:true,message_id:789};}}));
mock.module('../_shared/acompanhamentoServico.ts',()=>({criarLeitorServicoOS:()=>async()=>({estado:'ok',parcial:false,itens:[{student_uid:'fake-student',nome:'ALUNO FICTÍCIO',nascimento:'1990-11-23'}]})}));
const globals=globalThis as typeof globalThis & { Deno?:unknown };
const original=globals.Deno;
globals.Deno={serve:(fn:typeof handler)=>{handler=fn;}};
await import('./index.ts');
afterAll(()=>{globals.Deno=original;setSystemTime();});
const invoke=async()=>{
 reads.length=0;sends.length=0;setSystemTime(new Date('2026-11-23T17:30:00Z'));
 if(!handler)throw new Error('handler missing');
 return (await handler(new Request('https://fixture.invalid',{method:'POST',body:'{"rotina":"aniversariantes"}'}))).json();
};
test('aviso nas três unidades não lê autorização coletiva de Telegram ou PI',async()=>{
 activation=true;group=true;duplicate=false;
 const r=await invoke();expect(r.ativa).toBe(true);expect(sends).toHaveLength(3);
 expect(reads.every(t=>['app_config','retencao_execucoes','unidades'].includes(t))).toBe(true);
 expect(sends.every(s=>s.reply_markup.inline_keyboard[0].length===1)).toBe(true);
});
test('grupo ausente impede aviso, não ausência de equipe vinculada',async()=>{
 group=false;await invoke();expect(sends).toHaveLength(0);expect(reads).not.toContain('retencao_execucoes');group=true;
});
test('sem ativação não envia nem grava',async()=>{
 activation=false;await invoke();expect(sends).toHaveLength(0);expect(reads).toEqual(['app_config','unidades','unidades','unidades']);activation=true;
});
test('reserva duplicada não reenvia',async()=>{
 duplicate=true;await invoke();expect(sends).toHaveLength(0);duplicate=false;
});
test('unidades inativas não consultam alunos nem enviam avisos',async()=>{
 active=false;const r=await invoke();expect(sends).toHaveLength(0);expect(reads).toEqual(['app_config','unidades','unidades','unidades']);
 expect(Object.values(r.resultado).every((x:any)=>x.estado==='unidade_inativa')).toBe(true);active=true;
});