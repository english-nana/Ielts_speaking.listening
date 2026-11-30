-- ============================================================================
-- IELTS LISTENING & SPEAKING PART 1 — SUPABASE DATABASE & STORAGE SETUP
-- ============================================================================
-- Chạy trực tiếp trên dự án Supabase của IELTS Listening (plqpsxcvdwhtclokwafy):
-- - Giữ nguyên toàn bộ tài khoản học viên (auth.users, public.profiles), bảng teachers
--   và bảng bài nộp public.ielts_listening_submissions hiện có
-- - Bổ sung trọn bộ bảng cho kỹ năng Speaking Part 1:
--   + public.student_vocab (Kho từ vựng cá nhân)
--   + public.question_notes (Ghi chú ý tưởng trước khi nói)
--   + public.speaking_attempts (Bản ghi âm & bài nộp Speaking Part 1)
--   + public.speaking_ai_reviews (Bài sửa AI trả sau 6 tiếng + thông báo chuông)
--   + Storage bucket private: speaking-recordings
--
-- Cách chạy:
-- 1. Mở Supabase Dashboard của dự án Listening -> SQL Editor -> New query
-- 2. Dán toàn bộ file này và bấm nút RUN
-- 3. (Tùy chọn) Triển khai Edge Function "grade-speaking" từ:
--    supabase/functions/grade-speaking/index.ts
-- ============================================================================

-- 1. ĐẢM BẢO BẢNG GIÁO VIÊN & HÀM is_teacher() TỒN TẠI
create table if not exists public.teachers (
  email text primary key,
  full_name text default '',
  created_at timestamptz not null default now()
);

alter table public.teachers enable row level security;

insert into public.teachers (email, full_name)
values ('mtung0208@gmail.com', 'Giáo viên')
on conflict (email) do nothing;

create or replace function public.is_teacher()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.teachers
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

drop policy if exists "Teachers can read own record" on public.teachers;
create policy "Teachers can read own record"
  on public.teachers for select
  using (lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));

create index if not exists idx_teachers_email_lower
  on public.teachers (lower(email));

-- 2. ĐẢM BẢO BẢNG HỒ SƠ HỌC VIÊN (PROFILES) TỒN TẠI
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  avatar_url text not null default '',
  auth_provider text not null default 'email',
  created_at timestamptz not null default now(),
  last_active_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Profiles: student read own or teacher read all" on public.profiles;
create policy "Profiles: student read own or teacher read all"
  on public.profiles for select
  using (auth.uid() = id or public.is_teacher());

drop policy if exists "Profiles: student insert own" on public.profiles;
create policy "Profiles: student insert own"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "Profiles: student update own or teacher update" on public.profiles;
create policy "Profiles: student update own or teacher update"
  on public.profiles for update
  using (auth.uid() = id or public.is_teacher())
  with check (auth.uid() = id or public.is_teacher());

drop policy if exists "Profiles: teacher delete any" on public.profiles;
create policy "Profiles: teacher delete any"
  on public.profiles for delete
  using (public.is_teacher());

create index if not exists idx_profiles_last_active
  on public.profiles (last_active_at desc);

