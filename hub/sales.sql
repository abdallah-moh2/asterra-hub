-- =====================================================================
-- أستيرا — نظام السيلز: داتا الدكاترة، التوزيع اليومي حسب الأداء،
-- تأكيد الاستلام، تقرير آخر اليوم، رجوع الداتا اللي ماتشتغلتش،
-- وتحويل الليد المقفولة لعميل في الهَب.
-- الصق الملف ده كله في Supabase: SQL Editor ← New query ← Run (مرة واحدة)
-- لازم schema.sql يكون اتنفذ قبله. آمن لو اتشغّل أكتر من مرة.
-- =====================================================================

-- ---------- 1) دوال مساعدة ----------
create or replace function public.ah_sales() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.ah_role() = 'sales', false)
$$;

create or replace function public.sales_today() returns date
language sql stable as $$ select (now() at time zone 'Africa/Cairo')::date $$;

-- توحيد أرقام الموبايل (مصر والسعودية) عشان نمنع التكرار
create or replace function public.sales_norm_phone(p text) returns text
language plpgsql immutable as $$
declare d text;
begin
  if p is null then return null; end if;
  d := translate(p, '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', '01234567890123456789');
  d := regexp_replace(d, '\D', '', 'g');
  if d like '00%' then d := substr(d, 3); end if;
  if length(d) = 11 and d like '01%' then d := '2' || d; end if;                 -- 01xxxxxxxxx  -> 201xxxxxxxxx
  if length(d) = 10 and d ~ '^1[0125]' then d := '20' || d; end if;              -- 1xxxxxxxxx   -> 201xxxxxxxxx
  if length(d) = 10 and d like '05%' then d := '966' || substr(d, 2); end if;    -- 05xxxxxxxx   -> 9665xxxxxxxx
  if length(d) = 9 and d like '5%' then d := '966' || d; end if;                 -- 5xxxxxxxx    -> 9665xxxxxxxx
  if length(d) < 8 or length(d) > 15 then return null; end if;
  return d;
end $$;

-- ---------- 2) الجداول ----------
create table if not exists public.sales_settings (
  id                int primary key default 1 check (id = 1),
  per_rep           int not null default 30,   -- متوسط عدد الليدز لكل سيلز في اليوم (قبل وزن الأداء)
  run_hour          int not null default 9,    -- ساعة التوزيع التلقائي (توقيت القاهرة)
  return_after_days int not null default 1,    -- لو استلم ومحطش نتيجة خلال الأيام دي ترجع تتوزع
  max_attempts      int not null default 3,    -- بعد كام "مردش" الرقم يروح لسيلز تاني
  max_recycles      int not null default 3,    -- بعد كام مرة توزيع من غير نتيجة الرقم يتقفل
  perf_days         int not null default 30,   -- الأداء بيتحسب على آخر كام يوم
  wa_template       text not null default 'أهلاً دكتور {name}، معاك {rep} من ASTERRA ADV. بنساعد العيادات تجيب حجوزات أكتر من السوشيال ميديا والإعلانات. ينفع آخد من وقتك ٥ دقايق؟',
  intake_token      text not null default md5(random()::text || clock_timestamp()::text),
  updated_at        timestamptz not null default now()
);
insert into public.sales_settings (id) values (1) on conflict (id) do nothing;

create table if not exists public.sales_reps (
  uid             uuid primary key,
  active          boolean not null default true,
  daily_cap       int not null default 60,
  weight_override numeric,
  off_until       date,
  updated_at      timestamptz not null default now()
);

