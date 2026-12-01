-- Otimização de custo (fase 1): o cron do OCR só chama a edge function quando há trabalho.
-- Antes: 1 chamada por minuto (~1.440/dia) mesmo com a fila vazia.
-- Também devolve à fila itens presos em "processando" (função caiu no meio), para não perdê-los.
-- Reversão: reaplicar trigger_ocr_queue de 20261201200000_nsq001_s0_seguranca.sql.

CREATE OR REPLACE FUNCTION public.trigger_ocr_queue()
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_project_ref CONSTANT TEXT := 'qxziabldmmhlugyvssyi';
  v_secret TEXT;
BEGIN
  -- Itens presos há mais de 15 minutos voltam para a fila (até 3 tentativas).
  UPDATE public.documento_ocr_fila
     SET status = 'pendente',
         tentativas = tentativas + 1,
         agendado_para = now(),
         updated_at = now()
   WHERE status = 'processando'
     AND iniciado_em < now() - interval '15 minutes'
     AND tentativas < 3;

  -- Fila vazia: não chama a edge function.
  IF NOT EXISTS (
    SELECT 1 FROM public.documento_ocr_fila
     WHERE status = 'pendente' AND agendado_para <= now()
  ) THEN
    RETURN;
  END IF;

  v_secret := public.ocr_cron_secret();
  IF v_secret IS NULL THEN
    RAISE WARNING 'trigger_ocr_queue: segredo ocr_cron_secret ausente no Vault';
    RETURN;
  END IF;

  PERFORM net.http_post(
    url := 'https://' || v_project_ref || '.supabase.co/functions/v1/process-document-ocr',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', v_secret
    ),
    body := '{"processQueue": true}'::jsonb
  );
END;
$$;
REVOKE ALL ON FUNCTION public.trigger_ocr_queue() FROM PUBLIC, anon, authenticated;

-- A checagem "há pendente?" roda a cada minuto: índice parcial deixa a consulta O(1).
CREATE INDEX IF NOT EXISTS idx_ocr_fila_pendente
  ON public.documento_ocr_fila (agendado_para)
  WHERE status = 'pendente';
