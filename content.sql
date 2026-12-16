-- =====================================================================
-- أستيرا هَب — صلاحيات استوديو المحتوى (خطط المحتوى والبوستات)
-- الصق الملف ده في: SQL Editor ← New query ← Run  (مرة واحدة بس)
-- فريق العمل والإدارة بس هما اللي يشوفوا ويعدّلوا خطط المحتوى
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
