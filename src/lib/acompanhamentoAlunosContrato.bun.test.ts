import { describe, expect, test } from 'bun:test';
import { coletarPaginasOS, dataCalendario, leitoresPorAba, metadadosLeitura, normalizarAlunosDTO, normalizarAniversariosE2, normalizarRegioesE5, normalizarFollowupsDTO, normalizarRecursoTecnicoE1, unidadeOSDoCatalogo, prepararPedidoOS, type MetadadosLeitura } from './acompanhamentoAlunosContrato';

// Synthetic UUIDs/DTOs only; these are not OS rows or real permission sessions.
const U = '11111111-1111-4111-8111-111111111111';
const V = '22222222-2222-4222-8222-222222222222';
const ids = Array.from({ length: 11 }, (_, i) => `${String(i + 1).padStart(8, '0')}-1111-4111-8111-111111111111`);
const periodo = { start: '2026-11-01', end: '2026-11-21' };
const meta = (): MetadadosLeitura => ({ contract_version: '2.0', resource: 'birthdays', status: 'available', reference_date: '2026-11-21', period: null,
  updated_at: '2026-11-21T02:00:00-03:00', last_attempt_at: null, stale: false, reason_code: null,
  coverage: { authorized_unit_ids: [U], covered_unit_ids: [U], missing_unit_ids: [], complete: true }, pagination: { limit: 50, next_cursor: null, total: 1 } });
const aluno = () => ({ unit_id: U, student_uid: `${U}:9007199254740993`, abc_member_id: '9007199254740993', display_name: 'ALUNO SINTÉTICO',
  membership_uids: [`${U}:123`, `${U}:124`], is_active: true, active_reference_date: '2026-11-21', birth_date: '2000-02-29', phone_e164: '+5581999999999',
  birth_date_valid: true, phone_valid: true, birthday_date: '2027-02-28', birthday_year: 2027, age_on_birthday: 27, contact_status: null, contact_confirmed_at: null, updated_at: null });
const followup = () => ({ action_uid: `${U}:renewal:123`, unit_id: U, student_uid: `${U}:1`, membership_uid: `${U}:123`, technical_uid: null,
  teacher_uid: null, teacher_label: null, kind: 'renewal', due_date: '2026-11-21', days: 0, state: 'due', availability: 'available', source_updated_at: '2026-11-21T02:00:00-03:00' });

