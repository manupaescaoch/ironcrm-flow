/** Preparador puro, NÃO conectado ao endpoint ou cron. Sem rede, secrets ou persistência.
 * EvidenciaFinanceira é modelo interno normalizado, não um contrato externo inventado.
 * O motor existente é injetado para reutilizar a fórmula, sem copiá-la ou refatorá-la.
 */
export const PREPARACAO_REFERRAL = Object.freeze({ unidade: '00000000-0000-0000-0000-000000000000', caminho: '/gateway/referral-finance', integracaoAtiva: false, agendamentoAtivo: false });
interface Pagamento { id: string; competencia: string; integral: boolean; estornado: boolean; devidoCentavos: number; pagoCentavos: number; referencia: string }
export interface EvidenciaFinanceira {
 unidadeId: string; abcId: string; contratoAbcId: string; referencia: string;
 vencimento: string; sincronizadoEm: string; coberturaCompleta: boolean;
 mensalidade: number | null; situacao: 'ativo' | 'inadimplente' | 'trancado' | 'cancelado' | 'reativado' | null;
 pagamentos: Pagamento[];
}
export interface IndicadorAuditoria { unidadeId: string; abcId: string; indicados: { abcId: string; confirmado: boolean; indicadoEm: string }[] }
type Parametros = { percentual: number; pagamentosMinimos: number; teto: number | null; inadimplencia: 'suspende' | 'mantem' | null; trancamento: 'suspende' | 'mantem' | null; cancelamento: 'encerra' | null; reativacao: 'reinicia' | 'retoma' | null; dataCorte: string | null };
type Motor = (indicador: { abcId: string; mensalidadeContratual: number | null; indicados: { abcId: string; situacao: EvidenciaFinanceira['situacao']; pagamentosConfirmados: number | null; indicadoEm: string }[] }, competencia: string, parametros: Parametros) => { linhas: { status: string }[]; percentual: number; descontoSimulado: number | null };
const dataValida = (s: string) => { const d=new Date(`${s}T12:00:00Z`);return /^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===s; };
const diaRecife = (d: Date) => { const p = new Intl.DateTimeFormat('en-CA',{timeZone:'America/Recife',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(d);return `${p.find(x=>x.type==='year')!.value}-${p.find(x=>x.type==='month')!.value}-${p.find(x=>x.type==='day')!.value}`; };
function pagas(e: EvidenciaFinanceira, competencia: string): number | null {
 if(!e.coberturaCompleta) return null;
 const ids = new Map<string,string>(), meses = new Set<string>();
 for(const p of e.pagamentos) {
  const serial=JSON.stringify(p);
  if(!p.id || !p.referencia || !/^\d{4}-(0[1-9]|1[0-2])$/.test(p.competencia) || p.competencia>competencia) return null;
  if(ids.has(p.id)){if(ids.get(p.id)!==serial)return null;continue;} ids.set(p.id,serial);
  if(!p.integral || p.estornado) continue;
  if(!Number.isSafeInteger(p.devidoCentavos) || p.devidoCentavos<=0 || !Number.isSafeInteger(p.pagoCentavos) || p.devidoCentavos!==p.pagoCentavos) return null;
  meses.add(p.competencia);
 }
 return meses.size;
}
export function prepararAuditoriaDiaria(indicadores: IndicadorAuditoria[], evidencias: EvidenciaFinanceira[], parametros: Parametros, motor: Motor, agora = new Date()) {
 const hoje=diaRecife(agora);const alvo=new Date(`${hoje}T12:00:00Z`);alvo.setUTCDate(alvo.getUTCDate()+3);const vencimentoAlvo=alvo.toISOString().slice(0,10), competencia=vencimentoAlvo.slice(0,7);
 const fonte=(abc:string)=>{const es=evidencias.filter(e=>e.unidadeId===PREPARACAO_REFERRAL.unidade && e.abcId===abc);if(es.length!==1)return null;const e=es[0],t=Date.parse(e.sincronizadoEm);return /^\d+$/.test(e.abcId)&&Number(e.abcId)>0&&/^\d+$/.test(e.contratoAbcId)&&Number(e.contratoAbcId)>0&&e.referencia.trim()&&e.coberturaCompleta&&Number.isFinite(t)&&t<=agora.getTime()&&agora.getTime()-t<=48*3600000 ? e : null;};
 const resultados: { abcId:string; estado:'inconclusivo'|'beneficio_simulado'; motivo:string; percentual:number|null; descontoSimulado:number|null }[]=[];let selecionados=0;
 const vistos=new Set<string>();
 const excecao=(abcId:string,motivo:string)=>resultados.push({abcId,estado:'inconclusivo',motivo,percentual:null,descontoSimulado:null});
 for(const i of indicadores){
  if(i.unidadeId!==PREPARACAO_REFERRAL.unidade)continue;
  if(vistos.has(i.abcId))continue;vistos.add(i.abcId);
  const f=fonte(i.abcId);
  if(!f||!dataValida(f.vencimento)){excecao(i.abcId,'Vencimento ou evidência oficial ausente/ambígua/desatualizada.');continue;}
  if(f.vencimento!==vencimentoAlvo)continue;selecionados++;
  const ids=new Set<string>();let incompleto=false;
  const linhas=i.indicados.map(x=>{const e=fonte(x.abcId),n=e?pagas(e,hoje.slice(0,7)):null;
   if(!x.confirmado||x.abcId===i.abcId||ids.has(x.abcId)||!dataValida(x.indicadoEm)||x.indicadoEm>hoje||n===null||n<2||!e?.situacao)incompleto=true;
   ids.add(x.abcId);return {abcId:x.abcId,situacao:e?.situacao??null,pagamentosConfirmados:n,indicadoEm:x.indicadoEm};});
  if(incompleto||!linhas.length||f.situacao!=='ativo'||!Number.isFinite(f.mensalidade)||f.mensalidade!<=0){excecao(i.abcId,'Identidade, contrato, segundo pagamento integral ou cobertura inconclusivos.');continue;}
  if(Object.values(parametros).some(v=>v===null)||parametros.percentual!==5||parametros.pagamentosMinimos!==2){excecao(i.abcId,'Regras comerciais pendentes ou parâmetros fora da homologação.');continue;}
  const sim=motor({abcId:i.abcId,mensalidadeContratual:f.mensalidade,indicados:linhas},competencia,parametros);
  if(sim.linhas.some(l=>['pendente_dados','pendente_regra','duplicado','carencia'].includes(l.status))){excecao(i.abcId,'Revalidação inconclusiva no motor existente.');continue;}
  resultados.push({abcId:i.abcId,estado:'beneficio_simulado',motivo:'Somente simulação; não altera descontos existentes.',percentual:sim.percentual,descontoSimulado:sim.descontoSimulado});
 }
 return {vencimentoAlvo,selecionados,inconclusivos:resultados.filter(r=>r.estado==='inconclusivo').length,simulados:resultados.filter(r=>r.estado==='beneficio_simulado').length,resultados,alterarDesconto:false as const};
}