create table if not exists public.sales_leads (
  id              uuid primary key default gen_random_uuid(),
  created_at      timestamptz not null default now(),
  created_by      uuid,
  name            text not null default '',
  phone           text not null default '',
  phone_norm      text not null unique,
  specialty       text not null default '',
  clinic          text not null default '',
  city            text not null default '',
  area            text not null default '',
  email           text not null default '',
  notes           text not null default '',
  source          text not null default 'excel',
  batch           text not null default '',
  priority        int not null default 0,
  status          text not null default 'new',
  assignee        uuid,
  assigned_at     timestamptz,
  assigned_day    date,
  received_at     timestamptz,
  attempts        int not null default 0,
  last_touch      timestamptz,
  last_note       text not null default '',
  next_follow     date,
  deal_value      numeric,
  package         text not null default '',
  lost_reason     text not null default '',
  prev_assignees  uuid[] not null default '{}',
  recycles        int not null default 0,
  won_by          uuid,
  won_at          timestamptz,
  client_id       text,
  handed_at       timestamptz,
  handed_by       uuid,
  constraint sales_leads_status check (status in
    ('new','assigned','received','no_answer','follow_up','interested','meeting','won','lost','wrong')),
  constraint sales_leads_len check (char_length(name) <= 120 and char_length(phone) <= 40
    and char_length(specialty) <= 80 and char_length(clinic) <= 120 and char_length(city) <= 60
    and char_length(area) <= 80 and char_length(email) <= 120 and char_length(notes) <= 1000
    and char_length(last_note) <= 1000 and char_length(package) <= 80 and char_length(lost_reason) <= 200)
);
create index if not exists sales_leads_status_idx   on public.sales_leads (status);
create index if not exists sales_leads_assignee_idx on public.sales_leads (assignee, status);
create index if not exists sales_leads_day_idx      on public.sales_leads (assigned_day);
alter table public.sales_leads replica identity full;

create table if not exists public.sales_log (
  id          bigint generated always as identity primary key,
  at          timestamptz not null default now(),
  lead_id     uuid references public.sales_leads(id) on delete cascade,
  by          uuid,
  kind        text not null,   -- import | assign | return | receive | outcome | note | reassign | handover
  from_status text,
  to_status   text,
  note        text not null default '',
  meta        jsonb not null default '{}'::jsonb
);
create index if not exists sales_log_lead_idx on public.sales_log (lead_id, at desc);
create index if not exists sales_log_by_idx   on public.sales_log (by, kind, at desc);

create table if not exists public.sales_reports (
  day     date not null,
  uid     uuid not null,
  at      timestamptz not null default now(),
  counts  jsonb not null default '{}'::jsonb,
  note    text not null default '',
  primary key (day, uid)
);

create table if not exists public.sales_runs (
  id       bigint generated always as identity primary key,
  day      date not null,
  at       timestamptz not null default now(),
  by       uuid,
  mode     text not null,       -- auto | manual
  summary  jsonb not null default '{}'::jsonb
);
create index if not exists sales_runs_day_idx on public.sales_runs (day desc);

-- ---------- 3) الصلاحيات ----------
alter table public.sales_settings enable row level security;
alter table public.sales_reps     enable row level security;
alter table public.sales_leads    enable row level security;
alter table public.sales_log      enable row level security;
alter table public.sales_reports  enable row level security;
alter table public.sales_runs     enable row level security;

revoke all on public.sales_settings, public.sales_reps, public.sales_leads, public.sales_log,
  public.sales_reports, public.sales_runs from anon, authenticated;
grant select, update on public.sales_settings to authenticated;
grant select, insert, update, delete on public.sales_reps to authenticated;
grant select, delete on public.sales_leads to authenticated;
grant select on public.sales_log, public.sales_reports, public.sales_runs to authenticated;

drop policy if exists ss_read on public.sales_settings;
create policy ss_read on public.sales_settings for select to authenticated using (public.ah_manager());
drop policy if exists ss_upd on public.sales_settings;
create policy ss_upd on public.sales_settings for update to authenticated using (public.ah_manager()) with check (public.ah_manager());

drop policy if exists sr_read on public.sales_reps;
create policy sr_read on public.sales_reps for select to authenticated using (public.ah_manager() or uid = auth.uid());
drop policy if exists sr_write on public.sales_reps;
create policy sr_write on public.sales_reps for all to authenticated using (public.ah_manager()) with check (public.ah_manager());

