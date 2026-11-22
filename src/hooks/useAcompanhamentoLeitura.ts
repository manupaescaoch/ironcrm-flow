import { useEffect, useRef, useState } from 'react';
import { lerAcompanhamento, type PedidoLeitura, type ResultadoLeitura } from '@/lib/acompanhamentoAlunosLeitura';

type Estado = { chave: string; resultado: ResultadoLeitura };
export function useAcompanhamentoLeitura(pedido: PedidoLeitura) {
  const [atualizacao, setAtualizacao] = useState(0);
  const [estado, setEstado] = useState<Estado | null>(null);
  const sequencia = useRef(0);
  const chave = JSON.stringify([pedido.usuarioId, pedido.unidadeId, pedido.aba, pedido.cursor, pedido.dias, pedido.inicio, pedido.fim, pedido.grupo, atualizacao]);
  useEffect(() => {
    const controller = new AbortController();
    const atual = ++sequencia.current;
    void lerAcompanhamento(pedido, controller.signal).then(resultado => {
      if (!controller.signal.aborted && atual === sequencia.current) setEstado({ chave, resultado });
    });
    return () => controller.abort();
    // Scalar key owns the request; no personal records are stored in browser storage/cache.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave]);
  return {
    carregando: estado?.chave !== chave,
    resultado: estado?.chave === chave ? estado.resultado : null,
    atualizar: () => setAtualizacao(value => value + 1),
  };
}