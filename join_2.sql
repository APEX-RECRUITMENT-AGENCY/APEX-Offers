-- JOIN 2: recruiter leads funnel + WhatsApp message templates.
-- Run once in Supabase > SQL Editor. Idempotent, safe to re-run.
-- Depends on base schema (profiles, applications, commissions, notifications, is_boss, my_role) and join_1.sql (notify_hook).
create extension if not exists pgcrypto;
create extension if not exists pg_net with schema extensions;

-- ============ tables ============

create table if not exists public.recruiter_leads(
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone text not null,
  governorate text,
  background text,
  source text,
  referred_by uuid,
  ref_code text,
  device_id text,
  stage text not null default 'new' check (stage in ('new','contacted','trained','active','dropped')),
  notes text,
  profile_id uuid,
  created_at timestamptz not null default now(),
  stage_changed_at timestamptz not null default now()
);
alter table public.recruiter_leads enable row level security;   -- no policies: only the functions below can touch it
create index if not exists recruiter_leads_stage on public.recruiter_leads(stage);
create index if not exists recruiter_leads_created on public.recruiter_leads(created_at desc);
create index if not exists recruiter_leads_profile on public.recruiter_leads(profile_id);

create table if not exists public.message_templates(
  stage text not null check (stage in ('new','contacted','trained','active','dropped')),
  lang text not null check (lang in ('ar','en')),
  title text,
  body text not null,
  primary key (stage, lang)
);
alter table public.message_templates enable row level security;
revoke all on public.message_templates from public, anon;
grant select on public.message_templates to authenticated;
create policy message_templates_read on public.message_templates for select to authenticated using (true);
insert into public.message_templates(stage,lang,title,body) values
 ('new','ar','أول تواصل','مرحباً يا {name} 👋
اتسجّلنا على موقع ايجينسي Apex كريكروتر. هنكلمك عشان نمشي معاك خطوة بخطوة.
أقرب وقت يناسبك؟'),
 ('new','en','First contact','Hi {name} 👋
You signed up on the Apex site to be a recruiter. We will call you to walk you through the next steps.
What time works best?'),
 ('contacted','ar','دعوة للتدريب','يا {name}، موعّدنا تدريب: {when}.
تأكيد؟ رد على الرسالة دي. 😊'),
 ('contacted','en','Training invite','{name}, our training is on {when}.
Please confirm by replying here.'),
 ('trained','ar','بعد التدريب','يا {name} مبروك إنهاء التدريب 🎓
خطوتك الجاية: أول لينك تقدر تشاركه. جاهز؟'),
 ('trained','en','After training','Well done finishing the training, {name} 🎓
Next step: your first shared link. Ready?'),
 ('active','ar','أول تعيين','يا {name} أول تعيين مؤكد! 🏆
متابعين معاك خطوة بخطوة لحد استلام أول كوميشن.'),
 ('active','en','First hire','{name}, first confirmed hire! 🏆
We stay with you step by step until your first commission.'),
 ('dropped','ar','إعادة تواصل','يا {name}، شوفناك مهتم شغل ريكروتر.
في أي حاجة نقدر نساعدك فيها؟'),
 ('dropped','en','Re-engage','{name}, we saw you were interested in working as a recruiter.
Anything we can help you with?')
on conflict (stage, lang) do nothing;

-- ============ submit (public, anon) ============

create or replace function public.submit_recruiter_lead(
  p_name text, p_phone text, p_gov text default null, p_bg text default null,
  p_src text default null, p_rr text default null, p_hp text default null, p_dev text default null
) returns jsonb language plpgsql security definer set search_path=public as $fn$
declare
  pn text;
  ref uuid;
  owners uuid[];
begin
  if p_hp is not null and length(p_hp) > 0 then return jsonb_build_object('ok', true, 'duplicate', true); end if;
  if length(coalesce(trim(p_name),'')) < 2 then raise exception 'invalid name'; end if;
  pn := regexp_replace(coalesce(p_phone,''),'\D','','g');
  if length(pn) < 8 or length(pn) > 15 then raise exception 'invalid phone'; end if;
  if exists(select 1 from recruiter_leads where regexp_replace(phone,'\D','','g') = pn and created_at > now() - interval '30 days') then
    return jsonb_build_object('ok', true, 'duplicate', true);
  end if;
  if p_dev is not null and length(p_dev) > 0 then
    if (select count(*) from recruiter_leads where device_id = p_dev and created_at > now() - interval '1 hour') >= 5 then
      raise exception 'too many attempts, try again later';
    end if;
  end if;
  if p_rr is not null and length(trim(p_rr)) > 0 then
    select id into ref from public.profiles where ref_code = p_rr limit 1;
  end if;
  insert into public.recruiter_leads(full_name, phone, governorate, background, source, referred_by, ref_code, device_id)
  values (left(trim(p_name),120), left(trim(p_phone),30),
          left(trim(coalesce(p_gov,'')),80), left(coalesce(p_bg,''),300),
          case p_src when 'fb' then 'fb' when 'ig' then 'ig' when 'wa' then 'wa'
                     when 'referral' then 'referral' when 'other' then 'other' else 'unknown' end,
          ref, left(coalesce(trim(p_rr),''),20), left(coalesce(p_dev,''),64));
  select array_agg(id) into owners from public.profiles where role in ('owner','admin') and coalesce(active,true);
  if owners is not null and array_length(owners,1) > 0 then
    begin
      insert into public.notifications(user_id, kind, cand_name, note)
      select u, 'recruit_lead', left(trim(p_name),60),
             'طلب ريكروتر جديد: ' || left(trim(p_name),60) || ' · ' || pn ||
             coalesce(case when p_gov is not null and trim(p_gov)<>'' then ' · ' || left(trim(p_gov),60) else null end,'') ||
             coalesce(case when p_rr is not null and trim(p_rr)<>'' then ' · rr:' || p_rr else null end,'')
      from unnest(owners) u;
    exception when others then null;
    end;
  end if;
  return jsonb_build_object('ok', true);
end $fn$;
grant execute on function public.submit_recruiter_lead(text,text,text,text,text,text,text,text) to anon, authenticated;

-- instant Telegram ping (same notify_hook as join_1; skipped unless configured)
create or replace function public.recruiter_lead_notify() returns trigger language plpgsql security definer set search_path=public as $fn$
declare h record; txt text;
begin
  begin
    select * into h from notify_hook where id=1;
    if h.tg_token is null or h.tg_token like 'PASTE%' then return null; end if;
    txt := E'\U0001F514 New recruiter lead: '||new.full_name||E'\n'||new.phone||
           case when new.governorate is not null and new.governorate<>'' then E'\n'||new.governorate else '' end||
           case when new.ref_code is not null and new.ref_code<>'' then E'\nReferred by code: '||new.ref_code else '' end;
    perform net.http_post(url := 'https://api.telegram.org/bot'||h.tg_token||'/sendMessage',
      headers := jsonb_build_object('Content-Type','application/json'),
      body := jsonb_build_object('chat_id',h.tg_chat,'text',txt));
  exception when others then return null; end;
  return null;
end $fn$;
drop trigger if exists trg_recruiter_lead_notify on public.recruiter_leads;
create trigger trg_recruiter_lead_notify after insert on public.recruiter_leads for each row execute function public.recruiter_lead_notify();

-- ============ visibility helper ============
-- boss sees everything; a team leader / senior sees leads where the referrer
-- (or the activated profile) is themselves or one of their direct reports.
create or replace function public.lead_visible(p_ref uuid, p_profile uuid) returns boolean
language sql stable security definer set search_path=public as $fn$
  select public.is_boss()
    or (select count(*)
        from public.profiles p
        where p.id = any(array_remove(array[p_ref, p_profile], null))
          and (p.id = auth.uid() or p.parent_id = auth.uid())) > 0
$fn$;

-- ============ funnel management ============

create or replace function public.recruiter_leads_list() returns setof public.recruiter_leads
language sql stable security definer set search_path=public as $fn$
  select l.* from public.recruiter_leads l
  where public.lead_visible(l.referred_by, l.profile_id)
  order by l.stage_changed_at desc limit 500
$fn$;

create or replace function public.lead_set_stage(p_id uuid, p_stage text, p_note text default null) returns void
language plpgsql security definer set search_path=public as $fn$
declare l public.recruiter_leads%rowtype;
begin
  if p_stage not in ('new','contacted','trained','active','dropped') then raise exception 'bad stage'; end if;
  select * into l from public.recruiter_leads where id = p_id for update;
  if not found then raise exception 'lead not found'; end if;
  if not public.lead_visible(l.referred_by, l.profile_id) then raise exception 'not allowed'; end if;
  update public.recruiter_leads set stage = p_stage, notes = coalesce(p_note, notes), stage_changed_at = now() where id = p_id;
end $fn$;

create or replace function public.stale_leads(p_days int default 3) returns setof public.recruiter_leads
language sql stable security definer set search_path=public as $fn$
  select l.* from public.recruiter_leads l
  where l.stage in ('new','contacted','trained')
    and l.stage_changed_at < now() - make_interval(days => greatest(coalesce(p_days,3),1))
    and public.lead_visible(l.referred_by, l.profile_id)
  order by l.stage_changed_at limit 200
$fn$;

-- link a lead to the profiles row created when they sign up (owner only).
-- p_match_by_phone: find the profile whose phone (last 10 digits) equals the lead's phone.
create or replace function public.lead_link_profile(p_id uuid, p_profile uuid default null, p_match_by_phone boolean default false) returns uuid
language plpgsql security definer set search_path=public as $fn$
declare l public.recruiter_leads%rowtype; target uuid; canon text;
begin
  if not public.is_boss() then raise exception 'not allowed'; end if;
  select * into l from public.recruiter_leads where id = p_id;
  if not found then raise exception 'lead not found'; end if;
  target := p_profile;
  if target is null and p_match_by_phone then
    canon := right(regexp_replace(l.phone,'\D','','g'),10);
    select p.id into target from public.profiles p
    where right(regexp_replace(coalesce(p.phone,''),'\D','','g'),10) = canon
    limit 1;
  end if;
  if target is not null then
    if not exists(select 1 from public.profiles p where p.id = target) then raise exception 'profile not found'; end if;
    update public.recruiter_leads set profile_id = target where id = p_id;
  end if;
  return coalesce(target, l.profile_id);
end $fn$;

-- 7-stage funnel. Stages 1-4 from recruiter_leads.stage (owner/TL move it by hand),
-- 5-7 computed from real data (applications / commissions) of activated leads.
--   1 submitted · 2 contacted · 3 started training · 4 trained (activated)
--   5 first application via their link · 6 first application that reached interview
--   7 first confirmed hire (commission past guarantee, not resigned)
create or replace function public.recruiting_funnel() returns jsonb
language plpgsql stable security definer set search_path=public as $fn$
declare
  myrec boolean;
  c int;
  out jsonb;
begin
  if public.is_boss() then
    myrec := false;
  else
    select true into myrec from public.profiles
    where id = auth.uid() and role in ('team_leader','unit_manager','senior_recruiter') and coalesce(active,true);
    if myrec is null then raise exception 'not allowed'; end if;
  end if;

  select count(*) into c from public.recruiter_leads l
    where public.lead_visible(l.referred_by, l.profile_id);
  out := jsonb_build_object('s1', c);

  select count(*) into c from public.recruiter_leads l
    where l.stage in ('contacted','trained','active')
      and public.lead_visible(l.referred_by, l.profile_id);
  out := jsonb_set(out, '{s2}', to_jsonb(c));

  select count(*) into c from public.recruiter_leads l
    where l.stage in ('trained','active')
      and public.lead_visible(l.referred_by, l.profile_id);
  out := jsonb_set(out, '{s3}', to_jsonb(c));

  select count(*) into c from public.recruiter_leads l
    where l.stage = 'active' and l.profile_id is not null
      and public.lead_visible(l.referred_by, l.profile_id);
  out := jsonb_set(out, '{s4}', to_jsonb(c));

  select count(*) into c from public.recruiter_leads l
    where l.stage = 'active' and l.profile_id is not null
      and exists(select 1 from public.applications a where a.recruiter_id = l.profile_id)
      and public.lead_visible(l.referred_by, l.profile_id);
  out := jsonb_set(out, '{s5}', to_jsonb(c));

  select count(*) into c from public.recruiter_leads l
    where l.stage = 'active' and l.profile_id is not null
      and exists(select 1 from public.applications a
                  where a.recruiter_id = l.profile_id
                    and a.status in ('interview','accepted','validated','hired'))
      and public.lead_visible(l.referred_by, l.profile_id);
  out := jsonb_set(out, '{s6}', to_jsonb(c));

  select count(*) into c from public.recruiter_leads l
    where l.stage = 'active' and l.profile_id is not null
      and exists(select 1 from public.commissions cm
                 where (cm.rec_id = l.profile_id or cm.sen_id = l.profile_id)
                   and cm.due_date <= (now() at time zone 'Africa/Cairo')::date
                   and cm.resigned_at is null)
      and public.lead_visible(l.referred_by, l.profile_id);
  out := jsonb_set(out, '{s7}', to_jsonb(c));

  return out;
end $fn$;

create or replace function public.save_message_template(p_stage text, p_lang text, p_body text) returns void
language plpgsql security definer set search_path=public as $fn$
begin
  if not public.is_boss() then raise exception 'not allowed'; end if;
  if p_stage not in ('new','contacted','trained','active','dropped') then raise exception 'bad stage'; end if;
  if p_lang not in ('ar','en') then raise exception 'bad lang'; end if;
  insert into public.message_templates(stage,lang,body)
  values (p_stage, p_lang, left(coalesce(p_body,''),2000))
  on conflict (stage, lang) do update set body = excluded.body;
end $fn$;

revoke execute on function public.recruiter_leads_list(), public.lead_set_stage(uuid,text,text),
  public.stale_leads(int), public.lead_link_profile(uuid,uuid,boolean),
  public.recruiting_funnel(), public.save_message_template(text,text,text) from public, anon;
grant execute on function public.recruiter_leads_list(), public.lead_set_stage(uuid,text,text),
  public.stale_leads(int), public.lead_link_profile(uuid,uuid,boolean),
  public.recruiting_funnel(), public.save_message_template(text,text,text) to authenticated;

notify pgrst, 'reload schema';
select 'join 2 ok' as result;
