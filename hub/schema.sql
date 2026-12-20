-- =====================================================================
-- أستيرا هَب — تجهيز قاعدة البيانات على Supabase
-- الصق الملف ده كله في: SQL Editor ← New query ← Run  (مرة واحدة بس)
-- =====================================================================

-- 1) جدول واحد بيشيل كل البيانات (طلبات، عملاء، أعضاء، تعليقات، إعدادات)
create table if not exists public.docs (
  path       text primary key,
  col        text not null,
  id         text not null,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
create index if not exists docs_col_idx on public.docs (col);
alter table public.docs replica identity full;
alter table public.docs enable row level security;

-- 2) دوال مساعدة: مين المستخدم الحالي ودوره
create or replace function public.ah_me() returns jsonb
language sql stable security definer set search_path = public as $$
  select data from public.docs where path = 'members/' || auth.uid()::text
$$;
create or replace function public.ah_role() returns text
language sql stable security definer set search_path = public as $$
  select case when (public.ah_me() ->> 'status') = 'active' then public.ah_me() ->> 'kind' end
$$;
create or replace function public.ah_client() returns text
language sql stable security definer set search_path = public as $$
  select coalesce(public.ah_me() ->> 'clientId', '')
$$;
create or replace function public.ah_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.ah_role() in ('manager', 'team'), false)
$$;
create or replace function public.ah_manager() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.ah_role() = 'manager', false)
$$;
create or replace function public.ah_no_members() returns boolean
language sql stable security definer set search_path = public as $$
  select not exists (select 1 from public.docs where col = 'members')
$$;
-- هل الطلب ده تبع عميل المستخدم الحالي؟
create or replace function public.ah_my_request(p_path text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.docs r
    where r.path = p_path and r.col = 'requests'
      and public.ah_role() = 'client'
      and (r.data ->> 'clientId') = public.ah_client()
      and public.ah_client() <> ''
  )
$$;

-- 3) صلاحيات القراءة
drop policy if exists ah_read on public.docs;
create policy ah_read on public.docs for select to authenticated using (
  (col = 'members')
  or (col = 'settings')
  or (col = 'clients'  and (public.ah_staff() or (public.ah_role() = 'client' and id = public.ah_client())))
  or (col = 'requests' and (public.ah_staff() or public.ah_my_request(path)))
  or (col like 'requests/%/comments' and (
        public.ah_staff()
        or (not coalesce((data ->> 'internal')::boolean, false)
            and public.ah_my_request(split_part(col, '/', 1) || '/' || split_part(col, '/', 2)))))
);

-- 4) صلاحيات الإضافة
drop policy if exists ah_insert on public.docs;
create policy ah_insert on public.docs for insert to authenticated with check (
  (col = 'members' and (
      public.ah_manager()
      or (id = auth.uid()::text and (data ->> 'status') = 'pending' and (data ->> 'kind') in ('team', 'client'))
      or (id = auth.uid()::text and public.ah_no_members() and (data ->> 'kind') = 'manager' and (data ->> 'status') = 'active')))
  or (col in ('clients', 'settings') and public.ah_manager())
  or (col = 'requests' and (public.ah_staff()
      or (public.ah_role() = 'client' and (data ->> 'clientId') = public.ah_client() and public.ah_client() <> '')))
  or (col like 'requests/%/comments' and (data ->> 'by') = auth.uid()::text and (
        public.ah_staff()
        or (not coalesce((data ->> 'internal')::boolean, false)
            and public.ah_my_request(split_part(col, '/', 1) || '/' || split_part(col, '/', 2)))))
);

-- 5) صلاحيات التعديل
drop policy if exists ah_update on public.docs;
create policy ah_update on public.docs for update to authenticated using (
  (col = 'members' and (public.ah_manager() or id = auth.uid()::text))
  or (col in ('clients', 'settings') and public.ah_manager())
  or (col = 'requests' and (public.ah_staff() or public.ah_my_request(path)))
) with check (
  (col = 'members' and (public.ah_manager()
      or (id = auth.uid()::text and (data ->> 'status') = 'pending' and (data ->> 'kind') in ('team', 'client'))))
  or (col in ('clients', 'settings') and public.ah_manager())
  or (col = 'requests' and (public.ah_staff()
      or (public.ah_role() = 'client' and (data ->> 'clientId') = public.ah_client())))
);

-- 6) صلاحيات المسح: الإدارة بس
drop policy if exists ah_delete on public.docs;
create policy ah_delete on public.docs for delete to authenticated using (public.ah_manager());

