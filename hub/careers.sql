-- =====================================================================
-- أستيرا — التقديم على وظيفة السيلز (asterraadv.com/careers)
-- الصق الملف ده كله في Supabase: SQL Editor ← New query ← Run (مرة واحدة)
-- لازم schema.sql و sales.sql يكونوا اتنفذوا قبله. آمن لو اتشغّل أكتر من مرة.
-- =====================================================================

-- 1) جدول الطلبات
create table if not exists public.job_applications (
  id           uuid primary key default gen_random_uuid(),
  created_at   timestamptz not null default now(),
  role         text not null default 'sales',
  name         text not null,
  phone        text not null,
  phone_norm   text not null,
  email        text not null default '',
  age          int,
  city         text not null default '',
  education    text not null default '',
  exp_years    text not null default '',
  exp_types    text[] not null default '{}',
  last_job     text not null default '',
  hours        text not null default '',
  times        text[] not null default '{}',
  start_when   text not null default '',
  has_laptop   boolean,
  has_internet boolean,
  english      text not null default '',
  pitch        text not null default '',
  why          text not null default '',
  heard_from   text not null default '',
  cv_path      text,
  status       text not null default 'new',
  rating       int,
  notes        text not null default '',
  reviewed_by  uuid,
  reviewed_at  timestamptz,
  constraint job_app_status check (status in ('new','contacted','interview','accepted','rejected')),
  constraint job_app_rating check (rating is null or rating between 1 and 5),
  constraint job_app_len check (char_length(name) between 2 and 120 and char_length(phone) <= 40 and char_length(email) <= 120
    and char_length(city) <= 80 and char_length(education) <= 80 and char_length(exp_years) <= 40 and char_length(last_job) <= 300
    and char_length(hours) <= 40 and char_length(start_when) <= 40 and char_length(english) <= 40 and char_length(pitch) <= 2000
    and char_length(why) <= 2000 and char_length(heard_from) <= 80 and char_length(notes) <= 3000
    and coalesce(char_length(cv_path), 0) <= 200 and coalesce(age, 18) between 14 and 80
    and cardinality(exp_types) <= 10 and cardinality(times) <= 5)
);
create index if not exists job_app_created_idx on public.job_applications (created_at desc);
create index if not exists job_app_phone_idx on public.job_applications (phone_norm);

alter table public.job_applications enable row level security;
revoke all on public.job_applications from anon, authenticated;
grant select, update, delete on public.job_applications to authenticated;

drop policy if exists ja_read on public.job_applications;
create policy ja_read on public.job_applications for select to authenticated using (public.ah_manager());
drop policy if exists ja_upd on public.job_applications;
create policy ja_upd on public.job_applications for update to authenticated using (public.ah_manager()) with check (public.ah_manager());
drop policy if exists ja_del on public.job_applications;
create policy ja_del on public.job_applications for delete to authenticated using (public.ah_manager());

-- 2) التقديم من الصفحة العامة (أي حد يقدر يقدّم، بس مايقدرش يشوف أي طلبات)
create or replace function public.careers_apply(p jsonb)
returns text language plpgsql security definer set search_path = public as $$
declare v_pn text; v_id uuid; v_cv text := nullif(p->>'cv_path', '');
  arr text[];
begin
  if coalesce(p->>'website', '') <> '' then return 'ok'; end if;              -- فخ للسبام
  v_pn := public.sales_norm_phone(p->>'phone');
  if v_pn is null then raise exception 'bad phone'; end if;
  if char_length(trim(coalesce(p->>'name', ''))) < 2 then raise exception 'bad name'; end if;
  if exists (select 1 from public.job_applications where phone_norm = v_pn and created_at > now() - interval '30 days') then
    return 'duplicate';
  end if;
  if (select count(*) from public.job_applications where created_at > now() - interval '1 minute') > 20 then
    raise exception 'slow down';
  end if;
  if v_cv is not null and v_cv !~ '^cv/[0-9a-f-]{36}\.(pdf|docx?|jpe?g|png|webp)$' then v_cv := null; end if;
  insert into public.job_applications (name, phone, phone_norm, email, age, city, education, exp_years, exp_types, last_job,
    hours, times, start_when, has_laptop, has_internet, english, pitch, why, heard_from, cv_path)
  values (
    left(trim(p->>'name'), 120), left(trim(p->>'phone'), 40), v_pn, left(trim(coalesce(p->>'email', '')), 120),
    case when (p->>'age') ~ '^\d{1,2}$' and (p->>'age')::int between 14 and 80 then (p->>'age')::int end,
    left(trim(coalesce(p->>'city', '')), 80), left(coalesce(p->>'education', ''), 80), left(coalesce(p->>'exp_years', ''), 40),
    coalesce((select array_agg(left(x, 40)) from (select jsonb_array_elements_text(coalesce(p->'exp_types', '[]'::jsonb)) x limit 10) s), '{}'),
    left(trim(coalesce(p->>'last_job', '')), 300), left(coalesce(p->>'hours', ''), 40),
    coalesce((select array_agg(left(x, 40)) from (select jsonb_array_elements_text(coalesce(p->'times', '[]'::jsonb)) x limit 5) s), '{}'),
    left(coalesce(p->>'start_when', ''), 40),
    case p->>'has_laptop' when 'yes' then true when 'no' then false end,
    case p->>'has_internet' when 'yes' then true when 'no' then false end,
    left(coalesce(p->>'english', ''), 40), left(trim(coalesce(p->>'pitch', '')), 2000), left(trim(coalesce(p->>'why', '')), 2000),
    left(coalesce(p->>'heard_from', ''), 80), v_cv)
  returning id into v_id;
  return 'ok';
end $$;
grant execute on function public.careers_apply(jsonb) to anon, authenticated;

-- 3) مكان الـ CV (خاص: المتقدم يرفع بس، والإدارة بس اللي تفتح)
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

-- 4) التحديث اللحظي للإدارة
do $$ begin alter publication supabase_realtime add table public.job_applications; exception when others then null; end $$;
