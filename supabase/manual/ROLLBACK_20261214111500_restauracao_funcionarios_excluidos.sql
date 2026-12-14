BEGIN;

SET LOCAL lock_timeout = '5s';

-- As alterações de cadastro e as entradas de auditoria já registradas são preservadas.
DROP FUNCTION public.restaurar_funcionario_excluido(uuid, text);
DROP INDEX public.funcionarios_nome_vigente_chave_uidx;

CREATE OR REPLACE FUNCTION public.guard_funcionario_duplicado()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE existente_excluido boolean;
BEGIN
  SELECT f.deleted_at IS NOT NULL INTO existente_excluido
  FROM public.funcionarios f
  WHERE f.id <> NEW.id
    AND public.normalizar_nome_funcionario(f.nome) = public.normalizar_nome_funcionario(NEW.nome)
  ORDER BY (f.deleted_at IS NULL) DESC
  LIMIT 1;
  IF FOUND THEN
    IF existente_excluido THEN
      RAISE EXCEPTION 'FUNCIONARIO_DUPLICADO_EXCLUIDO' USING ERRCODE = '23505';
    ELSE
      RAISE EXCEPTION 'FUNCIONARIO_DUPLICADO_CADASTRADO' USING ERRCODE = '23505';
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS trg_guard_funcionario_duplicado ON public.funcionarios;
CREATE TRIGGER trg_guard_funcionario_duplicado
BEFORE INSERT OR UPDATE OF nome ON public.funcionarios
FOR EACH ROW EXECUTE FUNCTION public.guard_funcionario_duplicado();

DROP FUNCTION public.chave_nome_funcionario(text);
NOTIFY pgrst, 'reload schema';
COMMIT;
