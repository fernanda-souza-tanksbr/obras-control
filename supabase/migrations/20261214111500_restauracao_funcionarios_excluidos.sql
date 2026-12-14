BEGIN;

SET LOCAL lock_timeout = '5s';

-- Keep the original normalization and its existing index available to other callers.
CREATE FUNCTION public.chave_nome_funcionario(value text)
RETURNS text
LANGUAGE sql
IMMUTABLE PARALLEL SAFE
SET search_path TO pg_catalog
RETURN public.normalizar_nome_funcionario(regexp_replace(value, '[[:punct:]]+', '', 'g'));

CREATE UNIQUE INDEX funcionarios_nome_vigente_chave_uidx
  ON public.funcionarios (public.chave_nome_funcionario(nome))
  WHERE deleted_at IS NULL;

ALTER TABLE public.funcionario_estado_auditoria
  DROP CONSTRAINT funcionario_estado_auditoria_acao_check,
  ADD CONSTRAINT funcionario_estado_auditoria_acao_check
    CHECK (acao IN ('reativacao', 'restauracao', 'correcao_nome')),
  ADD COLUMN IF NOT EXISTS nome_anterior text,
  ADD COLUMN IF NOT EXISTS nome_novo text;

CREATE OR REPLACE FUNCTION public.guard_funcionario_duplicado()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO pg_catalog
AS $function$
DECLARE
  chave text := public.chave_nome_funcionario(NEW.nome);
  restaurando boolean := false;
  corrigindo_grafia boolean := false;
  existente_excluido boolean;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    restaurando := OLD.deleted_at IS NOT NULL AND NEW.deleted_at IS NULL;
    IF NOT restaurando AND NEW.nome IS NOT DISTINCT FROM OLD.nome THEN
      RETURN NEW;
    END IF;
    corrigindo_grafia := OLD.deleted_at IS NULL AND NEW.deleted_at IS NULL
      AND chave = public.chave_nome_funcionario(OLD.nome);
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(chave, 611214));

  IF restaurando THEN
    DELETE FROM public.funcionario_reativacao_autorizacoes a
      WHERE a.transacao_id = txid_current()
        AND a.funcionario_id = NEW.id
        AND a.created_by = auth.uid();
    IF NOT FOUND THEN
      RAISE EXCEPTION 'RESTAURACAO_FUNCIONARIO_SOMENTE_VIA_RPC' USING ERRCODE = '42501';
    END IF;
  END IF;

  SELECT f.deleted_at IS NOT NULL INTO existente_excluido
    FROM public.funcionarios f
    WHERE f.id <> NEW.id AND public.chave_nome_funcionario(f.nome) = chave
    ORDER BY (f.deleted_at IS NULL) DESC
    LIMIT 1;

  IF existente_excluido IS FALSE THEN
    RAISE EXCEPTION 'FUNCIONARIO_DUPLICADO_CADASTRADO' USING ERRCODE = '23505';
  END IF;

  IF existente_excluido IS TRUE AND NOT restaurando THEN
    IF NOT corrigindo_grafia OR NOT (
      coalesce(public.has_role(auth.uid(), 'gerente'), false)
      OR coalesce(public.has_role(auth.uid(), 'diretor'), false)
    ) THEN
      RAISE EXCEPTION 'FUNCIONARIO_DUPLICADO_EXCLUIDO' USING ERRCODE = '23505';
    END IF;

    INSERT INTO public.funcionario_estado_auditoria (
      funcionario_id, acao, ativo_anterior, ativo_novo, data_desligamento_anterior,
      data_desligamento_novo, deleted_at_anterior, deleted_at_novo, motivo, created_by,
      nome_anterior, nome_novo
    ) VALUES (
      NEW.id, 'correcao_nome', OLD.ativo, NEW.ativo, OLD.data_desligamento,
      NEW.data_desligamento, OLD.deleted_at, NEW.deleted_at,
      'Correção de grafia em cadastro vigente com registro excluído de mesmo nome.',
      auth.uid(), OLD.nome, NEW.nome
    );
  END IF;

  RETURN NEW;
END;
$function$;

DROP TRIGGER trg_guard_funcionario_duplicado ON public.funcionarios;
CREATE TRIGGER trg_guard_funcionario_duplicado
  BEFORE INSERT OR UPDATE OF nome, deleted_at ON public.funcionarios
  FOR EACH ROW EXECUTE FUNCTION public.guard_funcionario_duplicado();

CREATE FUNCTION public.restaurar_funcionario_excluido(p_funcionario_id uuid, p_motivo text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO pg_catalog
AS $function$
DECLARE
  usuario uuid := auth.uid();
  motivo text := btrim(coalesce(p_motivo, ''));
  funcionario public.funcionarios%ROWTYPE;
BEGIN
  IF usuario IS NULL OR NOT (
    coalesce(public.has_role(usuario, 'gerente'), false)
    OR coalesce(public.has_role(usuario, 'diretor'), false)
  ) THEN
    RAISE EXCEPTION 'RESTAURACAO_RESTRITA_GERENTE_DIRETOR' USING ERRCODE = '42501';
  END IF;

  IF char_length(motivo) NOT BETWEEN 10 AND 1000 THEN
    RAISE EXCEPTION 'MOTIVO_RESTAURACAO_INVALIDO' USING ERRCODE = '22023';
  END IF;

  SELECT f.* INTO funcionario FROM public.funcionarios f
    WHERE f.id = p_funcionario_id AND f.visivel_obras_control IS TRUE
    FOR UPDATE;
  IF NOT FOUND OR funcionario.deleted_at IS NULL THEN
    RAISE EXCEPTION 'FUNCIONARIO_EXCLUIDO_NAO_ENCONTRADO' USING ERRCODE = 'P0002';
  END IF;

  INSERT INTO public.funcionario_reativacao_autorizacoes (transacao_id, funcionario_id, created_by)
    VALUES (txid_current(), funcionario.id, usuario);

  UPDATE public.funcionarios SET deleted_at = NULL, deleted_by = NULL WHERE id = funcionario.id;

  INSERT INTO public.funcionario_estado_auditoria (
    funcionario_id, acao, ativo_anterior, ativo_novo, data_desligamento_anterior,
    data_desligamento_novo, deleted_at_anterior, deleted_at_novo, motivo, created_by
  ) VALUES (
    funcionario.id, 'restauracao', funcionario.ativo, funcionario.ativo,
    funcionario.data_desligamento, funcionario.data_desligamento,
    funcionario.deleted_at, NULL, motivo, usuario
  );
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.restaurar_funcionario_excluido(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.restaurar_funcionario_excluido(uuid, text) TO authenticated;

NOTIFY pgrst, 'reload schema';
COMMIT;
