import { registroTecnicoValido, STATUS_TECNICOS, type RegistroTecnico, type StatusTecnico } from './fuTecnico';
import { registroGerencialValido, type RegistroGerencial } from './fuGerencial';
export type FormularioLab =
  | { tipo: 'tecnico'; etapa: 'M+7' | 'M+21'; status: StatusTecnico; registro: RegistroTecnico }
  | { tipo: 'gerencial'; etapa: 'M+15' | 'M+30'; status: StatusTecnico; registro: RegistroGerencial };
export interface ArquivoLab { id: string; nome: string; tipo: string; tamanho: number }
export type OperacaoLoteLab = { tipo: 'concluir' } | { tipo: 'arquivar'; valor: boolean } | { tipo: 'reatribuir'; responsavel: string } | { tipo: 'cancelar'; motivo: string };
export function validarFormularioLab(f: FormularioLab) {
  if (!STATUS_TECNICOS.some(s => s.value === f.status)) throw new Error('Situação do formulário inválida.');
  if (f.tipo !== 'tecnico' && f.tipo !== 'gerencial') throw new Error('Formulário inválido.');
  const etapas = f.tipo === 'tecnico' ? ['M+7', 'M+21'] : ['M+15', 'M+30'];
  if (!etapas.includes(f.etapa)) throw new Error('Etapa incompatível.');
  const valido = f.tipo === 'tecnico' ? registroTecnicoValido(f.status, f.registro) : registroGerencialValido(f.status, f.registro);
  if (!valido) throw new Error('Preencha data, responsável, canal e registro obrigatório.');
}