describe('contrato v2 — preparação inerte de E1–E5', () => {
  test('E1 permite apenas acompanhamento, máximo 10 IDs, sem truncar', () => {
    const p = prepararPedidoOS({ reader: 'E1', unit_ids: ids.slice(0, 10) }, ids);
    expect(p?.path).toBe('/functions/v1/abcevo-sync');
    expect(p && 'body' in p ? p.body : null).toEqual({ acao: 'acompanhamento', unit_ids: ids.slice(0, 10) });
    expect(prepararPedidoOS({ reader: 'E1', unit_ids: ids }, ids)).toBeNull();
    expect(prepararPedidoOS({ reader: 'E1', unit_ids: [U], acao: 'sync' }, [U])).toBeNull();
  });
  test('IDs duplicados são negados', () => {
    expect(prepararPedidoOS({ reader: 'E1', unit_ids: [U, U] }, [U])).toBeNull();
  });
  test('E2 só prepara a RPC de leitura', () => {
    expect(prepararPedidoOS({ reader: 'E2', unit_id: U }, [U])).toEqual({ reader: 'E2', method: 'POST', path: '/rest/v1/rpc/student_birthdays', body: { _unit: U } });
    expect(prepararPedidoOS({ reader: 'E2', unit_id: U, rpc: 'student_birthday_confirm' }, [U])).toBeNull();
  });
  test('E3 preserva contratos status 1,4,5, sem assumir status 3', () => {
    const p = prepararPedidoOS({ reader: 'E3', resource: 'abc_evo_contracts', unit_ids: [U] }, [U]);
    expect(p && 'query' in p ? p.query : null).toEqual({ select: 'unit_id,id_member_membership,id_member,nome,plano,inicio,fim,status,updated_at', order: 'unit_id,id_member_membership', ativo: 'eq.true', status: 'in.(1,4,5)', unit_id: `in.(${U})`, offset: 0, limit: 1000 });
  });
  test('E3 limita páginas em 1.000', () => {
    expect(prepararPedidoOS({ reader: 'E3', resource: 'abc_evo_active_members', unit_ids: [U], limit: 1001 }, [U])).toBeNull();
  });
  test('E3 exige janela para entradas e logs, e só extrai date de raw', () => {
    expect(prepararPedidoOS({ reader: 'E3', resource: 'abc_evo_entries', unit_ids: [U] }, [U])).toBeNull();
    const p = prepararPedidoOS({ reader: 'E3', resource: 'abc_evo_entries', unit_ids: [U], period: periodo }, [U]);
    expect(p && 'query' in p ? p.query.select : null).toBe('unit_id,id_member,data,entry_key,source_date:raw->>date');
    expect(p && 'query' in p && 'presenca_valida' in p.query ? p.query.presenca_valida : null).toBe('eq.true');
    expect(prepararPedidoOS({ reader: 'E3', resource: 'abc_evo_sync_logs', unit_ids: [U] }, [U])).toBeNull();
  });
  test('E4 aceita 3 unidades e 16 períodos, rejeita excessos', () => {
    const p = prepararPedidoOS({ reader: 'E4', unit_ids: ids.slice(0, 3), periods: Array(16).fill(periodo) }, ids);
    expect(p?.path).toBe('/functions/v1/comparison-local');
    expect(prepararPedidoOS({ reader: 'E4', unit_ids: ids.slice(0, 4), periods: [periodo] }, ids)).toBeNull();
    expect(prepararPedidoOS({ reader: 'E4', unit_ids: [U], periods: Array(17).fill(periodo) }, [U])).toBeNull();
  });
  test('E5 somente dias 7,14,21,30', () => {
    for (const days of [7, 14, 21, 30]) expect(prepararPedidoOS({ reader: 'E5', unit_id: U, days }, [U])?.path).toBe('/rest/v1/rpc/frequencia_ausentes_geo');
    expect(prepararPedidoOS({ reader: 'E5', unit_id: U, days: 8 }, [U])).toBeNull();
  });
  test('unidade fora do catálogo informado é recusada, não mapeia por nome', () => {
    expect(prepararPedidoOS({ reader: 'E2', unit_id: V }, [U])).toBeNull();
    expect(prepararPedidoOS({ reader: 'E2', unit_id: 'Setúbal' }, [U])).toBeNull();
  });
  test('E0, métodos de escrita, proxies e RPCs arbitrárias ficam excluídos', () => {
    expect(prepararPedidoOS({ reader: 'E0', unit_id: U, action: 'agenda' }, [U])).toBeNull();
    expect(prepararPedidoOS({ reader: 'E3', resource: 'abc_evo_connections', unit_ids: [U], select: '*' }, [U])).toBeNull();
    expect(prepararPedidoOS({ reader: 'E2', unit_id: U, method: 'PATCH' }, [U])).toBeNull();
  });
  test('datas inválidas e períodos invertidos recusados', () => {
    expect(dataCalendario('2026-02-29')).toBe(false);
    expect(dataCalendario('2024-02-29')).toBe(true);
    expect(dataCalendario('2026-13-01')).toBe(false);
    expect(prepararPedidoOS({ reader: 'E4', unit_ids: [U], periods: [{ start: '2026-11-21', end: '2026-11-01' }] }, [U])).toBeNull();
  });
  test('matriz documental distingue leitores, sem ativar cobertura', () => {
    expect(Object.keys(leitoresPorAba)).toHaveLength(9);
    expect(leitoresPorAba.renovacoes).toEqual(['E3']);
    expect(leitoresPorAba.aniversariantes).toEqual(['E2']);
    expect(leitoresPorAba.experiencia).toEqual(['E4']);
    expect(leitoresPorAba.comercial).toEqual(['CRM', 'E4']);
    expect(leitoresPorAba.operacao).toEqual(['E3']);
  });
});