drop policy if exists sl_read on public.sales_leads;
create policy sl_read on public.sales_leads for select to authenticated using (public.ah_manager() or assignee = auth.uid());
drop policy if exists sl_del on public.sales_leads;
create policy sl_del on public.sales_leads for delete to authenticated using (public.ah_manager());

drop policy if exists slog_read on public.sales_log;
create policy slog_read on public.sales_log for select to authenticated using (
  public.ah_manager() or exists (select 1 from public.sales_leads l where l.id = lead_id and l.assignee = auth.uid()));

drop policy if exists srep_read on public.sales_reports;
create policy srep_read on public.sales_reports for select to authenticated using (public.ah_manager() or uid = auth.uid());

drop policy if exists sruns_read on public.sales_runs;
create policy sruns_read on public.sales_runs for select to authenticated using (public.ah_manager() or public.ah_sales());

-- ---------- 4) إضافة الداتا ----------
-- رفع شيت/إضافة يدوي (الإدارة بس). p_rows = [{name, phone, specialty, clinic, city, area, email, notes}, ...]
create or replace function public.sales_import(p_rows jsonb, p_source text default 'excel', p_batch text default '')
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_total int; v_valid int; v_ins int;
begin
  if not public.ah_manager() then raise exception 'not allowed'; end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) > 5000 then raise exception 'bad rows'; end if;
  v_total := jsonb_array_length(p_rows);
  with src as (
    select left(trim(coalesce(r->>'name','')),120) name, left(trim(coalesce(r->>'phone','')),40) phone,
           public.sales_norm_phone(r->>'phone') pn,
           left(trim(coalesce(r->>'specialty','')),80) specialty, left(trim(coalesce(r->>'clinic','')),120) clinic,
           left(trim(coalesce(r->>'city','')),60) city, left(trim(coalesce(r->>'area','')),80) area,
           left(trim(coalesce(r->>'email','')),120) email, left(trim(coalesce(r->>'notes','')),1000) notes
    from jsonb_array_elements(p_rows) r
  ), valid as (
    select distinct on (pn) * from src where pn is not null
  ), ins as (
    insert into public.sales_leads (created_by, name, phone, phone_norm, specialty, clinic, city, area, email, notes, source, batch)
    select auth.uid(), name, phone, pn, specialty, clinic, city, area, email, notes,
           left(coalesce(nullif(p_source,''),'excel'),20), left(coalesce(p_batch,''),80)
    from valid
    on conflict (phone_norm) do nothing
    returning id
  ), lg as (
    insert into public.sales_log (lead_id, by, kind, to_status, meta)
    select id, auth.uid(), 'import', 'new', jsonb_build_object('source', p_source, 'batch', p_batch) from ins
    returning 1
  )
  select (select count(*) from src where pn is not null), (select count(*) from lg) into v_valid, v_ins;
  return jsonb_build_object('total', v_total, 'inserted', v_ins, 'duplicates', v_valid - v_ins, 'invalid', v_total - v_valid);
end $$;

-- استقبال ليد من إعلانات فيسبوك (عن طريق Make/Zapier) — محمي بكود سري
create or replace function public.sales_intake(p_token text, p_row jsonb)
returns text language plpgsql security definer set search_path = public as $$
declare v_pn text; v_id uuid;
begin
  if p_token is null or p_token <> (select intake_token from public.sales_settings where id = 1) then
    raise exception 'bad token';
  end if;
  v_pn := public.sales_norm_phone(p_row->>'phone');
  if v_pn is null then return 'invalid'; end if;
  insert into public.sales_leads (name, phone, phone_norm, specialty, clinic, city, area, email, notes, source, batch, priority)
  values (left(trim(coalesce(p_row->>'name','')),120), left(trim(coalesce(p_row->>'phone','')),40), v_pn,
          left(trim(coalesce(p_row->>'specialty','')),80), left(trim(coalesce(p_row->>'clinic','')),120),
          left(trim(coalesce(p_row->>'city','')),60), left(trim(coalesce(p_row->>'area','')),80),
          left(trim(coalesce(p_row->>'email','')),120), left(trim(coalesce(p_row->>'notes','')),1000),
          left(coalesce(nullif(p_row->>'source',''),'facebook'),20), left(coalesce(p_row->>'campaign',''),80), 2)
  on conflict (phone_norm) do nothing
  returning id into v_id;
  if v_id is null then return 'duplicate'; end if;
  insert into public.sales_log (lead_id, kind, to_status, meta) values (v_id, 'import', 'new', jsonb_build_object('source', 'facebook'));
  return 'ok';
