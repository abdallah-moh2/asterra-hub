-- =====================================================================
-- أستيرا — إحصائيات الموقع (زيارات + ضغطات + تحركات الزوار)
-- الصق الملف ده كله في Supabase: SQL Editor ← New query ← Run  (مرة واحدة)
-- لازم يكون schema.sql اتنفذ قبله (عشان دالة ah_manager).
-- =====================================================================

-- 1) جدول الأحداث: كل زيارة/ضغطة/قسم اتشاف = سطر
create table if not exists public.site_events (
  id      bigint generated always as identity primary key,
  ts      timestamptz not null default now(),
  vid     text not null,          -- رقم عشوائي للزائر (مش بيانات شخصية)
  sid     text not null,          -- رقم عشوائي للزيارة
  ev      text not null,          -- view | section | work | cta | nav | faq | ui | scroll | leave
  target  text,                   -- القسم / المشروع / نوع الزرار
  label   text,
  path    text,
  src     text,                   -- مصدر الزيارة: instagram, facebook, google, direct ...
  ref     text,                   -- الموقع اللي جه منه
  device  text,                   -- mobile | tablet | desktop
  lang    text,
  tz      text,
  dur     int,                    -- ثواني الزيارة (مع leave)
  depth   int,                    -- أقصى نسبة نزول في الصفحة
  newv    boolean,                -- أول مرة يزور الموقع؟
  constraint site_events_ev check (ev in ('view','section','work','cta','nav','faq','ui','scroll','leave')),
  constraint site_events_len check (
    char_length(vid) <= 40 and char_length(sid) <= 40
    and coalesce(char_length(target), 0) <= 80 and coalesce(char_length(label), 0) <= 120
    and coalesce(char_length(path), 0) <= 200 and coalesce(char_length(src), 0) <= 40
    and coalesce(char_length(ref), 0) <= 120 and coalesce(char_length(device), 0) <= 10
    and coalesce(char_length(lang), 0) <= 5 and coalesce(char_length(tz), 0) <= 60
    and coalesce(dur, 0) between 0 and 86400 and coalesce(depth, 0) between 0 and 100)
);
create index if not exists site_events_ts_idx on public.site_events (ts desc);
create index if not exists site_events_sid_idx on public.site_events (sid);

-- 2) الصلاحيات: أي زائر يقدر "يضيف" حدث بس، ومحدش يقرا غير الإدارة
alter table public.site_events enable row level security;
revoke all on public.site_events from anon, authenticated;
grant insert (vid, sid, ev, target, label, path, src, ref, device, lang, tz, dur, depth, newv)
  on public.site_events to anon, authenticated;
grant select on public.site_events to authenticated;

drop policy if exists se_insert on public.site_events;
create policy se_insert on public.site_events for insert to anon, authenticated
  with check (ts > now() - interval '1 minute');

drop policy if exists se_read on public.site_events;
create policy se_read on public.site_events for select to authenticated
  using (public.ah_manager());

-- 3) التحديث اللحظي للداشبورد
do $$ begin
  alter publication supabase_realtime add table public.site_events;
exception when duplicate_object then null; end $$;

-- 4) (اختياري) مسح الأحداث الأقدم من سنة — شغّله وقت ما تحب:
-- delete from public.site_events where ts < now() - interval '365 days';