describe('DTO proposto — cobertura, identidade e minimização', () => {
  test('IDs decimais string preservam precisão acima do limite JS', () => {
    expect(normalizarAlunosDTO([aluno()], meta(), true)?.[0].abc_member_id).toBe('9007199254740993');
    expect(normalizarAlunosDTO([{ ...aluno(), abc_member_id: Number('9007199254740993') }], meta(), true)).toBeNull();
  });
  test('não aceita identidade ausente/undefined nem chave por nome', () => {
    expect(normalizarAlunosDTO([{ ...aluno(), abc_member_id: 'undefined' }], meta(), true)).toBeNull();
    expect(normalizarAlunosDTO([{ ...aluno(), student_uid: 'ALUNO SINTÉTICO' }], meta(), true)).toBeNull();
  });
  test('várias matrículas permanecem distintas, sem vínculo nominal', () => {
    expect(normalizarAlunosDTO([aluno()], meta(), true)?.[0].membership_uids).toEqual([`${U}:123`, `${U}:124`]);
    expect(normalizarAlunosDTO([{ ...aluno(), membership_uids: ['PLANO ANUAL'] }], meta(), true)).toBeNull();
  });
  test('listagem geral omite nascimento, telefone e contato anual', () => {
    const a = normalizarAlunosDTO([aluno()], meta())?.[0];
    expect(a?.birth_date).toBeNull();
    expect(a?.phone_e164).toBeNull();
    expect(a?.contact_status).toBeNull();
  });
  test('DTO aniversário inclui campos válidos, nunca documento/raw/confirmed_by', () => {
    const a = normalizarAlunosDTO([{ ...aluno(), cpf: 'sintetico', raw: { segredo: 'sintetico' }, confirmed_by: 'sintetico', email: 'teste.invalid' }], meta(), true)?.[0];
    expect(a?.phone_e164).toBe('+5581999999999');
    expect(a?.birth_date).toBe('2000-02-29');
    expect(a).not.toHaveProperty('cpf');
    expect(a).not.toHaveProperty('raw');
    expect(a).not.toHaveProperty('confirmed_by');
    expect(a).not.toHaveProperty('email');
  });
  test('recusa enriquecimento de aniversário fora do recurso', () => {
    expect(normalizarAlunosDTO([aluno()], { ...meta(), resource: 'students' }, true)).toBeNull();
  });
  test('recusa data futura, telefone inválido e flags inválidas', () => {
    expect(normalizarAlunosDTO([{ ...aluno(), birth_date: '2027-01-01' }], meta(), true)).toBeNull();
    expect(normalizarAlunosDTO([{ ...aluno(), phone_e164: '999' }], meta(), true)).toBeNull();
    expect(normalizarAlunosDTO([{ ...aluno(), birth_date: null }], meta(), true)).toBeNull();
  });
  test('contato desconhecido continua null; parabenizado exige evidência', () => {
    expect(normalizarAlunosDTO([aluno()], meta(), true)?.[0].contact_status).toBeNull();
    expect(normalizarAlunosDTO([{ ...aluno(), contact_status: 'congratulated' }], meta(), true)).toBeNull();
  });
  test('estado ativo desconhecido não vira falso; ativo exige referência', () => {
    expect(normalizarAlunosDTO([{ ...aluno(), is_active: null, active_reference_date: null }], meta(), true)?.[0].is_active).toBeNull();
    expect(normalizarAlunosDTO([{ ...aluno(), active_reference_date: null }], meta(), true)).toBeNull();
  });
  test('dados de outra unidade e identidades duplicadas são rejeitados', () => {
    expect(normalizarAlunosDTO([{ ...aluno(), unit_id: V, student_uid: `${V}:9007199254740993` }], meta(), true)).toBeNull();
    expect(normalizarAlunosDTO([aluno(), aluno()], meta(), true)).toBeNull();
  });
  test('Rede incompleta é parcial, não total disponível', () => {
    const m = { ...meta(), coverage: { authorized_unit_ids: [U, V], covered_unit_ids: [U], missing_unit_ids: [V], complete: false } };
    expect(metadadosLeitura.safeParse(m).success).toBe(false);
    expect(metadadosLeitura.safeParse({ ...m, status: 'partial', reason_code: 'unit_unmapped' }).success).toBe(true);
  });
  test('cobertura inconsistente e fonte antiga não viram disponíveis', () => {
    expect(metadadosLeitura.safeParse({ ...meta(), stale: true }).success).toBe(false);
    expect(metadadosLeitura.safeParse({ ...meta(), coverage: { ...meta().coverage, missing_unit_ids: [U] } }).success).toBe(false);
  });
  test('razão textual upstream não entra no envelope', () => {
    expect(metadadosLeitura.safeParse({ ...meta(), reason_code: 'texto privado remoto' }).success).toBe(false);
  });
  test('paginação proposta padrão 50 e máximo 200, total não deduzido', () => {
    expect(metadadosLeitura.safeParse(meta()).success).toBe(true);
    expect(metadadosLeitura.safeParse({ ...meta(), pagination: { limit: 200, total: null, next_cursor: null } }).success).toBe(true);
    expect(metadadosLeitura.safeParse({ ...meta(), pagination: { limit: 201, total: null, next_cursor: null } }).success).toBe(false);
  });
  test('teacher_uid fica null; nome de professor não vira ID', () => {
    expect(normalizarFollowupsDTO([{ ...followup(), teacher_label: 'PROFESSOR TESTE' }], meta())?.[0].teacher_uid).toBeNull();
    expect(normalizarFollowupsDTO([{ ...followup(), teacher_uid: 'PROFESSOR TESTE' }], meta())).toBeNull();
  });
  test('renovação exige contrato inequívoco; treino exige ID técnico', () => {
    expect(normalizarFollowupsDTO([{ ...followup(), membership_uid: null }], meta())).toBeNull();
    expect(normalizarFollowupsDTO([{ ...followup(), kind: 'workout', technical_uid: null }], meta())).toBeNull();
  });
});