end $$;

-- ---------- 5) التوزيع اليومي حسب الأداء ----------
create or replace function public.sales__run(p_by uuid, p_mode text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  s public.sales_settings; d date := public.sales_today(); first_run boolean;
  v_returned int := 0; v_closed int := 0; v_pool int; v_sum int; v_p0 numeric; rec record; v_uid uuid;
  v_assigned int := 0; v_summary jsonb;
begin
  select * into s from public.sales_settings where id = 1;
  perform pg_advisory_xact_lock(7741001);
  first_run := not exists (select 1 from public.sales_runs where day = d);
  if p_mode = 'auto' and not first_run then
    return (select summary || jsonb_build_object('at', at, 'already', true) from public.sales_runs where day = d order by id desc limit 1);
  end if;

  -- (أ) الداتا اللي ماتشتغلتش ترجع للمخزن — مرة واحدة أول اليوم
  if first_run then
    with stale as (
      select id, assignee, status, recycles from public.sales_leads
      where (status = 'assigned' and assigned_day < d)
         or (status = 'received' and assigned_day <= d - s.return_after_days)
         or (status = 'no_answer' and attempts >= s.max_attempts)
      for update
    ), upd as (
      update public.sales_leads l set
        status = case when st.recycles + 1 > s.max_recycles then 'lost' else 'new' end,
        lost_reason = case when st.recycles + 1 > s.max_recycles then 'اتوزعت ' || (st.recycles + 1) || ' مرات من غير نتيجة' else l.lost_reason end,
        prev_assignees = case when st.assignee is null then l.prev_assignees else array_append(l.prev_assignees, st.assignee) end,
        assignee = null, assigned_at = null, assigned_day = null, received_at = null, attempts = 0,
        recycles = st.recycles + 1
      from stale st where l.id = st.id
      returning l.id, st.assignee old_assignee, st.status old_status, l.status new_status
    ), lg as (
      insert into public.sales_log (lead_id, by, kind, from_status, to_status, note, meta)
      select id, p_by, 'return', old_status, new_status,
             case when new_status = 'lost' then 'اتقفلت بعد توزيع أكتر من مرة' else 'رجعت للمخزن تتوزع تاني' end,
             jsonb_build_object('from', old_assignee)
      from upd returning to_status
    )
    select count(*) filter (where to_status = 'new'), count(*) filter (where to_status = 'lost') into v_returned, v_closed from lg;
  end if;

  -- (ب) السيلز المتاحين النهارده + وزن كل واحد حسب أداءه
  insert into public.sales_reps (uid)
    select (m.id)::uuid from public.docs m
    where m.col = 'members' and m.data->>'kind' = 'sales' and m.data->>'status' = 'active'
      and m.id ~ '^[0-9a-f-]{36}$'
  on conflict (uid) do nothing;

  drop table if exists _sr;
  create temp table _sr on commit drop as
  with reps as (
    select r.uid, r.daily_cap, r.weight_override
    from public.sales_reps r
    join public.docs m on m.path = 'members/' || r.uid::text
    where r.active and (r.off_until is null or r.off_until < d)
      and m.data->>'kind' = 'sales' and m.data->>'status' = 'active'
  ), perf as (
    select lg.by uid, count(distinct lg.lead_id) handled,
           count(distinct lg.lead_id) filter (where lg.to_status = 'won') won
    from public.sales_log lg
    where lg.kind = 'outcome' and lg.at > now() - make_interval(days => s.perf_days)
    group by lg.by
  ), disc as (
    select l.by uid,
           count(distinct (l.at at time zone 'Africa/Cairo')::date) days_assigned,
           (select count(*) from public.sales_reports rp where rp.uid = l.by and rp.day > d - 14) days_reported
    from public.sales_log l
    where l.kind = 'assign' and l.at > now() - interval '14 days' and (l.at at time zone 'Africa/Cairo')::date < d
    group by l.by
  )
  select r.uid, r.daily_cap, r.weight_override,
         coalesce(p.handled, 0) handled, coalesce(p.won, 0) won,
         case when coalesce(dc.days_assigned, 0) = 0 then 1.0
              else least(1.0, dc.days_reported::numeric / dc.days_assigned) end report_rate,
         1.0::numeric w, 0 target, 0 got
  from reps r left join perf p on p.uid = r.uid left join disc dc on dc.uid = r.uid;

  -- معدل القفل العام للفريق (الأساس اللي بنقارن بيه)
  select case when sum(handled) >= 20 and sum(won) > 0 then sum(won)::numeric / sum(handled) else 0.05 end
    into v_p0 from _sr;
  update _sr set w = coalesce(weight_override,
      greatest(0.5, least(2.0, ((won + 20 * v_p0) / (handled + 20)) / v_p0)) * (0.85 + 0.15 * report_rate));
  update _sr set target = least(daily_cap, greatest(1, round(s.per_rep * w)::int));

  -- (ج) تقسيم المخزن على الأهداف (لو الداتا أقل، بنقسمها بنسبة الأوزان)
  select count(*) into v_pool from public.sales_leads where status = 'new' and assignee is null;
  select coalesce(sum(target), 0) into v_sum from _sr;
  if v_sum > v_pool and v_sum > 0 then
    update _sr set target = floor(v_pool::numeric * target / v_sum);
    -- الباقي يروح للأعلى وزناً
    for rec in select uid from _sr order by w desc, uid limit (v_pool - (select sum(target) from _sr)) loop
      update _sr set target = target + 1 where uid = rec.uid;
    end loop;
  end if;

  -- (د) التوزيع: الأحدث والأهم الأول، ومش بيرجع لنفس السيلز اللي جربه قبل كده
  for rec in
    select id, prev_assignees from public.sales_leads
    where status = 'new' and assignee is null
    order by priority desc, recycles asc, created_at asc
    for update skip locked
  loop
    select uid into v_uid from _sr
      where got < target and not (uid = any(rec.prev_assignees))
      order by got::numeric / greatest(target, 1), w desc, uid limit 1;
    if v_uid is null then
      select uid into v_uid from _sr where got < target order by got::numeric / greatest(target, 1), w desc, uid limit 1;
    end if;
    exit when v_uid is null;
    update public.sales_leads set status = 'assigned', assignee = v_uid, assigned_at = now(), assigned_day = d,
      received_at = null, attempts = 0 where id = rec.id;
    insert into public.sales_log (lead_id, by, kind, from_status, to_status, meta)
      values (rec.id, v_uid, 'assign', 'new', 'assigned', jsonb_build_object('mode', p_mode));
    update _sr set got = got + 1 where uid = v_uid;
    v_assigned := v_assigned + 1;
    v_uid := null;
  end loop;

  v_summary := jsonb_build_object(
    'returned', v_returned, 'closed', v_closed, 'assigned', v_assigned,
    'pool_left', (select count(*) from public.sales_leads where status = 'new' and assignee is null),
    'team_rate', round(v_p0, 4),
    'reps', coalesce((select jsonb_agg(jsonb_build_object('uid', uid, 'w', round(w, 2), 'target', target, 'got', got,
                       'handled', handled, 'won', won, 'report_rate', round(report_rate, 2)) order by got desc) from _sr), '[]'::jsonb));
  insert into public.sales_runs (day, by, mode, summary) values (d, p_by, p_mode, v_summary);
  return v_summary;
end $$;
revoke execute on function public.sales__run(uuid, text) from public, anon, authenticated;

-- بيتنادى من الصفحة: التلقائي بيشتغل مرة واحدة في اليوم بعد ساعة التوزيع؛ "وزّع دلوقتي" للإدارة بس
create or replace function public.sales_distribute(p_manual boolean default false)
returns jsonb language plpgsql security definer set search_path = public as $$
declare h int := extract(hour from (now() at time zone 'Africa/Cairo'));
begin
  if p_manual then
    if not public.ah_manager() then raise exception 'not allowed'; end if;
    return public.sales__run(auth.uid(), 'manual');
  end if;
  if not (public.ah_manager() or public.ah_sales()) then raise exception 'not allowed'; end if;
  if h < (select run_hour from public.sales_settings where id = 1) then
    return jsonb_build_object('waiting', true);
  end if;
  return public.sales__run(null, 'auto');
end $$;

-- بيتنادى من الجدولة التلقائية في السيرفر (pg_cron)
create or replace function public.sales_cron() returns void
language plpgsql security definer set search_path = public as $$
begin
  if extract(hour from (now() at time zone 'Africa/Cairo')) >= (select run_hour from public.sales_settings where id = 1)
     and not exists (select 1 from public.sales_runs where day = public.sales_today()) then
    perform public.sales__run(null, 'auto');
  end if;
end $$;
revoke execute on function public.sales_cron() from public, anon, authenticated;

-- ---------- 6) شغل السيلز ----------
-- تأكيد استلام داتا النهارده
create or replace function public.sales_receive()
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not (public.ah_sales() or public.ah_manager()) then raise exception 'not allowed'; end if;
  with u as (
    update public.sales_leads set status = 'received', received_at = now()
    where assignee = auth.uid() and status = 'assigned'
    returning id
  ), lg as (
    insert into public.sales_log (lead_id, by, kind, from_status, to_status)
    select id, auth.uid(), 'receive', 'assigned', 'received' from u returning 1
  ) select count(*) into n from lg;
  return n;
