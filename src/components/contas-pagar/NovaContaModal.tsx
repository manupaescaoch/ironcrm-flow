import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Loader2, Sparkles, AlertTriangle } from 'lucide-react';
import { parseContaTexto } from '@/lib/parseContaTexto';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import {
  ContaFormFields,
  ContaFormState,
  contaFormToPayload,
  emptyContaForm,
  gerarDatasRecorrencia,
  validateContaForm,
} from './ContaFormFields';
import { useCategoriasOficiais } from './CategoriaOficialSelect';
import { DuplicidadeDialog } from './DuplicidadeDialog';
import { SucessoConta } from './SucessoConta';
import { ContaPagar } from './constants';
import { descreverErroConta, descreverPendencias } from './erros';
import type { ContaFormPayload } from '@/hooks/useContasPagar';
import {
  DocumentoFiscalItem,
  DocumentosFiscaisInput,
  MSG_DOCUMENTO_OBRIGATORIO,
  docsFromPaths,
} from './DocumentosFiscaisInput';
import { uploadContaArquivo } from './uploadHelpers';
import { ImportarDocumentoConta } from './ImportarDocumentoConta';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { UnidadeOpcao, unidadeContaPermitida, unidadeInicialConta } from '@/lib/contasPagarUnidade';
import { revalidacaoOficialPermiteLancamento } from '@/lib/evoCategorias';
import { supabase } from '@/integrations/supabase/client';

export function documentosDaConta(conta: Pick<ContaPagar, 'documentos_fiscais' | 'documento_url'>): string[] {
  if (conta.documentos_fiscais && conta.documentos_fiscais.length) return conta.documentos_fiscais;
  return conta.documento_url ? [conta.documento_url] : [];
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  unidadeId: string | null;
  unidadeNome: string;
  unidadesNomes?: string[];
  /** Unidades em que a pessoa pode cadastrar contas. */
  unidadesPermitidas?: UnidadeOpcao[];
  canManage: boolean;
  contaEdicao?: ContaPagar | null;
  onCriar: (payload: ContaFormPayload) => Promise<ContaPagar>;
  onCriarParcelas?: (payload: ContaFormPayload, datas: string[]) => Promise<number>;
  onAtualizar: (id: string, payload: Partial<ContaFormPayload>) => Promise<void>;
  buscarDuplicidade: (p: {
    descricao: string;
    valor: number;
    data_vencimento: string;
    codigo_pix?: string | null;
    linha_digitavel?: string | null;
    numero_fatura?: string | null;
    fornecedor?: string | null;
    ignorarImportPrefix?: string | null;
    unidade_id?: string | null;
  }) => Promise<ContaPagar[]>;
  onInserirImportada?: (payload: ContaFormPayload) => Promise<ContaPagar>;
  onVerConta: (conta: ContaPagar) => void;
}

function contaToForm(conta: ContaPagar): ContaFormState {
  return {
    recorrente: false,
    recorrencia_freq: 'mensal',
    recorrencia_qtd: '12',
    descricao: conta.descricao || '',
    fornecedor: conta.fornecedor || '',
    categoria: conta.categoria || '',
    categoria_oficial_id: (conta as { categoria_oficial_id?: string | null }).categoria_oficial_id || '',
    prioridade: conta.prioridade || 'normal',
    centro_custo: conta.centro_custo || '',
    competencia: conta.competencia || '',
    observacoes: conta.observacoes || '',
    valor: String(conta.valor).replace('.', ','),
    data_vencimento: conta.data_vencimento?.slice(0, 10) || '',
    numero_fatura: conta.numero_fatura || '',
    codigo_barras: conta.codigo_barras || '',
    linha_digitavel: conta.linha_digitavel || '',
    chave_pix: conta.chave_pix || '',
    codigo_pix: conta.codigo_pix || '',
    link_pagamento: conta.link_pagamento || '',
    banco: conta.banco || '',
    agencia: conta.agencia || '',
    conta_bancaria: conta.conta_bancaria || '',
    favorecido: conta.favorecido || '',
  };

}