-- 7) تعديل جزئي آمن (بيحترم الصلاحيات اللي فوق)
create or replace function public.doc_merge(p_path text, p_patch jsonb) returns void
language plpgsql security invoker set search_path = public as $$
begin
  update public.docs set data = data || p_patch, updated_at = now() where path = p_path;
  if not found then
    raise exception 'not allowed or not found' using errcode = '42501';
  end if;
end $$;
grant execute on function public.doc_merge(text, jsonb) to authenticated;

-- 8) التحديث اللحظي
do $$ begin
  alter publication supabase_realtime add table public.docs;
exception when duplicate_object then null; end $$;

-- 9) مكان الملفات المرفوعة
insert into storage.buckets (id, name, public, file_size_limit)
values ('files', 'files', true, 52428800)
on conflict (id) do nothing;

drop policy if exists ah_files_upload on storage.objects;
create policy ah_files_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'files' and public.ah_role() is not null and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists ah_files_delete on storage.objects;
create policy ah_files_delete on storage.objects for delete to authenticated
  using (bucket_id = 'files' and (public.ah_staff() or owner = auth.uid()));

-- 10) صلاحيات الوصول للمستخدمين المسجلين (والزوار مالهمش أي وصول)
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.docs to authenticated;
grant execute on function public.ah_me(), public.ah_role(), public.ah_client(), public.ah_staff(),
  public.ah_manager(), public.ah_no_members(), public.ah_my_request(text), public.doc_merge(text, jsonb) to authenticated;

-- =====================================================================
drop policy if exists ah_plans_read on public.docs;
create policy ah_plans_read on public.docs for select to authenticated
  using ((col = 'plans' or col like 'plans/%/items') and public.ah_staff());

drop policy if exists ah_plans_insert on public.docs;
create policy ah_plans_insert on public.docs for insert to authenticated
  with check ((col = 'plans' or col like 'plans/%/items') and public.ah_staff());

drop policy if exists ah_plans_update on public.docs;
create policy ah_plans_update on public.docs for update to authenticated
  using ((col = 'plans' or col like 'plans/%/items') and public.ah_staff())
  with check ((col = 'plans' or col like 'plans/%/items') and public.ah_staff());

drop policy if exists ah_plans_delete on public.docs;
create policy ah_plans_delete on public.docs for delete to authenticated
  using ((col like 'plans/%/items' and public.ah_staff()) or (col = 'plans' and public.ah_manager()));


-- 1) المالك: أول مدير اتسجل بيبقى المالك (لو مفيش مالك متحدد)
update public.docs d set data = d.data || '{"owner": true}'::jsonb
where d.path = (select path from public.docs where col = 'members' and data ->> 'kind' = 'manager' and data ->> 'status' = 'active'
                order by coalesce((data ->> 'at')::bigint, 0) limit 1)
  and not exists (select 1 from public.docs where col = 'members' and data ->> 'owner' = 'true');

create or replace function public.ah_owner() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.ah_role() = 'manager' and (public.ah_me() ->> 'owner') = 'true', false)
$$;
create or replace function public.ah_is_mgr_doc(p jsonb) returns boolean
language sql immutable as $$
  select coalesce(p ->> 'kind' = 'manager' or p ->> 'owner' = 'true', false)
$$;
-- مين مشارك في شات طلب: المسؤول عنه، أو اللي عمله، أو اللي اتضاف للمحادثة (من الفريق بس)
create or replace function public.ah_in_chat(p_rid text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.ah_staff() and (
    exists (select 1 from public.docs r where r.path = 'requests/' || p_rid
            and (r.data ->> 'assignee' = auth.uid()::text or r.data ->> 'createdBy' = auth.uid()::text))
    or exists (select 1 from public.docs c where c.path = 'chats/' || p_rid and (c.data -> 'members') ? auth.uid()::text))
$$;

-- 2) الصلاحيات الأساسية من غير الأعضاء (الأعضاء ليهم قواعد لوحدهم تحت)
drop policy if exists ah_insert on public.docs;
create policy ah_insert on public.docs for insert to authenticated with check (
  (col in ('clients', 'settings') and public.ah_manager())
  or (col = 'requests' and (public.ah_staff()
      or (public.ah_role() = 'client' and (data ->> 'clientId') = public.ah_client() and public.ah_client() <> '')))
  or (col like 'requests/%/comments' and (data ->> 'by') = auth.uid()::text and (
        public.ah_staff()
        or (not coalesce((data ->> 'internal')::boolean, false)
            and public.ah_my_request(split_part(col, '/', 1) || '/' || split_part(col, '/', 2)))))
);
drop policy if exists ah_update on public.docs;
create policy ah_update on public.docs for update to authenticated using (
  (col in ('clients', 'settings') and public.ah_manager())
  or (col = 'requests' and (public.ah_staff() or public.ah_my_request(path)))
) with check (
  (col in ('clients', 'settings') and public.ah_manager())
  or (col = 'requests' and (public.ah_staff()
      or (public.ah_role() = 'client' and (data ->> 'clientId') = public.ah_client())))
);
drop policy if exists ah_delete on public.docs;
create policy ah_delete on public.docs for delete to authenticated using (
  public.ah_manager() and col <> 'members' and col not like 'chats%' and col <> 'reads'
);