end $$;

-- نتيجة المكالمة
create or replace function public.sales_outcome(p_id uuid, p_status text, p_note text default '',
  p_next date default null, p_value numeric default null, p_package text default '', p_reason text default '')
returns jsonb language plpgsql security definer set search_path = public as $$
declare l public.sales_leads; mgr boolean := public.ah_manager(); v_old text;
begin
  select * into l from public.sales_leads where id = p_id for update;
  if not found then raise exception 'not found'; end if;
  v_old := l.status;
  if not (mgr or (public.ah_sales() and l.assignee = auth.uid())) then raise exception 'not allowed'; end if;
  if p_status not in ('no_answer','follow_up','interested','meeting','won','lost','wrong') then raise exception 'bad status'; end if;
  if l.client_id is not null then raise exception 'already handed over'; end if;
  update public.sales_leads set
    status = p_status,
    received_at = coalesce(received_at, now()),
    attempts = attempts + case when p_status = 'no_answer' then 1 else 0 end,
    last_touch = now(),
    last_note = left(coalesce(nullif(trim(p_note), ''), last_note), 1000),
    next_follow = case when p_status in ('no_answer','follow_up','interested','meeting')
                       then coalesce(p_next, public.sales_today() + 1) else null end,
    deal_value = case when p_status = 'won' then p_value else deal_value end,
    package = case when p_status = 'won' then left(coalesce(p_package, ''), 80) else package end,
    lost_reason = case when p_status in ('lost','wrong') then left(coalesce(p_reason, ''), 200) else lost_reason end,
    won_by = case when p_status = 'won' then coalesce(assignee, auth.uid()) else won_by end,
    won_at = case when p_status = 'won' then now() else won_at end
  where id = p_id returning * into l;
  insert into public.sales_log (lead_id, by, kind, from_status, to_status, note, meta)
  values (p_id, coalesce(l.assignee, auth.uid()), 'outcome', v_old, p_status, left(coalesce(p_note, ''), 1000),
          jsonb_strip_nulls(jsonb_build_object('next', p_next, 'value', p_value, 'package', nullif(p_package, ''),
                                               'reason', nullif(p_reason, ''), 'actor', auth.uid())));
  return to_jsonb(l);
