/**
 * Janela de envio dos avisos de FU aos grupos do Telegram (Gerente, Recepção, Coordenador).
 * Fuso America/Recife; segunda a sexta, 08:00–17:59, exceto feriados.
 * Fora da janela nada é enviado nem reservado: a tarefa continua pendente e a
 * próxima execução dentro da janela (08:00 do próximo dia útil) a processa.
 */
export type MotivoForaJanela = 'fim_de_semana' | 'feriado' | 'fora_do_horario';
export const FU_HORA_INICIO = 8;
export const FU_HORA_FIM = 18; // exclusivo: último minuto permitido 17:59

function partesRecife(now: Date) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Recife', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(now).map((x) => [x.type, x.value]));
  return { dia: `${p.year}-${p.month}-${p.day}`, hora: Number(p.hour) };
}

function pascoa(ano: number): Date {
  const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31), dia = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(ano, mes - 1, dia));
}
const iso = (d: Date) => d.toISOString().slice(0, 10);
const somar = (d: Date, n: number) => new Date(d.getTime() + n * 86400000);

// Nacionais, Pernambuco (06/03) e Recife (24/06, 16/07, 08/12).
const FIXOS = ['01-01', '03-06', '04-21', '05-01', '06-24', '07-16', '09-07', '10-12', '11-02', '11-15', '11-20', '12-08', '12-25'];

export function feriadosFu(ano: number): Set<string> {
  const p = pascoa(ano);
  return new Set([
    ...FIXOS.map((md) => `${ano}-${md}`),
    iso(somar(p, -48)), iso(somar(p, -47)), // Carnaval (segunda e terça)
    iso(somar(p, -2)), // Sexta-feira Santa
    iso(somar(p, 60)), // Corpus Christi
  ]);
}

export function isDiaUtilFu(dia: string): boolean {
  const semana = new Date(`${dia}T12:00:00Z`).getUTCDay();
  return semana >= 1 && semana <= 5 && !feriadosFu(Number(dia.slice(0, 4))).has(dia);
}

export function janelaEnvioFu(now: Date): { permitido: boolean; dia: string; motivo?: MotivoForaJanela } {
  const { dia, hora } = partesRecife(now);
  const semana = new Date(`${dia}T12:00:00Z`).getUTCDay();
  if (semana === 0 || semana === 6) return { permitido: false, dia, motivo: 'fim_de_semana' };
  if (feriadosFu(Number(dia.slice(0, 4))).has(dia)) return { permitido: false, dia, motivo: 'feriado' };
  if (hora < FU_HORA_INICIO || hora >= FU_HORA_FIM) return { permitido: false, dia, motivo: 'fora_do_horario' };
  return { permitido: true, dia };
}
