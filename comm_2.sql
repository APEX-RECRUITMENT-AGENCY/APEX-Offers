-- COMM 2: commission rates now come from the Google Sheet "Apex Commission" (Recruiters tab).
--  * only Recruiter + Senior Recruiter commission (Team Leader / Unit Manager commission removed)
--  * rates are replaced by the sheet values; terms days / "after test" are kept for offers that already existed
--  * owner-only function sync_offer_rates() keeps the table equal to the sheet (called by the site)
-- Safe to re-run. Old commission rows are NOT touched.

-- 1) rate key = lower-case letters/numbers of the label
create or replace function public.rate_slug(p text) returns text language sql immutable as $fn$
select lower(regexp_replace(coalesce(p,''),'[^A-Za-z0-9]+','','g')) $fn$;

-- 2) sync log (when did the site last copy the sheet)
create table if not exists public.rates_meta (id int primary key default 1, synced_at timestamptz, row_count int, constraint one_row check (id = 1));
alter table public.rates_meta enable row level security;
revoke all on public.rates_meta from anon;
grant select on public.rates_meta to authenticated;
drop policy if exists rates_meta_owner on public.rates_meta;
create policy rates_meta_owner on public.rates_meta for select to authenticated using (public.my_role() = 'owner');

-- 3) first load = the sheet as it is today (keeps terms_days / after_test / group of old offers)
drop table if exists _new_rates;
drop table if exists _old_rates;
create temp table _new_rates(label text, rec int, sen int, old_key text);
insert into _new_rates(label,rec,sen,old_key) values
 ('Geeky CX (English)',1500,100,'geeky_en'),
 ('Geeky CX (Spanish)',2300,200,'geeky_es'),
 ('Leadbull',1500,100,'leadbull'),
 ('LPM',1000,100,'lpm'),
 ('ACES',1200,250,'aces'),
 ('Cxperts',1500,100,'cxperts'),
 ('TTC',1600,500,'ttc'),
 ('Dail Expert',800,100,'dial'),
 ('WGS',1200,200,'wgs'),
 ('eClerx',1700,200,'eclerx'),
 ('Teleperformance (English)',1200,100,'tp_en'),
 ('Teleperformance (English B1)',600,200,'tp_en'),
 ('Teleperformance (French)',2000,200,'tp_fr'),
 ('TTEC (English)',1500,300,'ttec_en'),
 ('TTEC (German & French After 30 Days )',4000,400,'ttec_lang'),
 ('TTEC Spanish & Italian',2500,300,'ttec_lang'),
 ('TTEC Dutch',2500,500,'ttec_lang'),
 ('Telephonic',1200,150,'telephonic'),
 ('VertexX',800,100,null),
 ('Alorica (Spanish)',2500,500,'alorica_fr'),
 ('Evolve Marketing',600,200,'evolve'),
 ('EX (Senior TeleSales)',500,200,'ex_senior'),
 ('EX (TeleSales Specialist)',500,200,'ex_spec'),
 ('LTS (Hotel Surveys)',1400,200,'lts_hotel'),
 ('LTS (Sales)',1400,200,'lts_sales'),
 ('Alorica (English)',1400,400,'alorica_en'),
 ('Alorica (French)',2000,200,'alorica_fr'),
 ('Crystal Reach',1100,100,'crystal'),
 ('Total Trip Planners',1100,300,'ttp');

create temp table _old_rates as select * from public.offer_rates;
delete from public.offer_rates;
insert into public.offer_rates(key,label,grp,rec,sen,tl,um,terms_days,after_test)
select public.rate_slug(n.label), n.label, coalesce(o.grp,'Other'), n.rec, n.sen, 0, 0, coalesce(o.terms_days,30), coalesce(o.after_test,false)
from _new_rates n left join _old_rates o on o.key = n.old_key;

-- 4) owner-only: copy the sheet rows into offer_rates (called by the site when the owner opens the system)
create or replace function public.sync_offer_rates(p_rows jsonb) returns int
language plpgsql security definer set search_path = public as $fn$
declare r jsonb; k text; n int := 0; keys text[] := '{}';
begin
  if my_role() is distinct from 'owner' then raise exception 'not allowed'; end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) < 5 then raise exception 'too few rows'; end if;
  for r in select * from jsonb_array_elements(p_rows) loop
    k := rate_slug(r->>'label');
    continue when k = '' or (r->>'rec') is null or (r->>'rec') !~ '^[0-9]+$' or coalesce(r->>'sen','0') !~ '^[0-9]+$';
    insert into offer_rates(key,label,grp,rec,sen,tl,um)
    values (k, left(trim(r->>'label'),120), 'Other', (r->>'rec')::int, coalesce(r->>'sen','0')::int, 0, 0)
    on conflict (key) do update set label = excluded.label, rec = excluded.rec, sen = excluded.sen, tl = 0, um = 0;
    keys := keys || k; n := n + 1;
  end loop;
  if n < 5 then raise exception 'too few valid rows'; end if;
  delete from offer_rates where not (key = any(keys));
  insert into rates_meta(id,synced_at,row_count) values (1, now(), n)
    on conflict (id) do update set synced_at = now(), row_count = n;
  return n;
