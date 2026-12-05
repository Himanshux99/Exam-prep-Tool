-- Every table carries user_id; composite foreign keys stop a user attaching rows to another user's parents.
create table study_sets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null,
  created_at timestamptz not null default now(),
  unique (id, user_id)
);

create table documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  set_id uuid not null,
  filename text not null,
  kind text not null check (kind in ('pdf', 'pptx')),
  cloudinary_id text not null,
  created_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (set_id, user_id) references study_sets (id, user_id) on delete cascade,
  -- the worker downloads with admin credentials, so a row may only point into its owner's folder
  check (cloudinary_id like 'exam-prep/' || user_id::text || '/%')
);

create table jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  document_id uuid not null unique,
  status text not null default 'queued' check (status in ('queued', 'processing', 'parsed', 'failed')),
  error text,
  created_at timestamptz not null default now(),
  foreign key (document_id, user_id) references documents (id, user_id) on delete cascade
);

create table pages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  document_id uuid not null,
  number int not null,
  text text not null,
  low_text boolean not null default false,
  vision_done boolean not null default false,
  unique (document_id, number),
  foreign key (document_id, user_id) references documents (id, user_id) on delete cascade
);

create table topics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  set_id uuid not null,
  position int not null,
  title text not null,
  description text not null,
  page_ids uuid[] not null,
  unique (set_id, position),
  unique (id, user_id),
  foreign key (set_id, user_id) references study_sets (id, user_id) on delete cascade
);

create table summaries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  topic_id uuid not null,
  model text not null,
  prompt_version text not null,
  content text not null,
  unique (topic_id, model, prompt_version),
  foreign key (topic_id, user_id) references topics (id, user_id) on delete cascade
);

create table llm_calls (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  purpose text not null,
  model text not null,
  input_tokens int,
  output_tokens int,
  cost numeric,
  created_at timestamptz not null default now()
);

do $$
declare t text;
begin
  foreach t in array array['study_sets', 'documents', 'jobs', 'pages', 'topics', 'summaries', 'llm_calls'] loop
    -- Supabase no longer exposes new tables to the API without explicit grants
    execute format('grant select, insert, update, delete on %I to authenticated, service_role', t);
    execute format('alter table %I enable row level security', t);
    execute format('create policy own_rows on %I to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;