create or replace function public.teacher_delete_student(target_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if not public.is_teacher() then
    raise exception 'Permission denied: only teachers can delete accounts';
  end if;
  if target_user_id is null then
    raise exception 'Missing target_user_id';
  end if;
  if target_user_id = auth.uid() then
    raise exception 'Cannot delete your own active teacher account';
  end if;

  delete from auth.users where id = target_user_id;
end;
$$;

-- Tự động tạo hồ sơ học viên khi đăng ký / đăng nhập Google lần đầu
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url, auth_provider)
  values (
    new.id,
    lower(coalesce(new.email, '')),
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
      nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
      split_part(coalesce(new.email, 'Học viên'), '@', 1)
    ),
    coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture', ''),
    coalesce(new.raw_app_meta_data ->> 'provider', 'email')
  )
  on conflict (id) do update set
    email = excluded.email,
    full_name = case when public.profiles.full_name = '' then excluded.full_name else public.profiles.full_name end,
    avatar_url = case when excluded.avatar_url <> '' then excluded.avatar_url else public.profiles.avatar_url end,
    auth_provider = excluded.auth_provider,
    last_active_at = now();
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 3. BẢNG BÀI NỘP IELTS LISTENING (UNIT THREE: SURVIVAL ENGLISH — EX 01–15)
create table if not exists public.ielts_listening_submissions (
  id text primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  section_group text not null default 'section1',
  exercise_id text not null,
  exercise_title text not null default '',
  track_name text not null default '',
  answers_json jsonb not null default '{}'::jsonb,
  results_json jsonb not null default '[]'::jsonb,
  correct_count int not null default 0,
  total_questions int not null default 0,
  score_percent int not null default 0,
  estimated_band text not null default '',
  attempts_count int not null default 1,
  is_submitted boolean not null default true,
  submitted_at timestamptz not null default now(),
  teacher_score text not null default '',
  teacher_feedback text not null default '',
  teacher_updated_at timestamptz,
  student_seen_feedback_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, exercise_id)
);

create index if not exists idx_ielts_listening_user
  on public.ielts_listening_submissions (user_id, exercise_id);

create index if not exists idx_ielts_listening_submitted
  on public.ielts_listening_submissions (is_submitted, submitted_at desc);

alter table public.ielts_listening_submissions enable row level security;

drop policy if exists "Listening: student read own or teacher read all" on public.ielts_listening_submissions;
create policy "Listening: student read own or teacher read all"
  on public.ielts_listening_submissions for select
  using (auth.uid() = user_id or public.is_teacher());

drop policy if exists "Listening: student insert own" on public.ielts_listening_submissions;
create policy "Listening: student insert own"
  on public.ielts_listening_submissions for insert
  with check (auth.uid() = user_id);

drop policy if exists "Listening: student update own or teacher grade" on public.ielts_listening_submissions;
create policy "Listening: student update own or teacher grade"
  on public.ielts_listening_submissions for update
  using (auth.uid() = user_id or public.is_teacher())
  with check (auth.uid() = user_id or public.is_teacher());

drop policy if exists "Listening: student delete own or teacher delete" on public.ielts_listening_submissions;
create policy "Listening: student delete own or teacher delete"
  on public.ielts_listening_submissions for delete
  using (auth.uid() = user_id or public.is_teacher());

-- Bảo vệ cột nhận xét & điểm giáo viên Listening không bị học viên tự chỉnh sửa
create or replace function public.protect_listening_teacher_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_teacher() and coalesce(auth.role(), '') <> 'service_role' then
    if tg_op = 'INSERT' then
      new.teacher_feedback := '';
      new.teacher_score := '';
      new.teacher_updated_at := null;
      new.student_seen_feedback_at := null;
    else
      new.teacher_feedback := old.teacher_feedback;
      new.teacher_score := old.teacher_score;
      new.teacher_updated_at := old.teacher_updated_at;
    end if;
  else
    if tg_op = 'UPDATE'
       and (new.teacher_feedback is distinct from old.teacher_feedback
            or new.teacher_score is distinct from old.teacher_score) then
      new.teacher_updated_at := now();
      new.student_seen_feedback_at := null;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_listening_teacher_fields on public.ielts_listening_submissions;
create trigger trg_protect_listening_teacher_fields
  before insert or update on public.ielts_listening_submissions
  for each row execute procedure public.protect_listening_teacher_fields();