end $fn$;
revoke execute on function public.sync_offer_rates(jsonb) from public, anon;
grant execute on function public.sync_offer_rates(jsonb) to authenticated;

-- 5) which rate does an offer use? matches the company + job title against the labels in offer_rates
create or replace function public.rate_key(p_company text, p_title text) returns text language plpgsql stable set search_path = public as $fn$
declare c text := rate_slug(p_company); t text := lower(coalesce(p_title,'')); cnt int; best text; bs numeric := -1000; sc int; tot int; rk numeric; l record; tok text;
begin
  c := case c when 'tp' then 'teleperformance' when 'cexperts' then 'cxperts' when 'evolvemarketingllc' then 'evolvemarketing' when 'evolve' then 'evolvemarketing'
              when 'winglobalsolutions' then 'wgs' when 'dialexpert' then 'dailexpert' when 'vertex' then 'vertexx' when 'geeky' then 'geekycx' else c end;
  if c = '' then return null; end if;
  select count(*) into cnt from offer_rates where rate_slug(label) like c || '%';
  if cnt = 0 then return null; end if;
  if cnt = 1 then select key into best from offer_rates where rate_slug(label) like c || '%'; return best; end if;
  best := null;
  for l in select key, label from offer_rates where rate_slug(label) like c || '%' order by label loop
    sc := 0; tot := 0;
    for tok in select distinct x from regexp_split_to_table(lower(regexp_replace(l.label,'[^A-Za-z0-9]+',' ','g')),' ') x loop
      continue when tok = '' or tok in ('after','days','day','and') or tok ~ '^[0-9]+$' or length(tok) < 2;
      tot := tot + 1;
      if t like '%' || regexp_replace(tok,'s$','') || '%' then sc := sc + 1; end if;
    end loop;
    rk := sc * 100 - (tot - sc);   -- more matched words wins; on a tie the label with fewer unmatched words wins
    if rk > bs then bs := rk; best := l.key; end if;
  end loop;
  -- nothing in the title matched any label: use the English label, unless the title names another language (then no rate, owner fills it by hand)
  if bs < 0 then
    if t ~ 'german|french|spanish|italian|dutch|portuguese|arabic|turkish|russian|polish|swedish|norwegian|danish|nordic|hebrew|language' then return null; end if;
    select key into best from offer_rates where rate_slug(label) like c || '%' and lower(label) like '%english%' order by length(label), label limit 1;
  end if;
  return best;
end $fn$;

-- 6) new hires: Recruiter + Senior Recruiter only (no Team Leader / Unit Manager commission)
create or replace function public.commission_on_hire() returns trigger
language plpgsql security definer set search_path = public as $fn$
declare k text; r offer_rates%rowtype; rp profiles%rowtype; cur uuid; p profiles%rowtype; i int := 0; sen profiles%rowtype;
begin
  if new.status = 'hired' and old.status is distinct from 'hired' and new.recruiter_id is not null then
    k := rate_key(new.job_company, new.job_title);
    if k is not null then select * into r from offer_rates where key = k; end if;
    select * into rp from profiles where id = new.recruiter_id;
    cur := rp.parent_id;
    while cur is not null and i < 12 loop
      select * into p from profiles where id = cur;
      exit when not found;
      if p.role = 'senior_recruiter' and sen.id is null then sen := p; end if;
      cur := p.parent_id; i := i + 1;
    end loop;
    insert into commissions(app_id, cand_name, offer_label, rate_key,
        rec_id, rec_name, rec_amt, sen_id, sen_name, sen_amt, due_date)
    values (new.id, new.full_name, concat_ws(' · ', new.job_company, new.job_title), k,
        rp.id, rp.full_name, case when r.key is not null then r.rec end,
        sen.id, sen.full_name, case when r.key is not null and sen.id is not null then r.sen end,
        case when r.key is not null then (now() at time zone 'Africa/Cairo')::date + r.terms_days end)
    on conflict (app_id) do nothing;
  end if;
  return new;
end $fn$;

drop table if exists _new_rates;
drop table if exists _old_rates;
notify pgrst, 'reload schema';
select 'comm 2 ok' as result;