end $$;

create or replace function public.sales_note(p_id uuid, p_note text)
returns void language plpgsql security definer set search_path = public as $$
declare l public.sales_leads;
begin
  select * into l from public.sales_leads where id = p_id;
  if not found then raise exception 'not found'; end if;
  if not (public.ah_manager() or (public.ah_sales() and l.assignee = auth.uid())) then raise exception 'not allowed'; end if;
  update public.sales_leads set last_note = left(p_note, 1000), last_touch = now() where id = p_id;
  insert into public.sales_log (lead_id, by, kind, note) values (p_id, auth.uid(), 'note', left(p_note, 1000));
end $$;

-- تقرير آخر اليوم
create or replace function public.sales_submit_report(p_note text default '')
returns jsonb language plpgsql security definer set search_path = public as $$
declare d date := public.sales_today(); c jsonb;
begin
  if not public.ah_sales() then raise exception 'not allowed'; end if;
  with today_out as (
    select distinct on (lead_id) lead_id, to_status from public.sales_log
    where by = auth.uid() and kind = 'outcome' and (at at time zone 'Africa/Cairo')::date = d
    order by lead_id, at desc
  )
  select jsonb_build_object(
    'assigned_today', (select count(*) from public.sales_leads where assignee = auth.uid() and assigned_day = d),
    'worked', (select count(*) from today_out),
    'pending', (select count(*) from public.sales_leads where assignee = auth.uid() and status in ('assigned','received')),
    'by_status', coalesce((select jsonb_object_agg(to_status, n) from (select to_status, count(*) n from today_out group by to_status) x), '{}'::jsonb),
    'won_value', coalesce((select sum(deal_value) from public.sales_leads where won_by = auth.uid() and (won_at at time zone 'Africa/Cairo')::date = d), 0)
  ) into c;
  insert into public.sales_reports (day, uid, counts, note) values (d, auth.uid(), c, left(coalesce(p_note, ''), 2000))
  on conflict (day, uid) do update set counts = excluded.counts, note = excluded.note, at = now();
  return c;