-- 3) الأعضاء: المالك محمي، والمسئول مايقدرش يلمس المالك ولا المسئولين التانيين
drop policy if exists ah_members_insert on public.docs;
create policy ah_members_insert on public.docs for insert to authenticated with check (col = 'members' and (
     (id = auth.uid()::text and (data ->> 'status') = 'pending' and (data ->> 'kind') in ('team', 'client') and coalesce(data ->> 'owner', '') <> 'true')
  or (id = auth.uid()::text and public.ah_no_members() and (data ->> 'kind') = 'manager' and (data ->> 'status') = 'active' and (data ->> 'owner') = 'true')
  or (public.ah_owner() and id = auth.uid()::text and (data ->> 'owner') = 'true' and (data ->> 'kind') = 'manager' and (data ->> 'status') = 'active')
  or (public.ah_owner() and coalesce(data ->> 'owner', '') <> 'true')
  or (public.ah_manager() and not public.ah_is_mgr_doc(data))
));
drop policy if exists ah_members_update on public.docs;
create policy ah_members_update on public.docs for update to authenticated using (col = 'members' and (
     public.ah_owner() or id = auth.uid()::text or (public.ah_manager() and not public.ah_is_mgr_doc(data))
)) with check (col = 'members' and (
     (public.ah_owner() and id = auth.uid()::text and (data ->> 'owner') = 'true' and (data ->> 'kind') = 'manager' and (data ->> 'status') = 'active')
  or (public.ah_owner() and id <> auth.uid()::text and coalesce(data ->> 'owner', '') <> 'true')
  or (not public.ah_owner() and id = auth.uid()::text and (data ->> 'status') = 'pending' and (data ->> 'kind') in ('team', 'client') and coalesce(data ->> 'owner', '') <> 'true')
  or (not public.ah_owner() and public.ah_manager() and id <> auth.uid()::text and not public.ah_is_mgr_doc(data))
));
drop policy if exists ah_members_delete on public.docs;
create policy ah_members_delete on public.docs for delete to authenticated using (col = 'members' and id <> auth.uid()::text and (
     (public.ah_owner() and coalesce(data ->> 'owner', '') <> 'true')
  or (public.ah_manager() and not public.ah_is_mgr_doc(data))
));

-- 4) شات الفريق: المشاركين بس، والمالك يشوف الكل
drop policy if exists ah_chat_read on public.docs;
create policy ah_chat_read on public.docs for select to authenticated using (
     (col = 'chats' and (public.ah_owner() or public.ah_in_chat(id)))
  or (col like 'chats/%/msgs' and (public.ah_owner() or public.ah_in_chat(split_part(col, '/', 2))))
  or (col = 'reads' and id = auth.uid()::text)
);
drop policy if exists ah_chat_insert on public.docs;
create policy ah_chat_insert on public.docs for insert to authenticated with check (
     (col = 'chats' and (public.ah_owner() or public.ah_in_chat(id)))
  or (col like 'chats/%/msgs' and (data ->> 'by') = auth.uid()::text and (public.ah_owner() or public.ah_in_chat(split_part(col, '/', 2))))
  or (col = 'reads' and id = auth.uid()::text)
);
drop policy if exists ah_chat_update on public.docs;
create policy ah_chat_update on public.docs for update to authenticated
  using ((col = 'chats' and (public.ah_owner() or public.ah_in_chat(id))) or (col = 'reads' and id = auth.uid()::text))
  with check ((col = 'chats' and (public.ah_owner() or public.ah_in_chat(id))) or (col = 'reads' and id = auth.uid()::text));
drop policy if exists ah_chat_delete on public.docs;
create policy ah_chat_delete on public.docs for delete to authenticated using (col like 'chats%' and public.ah_owner());

grant execute on function public.ah_owner(), public.ah_is_mgr_doc(jsonb), public.ah_in_chat(text) to authenticated;
