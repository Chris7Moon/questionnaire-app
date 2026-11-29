-- ============================================================
-- 问卷系统数据库初始化/修复脚本（可重复执行，不会报"已存在"错误）
-- 在 Supabase 后台 → SQL Editor 中粘贴并运行整个脚本
-- ============================================================

-- 1. 创建 responses 表（存放姓名、年龄、填写时间）
create table if not exists public.responses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  age integer not null check (age >= 0 and age <= 150),
  created_at timestamptz not null default now()
);

-- 2. 授权：允许匿名用户和已登录用户访问该表（具体操作由 RLS 策略控制）
grant all on table public.responses to anon, authenticated;

-- 3. 开启行级安全（RLS），防止未授权访问
alter table public.responses enable row level security;

-- 4. 重建策略（先删后建，避免重复执行报错）

-- 4.1 允许匿名用户（填写者）插入数据
drop policy if exists "允许匿名填写" on public.responses;
create policy "允许匿名填写" on public.responses
  for insert to anon
  with check (true);

-- 4.2 允许已登录用户（管理员）查看所有数据
drop policy if exists "允许管理员查看" on public.responses;
create policy "允许管理员查看" on public.responses
  for select to authenticated
  using (true);

-- 4.3 允许管理员删除单条记录（方便清理数据）
drop policy if exists "允许管理员删除" on public.responses;
create policy "允许管理员删除" on public.responses
  for delete to authenticated
  using (true);

-- 5. 将表加入实时订阅（若已加入则跳过）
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
