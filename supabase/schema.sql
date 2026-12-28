-- ============================================================
-- 问卷系统数据库初始化/修复脚本（可重复执行，不会报"已存在"错误）
-- 在 Supabase 后台 → SQL Editor 中粘贴并运行整个脚本
-- ============================================================

-- 1. 创建 responses 表（姓名、餐前/餐后、6 道 0~10 评分题、填写时间）
create table if not exists public.responses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  meal_status text,
  hunger integer,
  fullness integer,
  thirst integer,
  desire_to_eat integer,
  mood integer,
  meal_enjoyment integer,
  meal_amount integer,
  created_at timestamptz not null default now()
);

-- 2. 兼容旧表：补上正餐摄入情况字段和 6 道评分题字段（新表自动跳过）
alter table public.responses
  add column if not exists meal_status text,
  add column if not exists hunger integer,
  add column if not exists fullness integer,
  add column if not exists thirst integer,
  add column if not exists desire_to_eat integer,
  add column if not exists mood integer,
  add column if not exists meal_enjoyment integer,
  add column if not exists meal_amount integer;

-- 3. 兼容旧表：若存在旧的"年龄"字段，改为可空（不再收集年龄）
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
      and table_name = 'responses'
      and column_name = 'age'
  ) then
    alter table public.responses alter column age drop not null;
  end if;
end $$;

-- 4. 授权：允许匿名用户和已登录用户访问该表
grant all on table public.responses to anon, authenticated;

-- 5. 开启行级安全（RLS）
alter table public.responses enable row level security;

-- 6. 重建策略（先删后建，避免重复执行报错）
drop policy if exists "允许匿名填写" on public.responses;
create policy "允许匿名填写" on public.responses
  for insert to anon
  with check (true);

drop policy if exists "允许管理员查看" on public.responses;
create policy "允许管理员查看" on public.responses
  for select to authenticated
  using (true);

drop policy if exists "允许管理员删除" on public.responses;
create policy "允许管理员删除" on public.responses
  for delete to authenticated
  using (true);

drop policy if exists "允许管理员修改" on public.responses;
create policy "允许管理员修改" on public.responses
  for update to authenticated
  using (true)
  with check (true);

-- 7. 将表加入实时订阅（若已加入则跳过）
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'responses'
  ) then
    alter publication supabase_realtime add table public.responses;
  end if;
end $$;
