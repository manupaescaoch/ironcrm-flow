import { useEffect, useRef, useState } from 'react';
import { lerAcompanhamento, type PedidoLeitura, type ResultadoLeitura } from '@/lib/acompanhamentoAlunosLeitura';

type Estado = { chave: string; resultado: ResultadoLeitura };
export function useAcompanhamentoLeitura(pedido: PedidoLeitura, ativo = true) {
  const [atualizacao, setAtualizacao] = useState(0);
  const [estado, setEstado] = useState<Estado | null>(null);
  const sequencia = useRef(0);
  const forcar = useRef(false);
  const chave = JSON.stringify([pedido.usuarioId, pedido.unidadeId, pedido.aba, pedido.cursor, pedido.dias, pedido.inicio, pedido.fim, pedido.grupo, atualizacao]);
  useEffect(() => {
    if (!ativo) return;
    const controller = new AbortController();
    const atual = ++sequencia.current;
    setEstado(null);
    const renovar = forcar.current;
    forcar.current = false;
    void lerAcompanhamento(pedido, controller.signal, renovar).then(resultado => {
      if (!controller.signal.aborted && atual === sequencia.current) setEstado({ chave, resultado });
    }).catch(() => {
      if (!controller.signal.aborted && atual === sequencia.current) setEstado({ chave, resultado: { estado: 'erro', motivo: 'falha_leitura' } });
    });
    return () => controller.abort();
    // Scalar key owns the request; no personal records are stored in browser storage/cache.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave, ativo]);
  return {
    carregando: estado?.chave !== chave,
    resultado: estado?.chave === chave ? estado.resultado : null,
    atualizar: () => { forcar.current = true; setAtualizacao(value => value + 1); },
  };
}