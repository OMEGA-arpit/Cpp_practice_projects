-- ============================================================================
-- Nourish Calorie & Macro Tracker — Supabase PostgreSQL Schema
-- Run this migration in the Supabase SQL Editor or via Supabase CLI.
-- ============================================================================

-- Enable UUID generation
create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. ENUMS
-- ============================================================================
do $$
begin
  if not exists (select 1 from pg_type where typname = 'gender_type') then
    create type public.gender_type as enum ('male', 'female', 'other');
  end if;

  if not exists (select 1 from pg_type where typname = 'activity_level_type') then
    create type public.activity_level_type as enum (
      'sedentary',
      'lightly_active',
      'moderately_active',
      'very_active'
    );
  end if;

  if not exists (select 1 from pg_type where typname = 'fitness_goal_type') then
    create type public.fitness_goal_type as enum ('lose', 'maintain', 'gain');
  end if;

  if not exists (select 1 from pg_type where typname = 'meal_type_enum') then
    create type public.meal_type_enum as enum ('breakfast', 'lunch', 'dinner', 'snacks');
  end if;
end $$;

-- ============================================================================
-- 2. TABLES
-- ============================================================================

-- 2.1 profiles (1:1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  gender public.gender_type,
  age integer check (age is null or (age >= 13 and age <= 120)),
  height_cm numeric(5, 1) check (height_cm is null or (height_cm >= 100 and height_cm <= 260)),
  current_weight_kg numeric(5, 2) check (current_weight_kg is null or (current_weight_kg >= 25 and current_weight_kg <= 400)),
  target_weight_kg numeric(5, 2) check (target_weight_kg is null or (target_weight_kg >= 25 and target_weight_kg <= 400)),
  activity_level public.activity_level_type default 'moderately_active',
  goal public.fitness_goal_type default 'maintain',
  daily_calorie_goal integer not null default 2000 check (daily_calorie_goal >= 1200 and daily_calorie_goal <= 10000),
  protein_goal_g integer not null default 150 check (protein_goal_g >= 0 and protein_goal_g <= 1000),
  carbs_goal_g integer not null default 200 check (carbs_goal_g >= 0 and carbs_goal_g <= 1500),
  fat_goal_g integer not null default 65 check (fat_goal_g >= 0 and fat_goal_g <= 500),
  water_goal_ml integer not null default 2500 check (water_goal_ml >= 500 and water_goal_ml <= 10000),
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2.2 custom_foods
create table if not exists public.custom_foods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  food_name text not null check (char_length(trim(food_name)) > 0),
  brand text,
  barcode text,
  serving_size numeric(8, 2) not null default 100 check (serving_size > 0),
  serving_unit text not null default 'g',
  calories numeric(8, 2) not null default 0 check (calories >= 0),
  protein numeric(8, 2) not null default 0 check (protein >= 0),
  carbs numeric(8, 2) not null default 0 check (carbs >= 0),
  fat numeric(8, 2) not null default 0 check (fat >= 0),
  fiber numeric(8, 2) not null default 0 check (fiber >= 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_custom_foods_user_id on public.custom_foods(user_id);
create index if not exists idx_custom_foods_barcode on public.custom_foods(user_id, barcode);

-- 2.3 saved_meals (reusable multi-ingredient recipes)
create table if not exists public.saved_meals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  meal_name text not null check (char_length(trim(meal_name)) > 0),
  ingredients jsonb not null default '[]'::jsonb,
  total_calories numeric(8, 2) not null default 0 check (total_calories >= 0),
  total_protein numeric(8, 2) not null default 0 check (total_protein >= 0),
  total_carbs numeric(8, 2) not null default 0 check (total_carbs >= 0),
  total_fat numeric(8, 2) not null default 0 check (total_fat >= 0),
  total_fiber numeric(8, 2) not null default 0 check (total_fiber >= 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_saved_meals_user_id on public.saved_meals(user_id);

-- 2.4 food_logs
create table if not exists public.food_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null,
  meal_type public.meal_type_enum not null,
  food_name text not null check (char_length(trim(food_name)) > 0),
  brand text,
  barcode text,
  serving_qty numeric(8, 2) not null default 1 check (serving_qty > 0),
  serving_unit text not null default 'serving',
  calories numeric(8, 2) not null default 0 check (calories >= 0),
  protein numeric(8, 2) not null default 0 check (protein >= 0),
  carbs numeric(8, 2) not null default 0 check (carbs >= 0),
  fat numeric(8, 2) not null default 0 check (fat >= 0),
  fiber numeric(8, 2) not null default 0 check (fiber >= 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_food_logs_user_date on public.food_logs(user_id, log_date desc);
create index if not exists idx_food_logs_user_created on public.food_logs(user_id, created_at desc);

-- 2.5 water_logs (one row per user per day for clean upsert)
create table if not exists public.water_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null,
  amount_ml integer not null default 0 check (amount_ml >= 0 and amount_ml <= 20000),
  updated_at timestamptz not null default now(),
  unique (user_id, log_date)
);

create index if not exists idx_water_logs_user_date on public.water_logs(user_id, log_date desc);

-- 2.6 exercise_logs
create table if not exists public.exercise_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null,
  activity_name text not null check (char_length(trim(activity_name)) > 0),
  duration_minutes integer not null default 30 check (duration_minutes > 0 and duration_minutes <= 1440),
  calories_burned integer not null default 0 check (calories_burned >= 0 and calories_burned <= 10000),
  created_at timestamptz not null default now()
);

create index if not exists idx_exercise_logs_user_date on public.exercise_logs(user_id, log_date desc);

-- 2.7 weight_logs
create table if not exists public.weight_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  weight_kg numeric(5, 2) not null check (weight_kg >= 25 and weight_kg <= 400),
  logged_at date not null,
  created_at timestamptz not null default now(),
  unique (user_id, logged_at)
);

create index if not exists idx_weight_logs_user_logged_at on public.weight_logs(user_id, logged_at asc);

-- ============================================================================
-- 3. TRIGGERS (Auto-create profile on auth signup + updated_at maintenance)
-- ============================================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_water_logs_updated_at on public.water_logs;
create trigger trg_water_logs_updated_at
  before update on public.water_logs
  for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- 4. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.custom_foods enable row level security;
alter table public.saved_meals enable row level security;
alter table public.food_logs enable row level security;
alter table public.water_logs enable row level security;
alter table public.exercise_logs enable row level security;
alter table public.weight_logs enable row level security;

-- profiles policies
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Users can delete own profile"
  on public.profiles for delete
  using (auth.uid() = id);

-- custom_foods policies
create policy "Users can view own custom foods"
  on public.custom_foods for select
  using (auth.uid() = user_id);

create policy "Users can insert own custom foods"
  on public.custom_foods for insert
  with check (auth.uid() = user_id);

create policy "Users can update own custom foods"
  on public.custom_foods for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own custom foods"
  on public.custom_foods for delete
  using (auth.uid() = user_id);

-- saved_meals policies
create policy "Users can view own saved meals"
  on public.saved_meals for select
  using (auth.uid() = user_id);

create policy "Users can insert own saved meals"
  on public.saved_meals for insert
  with check (auth.uid() = user_id);

create policy "Users can update own saved meals"
  on public.saved_meals for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own saved meals"
  on public.saved_meals for delete
  using (auth.uid() = user_id);

-- food_logs policies
create policy "Users can view own food logs"
  on public.food_logs for select
  using (auth.uid() = user_id);

create policy "Users can insert own food logs"
  on public.food_logs for insert
  with check (auth.uid() = user_id);

create policy "Users can update own food logs"
  on public.food_logs for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own food logs"
  on public.food_logs for delete
  using (auth.uid() = user_id);

-- water_logs policies
create policy "Users can view own water logs"
  on public.water_logs for select
  using (auth.uid() = user_id);

create policy "Users can insert own water logs"
  on public.water_logs for insert
  with check (auth.uid() = user_id);

create policy "Users can update own water logs"
  on public.water_logs for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own water logs"
  on public.water_logs for delete
  using (auth.uid() = user_id);

-- exercise_logs policies
create policy "Users can view own exercise logs"
  on public.exercise_logs for select
  using (auth.uid() = user_id);

create policy "Users can insert own exercise logs"
  on public.exercise_logs for insert
  with check (auth.uid() = user_id);

create policy "Users can update own exercise logs"
  on public.exercise_logs for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own exercise logs"
  on public.exercise_logs for delete
  using (auth.uid() = user_id);

-- weight_logs policies
create policy "Users can view own weight logs"
  on public.weight_logs for select
  using (auth.uid() = user_id);

create policy "Users can insert own weight logs"
  on public.weight_logs for insert
  with check (auth.uid() = user_id);

create policy "Users can update own weight logs"
  on public.weight_logs for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own weight logs"
  on public.weight_logs for delete
  using (auth.uid() = user_id);

-- ============================================================================
-- 5. GRANTS
-- RLS policies only restrict *which rows* a role may touch; the role still
-- needs the base table-level privilege first, otherwise every query fails
-- with "permission denied for table ...". Supabase's `anon` role handles
-- signed-out requests and `authenticated` handles logged-in users.
-- ============================================================================

grant usage on schema public to anon, authenticated;

grant select, insert, update, delete on
  public.profiles,
  public.custom_foods,
  public.saved_meals,
  public.food_logs,
  public.water_logs,
  public.exercise_logs,
  public.weight_logs
to anon, authenticated;

alter default privileges in schema public
  grant select, insert, update, delete on tables to anon, authenticated;
