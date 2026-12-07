-- Run in the Supabase SQL Editor of a SEPARATE demo project (test data only).

-- One category has many tasks (one-to-many).
create table if not exists public.categories (
  id bigint generated always as identity primary key,
  name text not null
);

create table if not exists public.tasks (
  id bigint generated always as identity primary key,
  title text not null,
  description text,
  completed boolean not null default false,
  -- Foreign key: each task belongs to one category.
  -- If a category is deleted, its tasks stay but lose their category.
  category_id bigint references public.categories (id) on delete set null
);

-- Row Level Security: public demo access for the anon role.
alter table public.categories enable row level security;
alter table public.tasks enable row level security;

create policy "categories read"   on public.categories for select to anon using (true);
create policy "categories insert" on public.categories for insert to anon with check (true);
create policy "categories update" on public.categories for update to anon using (true) with check (true);
create policy "categories delete" on public.categories for delete to anon using (true);

create policy "tasks read"   on public.tasks for select to anon using (true);
create policy "tasks insert" on public.tasks for insert to anon with check (true);
create policy "tasks update" on public.tasks for update to anon using (true) with check (true);
create policy "tasks delete" on public.tasks for delete to anon using (true);

-- Sample data
insert into public.categories (name) values ('University'), ('Work'), ('Personal');

insert into public.tasks (title, description, completed, category_id) values
  ('Learn Git', 'Practice Git commands', false, (select id from public.categories where name = 'University')),
  ('Finish report', 'Weekly status report', true,  (select id from public.categories where name = 'Work')),
  ('Buy groceries', 'Milk and bread', false, (select id from public.categories where name = 'Personal'));
