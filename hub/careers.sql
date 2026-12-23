-- =====================================================================
-- أستيرا — صفحة الوظايف (asterraadv.com/careers)
-- كل الوظايف في صفحة واحدة، وكل وظيفة ليها أسئلتها.
-- الصق الملف ده كله في Supabase: SQL Editor ← New query ← Run (مرة واحدة)
-- لازم schema.sql و sales.sql يكونوا اتنفذوا قبله. آمن لو اتشغّل أكتر من مرة.
-- =====================================================================

-- 1) الوظايف (الإدارة تفتح وتقفل التقديم من الهَب)
create table if not exists public.careers_jobs (
  id    text primary key,
  title text not null,
  open  boolean not null default true,
  sort  int not null default 0,
  constraint careers_job_id check (id ~ '^[a-z][a-z0-9-]{1,30}$' and char_length(title) between 2 and 80)
);
insert into public.careers_jobs (id, title, sort) values
  ('sales',    'مسؤول مبيعات (سيلز)', 1),
  ('designer', 'جرافيك ديزاينر', 2),
  ('video',    'مونتير وموشن جرافيك', 3),
  ('content',  'كاتب محتوى', 4),
  ('social',   'سوشيال ميديا سبيشاليست', 5),
  ('ads',      'ميديا باير (إعلانات ممولة)', 6),
  ('photo',    'مصور فوتو وفيديو', 7),
  ('web',      'مطوّر مواقع', 8)
on conflict (id) do nothing;   -- لو قفلت وظيفة، إعادة التشغيل مش هتفتحها تاني

alter table public.careers_jobs enable row level security;
revoke all on public.careers_jobs from anon, authenticated;
grant select on public.careers_jobs to anon, authenticated;
grant update on public.careers_jobs to authenticated;
drop policy if exists cj_read on public.careers_jobs;
create policy cj_read on public.careers_jobs for select to anon, authenticated using (true);
drop policy if exists cj_upd on public.careers_jobs;
create policy cj_upd on public.careers_jobs for update to authenticated using (public.ah_manager()) with check (public.ah_manager());

-- 2) الطلبات
create table if not exists public.job_applications (
  id           uuid primary key default gen_random_uuid(),
  created_at   timestamptz not null default now(),
  job          text not null default 'sales',
  name         text not null,
  phone        text not null,
  phone_norm   text not null,
  email        text not null default '',
  age          int,
  city         text not null default '',
  education    text not null default '',
  english      text not null default '',
  exp_years    text not null default '',
  start_when   text not null default '',
  portfolio    text not null default '',
  key_q        text not null default '',
  key_a        text not null default '',
  answers      jsonb not null default '[]',
  why          text not null default '',
  heard_from   text not null default '',
  cv_path      text,
  status       text not null default 'new',
  rating       int,
  notes        text not null default '',
  reviewed_by  uuid,
  reviewed_at  timestamptz
);
-- لو النسخة القديمة (سيلز بس) كانت اتشغّلت قبل كده
alter table public.job_applications add column if not exists job       text not null default 'sales';
alter table public.job_applications add column if not exists portfolio text not null default '';
alter table public.job_applications add column if not exists key_q     text not null default '';
alter table public.job_applications add column if not exists key_a     text not null default '';
alter table public.job_applications add column if not exists answers   jsonb not null default '[]';
alter table public.job_applications add column if not exists english   text not null default '';

alter table public.job_applications drop constraint if exists job_app_status;
alter table public.job_applications add constraint job_app_status check (status in ('new','contacted','interview','accepted','rejected'));
alter table public.job_applications drop constraint if exists job_app_rating;
alter table public.job_applications add constraint job_app_rating check (rating is null or rating between 1 and 5);
alter table public.job_applications drop constraint if exists job_app_len;
alter table public.job_applications add constraint job_app_len check (
  char_length(name) between 2 and 120 and char_length(phone) <= 40 and char_length(email) <= 120
  and char_length(city) <= 80 and char_length(education) <= 80 and char_length(english) <= 40 and char_length(exp_years) <= 60
  and char_length(start_when) <= 40 and char_length(portfolio) <= 400 and char_length(key_q) <= 300 and char_length(key_a) <= 3000
  and char_length(why) <= 2000 and char_length(heard_from) <= 80 and char_length(notes) <= 3000
  and coalesce(char_length(cv_path), 0) <= 200 and coalesce(age, 18) between 14 and 80
  and jsonb_typeof(answers) = 'array' and jsonb_array_length(answers) <= 30);
alter table public.job_applications drop constraint if exists job_app_job;
alter table public.job_applications add constraint job_app_job foreign key (job) references public.careers_jobs (id) on update cascade;

create index if not exists job_app_created_idx on public.job_applications (created_at desc);
create index if not exists job_app_phone_idx on public.job_applications (phone_norm, job);

