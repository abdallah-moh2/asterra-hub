-- =====================================================================
-- أستيرا هَب — الأدوار (المالك والمسئولين) وشات الفريق
-- الصق الملف ده كله في: SQL Editor ← New query ← Run  (مرة واحدة بس)
-- =====================================================================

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