end $$;

-- ---------- 7) الإدارة ----------
-- نقل ليدز لسيلز تاني، أو رجوعها للمخزن (p_to = null)
create or replace function public.sales_reassign(p_ids uuid[], p_to uuid)
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not public.ah_manager() then raise exception 'not allowed'; end if;
  with old as (select id, assignee, status from public.sales_leads where id = any(p_ids) and client_id is null for update),
  u as (
    update public.sales_leads l set
      assignee = p_to,
      status = case when p_to is null then 'new' when old.status in ('new','assigned','received') then 'assigned' else old.status end,
      assigned_at = case when p_to is null then null else now() end,
      assigned_day = case when p_to is null then null else public.sales_today() end,
      received_at = case when p_to is null or old.status in ('new','assigned','received') then null else l.received_at end,
      prev_assignees = case when old.assignee is null or old.assignee = p_to then l.prev_assignees else array_append(l.prev_assignees, old.assignee) end
    from old where l.id = old.id
    returning l.id, old.assignee old_a, old.status old_s, l.status new_s
  ), lg as (
    insert into public.sales_log (lead_id, by, kind, from_status, to_status, meta)
    select id, auth.uid(), 'reassign', old_s, new_s, jsonb_build_object('from', old_a, 'to', p_to) from u returning 1
  ) select count(*) into n from lg;
  return n;
end $$;

