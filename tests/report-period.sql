-- Read-only regression fixtures for the live period predicate.
WITH cases(name,kind,payload,expected) AS (VALUES
 ('closed today','history','{"endAt":15000}'::jsonb,true),
 ('paid today closed later','history','{"paidAt":15000,"endAt":40000}'::jsonb,true),
 ('split today closed next month','history','{"startAt":1000,"endAt":999999,"payments":[{"at":15000,"amount":40000}]}'::jsonb,true),
 ('old bill received today','history','{"startAt":1000,"endAt":2000,"payments":[{"at":15000}]}'::jsonb,true),
 ('legacy DP lifetime','history','{"startAt":1000,"endAt":40000,"payments":[{"amount":50000}]}'::jsonb,true),
 ('unrelated old bill','history','{"startAt":100,"endAt":1000,"paidAt":1000}'::jsonb,false),
 ('log start included','log_entry','{"at":10000}'::jsonb,true),
 ('log end excluded','log_entry','{"at":20000}'::jsonb,false),
 ('old log updated today','log_entry','{"at":1000}'::jsonb,false),
 ('core data excluded','station','{"endAt":15000}'::jsonb,false)
)
SELECT name, public.report_payload_in_period(payload,kind,10000,20000) AS actual, expected,
 public.report_payload_in_period(payload,kind,10000,20000) = expected AS passed
FROM cases;