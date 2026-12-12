-- promo_test.sql — اختبار آمن (read-only بالأساس) على البيانات الحقيقية.
-- شغّله في SQL Editor. ميعملش أي fake inserts عشان ما يكسروش قيود الجدولة.

-- 1) مين وصل شرط الترقية Junior→Senior دلوقتي (تعيينات مثبتة آخر 90 يوم)؟
select p.full_name, p.role,
       public.confirmed_hires(p.id, 90) as confirmed_90d,
       (select target from public.level_rules where key='junior_senior_hires' and active) as needed
from public.profiles p
where p.role = 'recruiter' and coalesce(p.active,true)
order by confirmed_90d desc;

-- لو فيه حد confirmed_90d >= needed، شغّل السطر ده هيترقى فعلاً (ده الفعل الحقيقي):
--   select public.recompute_levels();

-- 2) استمرارية الأيام (آخر 7 أيام) لكل فريق
select p.full_name, p.role, public.user_streak(p.id) as streak_days
from public.profiles p
where p.role in ('recruiter','senior_recruiter','team_leader') and coalesce(p.active,true)
order by streak_days desc;

-- 3) شارة القناص: مين عنده تعيين في أقل من 7 أيام من التقديم
select p.full_name, count(*) as sniper_hits
from public.commissions c
join public.applications a on a.id = c.app_id
join public.profiles p on p.id = c.rec_id
where c.created_at - a.created_at <= interval '7 days'
group by p.full_name;

-- 4) الكارت الجاهز للأونر (يعمل بس لو جلسة الاختبار دي مشرف/أونر)
do $$
begin
  perform public.recruiter_spotlight();
exception when others then
  raise notice 'spotlight: %  ←  جرّبه من زرار شاشة الأونر (ops.html) بدل كده', sqlerrm;
end $$;
