import { afterEach, expect, setDefaultTimeout, test } from 'bun:test';
import { PGlite } from '@electric-sql/pglite';
import { readFile } from 'node:fs/promises';

const u = '00000000-0000-0000-0000-000000000000';
const coord = '11111111-1111-4111-8111-111111111111';
const lead = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const tec = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1';
const ger = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2';
const mat = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3';
const TRAVA_ANTIGA = `CREATE FUNCTION public.fu_tecnico_proteger_confirmacao() RETURNS trigger LANGUAGE plpgsql AS $f$ BEGIN
 IF auth.uid() IS NOT NULL AND pg_trigger_depth()=1 AND NEW.fu_tecnico_confirmado_em IS DISTINCT FROM OLD.fu_tecnico_confirmado_em THEN RAISE EXCEPTION 'Confirmação de envio é registrada pelo Telegram autorizado.'; END IF; RETURN NEW; END $f$;`;
let db: PGlite;
setDefaultTimeout(30000);

async function montar(novaTrava: boolean) {
  db = new PGlite();
  await db.exec(`
    CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role; CREATE SCHEMA auth;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    CREATE TABLE auth.users(id uuid,email text,raw_user_meta_data jsonb);
    CREATE TABLE public.user_roles(user_id uuid,role text);
    CREATE TABLE public.user_unidades(user_id uuid,unidade_id uuid);
    CREATE TABLE public.cronograma_funcionarios(id serial,user_id uuid,unidade_id uuid,nome text,ativo boolean);
    CREATE TABLE public.leads(id uuid,ativo boolean,is_matriculado boolean,unidade_id uuid);
    CREATE TABLE public.tasks(id uuid,unidade_id uuid,status text,prazo date,notificado_24h boolean,notificado_prazo boolean,recorrencia text,recorrencia_fim date,
      fu_tecnico_etapa text,fu_tecnico_status text,fu_tecnico_lead_id uuid,fu_tecnico_confirmado_em timestamptz,fu_tecnico_confirmado_por uuid,fu_tecnico_confirmado_telegram_id bigint,fu_tecnico_confirmado_nome text,fu_tecnico_telegram_chat_id bigint,fu_tecnico_telegram_message_id bigint,
      fu_gerencial_confirmado_em timestamptz,fu_gerencial_confirmado_por uuid,fu_gerencial_confirmado_telegram_id bigint,fu_gerencial_confirmado_nome text,fu_gerencial_telegram_chat_id bigint,fu_gerencial_telegram_message_id bigint,
      fu_matriculados_matricula_id uuid,fu_matriculados_lead_id uuid,fu_matriculados_confirmado_em timestamptz,fu_matriculados_confirmado_nome text);
    CREATE FUNCTION public.has_role(a uuid,r text) RETURNS boolean LANGUAGE sql AS $$ SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=a AND role=r) $$;
    CREATE FUNCTION public.fu_confirmador_liberado(a uuid,x uuid) RETURNS boolean LANGUAGE sql AS $$ SELECT a IS NOT NULL $$;
    CREATE FUNCTION public.fu_gerencial_proteger_confirmacao() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RETURN NEW; END $$;
    CREATE FUNCTION public.fu_matriculados_proteger() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RETURN NEW; END $$;
    ${TRAVA_ANTIGA}
    CREATE TRIGGER t1 BEFORE UPDATE ON public.tasks FOR EACH ROW EXECUTE FUNCTION public.fu_tecnico_proteger_confirmacao();
    CREATE TRIGGER t2 BEFORE UPDATE ON public.tasks FOR EACH ROW EXECUTE FUNCTION public.fu_gerencial_proteger_confirmacao();
    CREATE TRIGGER t3 BEFORE INSERT OR UPDATE OR DELETE ON public.tasks FOR EACH ROW EXECUTE FUNCTION public.fu_matriculados_proteger();
    -- Função autorizada genérica (representa as funções do CRM que rodam com privilégio do dono).
    CREATE FUNCTION public.crm_autorizado(p uuid, col text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$ BEGIN EXECUTE format('UPDATE public.tasks SET %I=now() WHERE id=$1', col) USING p; END $$;
    INSERT INTO auth.users VALUES ('${coord}','fabio@x','{}');
    INSERT INTO public.user_roles VALUES ('${coord}','coordenador');
    INSERT INTO public.user_unidades VALUES ('${coord}','${u}');
    INSERT INTO public.cronograma_funcionarios(user_id,unidade_id,nome,ativo) VALUES ('${coord}','${u}','FÁBIO',true);
    INSERT INTO public.leads VALUES ('${lead}',true,true,'${u}');
    INSERT INTO public.tasks(id,unidade_id,status,fu_tecnico_etapa,fu_tecnico_status,fu_tecnico_lead_id) VALUES ('${tec}','${u}','a_fazer','M+7','pendente','${lead}');
    INSERT INTO public.tasks(id,unidade_id,status) VALUES ('${ger}','${u}','a_fazer');
    INSERT INTO public.tasks(id,unidade_id,status,fu_matriculados_matricula_id,fu_matriculados_lead_id) VALUES ('${mat}','${u}','a_fazer','${lead}','${lead}');
    GRANT USAGE ON SCHEMA auth TO authenticated; GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
  `);
  await db.exec(await readFile('drizzle/migrations/0084_fu_tecnico_confirmar_crm.sql', 'utf8'));
  if (novaTrava) await db.exec(await readFile(process.env.TRAVA_SQL ?? 'drizzle/migrations/0107_fu_trava_confirmacao_crm.sql', 'utf8'));
  // Sessão igual à do CRM: usuário autenticado, sem privilégio de dono.
  await db.exec(`SELECT set_config('request.jwt.claim.sub','${coord}',false); SET ROLE authenticated;`);
}

