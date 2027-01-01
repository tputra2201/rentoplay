CREATE OR REPLACE FUNCTION public.report_payload_in_period(p_payload jsonb, p_kind text, p_start numeric, p_end numeric)
RETURNS boolean LANGUAGE sql IMMUTABLE SECURITY INVOKER SET search_path = public
AS $$
 SELECT CASE WHEN p_kind = 'log_entry' THEN
   jsonb_path_exists(p_payload, '$.at ? (@ >= $start && @ < $end)', jsonb_build_object('start',p_start,'end',p_end))
 WHEN p_kind = 'history' THEN
   jsonb_path_exists(p_payload, '$.endAt ? (@ >= $start && @ < $end)', jsonb_build_object('start',p_start,'end',p_end))
   OR jsonb_path_exists(p_payload, '$.paidAt ? (@ >= $start && @ < $end)', jsonb_build_object('start',p_start,'end',p_end))
   OR jsonb_path_exists(p_payload, '$.payments[*].at ? (@ >= $start && @ < $end)', jsonb_build_object('start',p_start,'end',p_end))
   OR (jsonb_path_exists(p_payload, '$.startAt ? (@ <= $end)', jsonb_build_object('end',p_end+5000))
     AND jsonb_path_exists(p_payload, '$.endAt ? (@ >= $start)', jsonb_build_object('start',p_start-5000)))
 ELSE false END;
$$;
REVOKE ALL ON FUNCTION public.report_payload_in_period(jsonb,text,numeric,numeric) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.report_payload_in_period(jsonb,text,numeric,numeric) TO authenticated, service_role;
CREATE OR REPLACE FUNCTION public.store_report_archive_period(p_store_id uuid, p_start numeric, p_end numeric)
RETURNS SETOF public.store_data LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public
AS $$
 SELECT d.* FROM public.store_data d
 WHERE d.store_id = p_store_id AND NOT d.deleted AND d.kind IN ('history','log_entry')
   AND p_end > p_start AND public.report_payload_in_period(d.payload,d.kind,p_start,p_end);
$$;
REVOKE ALL ON FUNCTION public.store_report_archive_period(uuid,numeric,numeric) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.store_report_archive_period(uuid,numeric,numeric) TO authenticated, service_role;