describe('paginação REST preparada — nenhuma rede', () => {
  test('2.501 registros são lidos até página curta, sem truncar total', async () => {
    const source = Array.from({ length: 2501 }, (_, i) => i);
    const offsets: number[] = [];
    const result = await coletarPaginasOS(async (offset, limit) => { offsets.push(offset); return { rows: source.slice(offset, offset + limit), reference: 'foto-teste', complete: true }; });
    expect(result?.rows).toHaveLength(2501);
    expect(offsets).toEqual([0, 1000, 2000]);
  });
  test('erro intermediário descarta páginas anteriores', async () => {
    const result = await coletarPaginasOS(async offset => { if (offset) throw new Error('privado'); return { rows: Array(1000).fill(1), reference: 'foto', complete: true }; });
    expect(result).toBeNull();
  });
  test('mudança de foto invalida a leitura inteira', async () => {
    expect(await coletarPaginasOS(async offset => ({ rows: offset ? [] : Array(1000).fill(1), reference: offset ? 'outra-foto' : 'foto', complete: true }))).toBeNull();
  });
  test('limite atingido sem término e cobertura ausente não viram zero', async () => {
    expect(await coletarPaginasOS(async () => ({ rows: [1], reference: 'foto', complete: true }), 1, 2)).toBeNull();
    expect(await coletarPaginasOS(async () => ({ rows: [], reference: 'foto', complete: false }))).toBeNull();
    expect(await coletarPaginasOS(async () => ({ rows: [], reference: 'foto', complete: true }))).toEqual({ rows: [], reference: 'foto' });
  });
});