create or replace function public.mark_listening_feedback_seen(p_submission_id text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.ielts_listening_submissions
  set student_seen_feedback_at = coalesce(student_seen_feedback_at, now())
  where id = p_submission_id
    and user_id = auth.uid();
end;
$$;

-- ============================================================================
-- 4. KỸ NĂNG SPEAKING PART 1 — KHO TỪ VỰNG, GHI CHÚ, BẢN GHI ÂM & AI REVIEW
-- ============================================================================

-- 4A. BẢNG KHO TỪ VỰNG CÁ NHÂN CỦA HỌC VIÊN (SPEAKING)
create table if not exists public.student_vocab (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  word text not null,
  word_lower text generated always as (lower(trim(word))) stored,
  ipa text not null default '',
  pos text not null default '',
  meaning text not null default '',
  example text not null default '',
  topic text not null default '',
  created_at timestamptz not null default now(),
  unique (user_id, word_lower)
);

create index if not exists idx_student_vocab_user on public.student_vocab (user_id);

alter table public.student_vocab enable row level security;

drop policy if exists "Vocab: student read own or teacher read all" on public.student_vocab;
create policy "Vocab: student read own or teacher read all"
  on public.student_vocab for select
  using (auth.uid() = user_id or public.is_teacher());

drop policy if exists "Vocab: student insert own" on public.student_vocab;
create policy "Vocab: student insert own"
  on public.student_vocab for insert
  with check (auth.uid() = user_id);

drop policy if exists "Vocab: student update own" on public.student_vocab;
create policy "Vocab: student update own"
  on public.student_vocab for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Vocab: student delete own" on public.student_vocab;
create policy "Vocab: student delete own"
  on public.student_vocab for delete
  using (auth.uid() = user_id or public.is_teacher());

-- 4B. BẢNG GHI CHÚ Ý TƯỞNG TRƯỚC KHI NÓI
create table if not exists public.question_notes (
  user_id uuid not null references public.profiles(id) on delete cascade,
  question_id text not null,
  idea_note text not null default '',
  updated_at timestamptz not null default now(),
  primary key (user_id, question_id)
);

alter table public.question_notes enable row level security;

drop policy if exists "Notes: student read own or teacher read all" on public.question_notes;
create policy "Notes: student read own or teacher read all"
  on public.question_notes for select
  using (auth.uid() = user_id or public.is_teacher());

drop policy if exists "Notes: student insert own" on public.question_notes;
create policy "Notes: student insert own"
  on public.question_notes for insert
  with check (auth.uid() = user_id);

drop policy if exists "Notes: student update own" on public.question_notes;
create policy "Notes: student update own"
  on public.question_notes for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Notes: student delete own" on public.question_notes;
create policy "Notes: student delete own"
  on public.question_notes for delete
  using (auth.uid() = user_id or public.is_teacher());

-- 4C. BẢNG BẢN GHI ÂM & BÀI NỘP SPEAKING PART 1 CỦA HỌC VIÊN
create table if not exists public.speaking_attempts (
  id text primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  topic_id text not null,
  topic_title text not null default '',
  question_id text not null,
  prompt_text text not null default '',
  target_level text not null default 'B1',
  take_number int not null default 1,
  duration_sec int not null default 0,
  transcript text not null default '',
  audio_path text not null default '',
  is_submitted boolean not null default false,
  submitted_at timestamptz,
  teacher_feedback text not null default '',
  teacher_score text not null default '',
  ai_status text not null default '',
  ai_release_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.speaking_attempts add column if not exists topic_title text not null default '';
alter table public.speaking_attempts add column if not exists prompt_text text not null default '';
alter table public.speaking_attempts add column if not exists target_level text not null default 'B1';
alter table public.speaking_attempts add column if not exists ai_status text not null default '';
alter table public.speaking_attempts add column if not exists ai_release_at timestamptz;

create index if not exists idx_speaking_attempts_user_q on public.speaking_attempts (user_id, question_id);
create index if not exists idx_speaking_attempts_user_created on public.speaking_attempts (user_id, created_at asc);
create index if not exists idx_speaking_attempts_submitted on public.speaking_attempts (is_submitted, submitted_at desc);
create index if not exists idx_speaking_attempts_pending_queue
  on public.speaking_attempts (submitted_at asc)
  where is_submitted = true and ai_status not in ('ready', 'scheduled', 'no_audio');
create index if not exists idx_speaking_attempts_user_submitted
  on public.speaking_attempts (user_id, submitted_at desc)
  where is_submitted = true;

alter table public.speaking_attempts enable row level security;

drop policy if exists "Attempts: student read own or teacher read all" on public.speaking_attempts;
create policy "Attempts: student read own or teacher read all"
  on public.speaking_attempts for select
  using (auth.uid() = user_id or public.is_teacher());

drop policy if exists "Attempts: student insert own" on public.speaking_attempts;
create policy "Attempts: student insert own"
  on public.speaking_attempts for insert
  with check (auth.uid() = user_id);

drop policy if exists "Attempts: student update own or teacher grade" on public.speaking_attempts;
create policy "Attempts: student update own or teacher grade"
  on public.speaking_attempts for update
  using (auth.uid() = user_id or public.is_teacher())
  with check (auth.uid() = user_id or public.is_teacher());

drop policy if exists "Attempts: student delete own or teacher delete" on public.speaking_attempts;
create policy "Attempts: student delete own or teacher delete"
  on public.speaking_attempts for delete
  using (auth.uid() = user_id or public.is_teacher());

-- 4D. BẢNG BÀI CHẤM & SỬA SPEAKING BẰNG AI (HẸN GIỜ TRẢ SAU 6 TIẾNG + THÔNG BÁO)
create table if not exists public.speaking_ai_reviews (
  id text primary key,
  attempt_id text not null references public.speaking_attempts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  topic_id text not null default '',
  topic_title text not null default '',
  question_id text not null,
  prompt_text text not null default '',
  target_level text not null default 'B1',
  status text not null default 'pending',
  release_at timestamptz not null default (now() + interval '6 hours'),
  review_json jsonb,
  error_message text not null default '',
  grade_count int not null default 1,
  retry_count int not null default 0,
  student_seen_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, question_id)
);

create index if not exists idx_speaking_ai_reviews_user_release
  on public.speaking_ai_reviews (user_id, release_at desc);
create index if not exists idx_speaking_ai_reviews_attempt
  on public.speaking_ai_reviews (attempt_id);
create index if not exists idx_speaking_ai_reviews_pending
  on public.speaking_ai_reviews (updated_at asc)
  where status in ('pending', 'error', 'grading');
create index if not exists idx_speaking_ai_reviews_updated
  on public.speaking_ai_reviews (updated_at desc, id asc);

alter table public.speaking_ai_reviews enable row level security;

drop policy if exists "Speaking AI Reviews: teacher read all or student read after release" on public.speaking_ai_reviews;
create policy "Speaking AI Reviews: teacher read all or student read after release"
  on public.speaking_ai_reviews for select
  using (
    public.is_teacher()
    or (
      auth.uid() = user_id
      and status = 'ready'
      and release_at <= now()
    )
  );

drop policy if exists "Speaking AI Reviews: teacher manage all" on public.speaking_ai_reviews;
create policy "Speaking AI Reviews: teacher manage all"
  on public.speaking_ai_reviews for all
  using (public.is_teacher())
  with check (public.is_teacher());

-- Bảo vệ cột điểm, nhận xét giáo viên Speaking & tự động hẹn giờ trả sau 6 tiếng
create or replace function public.protect_teacher_grading_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_teacher() and coalesce(auth.role(), '') <> 'service_role' then
    if tg_op = 'INSERT' then
      new.teacher_feedback := '';
      new.teacher_score := '';
      if new.is_submitted then
        new.ai_status := 'pending';
        new.ai_release_at := coalesce(new.submitted_at, now()) + interval '6 hours';
      else
        new.ai_status := '';
        new.ai_release_at := null;
      end if;
    else
      new.teacher_feedback := old.teacher_feedback;
      new.teacher_score := old.teacher_score;
      if new.is_submitted then
        if (not old.is_submitted)
           or (new.submitted_at is distinct from old.submitted_at)
           or (new.audio_path is distinct from old.audio_path)
           or (new.transcript is distinct from old.transcript)
           or (new.target_level is distinct from old.target_level) then
          new.ai_status := 'pending';
          new.ai_release_at := coalesce(new.submitted_at, now()) + interval '6 hours';
        else
          new.ai_status := old.ai_status;
          new.ai_release_at := old.ai_release_at;
        end if;
      else
        new.ai_status := '';
        new.ai_release_at := null;
      end if;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_teacher_fields on public.speaking_attempts;
create trigger trg_protect_teacher_fields
  before insert or update on public.speaking_attempts
  for each row execute procedure public.protect_teacher_grading_fields();

create or replace function public.sync_speaking_review_on_submit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  should_reset boolean := false;
begin
  if not public.is_teacher() and coalesce(auth.role(), '') <> 'service_role' and new.is_submitted then
    if tg_op = 'INSERT' then
      should_reset := true;
    elsif (not old.is_submitted)
       or (new.submitted_at is distinct from old.submitted_at)
       or (new.audio_path is distinct from old.audio_path)
       or (new.transcript is distinct from old.transcript)
       or (new.target_level is distinct from old.target_level) then
      should_reset := true;
    end if;

    if should_reset then
      update public.speaking_ai_reviews
      set attempt_id = new.id,
          target_level = coalesce(nullif(new.target_level, ''), 'B1'),
          status = 'pending',
          retry_count = 0,
          error_message = '',
          release_at = coalesce(new.ai_release_at, coalesce(new.submitted_at, now()) + interval '6 hours'),
          student_seen_at = null,
          updated_at = now()
      where user_id = new.user_id and question_id = new.question_id;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_sync_speaking_review_on_submit on public.speaking_attempts;
create trigger trg_sync_speaking_review_on_submit
  after insert or update on public.speaking_attempts
  for each row execute procedure public.sync_speaking_review_on_submit();

create or replace function public.mark_speaking_review_seen(p_review_id text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.speaking_ai_reviews
  set student_seen_at = coalesce(student_seen_at, now())
  where (id = p_review_id or attempt_id = p_review_id or question_id = p_review_id)
    and user_id = auth.uid()
    and status = 'ready'
    and release_at <= now();
end;
$$;

create or replace function public.teacher_release_speaking_review_now(p_attempt_id text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  now_ts timestamptz := now();
  v_attempt_id text;
begin
  if not public.is_teacher() then
    raise exception 'Permission denied: only teachers can release reviews early';
  end if;

  update public.speaking_ai_reviews
  set release_at = now_ts,
      student_seen_at = null,
      updated_at = now_ts
  where (attempt_id = p_attempt_id or id = p_attempt_id)
    and status = 'ready'
  returning attempt_id into v_attempt_id;

  if v_attempt_id is not null then
    update public.speaking_attempts
    set ai_release_at = now_ts,
        ai_status = 'ready'
    where id = v_attempt_id;
  end if;
end;
$$;

create or replace function public.claim_speaking_attempt_lock(
  p_attempt_id text,
  p_stale_seconds int default 180,
  p_force boolean default false
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_att record;
  v_rev record;
  v_ref_ts timestamptz;
  v_stale_sec int := greatest(30, coalesce(p_stale_seconds, 180));
begin
  if coalesce(auth.role(), '') <> 'service_role' and not public.is_teacher() then
    raise exception 'Permission denied: only service_role or teachers can claim grading lock';
  end if;

  select id, user_id, question_id, ai_status, submitted_at, created_at
  into v_att
  from public.speaking_attempts
  where id = p_attempt_id
  for update;

  if not found then
    return false;
  end if;

  select id, attempt_id, status, updated_at
  into v_rev
  from public.speaking_ai_reviews
  where user_id = v_att.user_id
    and question_id = v_att.question_id
  for update;

  if not coalesce(p_force, false) then
    if v_rev.id is not null and v_rev.attempt_id = v_att.id and v_rev.status = 'ready' then
      return false;
    end if;

    if v_att.ai_status = 'grading'
       or (v_rev.id is not null and v_rev.attempt_id = v_att.id and v_rev.status = 'grading') then
      v_ref_ts := coalesce(
        case when v_rev.id is not null and v_rev.attempt_id = v_att.id then v_rev.updated_at else null end,
        v_att.submitted_at,
        v_att.created_at,
        now()
      );
      if extract(epoch from (now() - v_ref_ts)) < v_stale_sec then
        return false;
      end if;
    end if;
  end if;

  update public.speaking_attempts
  set ai_status = 'grading'
  where id = v_att.id;

  if v_rev.id is not null and not (v_rev.attempt_id = v_att.id and v_rev.status = 'ready') then
    update public.speaking_ai_reviews
    set status = 'grading',
        updated_at = now()
    where id = v_rev.id;
  end if;

  return true;
end;
$$;

-- 5. KHO LƯU FILE GHI ÂM RIÊNG TƯ (PRIVATE STORAGE BUCKET CHO SPEAKING PART 1)
insert into storage.buckets (id, name, public)
values ('speaking-recordings', 'speaking-recordings', false)
on conflict (id) do nothing;

drop policy if exists "Audio: student read own or teacher read all" on storage.objects;
create policy "Audio: student read own or teacher read all"
  on storage.objects for select
  using (
    bucket_id = 'speaking-recordings'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_teacher()
    )
  );

drop policy if exists "Audio: student upload own folder" on storage.objects;
create policy "Audio: student upload own folder"
  on storage.objects for insert
  with check (
    bucket_id = 'speaking-recordings'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Audio: student update own folder" on storage.objects;
create policy "Audio: student update own folder"
  on storage.objects for update
  using (
    bucket_id = 'speaking-recordings'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Audio: student delete own or teacher delete" on storage.objects;
create policy "Audio: student delete own or teacher delete"
  on storage.objects for delete
  using (
    bucket_id = 'speaking-recordings'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_teacher()
    )
  );

-- 6. CẤP QUYỀN TRUY CẬP SCHEMA & BẢNG
grant usage on schema public to anon, authenticated, service_role;
grant select on table public.teachers to authenticated, service_role;
grant select, insert, update, delete on table public.profiles to authenticated, service_role;
grant select, insert, update, delete on table public.ielts_listening_submissions to authenticated, service_role;
grant select, insert, update, delete on table public.student_vocab to authenticated, service_role;
grant select, insert, update, delete on table public.question_notes to authenticated, service_role;
grant select, insert, update, delete on table public.speaking_attempts to authenticated, service_role;
grant select, insert, update, delete on table public.speaking_ai_reviews to authenticated, service_role;
grant execute on function public.is_teacher() to anon, authenticated, service_role;
grant execute on function public.teacher_delete_student(uuid) to authenticated, service_role;
grant execute on function public.mark_listening_feedback_seen(text) to authenticated, service_role;
grant execute on function public.mark_speaking_review_seen(text) to authenticated, service_role;
grant execute on function public.teacher_release_speaking_review_now(text) to authenticated, service_role;
grant execute on function public.claim_speaking_attempt_lock(text, int, boolean) to authenticated, service_role;

-- 6B. CHUYỂN ĐỔI LỚP CŨ (ONB204 / CB221, BAO GỒM HỌC VIÊN THẮM LÊ) SANG LỚP "IELTS Basic"
update public.profiles
set full_name = '[IELTS Basic] ' || trim(regexp_replace(full_name, '^\[[^\]]+\]\s*', ''))
where full_name ~* '^\[(ONB204|CB221)\]\s*'
   or full_name ilike '%Thắm Lê%';

-- 7. (TÙY CHỌN) BẬT HÀNG ĐỢI TỰ ĐỘNG CHẤM SPEAKING MỖI 2 PHÚT SAU KHI DEPLOY EDGE FUNCTION
-- create extension if not exists pg_cron;
-- create extension if not exists pg_net;
-- select cron.unschedule('ielts-grade-speaking-queue') where exists (
--   select 1 from cron.job where jobname = 'ielts-grade-speaking-queue'
-- );
-- select cron.schedule(
--   'ielts-grade-speaking-queue',
--   '*/2 * * * *',
--   $$
--   select net.http_post(
--     url := 'https://plqpsxcvdwhtclokwafy.supabase.co/functions/v1/grade-speaking',
--     headers := jsonb_build_object(
--       'Content-Type', 'application/json',
--       'x-cron-secret', 'THAY_BANG_CRON_SECRET_CUA_BAN'
--     ),
--     body := '{"mode":"process_queue","batch_size":10}'::jsonb,
--     timeout_milliseconds := 110000
--   );
--   $$
-- );
