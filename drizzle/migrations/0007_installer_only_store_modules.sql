CREATE OR REPLACE FUNCTION public.store_apply_intents(_store_id uuid, _records jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  r jsonb;
  current_row public.store_data%ROWTYPE;
  returned jsonb := '[]'::jsonb;
  transfers jsonb := '[]'::jsonb;
  receipts jsonb := '[]'::jsonb;
  is_installer boolean := false;
  default_modules jsonb := '{"cafe":true,"booking":true,"playingCard":true,"rental":true,"finance":true,"tvConnect":true}'::jsonb;
  incoming_modules jsonb;
  central_modules jsonb;
BEGIN
  IF auth.uid() IS NULL OR NOT EXISTS (SELECT 1 FROM public.store_members WHERE user_id = auth.uid() AND store_id = _store_id) THEN
    RAISE EXCEPTION 'Akun tidak terhubung ke store ini.' USING ERRCODE = '42501';
  END IF;
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'installer') INTO is_installer;
  IF jsonb_typeof(_records) <> 'array' OR jsonb_array_length(_records) > 5000 THEN RAISE EXCEPTION 'Antrean tidak sah.'; END IF;
  PERFORM public.validate_store_intent_batch(_records);
  PERFORM pg_advisory_xact_lock(hashtextextended(_store_id::text, 0));
  -- Session-owned receipts: a receipt whose id is held by a station session that is
  -- sent in the SAME action with a base equal to the live central station. The live
  -- station proves the session is still current, so its own receipt may be written
  -- even when a stray device earlier deleted or changed it. VOID/completed sessions
  -- no longer match the live station and stay rejected.
  SELECT coalesce(jsonb_agg(DISTINCT h.value->>'entity_id'), '[]'::jsonb) INTO receipts
  FROM jsonb_array_elements(_records) h(value)
  JOIN jsonb_array_elements(_records) st(value)
    ON st.value->>'kind' = 'station' AND st.value->>'transaction' = h.value->>'transaction'
  JOIN public.store_data live ON live.store_id = _store_id AND live.kind = 'station'
    AND live.entity_id = st.value->>'entity_id' AND NOT live.deleted AND live.payload = st.value->'base'
  WHERE h.value->>'kind' = 'history' AND h.value->>'deleted' = 'false' AND st.value->>'deleted' = 'false'
    AND (st.value #>> '{base,session,historyId}' = h.value->>'entity_id'
      OR st.value #>> '{payload,session,historyId}' = h.value->>'entity_id');
  FOR r IN SELECT value FROM jsonb_array_elements(_records) LOOP
    IF NOT (r ? 'base') OR coalesce(r->>'transaction', '') = '' OR coalesce(r->>'entity_id', '') = '' OR coalesce(r->>'kind', '') = '' THEN RAISE EXCEPTION 'Kiriman tidak memiliki jejak aksi.'; END IF;
    SELECT * INTO current_row FROM public.store_data WHERE store_id = _store_id AND kind = r->>'kind' AND entity_id = r->>'entity_id' FOR UPDATE;
    -- Compare against the live central row, never the client-supplied base. This
    -- prevents a Manager from forging a base or deleting settings to self-enable modules.
    IF r->>'kind' = 'settings' AND r->>'entity_id' = 'businessProfile' AND NOT is_installer THEN
      incoming_modules := CASE WHEN (r->>'deleted')::boolean THEN default_modules
        ELSE coalesce(r->'payload'->'businessProfile'->'modules', default_modules) END;
      central_modules := CASE WHEN FOUND THEN coalesce(current_row.payload->'businessProfile'->'modules', default_modules)
        ELSE default_modules END;
      IF incoming_modules IS DISTINCT FROM central_modules THEN
        RETURN jsonb_build_object('accepted', false, 'records', '[]'::jsonb);
      END IF;
    END IF;
    IF FOUND THEN
      IF current_row.payload = r->'payload' AND current_row.deleted = (r->>'deleted')::boolean THEN CONTINUE; END IF;
      IF r->>'kind' = 'history' AND receipts ? (r->>'entity_id') THEN CONTINUE; END IF;
      IF current_row.deleted OR r->'base' IS DISTINCT FROM current_row.payload THEN RETURN jsonb_build_object('accepted', false, 'records', '[]'::jsonb); END IF;
      IF current_row.kind IN ('shift','business_day') AND current_row.payload->>'closedAt' IS NOT NULL THEN RETURN jsonb_build_object('accepted', false, 'records', '[]'::jsonb); END IF;
    ELSIF r->'base' IS DISTINCT FROM 'null'::jsonb AND NOT (r->>'kind' = 'history' AND receipts ? (r->>'entity_id')) THEN
      RETURN jsonb_build_object('accepted', false, 'records', '[]'::jsonb);
    END IF;
  END LOOP;
  WITH candidates AS (
    SELECT src.value->>'kind' AS kind, src.value->>'entity_id' AS source_id,
      dst.value->>'entity_id' AS target_id, src.value->>'transaction' AS tx,
      CASE WHEN src.value->>'kind' = 'station' THEN src.value #>> '{base,session,startAt}' ELSE src.value #>> '{base,openedAt}' END AS start
    FROM jsonb_array_elements(_records) src(value)
    JOIN jsonb_array_elements(_records) dst(value) ON src.value->>'kind' = dst.value->>'kind'
      AND src.value->>'transaction' = dst.value->>'transaction' AND src.value->>'entity_id' <> dst.value->>'entity_id'
    JOIN public.store_data live ON live.store_id = _store_id AND live.kind = src.value->>'kind'
      AND live.entity_id = src.value->>'entity_id' AND NOT live.deleted AND live.payload = src.value->'base'
    WHERE src.value->>'kind' IN ('station','cafe_table') AND src.value->>'deleted' = 'false' AND dst.value->>'deleted' = 'false'
      AND CASE WHEN src.value->>'kind' = 'station' THEN
        src.value #>> '{base,session,startAt}' IS NOT NULL AND src.value #>> '{payload,session}' IS NULL
        AND dst.value #>> '{base,session}' IS NULL
        AND dst.value #>> '{payload,session,startAt}' = src.value #>> '{base,session,startAt}'
      ELSE src.value #>> '{base,openedAt}' IS NOT NULL AND src.value #>> '{payload,openedAt}' IS NULL
        AND dst.value #>> '{base,openedAt}' IS NULL AND dst.value #>> '{payload,openedAt}' = src.value #>> '{base,openedAt}' END
  ), unique_pairs AS (
    SELECT *, count(*) OVER (PARTITION BY kind, tx, source_id) AS destinations,
      count(*) OVER (PARTITION BY kind, tx, target_id) AS sources FROM candidates
  ) SELECT coalesce(jsonb_agg(jsonb_build_object('kind',kind,'entity_id',target_id,'start',start)), '[]'::jsonb)
    INTO transfers FROM unique_pairs WHERE destinations = 1 AND sources = 1;
  PERFORM set_config('rentoplay.active_transfers', transfers::text, true);
  PERFORM set_config('rentoplay.session_receipts', receipts::text, true);
  PERFORM set_config('rentoplay.intent_write', 'yes', true);
  FOR r IN SELECT value FROM jsonb_array_elements(_records) LOOP
    INSERT INTO public.store_data(store_id, kind, entity_id, payload, deleted)
    VALUES (_store_id, r->>'kind', r->>'entity_id', r->'payload', (r->>'deleted')::boolean)
    ON CONFLICT (store_id,kind,entity_id) DO UPDATE SET payload = excluded.payload, deleted = excluded.deleted
    WHERE store_data.payload IS DISTINCT FROM excluded.payload OR store_data.deleted IS DISTINCT FROM excluded.deleted;
    SELECT * INTO current_row FROM public.store_data WHERE store_id = _store_id AND kind = r->>'kind' AND entity_id = r->>'entity_id';
    IF current_row.payload IS DISTINCT FROM r->'payload' OR current_row.deleted IS DISTINCT FROM (r->>'deleted')::boolean THEN RAISE EXCEPTION 'Pusat menolak perubahan ini.'; END IF;
    returned := returned || jsonb_build_array(jsonb_build_object('kind', current_row.kind, 'entity_id', current_row.entity_id, 'payload', current_row.payload, 'deleted', current_row.deleted));
  END LOOP;
  PERFORM set_config('rentoplay.intent_write', '', true);
  PERFORM set_config('rentoplay.active_transfers', '', true);
  PERFORM set_config('rentoplay.session_receipts', '', true);
  RETURN jsonb_build_object('accepted', true, 'records', returned);
END;
$function$;