describe('divergências do contrato anexado — sem integração real', () => {
  test('entradas físicas usam limites de dia Recife, não meia-noite UTC', () => {
    const p = prepararPedidoOS({ reader: 'E3', resource: 'abc_evo_entries', unit_ids: [U], period: periodo }, [U]);
    expect(p && 'query' in p && 'and' in p.query ? p.query.and : null).toBe('(data.gte.2026-11-01T00:00:00-03:00,data.lt.2026-11-22T00:00:00-03:00)');
  });
  test('catálogo ambíguo ou nominal não autoriza atribuição', () => {
    expect(unidadeOSDoCatalogo(U, [{ crm_unit_id: U, os_unit_id: V }])).toBe(V);
    expect(unidadeOSDoCatalogo(U, [{ crm_unit_id: U, os_unit_id: V }, { crm_unit_id: U, os_unit_id: U }])).toBeNull();
    expect(unidadeOSDoCatalogo(U, [{ crm_unit_id: U, os_unit_id: 'setubal' }])).toBeNull();
  });
  const tecnico = () => ({ unit_id: U, id_member: '9007199254740993', id: '12', expires: null, trainer: 'PROFESSOR TESTE', raw: {}, ultimo_erro: 'privado' });
  test('E1 conserva ID técnico e validade desconhecida sem professor inventado', () => {
    const r = normalizarRecursoTecnicoE1({ status: 'ok', records: [tecnico()], pages: 1 }, U, 'workout');
    expect(r.records[0]).toEqual({ unit_id: U, student_uid: `${U}:9007199254740993`, technical_uid: `${U}:workout:12`, due_date: null, teacher_uid: null, teacher_label: 'PROFESSOR TESTE' });
  });
  test('E1 limite de 20 páginas sem término é indisponível', () => {
    expect(normalizarRecursoTecnicoE1({ status: 'ok', records: [], pages: 20 }, U, 'assessment')).toEqual({ status: 'unavailable', reason_code: 'incomplete_source', records: [] });
  });
  test('E1 falha de recurso e records ausentes não viram zero', () => {
    expect(normalizarRecursoTecnicoE1({ status: 'indisponivel', records: [] }, U, 'workout').status).toBe('unavailable');
    expect(normalizarRecursoTecnicoE1({ status: 'ok' }, U, 'workout').status).toBe('unavailable');
    expect(normalizarRecursoTecnicoE1({ status: 'ok', records: [], pages: 0 }, U, 'assessment').status).toBe('available');
  });
  test('E1 IDs undefined, duplicados ou de outra unidade bloqueiam o recurso', () => {
    for (const records of [[{ ...tecnico(), id: 'undefined' }], [tecnico(), tecnico()], [{ ...tecnico(), unit_id: V }]]) {
      expect(normalizarRecursoTecnicoE1({ status: 'ok', records }, U, 'workout').status).toBe('unavailable');
    }
  });
});

