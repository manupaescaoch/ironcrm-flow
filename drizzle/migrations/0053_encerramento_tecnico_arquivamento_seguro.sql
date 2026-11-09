-- Arquivamento do Encerramento Técnico passa a acontecer somente no servidor,
-- dentro da própria gravação do novo envio, e apenas quando o envio substituído
-- é da mesma unidade, mesmo coordenador e mesma data.
CREATE OR REPLACE FUNCTION public.encerramento_tecnico_substituicao()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_old public.encerramento_tecnico_respostas;
BEGIN
  IF NEW.substitui_resposta_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT * INTO v_old
  FROM public.encerramento_tecnico_respostas
  WHERE id = NEW.substitui_resposta_id;

  IF NOT FOUND
     OR v_old.unidade_id IS NULL
     OR v_old.unidade_id IS DISTINCT FROM NEW.unidade_id
     OR v_old.data IS DISTINCT FROM NEW.data
     OR upper(btrim(coalesce(v_old.coordenador_nome, ''))) <> upper(btrim(coalesce(NEW.coordenador_nome, '')))
  THEN
    -- Referência inválida: grava o novo envio sem marcar substituição.
    NEW.substitui_resposta_id := NULL;
    RETURN NEW;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.encerramento_tecnico_historico WHERE resposta_id = v_old.id
  ) THEN
    INSERT INTO public.encerramento_tecnico_historico (resposta_id, unidade_id, snapshot, motivo)
    VALUES (v_old.id, v_old.unidade_id, to_jsonb(v_old), 'Substituído por novo envio do mesmo dia');
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.encerramento_tecnico_substituicao() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_enc_tecnico_substituicao ON public.encerramento_tecnico_respostas;
CREATE TRIGGER trg_enc_tecnico_substituicao
BEFORE INSERT ON public.encerramento_tecnico_respostas
FOR EACH ROW EXECUTE FUNCTION public.encerramento_tecnico_substituicao();

-- Arquivamento direto deixa de ser chamável sem credencial de servidor.
REVOKE EXECUTE ON FUNCTION public.encerramento_tecnico_arquivar(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.encerramento_tecnico_arquivar(uuid) TO service_role;

-- Histórico só é escrito pelo servidor; leitura da gestão continua pela política existente.
DROP POLICY IF EXISTS insert_encerramento_tecnico_hist_public ON public.encerramento_tecnico_historico;
REVOKE ALL ON public.encerramento_tecnico_historico FROM anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.encerramento_tecnico_historico FROM authenticated;
GRANT SELECT ON public.encerramento_tecnico_historico TO authenticated;
GRANT ALL ON public.encerramento_tecnico_historico TO service_role;