alter table public.job_applications enable row level security;
revoke all on public.job_applications from anon, authenticated;
grant select, update, delete on public.job_applications to authenticated;
drop policy if exists ja_read on public.job_applications;
create policy ja_read on public.job_applications for select to authenticated using (public.ah_manager());
drop policy if exists ja_upd on public.job_applications;
create policy ja_upd on public.job_applications for update to authenticated using (public.ah_manager()) with check (public.ah_manager());
drop policy if exists ja_del on public.job_applications;
create policy ja_del on public.job_applications for delete to authenticated using (public.ah_manager());

-- 3) التقديم من الصفحة العامة (أي حد يقدر يقدّم، بس مايقدرش يشوف أي طلبات)
create or replace function public.careers_apply(p jsonb)
returns text language plpgsql security definer set search_path = public as $$
declare v_pn text; v_cv text := nullif(p->>'cv_path', ''); v_job text := coalesce(p->>'job', 'sales');
  v_ans jsonb; v_pf text := left(trim(coalesce(p->>'portfolio', '')), 400);
begin
  if coalesce(p->>'website', '') <> '' then return 'ok'; end if;              -- فخ للسبام
  if not exists (select 1 from public.careers_jobs where id = v_job and open) then raise exception 'job closed'; end if;
  v_pn := public.sales_norm_phone(p->>'phone');
  if v_pn is null then raise exception 'bad phone'; end if;
  if char_length(trim(coalesce(p->>'name', ''))) < 2 then raise exception 'bad name'; end if;
  if exists (select 1 from public.job_applications where phone_norm = v_pn and job = v_job and created_at > now() - interval '30 days') then
    return 'duplicate';
  end if;
  if (select count(*) from public.job_applications where created_at > now() - interval '1 minute') > 20 then
    raise exception 'slow down';
  end if;
  if v_cv is not null and v_cv !~ '^cv/[0-9a-f-]{36}\.(pdf|docx?|jpe?g|png|webp)$' then v_cv := null; end if;
  if v_pf <> '' and v_pf !~* '^https?://' then v_pf := 'https://' || v_pf; end if;
  -- الإجابات الخاصة بالوظيفة: [{q, a}] — بننضّفها ونقصّها
  select coalesce(jsonb_agg(jsonb_build_object('q', left(e->>'q', 200), 'a', left(e->>'a', 2000)) order by n), '[]')
    into v_ans
    from (select e, n from jsonb_array_elements(case when jsonb_typeof(p->'answers') = 'array' then p->'answers' else '[]' end)
          with ordinality as t(e, n) where jsonb_typeof(e) = 'object' and coalesce(e->>'a', '') <> '' limit 30) s;
  insert into public.job_applications (job, name, phone, phone_norm, email, age, city, education, english, exp_years, start_when,
    portfolio, key_q, key_a, answers, why, heard_from, cv_path)
  values (v_job,
    left(trim(p->>'name'), 120), left(trim(p->>'phone'), 40), v_pn, left(trim(coalesce(p->>'email', '')), 120),
    case when (p->>'age') ~ '^\d{1,2}$' and (p->>'age')::int between 14 and 80 then (p->>'age')::int end,
    left(trim(coalesce(p->>'city', '')), 80), left(coalesce(p->>'education', ''), 80), left(coalesce(p->>'english', ''), 40),
    left(coalesce(p->>'exp_years', ''), 60), left(coalesce(p->>'start_when', ''), 40), v_pf,
    left(coalesce(p->>'key_q', ''), 300), left(trim(coalesce(p->>'key_a', '')), 3000), v_ans,
    left(trim(coalesce(p->>'why', '')), 2000), left(coalesce(p->>'heard_from', ''), 80), v_cv);
  return 'ok';
end $$;
grant execute on function public.careers_apply(jsonb) to anon, authenticated;

-- 4) مكان الـ CV (خاص: المتقدم يرفع بس، والإدارة بس اللي تفتح)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('careers-cv', 'careers-cv', false, 5242880,
  array['application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document','image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists careers_cv_upload on storage.objects;
create policy careers_cv_upload on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'careers-cv' and (storage.foldername(name))[1] = 'cv'
              and name ~ '^cv/[0-9a-f-]{36}\.(pdf|docx?|jpe?g|png|webp)$');
drop policy if exists careers_cv_read on storage.objects;
create policy careers_cv_read on storage.objects for select to authenticated
  using (bucket_id = 'careers-cv' and public.ah_manager());
drop policy if exists careers_cv_delete on storage.objects;
create policy careers_cv_delete on storage.objects for delete to authenticated
  using (bucket_id = 'careers-cv' and public.ah_manager());

-- 5) التحديث اللحظي للإدارة
do $$ begin alter publication supabase_realtime add table public.job_applications; exception when others then null; end $$;