export function NovaContaModal({
  open,
  onOpenChange,
  unidadeId,
  unidadeNome,
  unidadesNomes = [],
  unidadesPermitidas = [],
  canManage,
  contaEdicao,
  onCriar,
  onCriarParcelas,
  onAtualizar,
  buscarDuplicidade,
  onInserirImportada,
  onVerConta,
}: Props) {
  const { toast } = useToast();
  const isEdicao = !!contaEdicao;
  const [form, setForm] = useState<ContaFormState>(emptyContaForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [duplicados, setDuplicados] = useState<ContaPagar[]>([]);
  const [criada, setCriada] = useState<ContaPagar | null>(null);
  const [aba, setAba] = useState<'manual' | 'texto' | 'documento'>('manual');
  const [texto, setTexto] = useState('');
  const [avisoUnidade, setAvisoUnidade] = useState<string | null>(null);
  const [docs, setDocs] = useState<DocumentoFiscalItem[]>([]);
  const [docsErro, setDocsErro] = useState<string | undefined>();
  const [importSessao, setImportSessao] = useState(0);
  const [unidadeSel, setUnidadeSel] = useState<string | null>(unidadeId);

  // Na edição a conta fica na unidade dela; no cadastro vale a unidade escolhida na janela.
  const destinoId = isEdicao ? unidadeId : unidadeSel;
  const { data: catalogoOficial = [] } = useCategoriasOficiais(destinoId);
  const destinoNome = isEdicao
    ? unidadeNome
    : unidadesPermitidas.find((u) => u.id === unidadeSel)?.nome ?? '';
  const outraUnidade = !isEdicao && !!unidadeSel && unidadeSel !== unidadeId;

  const setDocsLimpo = (d: DocumentoFiscalItem[]) => {
    setDocs(d);
    if (d.length) setDocsErro(undefined);
  };

  useEffect(() => {
    if (!open) return;
    setForm(contaEdicao ? contaToForm(contaEdicao) : emptyContaForm);
    setErrors({});
    setDuplicados([]);
    setCriada(null);
    setSaving(false);
    setAba('manual');
    setTexto('');
    setAvisoUnidade(null);
    setDocs(contaEdicao ? docsFromPaths(documentosDaConta(contaEdicao)) : []);
    setDocsErro(undefined);
    setUnidadeSel(unidadeInicialConta(unidadeId, unidadesPermitidas));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, contaEdicao]);

  const analisarTexto = async () => {
    if (!texto.trim()) {
      toast({ title: 'Cole o texto da conta antes de analisar', variant: 'destructive' });
      return;
    }
    const parsed = parseContaTexto(texto, unidadesNomes);
    const next: ContaFormState = {
      ...emptyContaForm,
      descricao: parsed.descricao.toUpperCase(),
      valor: parsed.valor ? parsed.valor.replace('.', ',') : '',
      data_vencimento: parsed.data_vencimento,
      codigo_barras: parsed.codigo_barras,
      linha_digitavel: parsed.linha_digitavel,
      chave_pix: parsed.chave_pix,
      codigo_pix: parsed.codigo_pix,
      link_pagamento: parsed.link_pagamento,
    };
    setForm(next);

    // Destaca em vermelho apenas os campos obrigatórios que não foram identificados
    const faltando = validateContaForm(next);
    setErrors(faltando);

    const mencionada = parsed.unidadeMencionada;
    const divergente =
      mencionada &&
      destinoNome &&
      mencionada.toUpperCase().replace(/^(EVO|IRON)\s+/, '').trim() !==
        destinoNome.toUpperCase().replace(/^(EVO|IRON)\s+/, '').trim();
    setAvisoUnidade(divergente ? mencionada : null);

    const qtdFaltando = Object.keys(faltando).length;

    // Texto completo e unidade compatível: cadastra automaticamente
    if (qtdFaltando === 0 && !divergente) {
      if (docs.length === 0) {
        setDocsErro(MSG_DOCUMENTO_OBRIGATORIO);
        toast({ title: 'Documento fiscal obrigatório', description: MSG_DOCUMENTO_OBRIGATORIO, variant: 'destructive' });
        return;
      }
      await salvar(false, next);
      return;
    }

    setAba('manual');
    toast({
      title: qtdFaltando
        ? `Texto analisado: ${qtdFaltando} ${qtdFaltando === 1 ? 'campo não identificado' : 'campos não identificados'}`
        : 'Confirme a unidade',
      description: qtdFaltando
        ? `Não conseguimos ler no texto — ${descreverPendencias(faltando)}. Preencha os campos em vermelho e clique em Cadastrar.`
        : `O texto menciona "${mencionada}", diferente da unidade selecionada (${destinoNome}). Confirme a unidade correta antes de cadastrar.`,
      variant: qtdFaltando ? 'destructive' : undefined,
    });
  };

  const salvar = async (ignorarDuplicidade: boolean, formOverride?: ContaFormState) => {
    if (saving) return;
    const formAtual = formOverride ?? form;
    const validation = validateContaForm(formAtual);
    // Novos lançamentos exigem a categoria oficial sempre que o catálogo da unidade estiver disponível.
    if (!isEdicao && catalogoOficial.length > 0 && !formAtual.categoria_oficial_id) {
      validation.categoria_oficial_id = 'Selecione a categoria oficial';
    }
    setErrors(validation);
    if (!isEdicao && docs.length === 0) {
      setDocsErro(MSG_DOCUMENTO_OBRIGATORIO);
      toast({ title: 'Documento fiscal obrigatório', description: MSG_DOCUMENTO_OBRIGATORIO, variant: 'destructive' });
      return;
    }
    if (Object.keys(validation).length > 0) {
      toast({
        title: 'Corrija antes de salvar',
        description: `${descreverPendencias(validation)}. Os campos estão destacados em vermelho no formulário.`,
        variant: 'destructive',
      });
      return;
    }

    if (!destinoId || (!isEdicao && !unidadeContaPermitida(destinoId, unidadesPermitidas))) {
      toast({
        title: 'Corrija antes de salvar',
        description: 'Motivo: escolha a unidade da conta no alto desta janela e tente novamente.',
        variant: 'destructive',
      });
      return;
    }

    setSaving(true);
    try {
      // Envia os anexos novos e mantém os já salvos
      const paths: string[] = [];
      const enviados: DocumentoFiscalItem[] = [];
      for (const d of docs) {
        if (d.path) {
          paths.push(d.path);
          enviados.push(d);
        } else if (d.file) {
          const path = await uploadContaArquivo(d.file, destinoId, 'documentos');
          paths.push(path);
          enviados.push({ ...d, path, file: undefined });
        }
      }
      setDocs(enviados);
      const payload: ContaFormPayload = {
        ...contaFormToPayload(formAtual, paths[0] ?? null),
        documentos_fiscais: paths,
        ...(isEdicao ? {} : { unidade_id: destinoId }),
      };

      if (isEdicao && contaEdicao) {
        await onAtualizar(contaEdicao.id, payload);
        toast({ title: 'Conta atualizada com sucesso.' });
        onOpenChange(false);
        return;
      }

      if (!ignorarDuplicidade) {
        const encontrados = await buscarDuplicidade({
          descricao: payload.descricao,
          valor: payload.valor,
          data_vencimento: payload.data_vencimento,
          codigo_pix: payload.codigo_pix,
          linha_digitavel: payload.linha_digitavel,
          numero_fatura: payload.numero_fatura,
          unidade_id: destinoId,
        });
        if (encontrados.length > 0) {
          setDuplicados(encontrados);
          setSaving(false);
          return;
        }
      }

      if (formAtual.categoria_oficial_id) {
        const { data, error } = await supabase.functions.invoke('evo-os-categorias', { body: { acao: 'validar_lancamento' } });
        if (error || !revalidacaoOficialPermiteLancamento(data?.resultado)) {
          throw new Error('Não foi possível revalidar a autorização do catálogo oficial. Nenhuma conta foi cadastrada; tente novamente.');
        }
      }

      const conta = await onCriar(payload);
      setDuplicados([]);
      setCriada(conta);

      // Recorrência: cadastra as parcelas seguintes (a primeira é a conta já criada).
      if (formAtual.recorrente && onCriarParcelas) {
        const datas = gerarDatasRecorrencia(
          payload.data_vencimento,
          formAtual.recorrencia_freq,
          Number(formAtual.recorrencia_qtd),
        ).slice(1);
        try {
          const qtd = await onCriarParcelas(payload, datas);
          toast({
            title: `Conta cadastrada com ${qtd + 1} parcelas.`,
            description: 'Anexe a nota ou cupom fiscal de cada próxima parcela quando chegar (Editar conta).',
          });
        } catch (error) {
          const { descricao } = descreverErroConta(error);
          toast({
            title: 'Conta cadastrada, mas as parcelas futuras falharam',
            description: `${descricao} Cadastre as próximas parcelas manualmente.`,
            variant: 'destructive',
          });
        }
      } else {
        toast({ title: 'Conta cadastrada com sucesso.' });
      }
    } catch (error) {
      const { titulo, descricao } = descreverErroConta(error, isEdicao ? 'atualizar' : 'salvar');
      toast({ title: titulo, description: descricao, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>{isEdicao ? 'Editar conta' : 'Nova Conta'}</DialogTitle>
          </DialogHeader>

          {criada ? (
            <SucessoConta
              conta={criada}
              unidadeNome={destinoNome}
              onVerConta={() => {
                onOpenChange(false);
                onVerConta(criada);
              }}
              onCadastrarOutra={() => {
                setCriada(null);
                setForm(emptyContaForm);
                setTexto('');
                setAvisoUnidade(null);
                setAba('manual');
                setErrors({});
                setDocs([]);
                setDocsErro(undefined);
              }}
              onFechar={() => onOpenChange(false)}
            />
          ) : (
            <>
              {!isEdicao && (
                <div className="space-y-1">
                  <Label>Unidade da conta *</Label>
                  <Select
                    value={unidadeSel ?? undefined}
                    onValueChange={(v) => { setUnidadeSel(v); setForm((prev) => ({ ...prev, categoria_oficial_id: "" })); }}
                    disabled={saving || unidadesPermitidas.length <= 1}
                  >
                    <SelectTrigger aria-label="Unidade da conta" className={cn(!unidadeSel && 'border-destructive')}>
                      <SelectValue placeholder="Escolha a unidade" />
                    </SelectTrigger>
                    <SelectContent>
                      {unidadesPermitidas.map((u) => (
                        <SelectItem key={u.id} value={u.id}>
                          {u.nome}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {outraUnidade && (
                    <p className="text-xs text-muted-foreground">
                      A conta será cadastrada em <strong>{destinoNome}</strong>. Para vê-la na lista depois, troque a
                      unidade no topo do sistema.
                    </p>
                  )}
                </div>
              )}

              {!isEdicao && (
                <Tabs value={aba} onValueChange={(v) => setAba(v as 'manual' | 'texto' | 'documento')}>
                  <TabsList className="grid w-full grid-cols-3 h-auto">
                    <TabsTrigger value="manual" className="whitespace-normal">Preencher manualmente</TabsTrigger>
                    <TabsTrigger value="documento" className="whitespace-normal">Importar documento</TabsTrigger>
                    <TabsTrigger value="texto" className="whitespace-normal">Importar por texto</TabsTrigger>
                  </TabsList>
                  <TabsContent value="manual" forceMount hidden aria-label="Preencher manualmente" />
                  <TabsContent value="documento" forceMount hidden aria-label="Importar documento" />
                  <TabsContent value="texto" forceMount hidden aria-label="Importar por texto" />
                </Tabs>
              )}

              {aba === 'documento' && !isEdicao ? (
                <ImportarDocumentoConta
                  key={`${open}-${importSessao}`}
                  unidadeId={destinoId}
                  unidadeNome={destinoNome}
                  canManage={canManage}
                  onCriar={onCriar}
                  onInserirImportada={onInserirImportada ?? onCriar}
                  buscarDuplicidade={buscarDuplicidade}
                  onConcluido={(conta, qtd) => {
                    setCriada(conta);
                    setImportSessao((n) => n + 1);
                    if (qtd > 1) toast({ title: `Conta cadastrada com ${qtd} parcelas, todas com o documento vinculado.` });
                  }}
                  onVerConta={(conta) => {
                    onOpenChange(false);
                    onVerConta(conta);
                  }}
                  onCancelar={() => onOpenChange(false)}
                />
              ) : (
              <>
              {aba === 'texto' && !isEdicao ? (
                <div className="flex-1 overflow-y-auto pr-1 space-y-3">
                  <p className="text-sm text-muted-foreground">
                    Cole abaixo as informações da conta. Se todos os dados forem identificados, a conta é cadastrada
                    automaticamente.
                  </p>
                  <Textarea
                    value={texto}
                    onChange={(e) => setTexto(e.target.value)}
                    rows={12}
                    className="font-mono text-xs"
                    placeholder={`EVO BOA VIAGEM\nDescrição: CONTA TIM\nVencimento: 15/04/2026\nValor: R$ 149,99\nPix:\n\n00020126940014br.gov.bcb.pix...`}
                  />
                  <DocumentosFiscaisInput docs={docs} setDocs={setDocsLimpo} error={docsErro} disabled={saving} />
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={analisarTexto}
                    disabled={saving}
                    className="w-full sm:w-auto"
                  >
                    {saving ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <Sparkles className="w-4 h-4 mr-2" />
                    )}
                    {saving ? 'Cadastrando...' : 'Analisar e cadastrar'}
                  </Button>

                </div>
              ) : (
              <div className="flex-1 overflow-y-auto pr-1">
                {avisoUnidade && (
                  <div className="mb-3 flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                    <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                    <span>
                      O texto menciona a unidade <strong>{avisoUnidade}</strong>, mas a conta será cadastrada em{' '}
                      <strong>{destinoNome}</strong>.
                    </span>
                  </div>
                )}
                <ContaFormFields
                  form={form}
                  setForm={setForm}
                  errors={errors}
                  unidadeNome={destinoNome}
                  permitirRecorrencia={!isEdicao}
                  ocultarUnidade={!isEdicao}
                  unidadeId={destinoId}
                />
                <div className="mt-4">
                  <DocumentosFiscaisInput docs={docs} setDocs={setDocsLimpo} error={docsErro} disabled={saving} />
                </div>

              </div>
              )}

              <div className="flex flex-col sm:flex-row gap-2 sm:justify-end pt-3 border-t">
                <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
                  Cancelar
                </Button>
                <Button
                  onClick={() => (aba === 'texto' && !isEdicao ? analisarTexto() : salvar(false))}
                  disabled={saving}
                >
                  {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  {isEdicao ? 'Salvar alterações' : 'Cadastrar conta'}
                </Button>
              </div>
              </>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>

      <DuplicidadeDialog
        open={duplicados.length > 0}
        duplicados={duplicados}
        canForce={canManage}
        saving={saving}
        onVerExistente={(conta) => {
          setDuplicados([]);
          onOpenChange(false);
          onVerConta(conta);
        }}
        onCancelar={() => setDuplicados([])}
        onCadastrarMesmoAssim={() => salvar(true)}
      />
    </>
  );
}
