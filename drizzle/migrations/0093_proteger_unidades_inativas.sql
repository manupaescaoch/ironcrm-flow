CREATE TABLE public.unidade_operacao_auditoria (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unidade_id uuid NOT NULL REFERENCES public.unidades(id),
  ativo_anterior boolean NOT NULL,
  ativo_novo boolean NOT NULL,
  motivo text NOT NULL,
  backup_arquivo text,
  backup_sha256 text,
  leads_exportados integer NOT NULL DEFAULT 0,
  historicos_exportados integer NOT NULL DEFAULT 0,
  alterado_por uuid,
  alterado_por_nome text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.unidade_operacao_auditoria TO authenticated;
GRANT ALL ON public.unidade_operacao_auditoria TO service_role;
ALTER TABLE public.unidade_operacao_auditoria ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Administrador geral consulta mudanças de status"
ON public.unidade_operacao_auditoria FOR SELECT TO authenticated
USING (public.seguranca_admin_geral(auth.uid()));

CREATE OR REPLACE FUNCTION public.unidade_esta_ativa(p_unidade_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE((SELECT ativo FROM public.unidades WHERE id = p_unidade_id), false);
$$;
REVOKE EXECUTE ON FUNCTION public.unidade_esta_ativa(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.unidade_esta_ativa(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.bloquear_operacao_unidade_inativa()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP IN ('UPDATE', 'DELETE') AND OLD.unidade_id IS NOT NULL AND NOT public.unidade_esta_ativa(OLD.unidade_id) THEN
    RAISE EXCEPTION 'unidade_inativa: novas operações estão bloqueadas; histórico permanece preservado' USING ERRCODE = '23514';
  END IF;
  IF TG_OP IN ('INSERT', 'UPDATE') AND NEW.unidade_id IS NOT NULL AND NOT public.unidade_esta_ativa(NEW.unidade_id) THEN
    RAISE EXCEPTION 'unidade_inativa: novas operações estão bloqueadas; histórico permanece preservado' USING ERRCODE = '23514';
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; ELSE RETURN NEW; END IF;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.bloquear_operacao_unidade_inativa() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.bloquear_operacao_unidade_inativa() TO authenticated, service_role;

CREATE TRIGGER bloquear_unidade_inativa BEFORE INSERT OR UPDATE OR DELETE ON public.leads FOR EACH ROW EXECUTE FUNCTION public.bloquear_operacao_unidade_inativa();
CREATE TRIGGER bloquear_unidade_inativa BEFORE INSERT OR UPDATE OR DELETE ON public.interacoes FOR EACH ROW EXECUTE FUNCTION public.bloquear_operacao_unidade_inativa();
CREATE TRIGGER bloquear_unidade_inativa BEFORE INSERT OR UPDATE OR DELETE ON public.follow_ups FOR EACH ROW EXECUTE FUNCTION public.bloquear_operacao_unidade_inativa();
CREATE TRIGGER bloquear_unidade_inativa BEFORE INSERT OR UPDATE OR DELETE ON public.nps_convites FOR EACH ROW EXECUTE FUNCTION public.bloquear_operacao_unidade_inativa();
CREATE TRIGGER bloquear_unidade_inativa BEFORE INSERT OR UPDATE OR DELETE ON public.nps_convites_turnos FOR EACH ROW EXECUTE FUNCTION public.bloquear_operacao_unidade_inativa();
CREATE TRIGGER bloquear_unidade_inativa BEFORE INSERT OR UPDATE OR DELETE ON public.nps_respostas FOR EACH ROW EXECUTE FUNCTION public.bloquear_operacao_unidade_inativa();
CREATE TRIGGER bloquear_unidade_inativa BEFORE INSERT OR UPDATE OR DELETE ON public.tasks FOR EACH ROW EXECUTE FUNCTION public.bloquear_operacao_unidade_inativa();
CREATE TRIGGER bloquear_unidade_inativa BEFORE INSERT OR UPDATE OR DELETE ON public.rotinas FOR EACH ROW EXECUTE FUNCTION public.bloquear_operacao_unidade_inativa();
CREATE TRIGGER bloquear_unidade_inativa BEFORE INSERT OR UPDATE OR DELETE ON public.rotina_execucoes FOR EACH ROW EXECUTE FUNCTION public.bloquear_operacao_unidade_inativa();
CREATE TRIGGER bloquear_unidade_inativa BEFORE INSERT OR UPDATE OR DELETE ON public.cronograma_atividades FOR EACH ROW EXECUTE FUNCTION public.bloquear_operacao_unidade_inativa();
CREATE TRIGGER bloquear_unidade_inativa BEFORE INSERT OR UPDATE OR DELETE ON public.cronograma_envios FOR EACH ROW EXECUTE FUNCTION public.bloquear_operacao_unidade_inativa();
CREATE TRIGGER bloquear_unidade_inativa BEFORE INSERT OR UPDATE OR DELETE ON public.cronograma_funcionarios FOR EACH ROW EXECUTE FUNCTION public.bloquear_operacao_unidade_inativa();
CREATE TRIGGER bloquear_unidade_inativa BEFORE INSERT OR UPDATE OR DELETE ON public.gestao_metas FOR EACH ROW EXECUTE FUNCTION public.bloquear_operacao_unidade_inativa();
CREATE TRIGGER bloquear_unidade_inativa BEFORE INSERT OR UPDATE OR DELETE ON public.gestao_lancamentos_semanais FOR EACH ROW EXECUTE FUNCTION public.bloquear_operacao_unidade_inativa();
CREATE TRIGGER bloquear_unidade_inativa BEFORE INSERT OR UPDATE OR DELETE ON public.operacao_contatos_retencao FOR EACH ROW EXECUTE FUNCTION public.bloquear_operacao_unidade_inativa();
CREATE TRIGGER bloquear_unidade_inativa BEFORE INSERT OR UPDATE OR DELETE ON public.contato_execucoes FOR EACH ROW EXECUTE FUNCTION public.bloquear_operacao_unidade_inativa();
CREATE TRIGGER bloquear_unidade_inativa BEFORE INSERT OR UPDATE OR DELETE ON public.experimental_presenca_telegram FOR EACH ROW EXECUTE FUNCTION public.bloquear_operacao_unidade_inativa();
CREATE TRIGGER bloquear_unidade_inativa BEFORE INSERT OR UPDATE OR DELETE ON public.whatsapp_conversations FOR EACH ROW EXECUTE FUNCTION public.bloquear_operacao_unidade_inativa();
CREATE TRIGGER bloquear_unidade_inativa BEFORE INSERT OR UPDATE OR DELETE ON public.whatsapp_messages FOR EACH ROW EXECUTE FUNCTION public.bloquear_operacao_unidade_inativa();
CREATE TRIGGER bloquear_unidade_inativa BEFORE INSERT OR UPDATE OR DELETE ON public.ops_execucoes FOR EACH ROW EXECUTE FUNCTION public.bloquear_operacao_unidade_inativa();
CREATE TRIGGER bloquear_unidade_inativa BEFORE INSERT OR UPDATE OR DELETE ON public.formulario_lembretes FOR EACH ROW EXECUTE FUNCTION public.bloquear_operacao_unidade_inativa();
CREATE TRIGGER bloquear_unidade_inativa BEFORE INSERT OR UPDATE OR DELETE ON public.formulario_respostas FOR EACH ROW EXECUTE FUNCTION public.bloquear_operacao_unidade_inativa();
CREATE TRIGGER bloquear_unidade_inativa BEFORE INSERT OR UPDATE OR DELETE ON public.formularios FOR EACH ROW EXECUTE FUNCTION public.bloquear_operacao_unidade_inativa();
CREATE TRIGGER bloquear_unidade_inativa BEFORE INSERT OR UPDATE OR DELETE ON public.anamneses_experimental FOR EACH ROW EXECUTE FUNCTION public.bloquear_operacao_unidade_inativa();
CREATE TRIGGER bloquear_unidade_inativa BEFORE INSERT OR UPDATE OR DELETE ON public.agente_atendimentos FOR EACH ROW EXECUTE FUNCTION public.bloquear_operacao_unidade_inativa();
CREATE TRIGGER bloquear_unidade_inativa BEFORE INSERT OR UPDATE OR DELETE ON public.fu_transicao_eventos FOR EACH ROW EXECUTE FUNCTION public.bloquear_operacao_unidade_inativa();
CREATE TRIGGER bloquear_unidade_inativa BEFORE INSERT OR UPDATE OR DELETE ON public.fu_transicao_config FOR EACH ROW EXECUTE FUNCTION public.bloquear_operacao_unidade_inativa();
CREATE TRIGGER bloquear_unidade_inativa BEFORE INSERT OR UPDATE OR DELETE ON public.retencao_execucoes FOR EACH ROW EXECUTE FUNCTION public.bloquear_operacao_unidade_inativa();
CREATE TRIGGER bloquear_unidade_inativa BEFORE INSERT OR UPDATE OR DELETE ON public.evo_alunos_espelho FOR EACH ROW EXECUTE FUNCTION public.bloquear_operacao_unidade_inativa();