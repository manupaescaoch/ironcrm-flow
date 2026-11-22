import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useUnidade } from '@/contexts/UnidadeContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ChevronDown, ChevronUp, RefreshCw } from 'lucide-react';
import { percentualOficial, podeConsultarUnidade, publicacaoDesatualizada, type ConsultaOS } from '@/lib/clubeIndicacoes';
type Origem = { id: string; lead_id: string; lead_nome: string; indicador_lead_id: string | null; indicador_nome: string | null };
const estados: Record<ConsultaOS['estado'],string>={ok:'Conferência publicada',sem_chave:'Integração aguardando chave',chave_invalida:'Chave inválida ou revogada',chave_sem_unidade:'Unidade não autorizada para esta chave',sem_conferencia:'Sem conferência',indisponivel:'Conferência indisponível',resposta_invalida:'Resposta oficial inválida',sem_acesso:'Unidade não autorizada'};
const status={pendente:'Pendente',carencia:'Em carência',elegivel:'Elegível',cancelado:'Cancelado',nao_verificado:'Não verificado'};
export function ClubeIndicacoesBeneficios({unidadeId,origens,busca}:{unidadeId:string;origens:Origem[];busca:string}) {
 const {user,papelStatus}=useAuth();
 const {unidadesPermitidas}=useUnidade();
 const autorizado=podeConsultarUnidade(user?.id,papelStatus==='ok',unidadeId,unidadesPermitidas);
 const [agora,setAgora]=useState(Date.now());
 const [abertos,setAbertos]=useState<string[]>([]);
 useEffect(()=>{const timer=setInterval(()=>setAgora(Date.now()),60000);return()=>clearInterval(timer);},[]);
 const consulta=useQuery({queryKey:['clube-indicacoes-oficial',user?.id,unidadeId],enabled:autorizado,staleTime:60000,retry:false,queryFn:async():Promise<ConsultaOS>=>{
  const {data,error}=await supabase.functions.invoke('clube-indicacoes-consulta',{body:{unidade_id:unidadeId}});
  if(error){const code=error.context?.status;return {estado:code===401||code===403?'sem_acesso':'indisponivel',publicacao:null};}
  if(!data||!(data.estado in estados)) return {estado:'resposta_invalida',publicacao:null};
  return data as ConsultaOS;
 }});
 const leitura:ConsultaOS=autorizado?(consulta.data??{estado:'indisponivel',publicacao:null}):{estado:'sem_acesso',publicacao:null};
 const atual=autorizado&&leitura.estado==='ok'?leitura.publicacao:null;
 const stale=atual?publicacaoDesatualizada(atual,agora):false;
 const pendentes=autorizado?origens.filter(o=>!o.indicador_lead_id).length:0;
 const filtros=(atual?.indicadores??[]).filter(i=>!busca||i.nome.toUpperCase().includes(busca)||i.indicados.some(d=>d.nome.toUpperCase().includes(busca)));
 return <section className="space-y-4" aria-label="Benefícios conferidos">
  <div className="space-y-2">
   <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-semibold">Benefícios por aluno indicador</h2><Button size="sm" variant="outline" disabled={!autorizado||consulta.isFetching} onClick={()=>consulta.refetch()}><RefreshCw className={`mr-2 h-4 w-4 ${consulta.isFetching?'animate-spin motion-reduce:animate-none':''}`} />Atualizar consulta</Button></div>
   <Badge variant="secondary" className="whitespace-normal">{consulta.isLoading&&autorizado?'Consultando conferência':estados[leitura.estado]}</Badge>
   {leitura.estado==='sem_chave'&&<p className="text-sm text-muted-foreground">A leitura oficial aguarda configuração da chave exclusiva.</p>}
   {leitura.estado==='sem_conferencia'&&<p className="text-sm text-muted-foreground">Ainda não há conferência publicada para esta unidade.</p>}
   <p className="text-sm text-muted-foreground">Última conferência: {atual?.ultima_conferencia?new Date(atual.ultima_conferencia).toLocaleString('pt-BR',{timeZone:'America/Recife'}):'Sem conferência'}</p>
   <p className="text-sm text-muted-foreground">Verificação de cadastro: {atual?(atual.estado==='ok'?'Confirmada na publicação':'Não verificada'):'Não disponível'}</p>
   {stale&&<div role="alert" className="border border-destructive bg-destructive/10 p-3 text-sm text-destructive">Dados desatualizados: conferência com mais de 48 horas, alerta da origem ou cadastro não verificado. Os valores abaixo são da última publicação.</div>}
   {!atual&&<div className="flex flex-wrap gap-x-6 gap-y-2 text-sm"><span>Vigente: <strong>Não disponível</strong></span><span>Futuro: <strong>Não disponível</strong></span><span>Em carência: <strong>Não disponível</strong></span></div>}
   {pendentes>0&&<p className="text-sm text-muted-foreground">{pendentes} registros comerciais pendentes de vínculo nesta unidade.</p>}
  </div>
  {atual&&filtros.length===0&&<p className="text-sm text-muted-foreground">{busca?'Nenhum aluno corresponde à busca.':'Nenhum indicador nesta conferência.'}</p>}
  <div className="grid gap-4">{filtros.map(i=>{
   const id=String(i.indicador_id);const aberto=abertos.includes(id)||!!busca;
   return <article key={id} className="rounded-lg border p-4 space-y-3">
    <div className="flex flex-wrap justify-between gap-3"><h3 className="font-semibold break-words">{i.nome}</h3><Badge variant="secondary">{i.indicador_ativo===true?'Indicador ativo':i.indicador_ativo===false?'Indicador inativo':'Atividade não informada'}</Badge></div>
    <div className="flex flex-wrap gap-4 text-sm"><span>Vigente: <strong>{percentualOficial(i.percentual_vigente)}</strong></span><span>Futuro: <strong>{percentualOficial(i.percentual_futuro)}</strong></span></div>
    <div className="text-sm"><h4 className="font-medium">Benefícios em carência</h4>{i.indicados.filter(d=>d.status==='carencia'||(typeof d.percentual_em_carencia==='number'&&d.percentual_em_carencia>0)).map(d=><p key={String(d.indicado_id)} className="text-muted-foreground break-words">{d.nome}: {percentualOficial(d.percentual_em_carencia)}</p>)}{!i.indicados.some(d=>d.status==='carencia'||(typeof d.percentual_em_carencia==='number'&&d.percentual_em_carencia>0))&&<p className="text-muted-foreground">Nenhum benefício em carência informado.</p>}</div>
    <Button size="sm" variant="ghost" aria-expanded={aberto} onClick={()=>setAbertos(a=>a.includes(id)?a.filter(v=>v!==id):[...a,id])}>{aberto?<ChevronUp className="mr-2 h-4 w-4"/>:<ChevronDown className="mr-2 h-4 w-4"/>}Indicados ({i.indicados.length})</Button>
    {aberto&&<div className="overflow-x-auto"><Table><TableHeader><TableRow><TableHead>Aluno indicado</TableHead><TableHead>Situação</TableHead><TableHead>Benefício</TableHead><TableHead>Em carência</TableHead></TableRow></TableHeader><TableBody>{i.indicados.map(d=><TableRow key={String(d.indicado_id)}><TableCell className="min-w-36 break-words">{d.nome}</TableCell><TableCell><Badge variant="secondary">{status[d.status]}</Badge>{d.motivo&&<p className="text-xs text-muted-foreground max-w-64 break-words">{d.motivo}</p>}</TableCell><TableCell>{percentualOficial(d.percentual)}</TableCell><TableCell>{percentualOficial(d.percentual_em_carencia)}</TableCell></TableRow>)}</TableBody></Table></div>}
   </article>;
  })}</div>
 </section>;
}