describe('formatos brutos E2/E5 conferidos no snapshot OS — não integração real', () => {
  const estudante = () => ({ unit_id: U, id_member: '9007199254740993', nome: 'SINTÉTICO', birth_date: '2000-02-29', telefone: '(81) 99999-9999', updated_at: null });
  test('E2 conserva decimal e converte ocorrência bissexta/telefone pelas regras do OS', () => {
    const rows = normalizarAniversariosE2({ students: [estudante()], contacts: [] }, meta());
    expect(rows?.[0].student_uid).toBe(`${U}:9007199254740993`);
    expect(rows?.[0].birthday_date).toBe('2027-02-28');
    expect(rows?.[0].age_on_birthday).toBe(27);
    expect(rows?.[0].phone_e164).toBe('+5581999999999');
    expect(rows?.[0].membership_uids).toEqual([]);
  });
  test('E2 nascimento futuro/inválido e telefone inválido viram null, não correção no OS', () => {
    const rows = normalizarAniversariosE2({ students: [{ ...estudante(), birth_date: '2026-02-29', telefone: '123' }], contacts: [] }, meta());
    expect(rows?.[0].birth_date).toBeNull();
    expect(rows?.[0].phone_e164).toBeNull();
    expect(rows?.[0].contact_status).toBeNull();
    expect(normalizarAniversariosE2({ students: [{ ...estudante(), birth_date: '2027-01-01' }], contacts: [] }, meta())?.[0].birth_date).toBeNull();
  });
  test('E2 contato anual ausente é desconhecido; array completo vazio significa pendente', () => {
    expect(normalizarAniversariosE2({ students: [estudante()] }, meta())?.[0].contact_status).toBeNull();
    expect(normalizarAniversariosE2({ students: [estudante()], contacts: [] }, meta())?.[0].contact_status).toBe('pending');
    const rows = normalizarAniversariosE2({ students: [estudante()], contacts: [{ id_member: estudante().id_member, year: 2027, confirmed_at: '2026-11-21T10:00:00Z', confirmed_by: 'omitido' }] }, meta());
    expect(rows?.[0].contact_status).toBe('congratulated');
    expect(rows?.[0]).not.toHaveProperty('confirmed_by');
  });
  test('E2 contato de outro ano não confirma a próxima ocorrência', () => {
    expect(normalizarAniversariosE2({ students: [estudante()], contacts: [{ id_member: estudante().id_member, year: 2026, confirmed_at: '2026-02-28T10:00:00Z' }] }, meta())?.[0].contact_status).toBe('pending');
  });
  test('E2 recusa unidade cruzada, ID arredondado e duplicatas', () => {
    for (const students of [[{ ...estudante(), unit_id: V }], [{ ...estudante(), id_member: Number('9007199254740993') }], [estudante(), estudante()]]) {
      expect(normalizarAniversariosE2({ students, contacts: [] }, meta())).toBeNull();
    }
  });
  test('E2 processa a RPC integral sem truncar na paginação visual de 200', () => {
    const students = Array.from({ length: 2501 }, (_, i) => ({ ...estudante(), id_member: String(i + 1), cpf: 'omitido', raw: { segredo: 'omitido' } }));
    const rows = normalizarAniversariosE2({ students, contacts: [] }, meta());
    expect(rows).toHaveLength(2501);
    expect(rows?.[0]).not.toHaveProperty('cpf');
    expect(rows?.[0]).not.toHaveProperty('raw');
  });
  const geo = () => ({ disponivel: true, dias: 7, periodo_inicio: '2026-11-14', periodo_fim: '2026-11-20', cobertura_inicio: '2026-10-01',
    ativos: 20, ausentes: 8, sem_bairro: 0, sem_cep: 0, sem_distancia: 20, unidade_localizada: false,
    regioes: [{ regiao: 'REGIÃO SINTÉTICA', ativos: 20, ausentes: null }], faixas: [{ faixa: 'Até 1 km', ativos: 0, ausentes: null }],
    lista: [{ nome: 'NÃO REPASSAR', endereco: 'NÃO REPASSAR', cep: '00000000', distancia_km: 1 }], endereco_autorizado: true });
  test('E5 nunca repassa lista, endereço, CEP ou permissão de endereço', () => {
    const r = normalizarRegioesE5(geo(), 7, '2026-11-21');
    expect(r.status).toBe('available');
    expect(r.data).not.toHaveProperty('lista');
    expect(r.data).not.toHaveProperty('endereco_autorizado');
    expect(r.data?.sem_distancia).toBe(20);
    expect(r.data?.regioes[0].ausentes).toBeNull();
  });
  test('E5 aplica proteção dos grupos pequenos sem inventar zero', () => {
    const r = normalizarRegioesE5({ ...geo(), regioes: [{ regiao: 'PEQUENO', ativos: 4, ausentes: 2 }] }, 7, '2026-11-21');
    expect(r.data?.regioes[0].ausentes).toBeNull();
  });
  test('E5 recusa intervalo diferente, janela sem cobertura e recurso indisponível', () => {
    for (const patch of [{ dias: 14 }, { periodo_fim: '2026-11-21' }, { cobertura_inicio: '2026-11-15' }, { disponivel: false }, { ausentes: 21 }]) {
      expect(normalizarRegioesE5({ ...geo(), ...patch }, 7, '2026-11-21').status).toBe('unavailable');
    }
  });
  test('E5 agregados inconsistentes e repetidos invalidam o resultado', () => {
    expect(normalizarRegioesE5({ ...geo(), regioes: [{ regiao: 'R', ativos: 10, ausentes: 11 }] }, 7, '2026-11-21').status).toBe('unavailable');
    expect(normalizarRegioesE5({ ...geo(), regioes: [geo().regioes[0], geo().regioes[0]] }, 7, '2026-11-21').status).toBe('unavailable');
  });
});