-- تحويل الليد المقفولة لعميل في الهَب (العملاء والباقات)
create or replace function public.sales_handover(p_id uuid)
returns text language plpgsql security definer set search_path = public as $$
declare l public.sales_leads; cid text; colors text[] := array['#1f3fe0','#00b8f0','#7c3aed','#e11d74','#0e9f6e','#f59e0b','#ef4444','#0891b2'];
begin
  if not public.ah_manager() then raise exception 'not allowed'; end if;
  select * into l from public.sales_leads where id = p_id for update;
  if not found then raise exception 'not found'; end if;
  if l.status <> 'won' then raise exception 'not won'; end if;
  if l.client_id is not null then return l.client_id; end if;
  cid := 's' || substr(md5(random()::text || clock_timestamp()::text), 1, 12);
  insert into public.docs (path, col, id, data) values ('clients/' || cid, 'clients', cid, jsonb_build_object(
    'name', coalesce(nullif(l.clinic, ''), case when l.name ~ '^(د\.|دكتور|Dr)' then l.name else 'د. ' || l.name end),
    'specialty', l.specialty,
    'phone', regexp_replace(l.phone_norm, '\D', '', 'g'),
    'color', colors[1 + (abs(hashtext(cid)) % array_length(colors, 1))],
    'pkg', '{}'::jsonb,
    'notes', trim(both ' ·' from concat_ws(' · ', 'اتحوّل من السيلز', nullif(l.package, ''),
              case when l.deal_value is not null then l.deal_value::text || ' ج' end, nullif(l.city, ''), nullif(l.last_note, ''))),
    'active', true,
    'fromLead', l.id,
    'contact', l.name,
    'at', (extract(epoch from now()) * 1000)::bigint));
  update public.sales_leads set client_id = cid, handed_at = now(), handed_by = auth.uid() where id = p_id;
  insert into public.sales_log (lead_id, by, kind, from_status, to_status, note, meta)
  values (p_id, auth.uid(), 'handover', 'won', 'won', 'اتحوّل لعميل في الهَب', jsonb_build_object('client', cid));
  return cid;
end $$;

create or replace function public.sales_new_token() returns text
language plpgsql security definer set search_path = public as $$
declare t text := md5(random()::text || clock_timestamp()::text);
begin
  if not public.ah_manager() then raise exception 'not allowed'; end if;
  update public.sales_settings set intake_token = t, updated_at = now() where id = 1;
  return t;
end $$;

create or replace function public.sales_wa_template() returns text
language sql stable security definer set search_path = public as $$
  select case when public.ah_sales() or public.ah_manager() then (select wa_template from public.sales_settings where id = 1) end
$$;

grant execute on function public.sales_wa_template(), public.ah_sales(), public.sales_today(), public.sales_norm_phone(text),
  public.sales_import(jsonb, text, text), public.sales_distribute(boolean), public.sales_receive(),
  public.sales_outcome(uuid, text, text, date, numeric, text, text), public.sales_note(uuid, text),
  public.sales_submit_report(text), public.sales_reassign(uuid[], uuid), public.sales_handover(uuid),
  public.sales_new_token() to authenticated;
grant execute on function public.sales_intake(text, jsonb) to anon, authenticated;

-- ---------- 8) التحديث اللحظي ----------
do $$ begin alter publication supabase_realtime add table public.sales_leads;   exception when others then null; end $$;
do $$ begin alter publication supabase_realtime add table public.sales_reports; exception when others then null; end $$;
do $$ begin alter publication supabase_realtime add table public.sales_runs;    exception when others then null; end $$;

-- ---------- 9) التوزيع التلقائي على السيرفر كل يوم ----------
-- بيشتغل كل ربع ساعة ويوزّع مرة واحدة بس بعد ساعة التوزيع. لو pg_cron مش متاح،
-- الصفحة نفسها بتوزّع أول ما أي حد من السيلز أو الإدارة يفتحها بعد الساعة دي.
do $$ begin
  create extension if not exists pg_cron;
exception when others then raise notice 'pg_cron مش متاح: %', sqlerrm; end $$;
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'asterra-sales-daily';
    perform cron.schedule('asterra-sales-daily', '*/15 * * * *', 'select public.sales_cron()');
  end if;
exception when others then raise notice 'الجدولة اتخطت: %', sqlerrm; end $$;
