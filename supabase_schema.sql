-- KOMPYUTER SAVODXONLIGI (8-sinf) — Supabase PostgreSQL jadval tuzilmasi
-- Eslatma: ks_users va ks_attempts jadvallari DRF Academy (drf_users/drf_attempts) bilan to'qnashmaydi,
-- shuning uchun mavjud Supabase loyihangizda bemalol birga ishlatishingiz mumkin!

create table if not exists ks_users (
  id text primary key,
  full_name text not null,
  username text unique not null,
  password_hash text not null,
  role text not null check (role in ('student', 'mentor')),
  group_name text,
  created_at timestamptz default now()
);

create table if not exists ks_attempts (
  id text primary key,
  student_id text not null,
  student_name text not null,
  student_group text,
  topic_id text not null,
  topic_title text not null,
  started_at timestamptz,
  completed_at timestamptz default now(),
  duration_seconds int default 0,
  total_questions int not null,
  score int not null,
  percentage int not null,
  correct_count int not null,
  wrong_count int not null,
  unanswered_count int not null,
  pending_review_count int default 0,
  is_provisional boolean default false,
  is_retry_mode boolean default false,
  results jsonb not null
);

alter table ks_users enable row level security;
alter table ks_attempts enable row level security;
drop policy if exists "ks_users_all" on ks_users;
create policy "ks_users_all" on ks_users for all using (true) with check (true);
drop policy if exists "ks_attempts_all" on ks_attempts;
create policy "ks_attempts_all" on ks_attempts for all using (true) with check (true);