afterEach(async () => { await db.close(); });
const confirmarCrm = () => db.query<{ r: any }>('select public.fu_tecnico_confirmar_crm($1) r', [tec]);

test('trava antiga barrava o Enviado do coordenador pelo CRM (falha reproduzida)', async () => {
  await montar(false);
  await expect(confirmarCrm()).rejects.toThrow('registrada pelo Telegram autorizado');
});

test('coordenador marca Enviado pelo CRM e fica registrado com o nome dele', async () => {
  await montar(true);
  expect((await confirmarCrm()).rows[0].r).toEqual({ ok: true, duplicado: false, responsavel: 'FÁBIO' });
  const { rows } = await db.query<{ por: string; nome: string }>('select fu_tecnico_confirmado_por por, fu_tecnico_confirmado_nome nome from public.tasks where id=$1', [tec]);
  expect(rows[0]).toEqual({ por: coord, nome: 'FÁBIO' });
  expect((await confirmarCrm()).rows[0].r.duplicado).toBe(true);
});

test('quem não é coordenação ou gestão da unidade continua sem confirmar', async () => {
  await montar(true);
  await db.exec(`RESET ROLE; DELETE FROM public.user_roles; SET ROLE authenticated;`);
  expect((await confirmarCrm()).rows[0].r).toEqual({ ok: false, erro: 'Sem permissão nesta unidade.' });
});

test('gravação direta na tabela continua bloqueada nos três FU', async () => {
  await montar(true);
  await expect(db.query('update public.tasks set fu_tecnico_confirmado_em=now() where id=$1', [tec])).rejects.toThrow('CRM ou Telegram autorizado');
  await expect(db.query('update public.tasks set fu_gerencial_confirmado_em=now() where id=$1', [ger])).rejects.toThrow('CRM ou Telegram autorizado');
  await expect(db.query('update public.tasks set fu_matriculados_confirmado_em=now() where id=$1', [mat])).rejects.toThrow('CRM ou Telegram autorizado');
  await expect(db.query("update public.tasks set status='concluida' where id=$1", [mat])).rejects.toThrow('Confirme o envio antes de concluir');
});

test('função autorizada do CRM confirma FU do gerente e da recepção', async () => {
  await montar(true);
  await db.query('select public.crm_autorizado($1,$2)', [ger, 'fu_gerencial_confirmado_em']);
  await db.query('select public.crm_autorizado($1,$2)', [mat, 'fu_matriculados_confirmado_em']);
  const { rows } = await db.query<{ n: number }>('select count(*)::int n from public.tasks where coalesce(fu_gerencial_confirmado_em,fu_matriculados_confirmado_em) is not null');
  expect(rows[0].n).toBe(2);
});
