import { useEffect, useState } from 'react';
import { Download, Loader2, RefreshCw } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';

async function chamar(acao: string, documento_id: string) {
  const { data, error } = await supabase.functions.invoke('gmail-financeiro', { body: { acao, documento_id } });
  if (error) throw new Error(await (error as any).context?.text?.() || error.message);
  if (data?.erro) throw new Error(data.erro);
  return data;
}

export default function GmailDocumentoDialog({ documento, fechar, atualizado }: { documento: any; fechar: () => void; atualizado: () => void }) {
  const [detalhe, setDetalhe] = useState<any>(null);
  const [erro, setErro] = useState('');
  const [busy, setBusy] = useState(false);
  const [original, setOriginal] = useState<{ url: string; mime: string; nome: string } | null>(null);
  useEffect(() => {
    let ativo = true;
    chamar('detalhar', documento.id).then((d) => { if (ativo) setDetalhe(d); }).catch((e) => { if (ativo) setErro(e.message); });
    return () => { ativo = false; };
  }, [documento.id]);
  useEffect(() => () => { if (original) URL.revokeObjectURL(original.url); }, [original]);
  const abrir = async () => {
    setBusy(true); setErro('');
    try {
      const r = await chamar('original', documento.id);
      const bytes = Uint8Array.from(atob(r.base64), (c) => c.charCodeAt(0));
      setOriginal({ url: URL.createObjectURL(new Blob([bytes], { type: r.mime })), mime: r.mime, nome: r.nome ?? 'documento' });
    } catch (e: any) { setErro(e.message); }
    finally { setBusy(false); }
  };
  const reprocessar = async () => {
    if (!window.confirm('Conferir novamente esta mensagem? Extrações válidas serão reaproveitadas; documentos com falha podem consumir IA. Nenhuma conta ou aviso será criado.')) return;
    setBusy(true); setErro('');
    try { await chamar('reprocessar', documento.id); setDetalhe(await chamar('detalhar', documento.id)); atualizado(); }
    catch (e: any) { setErro(e.message); }
    finally { setBusy(false); }
  };
  const d = detalhe?.documento?.dados ?? {};
  const campos = [
    ['Fornecedor', d.fornecedor], ['CNPJ do fornecedor', d.cpf_cnpj], ['CNPJ do pagador', d.pagador_cnpj],
    ['Unidade identificada', detalhe?.previa?.lancamento?.unidade ?? (detalhe?.documento?.unidade_id ? 'Identificada no cadastro fiscal' : 'Não identificada')],
    ['Valor', typeof d.valor === 'number' ? d.valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : null],
    ['Vencimento', d.data_vencimento], ['Competência', d.competencia], ['Linha digitável', d.linha_digitavel],
    ['Categoria extraída', d.categoria], ['Categoria sugerida pelo histórico aprovado', detalhe?.previa?.classificacao?.categoria],
    ['Centro de custo', detalhe?.previa?.classificacao?.centro_custo], ['Origem do centro de custo', detalhe?.previa?.classificacao?.centro_custo_fonte],
    ['Conferência da classificação', detalhe?.previa?.classificacao?.fonte],
    ['Duplicidade / vínculo', detalhe?.documento?.motivo], ['Custo de processamento', detalhe?.previa?.custo_status],
  ];
  return <Dialog open onOpenChange={(v) => { if (!v) fechar(); }}>
    <DialogContent className="max-w-5xl max-h-[90dvh] overflow-y-auto">
      <DialogHeader><DialogTitle>Conferência do documento</DialogTitle></DialogHeader>
      <div className="text-sm break-words">{documento.nome_arquivo ?? documento.assunto}</div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" disabled={busy} onClick={abrir}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />} Carregar original</Button>
        <Button variant="outline" disabled={busy} onClick={reprocessar}><RefreshCw className="h-4 w-4" /> Conferir novamente</Button>
        {original && <Button asChild variant="outline"><a href={original.url} download={original.nome}>Baixar original</a></Button>}
      </div>
      {erro && <p role="alert" className="text-sm text-destructive break-words">{erro}</p>}
      {!detalhe && !erro ? <Loader2 className="h-4 w-4 animate-spin" /> : <div className="grid md:grid-cols-2 gap-4">
        <div className="space-y-2 text-sm">{campos.map(([nome, valor]) => <div key={nome} className="border-b pb-2"><div className="text-muted-foreground">{nome}</div><div className="break-words">{valor ?? 'Não identificado'}</div></div>)}</div>
        <div className="space-y-3">
          {original?.mime === 'application/pdf' && <iframe title="Documento original" src={original.url} className="w-full h-[420px] border" />}
          {original?.mime.startsWith('image/') && <img src={original.url} alt="Documento original" className="w-full object-contain" />}
          <h3 className="font-medium text-sm">Prévia do lançamento · não gravado</h3>
          <pre className="text-xs whitespace-pre-wrap break-words border p-3">{detalhe?.previa?.lancamento ? JSON.stringify(detalhe.previa.lancamento, null, 2) : detalhe?.previa?.impedimento ?? 'Sem prévia elegível'}</pre>
          <h3 className="font-medium text-sm">Prévia Telegram · não enviada</h3>
          <pre className="text-xs whitespace-pre-wrap break-words border p-3">{detalhe?.previa?.telegram ?? 'Não elegível para notificação'}</pre>
        </div>
      </div>}
    </DialogContent>
  </Dialog>;
}