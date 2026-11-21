import { z } from 'npm:zod@3.25.76';
export const UNIDADES: Record<string,string> = {
 '00000000-0000-0000-0000-000000000000':'setubal',
 'f3d048da-31d7-48df-b1f1-7e2a809c9a9a':'boa_viagem',
 'b4df0ba8-7fa8-4f28-8924-d5ce6a9b50c6':'madalena',
};
const percentual=z.number().finite().nonnegative().nullable();
const indicado=z.object({indicado_id:z.union([z.string(),z.number()]),nome:z.string().max(500),status:z.enum(['pendente','carencia','elegivel','cancelado','nao_verificado']),motivo:z.string().max(2000).nullable().optional(),percentual:percentual.optional(),percentual_em_carencia:percentual.optional(),data_indicacao:z.string().nullable().optional(),segundo_debito:z.union([z.string(),z.boolean(),z.number()]).nullable().optional(),crm_lead_id:z.string().nullable().optional()});
const indicador=z.object({indicador_id:z.union([z.string(),z.number()]),nome:z.string().max(500),indicador_ativo:z.boolean().nullable().optional(),beneficio_vigente:z.union([z.boolean(),z.string(),z.number()]).nullable().optional(),percentual_vigente:percentual.optional(),percentual_futuro:percentual.optional(),contagem:z.union([z.number(),z.record(z.number())]).nullable().optional(),indicados:z.array(indicado).max(10000)});
export const Publicacao=z.object({ultima_conferencia:z.string().nullable(),desatualizado:z.boolean(),estado:z.enum(['ok','abc_nao_verificado','sem_conferencia']),sync_abc:z.unknown().optional(),indicadores:z.array(indicador).max(10000)}).superRefine((p,c)=>{if(p.estado!=='sem_conferencia' && (!p.ultima_conferencia || !Number.isFinite(Date.parse(p.ultima_conferencia)) || Date.parse(p.ultima_conferencia)>Date.now())) c.addIssue({code:'custom',message:'Data de conferência inválida'});});
export function estadoHttp(status:number){return status===401?'chave_invalida':status===403?'chave_sem_unidade':'indisponivel';}
export function acessoPermitido(unidadeId:string, unidadeVisivel:boolean, papeis:string[], bloqueadas:string[], paginas:string[]|null) {
 return Object.hasOwn(UNIDADES,unidadeId) && unidadeVisivel && papeis.length>0 && !bloqueadas.includes(unidadeId) && (paginas===null||paginas.includes('/indicacoes'));
}
export async function consultar(unidade:string,key:string,transport:typeof fetch=fetch){
 if(!key) return {estado:'sem_chave',publicacao:null};
 if(!Object.values(UNIDADES).includes(unidade)) return {estado:'sem_acesso',publicacao:null};
 const url=new URL('https://sjhkeclyswawpupttdub.supabase.co/functions/v1/marketing-api/api/v1/indicacoes');
 url.searchParams.set('unidade',unidade);
 try {
  const response=await transport(url,{method:'GET',headers:{'x-api-key':key},redirect:'error',signal:AbortSignal.timeout(12000)});
  if(!response.ok) {await response.body?.cancel();return {estado:estadoHttp(response.status),publicacao:null};}
  const reader=response.body?.getReader();
  if(!reader) return {estado:'resposta_invalida',publicacao:null};
  const decoder=new TextDecoder();let text='';let bytes=0;
  while(true){const part=await reader.read();if(part.done) break;bytes+=part.value.byteLength;if(bytes>2_000_000){await reader.cancel();return {estado:'indisponivel',publicacao:null};}text+=decoder.decode(part.value,{stream:true});}
  text+=decoder.decode();
  const parsed=Publicacao.safeParse(JSON.parse(text));
  if(!parsed.success) return {estado:'resposta_invalida',publicacao:null};
  const p={...parsed.data,sync_abc:typeof parsed.data.sync_abc==='boolean'?parsed.data.sync_abc:null};
  return {estado:p.estado==='sem_conferencia'?'sem_conferencia':'ok',publicacao:p.estado==='sem_conferencia'?null:p};
 } catch {return {estado:'indisponivel',publicacao:null};}
}
