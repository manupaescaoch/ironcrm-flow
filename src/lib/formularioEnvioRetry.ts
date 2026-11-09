/**
 * Repete o pedido de aviso ao grupo quando a chamada falha (rede ou erro do servidor).
 * É seguro repetir: o servidor reserva um único envio por resposta e responde
 * "duplicado"/"em andamento" sem mandar outra mensagem.
 */
export type ResultadoChamada = { ok: boolean; definitivo?: boolean };

export async function comNovasTentativas(
  chamar: () => Promise<ResultadoChamada>,
  tentativas = 3,
  esperaMs = 1500,
  esperar: (ms: number) => Promise<void> = (ms) => new Promise((r) => setTimeout(r, ms)),
): Promise<boolean> {
  for (let i = 0; i < tentativas; i++) {
    let r: ResultadoChamada;
    try {
      r = await chamar();
    } catch {
      r = { ok: false };
    }
    if (r.ok) return true;
    if (r.definitivo) return false;
    if (i < tentativas - 1) await esperar(esperaMs * (i + 1));
  }
  return false;
}

/** 400/401/403/429 não melhoram repetindo; só falhas de rede e 5xx são repetidas. */
export function falhaDefinitiva(status: number | undefined): boolean {
  return status !== undefined && status >= 400 && status < 500;
}
