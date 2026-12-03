-- =============================================================================
-- Career Compass — Complete Supabase Postgres Schema, RLS, Storage & Seed Data
-- Run this entire script once in your Supabase Dashboard -> SQL Editor.
-- =============================================================================

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. TABLES & FOREIGN KEYS
-- -----------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text not null default '',
  degree text not null default '',
  semester text not null default '',
  role text not null default 'student' check (role in ('student', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.careers (
  id text primary key,
  name text not null unique,
  category text not null check (category in ('tech', 'non-tech')),
  is_premium boolean not null default false,
  description text not null,
  salary_range text not null default '',
  free_resources jsonb not null default '[]'::jsonb,
  video_lectures jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.career_skills (
  id bigint generated always as identity primary key,
  career_id text not null references public.careers(id) on delete cascade,
  skill_name text not null,
  level text not null check (level in ('Beginner', 'Intermediate', 'Advanced')),
  description text not null,
  resource_url text not null,
  resource_title text not null,
  video_lecture jsonb not null default '{}'::jsonb,
  position integer not null default 1,
  unique (career_id, skill_name)
);

create table if not exists public.user_career (
  user_id uuid primary key references auth.users(id) on delete cascade,
  career_id text not null references public.careers(id) on delete cascade,
  updated_at timestamptz not null default now()
);

create table if not exists public.user_skills (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  skill_name text not null,
  created_at timestamptz not null default now(),
  unique (user_id, skill_name)
);

create table if not exists public.roadmap_progress (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  career_id text not null references public.careers(id) on delete cascade,
  skill_name text not null,
  completed boolean not null default false,
  updated_at timestamptz not null default now(),
  unique (user_id, career_id, skill_name)
);

create table if not exists public.payment_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null,
  career_track text not null,
  payment_method text not null,
  transaction_id text not null,
  amount_paid text not null,
  notes text not null default '',
  screenshot_path text not null,
  screenshot_name text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  name text not null,
  email text not null,
  subject text not null default '',
  message text not null,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 2. AUTOMATIC PROFILE CREATION ON SIGNUP & ROLE HELPER
-- -----------------------------------------------------------------------------

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid() limit 1;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, role)
  values (new.id, new.email, 'student')
  on conflict (id) do update
    set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

insert into public.profiles (id, email, role)
select id, email, 'student'
from auth.users
on conflict (id) do nothing;

grant usage on schema public to anon, authenticated;
grant select on public.careers, public.career_skills to authenticated;
grant select, insert, update, delete on public.profiles, public.user_career, public.user_skills, public.roadmap_progress, public.payment_requests, public.contact_messages to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- -----------------------------------------------------------------------------
-- 3. ROW LEVEL SECURITY (RLS)
-- -----------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.careers enable row level security;
alter table public.career_skills enable row level security;
alter table public.user_career enable row level security;
alter table public.user_skills enable row level security;
alter table public.roadmap_progress enable row level security;
alter table public.payment_requests enable row level security;
alter table public.contact_messages enable row level security;

-- profiles: users read/insert/update only their own row (cannot self-promote to admin)
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = id and role = 'student');

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id or public.is_admin())
  with check (
    public.is_admin()
    or (
      auth.uid() = id
      and role = coalesce(public.current_user_role(), 'student')
    )
  );

-- careers: readable by authenticated users; only admins can insert/update/delete
drop policy if exists "careers_select_authenticated" on public.careers;
create policy "careers_select_authenticated"
  on public.careers for select
  to authenticated
  using (true);

drop policy if exists "careers_admin_manage" on public.careers;
create policy "careers_admin_manage"
  on public.careers for all
  using (public.is_admin())
  with check (public.is_admin());

-- career_skills: readable by authenticated users; only admins can manage
drop policy if exists "career_skills_select_authenticated" on public.career_skills;
create policy "career_skills_select_authenticated"
  on public.career_skills for select
  to authenticated
  using (true);

drop policy if exists "career_skills_admin_manage" on public.career_skills;
create policy "career_skills_admin_manage"
  on public.career_skills for all
  using (public.is_admin())
  with check (public.is_admin());

-- user_career: each user reads & modifies only their own row
drop policy if exists "user_career_own_all" on public.user_career;
create policy "user_career_own_all"
  on public.user_career for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- user_skills: each user reads & modifies only their own rows
drop policy if exists "user_skills_own_all" on public.user_skills;
create policy "user_skills_own_all"
  on public.user_skills for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- roadmap_progress: each user reads & modifies only their own rows
drop policy if exists "roadmap_progress_own_all" on public.roadmap_progress;
create policy "roadmap_progress_own_all"
  on public.roadmap_progress for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- payment_requests: users read & create their own pending requests; only admins approve/update/read all
drop policy if exists "payment_requests_select_own_or_admin" on public.payment_requests;
create policy "payment_requests_select_own_or_admin"
  on public.payment_requests for select
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "payment_requests_insert_own_pending" on public.payment_requests;
create policy "payment_requests_insert_own_pending"
  on public.payment_requests for insert
  with check (auth.uid() = user_id and status = 'pending');

drop policy if exists "payment_requests_admin_update" on public.payment_requests;
create policy "payment_requests_admin_update"
  on public.payment_requests for update
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "payment_requests_admin_delete" on public.payment_requests;
create policy "payment_requests_admin_delete"
  on public.payment_requests for delete
  using (public.is_admin());

-- contact_messages: users can insert & read their own; admins read all
drop policy if exists "contact_messages_insert_own" on public.contact_messages;
create policy "contact_messages_insert_own"
  on public.contact_messages for insert
  with check (auth.uid() = user_id);

drop policy if exists "contact_messages_select_own_or_admin" on public.contact_messages;
create policy "contact_messages_select_own_or_admin"
  on public.contact_messages for select
  using (auth.uid() = user_id or public.is_admin());

-- -----------------------------------------------------------------------------
-- 4. SUPABASE STORAGE BUCKET & POLICIES (payment-screenshots)
-- -----------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'payment-screenshots',
  'payment-screenshots',
  false,
  5242880,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "payment_screenshots_insert_own_folder" on storage.objects;
create policy "payment_screenshots_insert_own_folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'payment-screenshots'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "payment_screenshots_select_own_or_admin" on storage.objects;
create policy "payment_screenshots_select_own_or_admin"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'payment-screenshots'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
  );

drop policy if exists "payment_screenshots_delete_own_or_admin" on storage.objects;
create policy "payment_screenshots_delete_own_or_admin"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'payment-screenshots'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
  );

-- -----------------------------------------------------------------------------
-- 5. SEED DATA: 12 CAREERS + CORE SKILLS
-- -----------------------------------------------------------------------------

insert into public.careers (id, name, category, is_premium, description, salary_range, free_resources, video_lectures)
values
  (
    'ai-engineer',
    'AI Engineer',
    'tech',
    false,
    'Design, fine-tune, and deploy machine learning models, neural networks, and LLM-powered applications in production.',
    '$105k–$165k',
    '[
      {"title":"Official Python Tutorial & Standard Library","provider":"Python.org","url":"https://docs.python.org/3/tutorial/","format":"Documentation"},
      {"title":"Machine Learning Crash Course","provider":"Google for Developers","url":"https://developers.google.com/machine-learning/crash-course","format":"Interactive Course"},
      {"title":"Deep Learning with PyTorch: A 60 Minute Blitz","provider":"PyTorch Docs","url":"https://pytorch.org/tutorials/beginner/deep_learning_60min_blitz.html","format":"Guided Lab"},
      {"title":"Prompt Engineering Guide","provider":"DAIR.AI","url":"https://www.promptingguide.ai/","format":"Handbook"}
    ]'::jsonb,
    '[
      {"title":"Neural Networks from Zero to Hero","channel":"Andrej Karpathy","duration":"2h 25m","youtubeId":"VMj-3S1tku0","url":"https://www.youtube.com/watch?v=VMj-3S1tku0","summary":"Build backpropagation and neural networks from scratch in Python."},
      {"title":"Essence of Linear Algebra — Full Series","channel":"3Blue1Brown","duration":"2h 40m","youtubeId":"fNk_zzaMoSs","url":"https://www.youtube.com/watch?v=fNk_zzaMoSs","summary":"Visual intuition behind vectors, matrices, eigenvalues, and transformations."},
      {"title":"PyTorch for Deep Learning & Machine Learning","channel":"freeCodeCamp","duration":"25h Course","youtubeId":"V_xro1bcAuA","url":"https://www.youtube.com/watch?v=V_xro1bcAuA","summary":"Complete hands-on lecture covering tensors, neural nets, and computer vision."}
    ]'::jsonb
  ),
  (
    'web-developer',
    'Web Developer',
    'tech',
    false,
    'Build fast, accessible, responsive web applications across frontend interfaces, REST APIs, and databases.',
    '$75k–$130k',
    '[
      {"title":"MDN Web Docs — Learn Web Development","provider":"Mozilla MDN","url":"https://developer.mozilla.org/en-US/docs/Learn","format":"Documentation"},
      {"title":"Responsive Web Design & JavaScript Curriculum","provider":"freeCodeCamp","url":"https://www.freecodecamp.org/learn/","format":"Interactive Labs"},
      {"title":"React Official Interactive Documentation","provider":"React.dev","url":"https://react.dev/learn","format":"Official Docs"},
      {"title":"The Odin Project — Full Stack Path","provider":"The Odin Project","url":"https://www.theodinproject.com/","format":"Curriculum"}
    ]'::jsonb,
    '[
      {"title":"HTML & CSS Full Course — Beginner to Pro","channel":"SuperSimpleDev","duration":"6h 31m","youtubeId":"G3e-cpL7ofc","url":"https://www.youtube.com/watch?v=G3e-cpL7ofc","summary":"Modern Flexbox, Grid, and responsive page construction from scratch."},
      {"title":"JavaScript Full Course for Beginners","channel":"freeCodeCamp","duration":"3h 26m","youtubeId":"PkZNo7MFNFg","url":"https://www.youtube.com/watch?v=PkZNo7MFNFg","summary":"Core JavaScript syntax, DOM manipulation, and asynchronous patterns."},
      {"title":"React Course — Beginner’s Tutorial for React","channel":"freeCodeCamp","duration":"11h 55m","youtubeId":"bMknfKXIFA8","url":"https://www.youtube.com/watch?v=bMknfKXIFA8","summary":"Components, props, state, hooks, and building real React projects."}
    ]'::jsonb
  ),
  (
    'data-scientist',
    'Data Scientist',
    'tech',
    false,
    'Turn raw datasets into actionable business decisions through statistical modeling, SQL querying, and clear visualization.',
    '$90k–$145k',
    '[
      {"title":"Kaggle Learn — Free Micro-Courses","provider":"Kaggle","url":"https://www.kaggle.com/learn","format":"Interactive Notebooks"},
      {"title":"Mode SQL Tutorial for Data Analysis","provider":"Mode Analytics","url":"https://mode.com/sql-tutorial/","format":"Interactive SQL"},
      {"title":"Pandas Getting Started Tutorials","provider":"Pandas Docs","url":"https://pandas.pydata.org/docs/getting_started/index.html","format":"Documentation"}
    ]'::jsonb,
    '[
      {"title":"Data Analysis with Python — Full Course","channel":"freeCodeCamp","duration":"4h 22m","youtubeId":"r-uOLxNrNk8","url":"https://www.youtube.com/watch?v=r-uOLxNrNk8","summary":"NumPy, Pandas, Matplotlib, and real-world exploratory data analysis."},
      {"title":"SQL Tutorial — Full Database Course for Beginners","channel":"freeCodeCamp","duration":"4h 20m","youtubeId":"HXV3zeQKqGY","url":"https://www.youtube.com/watch?v=HXV3zeQKqGY","summary":"Write joins, aggregations, window functions, and analytical queries."},
      {"title":"Statistics Fundamentals — Complete Playlist","channel":"StatQuest","duration":"3h 15m","youtubeId":"qBigTkBLU6g","url":"https://www.youtube.com/watch?v=qBigTkBLU6g","summary":"Crystal-clear explanations of p-values, distributions, and hypothesis testing."}
    ]'::jsonb
  ),
  (
    'software-engineer',
    'Software Engineer',
    'tech',
    false,
    'Architect reliable, testable, scalable software systems using strong algorithms, OOP design, and relational databases.',
    '$95k–$155k',
    '[
      {"title":"Harvard CS50x — Introduction to Computer Science","provider":"Harvard / edX","url":"https://cs50.harvard.edu/x/","format":"Open Courseware"},
      {"title":"Refactoring Guru — Design Patterns","provider":"Refactoring.Guru","url":"https://refactoring.guru/design-patterns","format":"Visual Guide"},
      {"title":"PostgreSQL Official Tutorial","provider":"PostgreSQL.org","url":"https://www.postgresql.org/docs/current/tutorial.html","format":"Documentation"}
    ]'::jsonb,
    '[
      {"title":"Harvard CS50 — Full Computer Science Course","channel":"freeCodeCamp / CS50","duration":"25h Course","youtubeId":"8mAITcNt710","url":"https://www.youtube.com/watch?v=8mAITcNt710","summary":"Memory, algorithms, C, Python, SQL, and software engineering foundations."},
      {"title":"Data Structures Easy to Advanced Course","channel":"freeCodeCamp","duration":"8h 03m","youtubeId":"RBSGKlAvoiM","url":"https://www.youtube.com/watch?v=RBSGKlAvoiM","summary":"Arrays, linked lists, trees, graphs, and hash tables explained visually."},
      {"title":"System Design Concepts for Beginners","channel":"freeCodeCamp","duration":"1h 20m","youtubeId":"F2FmTdLtb_4","url":"https://www.youtube.com/watch?v=F2FmTdLtb_4","summary":"Caching, load balancing, indexing, and scaling production services."}
    ]'::jsonb
  ),
  (
    'cybersecurity-analyst',
    'Cybersecurity Analyst',
    'tech',
    false,
    'Protect networks, cloud infrastructure, and applications by detecting threats, auditing vulnerabilities, and responding to incidents.',
    '$85k–$140k',
    '[
      {"title":"OWASP Top 10 Web Application Security Risks","provider":"OWASP Foundation","url":"https://owasp.org/www-project-top-ten/","format":"Security Standard"},
      {"title":"TryHackMe Pre-Security Free Rooms","provider":"TryHackMe","url":"https://tryhackme.com/path/outline/presecurity","format":"Interactive Labs"},
      {"title":"Linux Journey — Free Interactive Guide","provider":"Linux Journey","url":"https://linuxjourney.com/","format":"Interactive Guide"}
    ]'::jsonb,
    '[
      {"title":"Cybersecurity Full Course for Beginners","channel":"freeCodeCamp","duration":"4h 12m","youtubeId":"U_P23SqJaDc","url":"https://www.youtube.com/watch?v=U_P23SqJaDc","summary":"Core defensive security, threat modeling, and SOC analyst workflows."},
      {"title":"Computer Networking Complete Course","channel":"freeCodeCamp","duration":"4h 24m","youtubeId":"qiQR5rTSshw","url":"https://www.youtube.com/watch?v=qiQR5rTSshw","summary":"OSI model, TCP/IP, DNS, subnetting, and firewalls."},
      {"title":"Ethical Hacking & Penetration Testing Course","channel":"The Cyber Mentor","duration":"15h Course","youtubeId":"3Kq1MIfTWCE","url":"https://www.youtube.com/watch?v=3Kq1MIfTWCE","summary":"Reconnaissance, scanning, exploitation, and reporting."}
    ]'::jsonb
  ),
  (
    'ux-designer',
    'UX Designer',
    'non-tech',
    true,
    'Research user behaviors, craft intuitive wireframes and Figma prototypes, and shape accessible digital products.',
    '$70k–$110k',
    '[
      {"title":"Figma Official Learn Design Curriculum","provider":"Figma","url":"https://www.figma.com/resource-library/design-basics/","format":"Design Library"},
      {"title":"Laws of UX — Psychology Principles","provider":"Laws of UX","url":"https://lawsofux.com/","format":"Reference Guide"},
      {"title":"Nielsen Norman Group UX Articles","provider":"NN/g","url":"https://www.nngroup.com/articles/","format":"Research Articles"}
    ]'::jsonb,
    '[
      {"title":"UI / UX Design Tutorial — Wireframe, Mockup & Design in Figma","channel":"freeCodeCamp","duration":"1h 40m","youtubeId":"c9Wg6Cb_YlU","url":"https://www.youtube.com/watch?v=c9Wg6Cb_YlU","summary":"Complete walkthrough of UX research, wireframes, and interactive Figma UI."},
      {"title":"Figma UI Design Tutorial: Get Started in 24 Minutes","channel":"AJ&Smart","duration":"24m 15s","youtubeId":"FTFaQWZBqQ8","url":"https://www.youtube.com/watch?v=FTFaQWZBqQ8","summary":"Frames, auto-layout, components, and prototyping basics."}
    ]'::jsonb
  ),
  (
    'digital-marketing-specialist',
    'Digital Marketing Specialist',
    'non-tech',
    true,
    'Drive measurable customer acquisition through SEO, content funnels, paid social/search campaigns, and analytics.',
    '$55k–$95k',
    '[
      {"title":"HubSpot Academy — Free Digital Marketing Course","provider":"HubSpot Academy","url":"https://academy.hubspot.com/courses/digital-marketing","format":"Free Certification"},
      {"title":"Google SEO Starter Guide","provider":"Google Search Central","url":"https://developers.google.com/search/docs/fundamentals/seo-starter-guide","format":"Official Guide"},
      {"title":"Google Analytics 4 Skillshop","provider":"Google Skillshop","url":"https://skillshop.withgoogle.com/","format":"Free Certification"}
    ]'::jsonb,
    '[
      {"title":"Digital Marketing Full Course — Complete Roadmap","channel":"Simplilearn","duration":"10h Course","youtubeId":"bixR-KIJKYM","url":"https://www.youtube.com/watch?v=bixR-KIJKYM","summary":"Covers SEO, SEM, social ads, email funnels, and conversion analytics."},
      {"title":"SEO for Beginners: Complete Search Optimization Tutorial","channel":"Ahrefs","duration":"1h 55m","youtubeId":"xsVTqzratPs","url":"https://www.youtube.com/watch?v=xsVTqzratPs","summary":"Keyword research, on-page structure, technical SEO, and backlinks."}
    ]'::jsonb
  ),
  (
    'graphic-designer',
    'Graphic Designer',
    'non-tech',
    true,
    'Create compelling visual identities, typography systems, packaging, and editorial graphics for brands and clients.',
    '$50k–$90k',
    '[
      {"title":"Google Fonts Knowledge — Typography Library","provider":"Google Fonts","url":"https://fonts.google.com/knowledge","format":"Typography Guide"},
      {"title":"Canva Design School — Graphic Design Basics","provider":"Canva Learn","url":"https://www.canva.com/designschool/","format":"Free Lessons"},
      {"title":"Adobe Creative Cloud Official Tutorials","provider":"Adobe Learn","url":"https://helpx.adobe.com/creative-cloud/tutorials-explore.html","format":"Official Tutorials"}
    ]'::jsonb,
    '[
      {"title":"Graphic Design Theory — Full Course for Beginners","channel":"Gareth David Studio","duration":"2h 10m","youtubeId":"YqQx75OPRa0","url":"https://www.youtube.com/watch?v=YqQx75OPRa0","summary":"Color theory, grids, typography, and composition principles."},
      {"title":"Adobe Illustrator for Beginners — Complete Course","channel":"Envato Tuts+","duration":"3h 14m","youtubeId":"Ib8UBwu3yGA","url":"https://www.youtube.com/watch?v=Ib8UBwu3yGA","summary":"Vector paths, pen tool, logo construction, and export specs."}
    ]'::jsonb
  ),
  (
    'content-writer',
    'Content Writer',
    'non-tech',
    true,
    'Write clear, persuasive editorial articles, product copy, and SEO-driven guides that educate readers and convert.',
    '$50k–$85k',
    '[
      {"title":"Hemingway Editor — Clarity & Readability Tool","provider":"Hemingway App","url":"https://hemingwayapp.com/","format":"Writing Tool"},
      {"title":"Purdue OWL — Grammar & Academic Style Guide","provider":"Purdue University","url":"https://owl.purdue.edu/owl/general_writing/index.html","format":"Style Guide"},
      {"title":"Google Technical Writing Free Courses","provider":"Google Developers","url":"https://developers.google.com/tech-writing","format":"Open Course"}
    ]'::jsonb,
    '[
      {"title":"Copywriting Full Course for Beginners","channel":"Alex Cattoni","duration":"52m","youtubeId":"s6tL82h6X1k","url":"https://www.youtube.com/watch?v=s6tL82h6X1k","summary":"Research-backed hooks, value propositions, and persuasive structure."},
      {"title":"SEO Writing: How to Write Blog Posts That Rank","channel":"Ahrefs","duration":"28m","youtubeId":"8ydb3f_4Y5M","url":"https://www.youtube.com/watch?v=8ydb3f_4Y5M","summary":"Search intent analysis, outlining, and readable formatting."}
    ]'::jsonb
  ),
  (
    'hr-people-operations',
    'HR & People Operations',
    'non-tech',
    true,
    'Build inclusive hiring pipelines, seamless onboarding experiences, performance frameworks, and data-backed workplace culture.',
    '$55k–$95k',
    '[
      {"title":"AIHR Free HR Guides & Competency Library","provider":"AIHR","url":"https://www.aihr.com/blog/","format":"HR Knowledge Base"},
      {"title":"Google re:Work — People Operations Guides","provider":"Google re:Work","url":"https://rework.withgoogle.com/","format":"Playbooks"},
      {"title":"GitLab Remote People Ops Handbook","provider":"GitLab Handbook","url":"https://handbook.gitlab.com/handbook/people-group/","format":"Open Handbook"}
    ]'::jsonb,
    '[
      {"title":"Human Resources Full Course — Modern People Operations","channel":"AIHR Academy","duration":"1h 18m","youtubeId":"aA_1bC4xZ0U","url":"https://www.youtube.com/watch?v=aA_1bC4xZ0U","summary":"Talent acquisition, onboarding, HR metrics, and culture strategy."},
      {"title":"Structured Behavioral Interviewing Masterclass","channel":"HR Basics","duration":"28m","youtubeId":"o6D7k8Z_1mU","url":"https://www.youtube.com/watch?v=o6D7k8Z_1mU","summary":"Design fair rubrics and reduce hiring bias."}
    ]'::jsonb
  ),
  (
    'project-manager',
    'Project Manager',
    'non-tech',
    true,
    'Lead cross-functional teams from kickoff to delivery using Agile sprints, risk mitigation, and crisp stakeholder alignment.',
    '$65k–$105k',
    '[
      {"title":"Atlassian Agile Coach — Free Playbooks","provider":"Atlassian","url":"https://www.atlassian.com/agile","format":"Playbooks"},
      {"title":"Scrum Guide Official Specification","provider":"ScrumGuides.org","url":"https://scrumguides.org/scrum-guide.html","format":"Official Spec"},
      {"title":"Notion Project Management Templates","provider":"Notion","url":"https://www.notion.so/templates/category/project-management","format":"Templates"}
    ]'::jsonb,
    '[
      {"title":"Project Management Full Course — Beginner to Pro","channel":"freeCodeCamp / PMP Prep","duration":"4h 10m","youtubeId":"uWPIsaYpY7U","url":"https://www.youtube.com/watch?v=uWPIsaYpY7U","summary":"Scope, scheduling, risk registers, Agile vs Waterfall, and stakeholder comms."},
      {"title":"Agile & Scrum in 20 Minutes — Complete Breakdown","channel":"Atlassian / Tech","duration":"21m","youtubeId":"Z9QbYZh1YXY","url":"https://www.youtube.com/watch?v=Z9QbYZh1YXY","summary":"Sprints, standups, retrospectives, and backlog refinement."}
    ]'::jsonb
  ),
  (
    'sales-development-rep',
    'Sales Development Representative',
    'non-tech',
    true,
    'Generate qualified B2B pipeline through targeted outbound research, discovery calls, objection handling, and CRM discipline.',
    '$50k–$90k',
    '[
      {"title":"HubSpot Academy — Inbound Sales Certification","provider":"HubSpot Academy","url":"https://academy.hubspot.com/courses/inbound-sales","format":"Free Certification"},
      {"title":"Salesforce Trailhead — Sales Fundamentals","provider":"Salesforce Trailhead","url":"https://trailhead.salesforce.com/","format":"Interactive Modules"},
      {"title":"Gong Labs — Data-Backed Cold Call Insights","provider":"Gong Research","url":"https://www.gong.io/blog/","format":"Research Library"}
    ]'::jsonb,
    '[
      {"title":"B2B Sales & SDR Full Training Course","channel":"Patrick Dang","duration":"1h 05m","youtubeId":"vE2zK_i4P4s","url":"https://www.youtube.com/watch?v=vE2zK_i4P4s","summary":"Prospecting, cold email frameworks, discovery calls, and pipeline math."},
      {"title":"How to Run a Winning Discovery Call","channel":"HubSpot Sales","duration":"23m","youtubeId":"8X9_e2K0p3I","url":"https://www.youtube.com/watch?v=8X9_e2K0p3I","summary":"Ask high-value diagnostic questions instead of pitching prematurely."}
    ]'::jsonb
  )
on conflict (id) do update
  set name = excluded.name,
      category = excluded.category,
      is_premium = excluded.is_premium,
      description = excluded.description,
      salary_range = excluded.salary_range,
      free_resources = excluded.free_resources,
      video_lectures = excluded.video_lectures;

-- Seed core skills for each career (7 skills per career = 84 rows)
insert into public.career_skills (career_id, skill_name, level, description, resource_url, resource_title, video_lecture, position)
values
  ('ai-engineer','Python','Beginner','Write clean Python code, list comprehensions, virtual environments, and data structures.','https://docs.python.org/3/tutorial/','Python Official Tutorial','{"title":"Python Full Course for Beginners","channel":"freeCodeCamp","duration":"4h 26m","youtubeId":"rfscVS0vtbw","url":"https://www.youtube.com/watch?v=rfscVS0vtbw","summary":"Step-by-step introduction to Python syntax, functions, and OOP."}'::jsonb,1),
  ('ai-engineer','Linear Algebra','Beginner','Understand matrices, dot products, eigenvalues, and vector spaces powering ML models.','https://www.khanacademy.org/math/linear-algebra','Khan Academy Linear Algebra','{"title":"Vectors, what even are they? — Linear Algebra Ch. 1","channel":"3Blue1Brown","duration":"9m 52s","youtubeId":"fNk_zzaMoSs","url":"https://www.youtube.com/watch?v=fNk_zzaMoSs","summary":"Geometric intuition for vectors and linear transformations."}'::jsonb,2),
  ('ai-engineer','Machine Learning','Intermediate','Master supervised & unsupervised learning, cross-validation, and feature engineering.','https://developers.google.com/machine-learning/crash-course','Google ML Crash Course','{"title":"Machine Learning for Everybody","channel":"freeCodeCamp","duration":"3h 53m","youtubeId":"i_LwzRVP7bg","url":"https://www.youtube.com/watch?v=i_LwzRVP7bg","summary":"Practical guide to regression, classification, and model evaluation."}'::jsonb,3),
  ('ai-engineer','Deep Learning','Intermediate','Train multi-layer perceptrons, CNNs, and transformers with regularization.','https://course.fast.ai/','Practical Deep Learning (fast.ai)','{"title":"But what is a neural network? — Deep Learning Ch. 1","channel":"3Blue1Brown","duration":"19m 13s","youtubeId":"aircAruvnKk","url":"https://www.youtube.com/watch?v=aircAruvnKk","summary":"Visual walkthrough of how layers, weights, and activations learn."}'::jsonb,4),
  ('ai-engineer','PyTorch','Intermediate','Build custom training loops, datasets, DataLoaders, and GPU-accelerated models.','https://pytorch.org/tutorials/','PyTorch Official Tutorials','{"title":"PyTorch for Deep Learning Full Course","channel":"freeCodeCamp","duration":"25h 37m","youtubeId":"V_xro1bcAuA","url":"https://www.youtube.com/watch?v=V_xro1bcAuA","summary":"End-to-end PyTorch modeling from tensors to deployment."}'::jsonb,5),
  ('ai-engineer','NLP','Advanced','Work with tokenization, embeddings, attention mechanisms, and Hugging Face pipelines.','https://huggingface.co/learn/nlp-course/','Hugging Face NLP Course','{"title":"Attention in transformers, step-by-step","channel":"3Blue1Brown","duration":"26m 09s","youtubeId":"eMlx5fFNoYc","url":"https://www.youtube.com/watch?v=eMlx5fFNoYc","summary":"Deep dive into queries, keys, values, and self-attention."}'::jsonb,6),
  ('ai-engineer','Prompt Engineering','Advanced','Design structured prompts, RAG workflows, tool calling, and evaluation harnesses.','https://www.promptingguide.ai/','DAIR.AI Prompting Guide','{"title":"Intro to Large Language Models","channel":"Andrej Karpathy","duration":"59m 47s","youtubeId":"zjkBMFhNj_g","url":"https://www.youtube.com/watch?v=zjkBMFhNj_g","summary":"How LLMs are trained, aligned, prompted, and integrated into apps."}'::jsonb,7),

  ('web-developer','HTML & CSS','Beginner','Structure semantic HTML5 documents and craft layouts with Flexbox and CSS Grid.','https://developer.mozilla.org/en-US/docs/Learn/HTML','MDN HTML & CSS Guide','{"title":"HTML & CSS Full Course — Beginner to Pro","channel":"SuperSimpleDev","duration":"6h 31m","youtubeId":"G3e-cpL7ofc","url":"https://www.youtube.com/watch?v=G3e-cpL7ofc","summary":"Build responsive real-world layouts step by step."}'::jsonb,1),
  ('web-developer','JavaScript','Beginner','Master closures, array methods, async/await, and browser DOM APIs.','https://javascript.info/','The Modern JavaScript Tutorial','{"title":"Learn JavaScript — Full Course","channel":"freeCodeCamp","duration":"3h 26m","youtubeId":"PkZNo7MFNFg","url":"https://www.youtube.com/watch?v=PkZNo7MFNFg","summary":"Comprehensive JavaScript fundamentals with hands-on exercises."}'::jsonb,2),
  ('web-developer','Git','Beginner','Track changes, manage branches, resolve merge conflicts, and collaborate via pull requests.','https://git-scm.com/book/en/v2','Pro Git Book (Free)','{"title":"Git and GitHub for Beginners — Crash Course","channel":"freeCodeCamp","duration":"1h 08m","youtubeId":"RGOj5yH7evk","url":"https://www.youtube.com/watch?v=RGOj5yH7evk","summary":"Complete workflow for commits, branches, and GitHub collaboration."}'::jsonb,3),
  ('web-developer','React','Intermediate','Architect reusable components, custom hooks, state management, and routing.','https://react.dev/learn','React.dev Learn Guide','{"title":"React Full Course for Beginners","channel":"freeCodeCamp","duration":"11h 55m","youtubeId":"bMknfKXIFA8","url":"https://www.youtube.com/watch?v=bMknfKXIFA8","summary":"Build interactive UIs with modern React hooks and state."}'::jsonb,4),
  ('web-developer','REST APIs','Intermediate','Consume and design HTTP endpoints with proper status codes, auth headers, and JSON schemas.','https://restfulapi.net/','RESTful API Design Guide','{"title":"APIs for Beginners — How to Use an API","channel":"freeCodeCamp","duration":"2h 19m","youtubeId":"GZvSYJDk-us","url":"https://www.youtube.com/watch?v=GZvSYJDk-us","summary":"Understand HTTP requests, REST endpoints, and JSON responses."}'::jsonb,5),
  ('web-developer','Node.js','Intermediate','Write Express servers, middleware, validation, and database integrations.','https://nodejs.org/en/learn/getting-started/introduction-to-nodejs','Node.js Official Learn','{"title":"Node.js and Express.js Full Course","channel":"freeCodeCamp","duration":"8h 16m","youtubeId":"Oe421EPjeBE","url":"https://www.youtube.com/watch?v=Oe421EPjeBE","summary":"Build full backend REST services with Node and Express."}'::jsonb,6),
  ('web-developer','Responsive Design','Advanced','Ensure mobile-first accessibility, fluid typography, and Core Web Vitals performance.','https://web.dev/learn/design','web.dev Learn Responsive Design','{"title":"Conquering Responsive Layouts","channel":"Kevin Powell","duration":"1h 12m","youtubeId":"bn-DQCifeQQ","url":"https://www.youtube.com/watch?v=bn-DQCifeQQ","summary":"Practical patterns for fluid CSS layouts across every screen size."}'::jsonb,7),

  ('data-scientist','Python','Beginner','Automate data cleaning and numerical analysis scripts with Python.','https://www.kaggle.com/learn/python','Kaggle Python Track','{"title":"Python for Data Science","channel":"freeCodeCamp","duration":"12h","youtubeId":"LHBE6Q9XlzI","url":"https://www.youtube.com/watch?v=LHBE6Q9XlzI","summary":"From Python basics to NumPy and Pandas workflows."}'::jsonb,1),
  ('data-scientist','Statistics','Beginner','Apply probability distributions, A/B hypothesis testing, and confidence intervals.','https://www.khanacademy.org/math/statistics-probability','Khan Academy Statistics','{"title":"Statistics for Data Science","channel":"freeCodeCamp","duration":"8h 15m","youtubeId":"xxpc-HPKN28","url":"https://www.youtube.com/watch?v=xxpc-HPKN28","summary":"Probability, variance, regression, and hypothesis testing."}'::jsonb,2),
  ('data-scientist','SQL','Beginner','Extract and aggregate large warehouse tables using CTEs, joins, and window functions.','https://mode.com/sql-tutorial/','Mode SQL Tutorial','{"title":"SQL Full Database Course","channel":"freeCodeCamp","duration":"4h 20m","youtubeId":"HXV3zeQKqGY","url":"https://www.youtube.com/watch?v=HXV3zeQKqGY","summary":"Hands-on relational querying and aggregations."}'::jsonb,3),
  ('data-scientist','Pandas','Intermediate','Reshape, merge, and clean messy tabular datasets efficiently in DataFrames.','https://www.kaggle.com/learn/pandas','Kaggle Pandas Course','{"title":"Complete Python Pandas Data Science Tutorial","channel":"Keith Galli","duration":"1h 00m","youtubeId":"vmEHCJofslg","url":"https://www.youtube.com/watch?v=vmEHCJofslg","summary":"Real-world sales dataset analysis with Pandas."}'::jsonb,4),
  ('data-scientist','Data Visualization','Intermediate','Communicate findings clearly using Matplotlib, Seaborn, and executive dashboards.','https://www.kaggle.com/learn/data-visualization','Kaggle Data Visualization','{"title":"Data Visualization with Python & Seaborn","channel":"freeCodeCamp","duration":"9h 30m","youtubeId":"GPVsHOlRBBI","url":"https://www.youtube.com/watch?v=GPVsHOlRBBI","summary":"Build publication-grade charts and exploratory visuals."}'::jsonb,5),
  ('data-scientist','Machine Learning','Advanced','Train predictive models with scikit-learn, XGBoost, and interpretable metrics.','https://scikit-learn.org/stable/user_guide.html','Scikit-Learn User Guide','{"title":"Scikit-Learn Course — Machine Learning in Python","channel":"freeCodeCamp","duration":"2h 45m","youtubeId":"pqNCD_5r0IU","url":"https://www.youtube.com/watch?v=pqNCD_5r0IU","summary":"Train, tune, and evaluate classical ML algorithms."}'::jsonb,6),
  ('data-scientist','Jupyter','Beginner','Document reproducible analysis notebooks with clean narrative and visualizations.','https://jupyter.org/try','JupyterLab Official Guide','{"title":"Jupyter Notebook Complete Tutorial","channel":"Corey Schafer","duration":"30m 12s","youtubeId":"HW29067qVWk","url":"https://www.youtube.com/watch?v=HW29067qVWk","summary":"Shortcuts, markdown storytelling, and notebook workflows."}'::jsonb,7),

  ('software-engineer','Programming Fundamentals','Beginner','Master control flow, recursion, memory models, and clean modular functions.','https://cs50.harvard.edu/x/','Harvard CS50x Open Course','{"title":"CS50 Full Computer Science Course","channel":"freeCodeCamp","duration":"25h","youtubeId":"8mAITcNt710","url":"https://www.youtube.com/watch?v=8mAITcNt710","summary":"Foundational computer science lectures from Harvard."}'::jsonb,1),
  ('software-engineer','Data Structures','Intermediate','Implement stacks, queues, trees, heaps, tries, and hash maps with complexity trade-offs.','https://visualgo.net/en','VisuAlgo Interactive Structures','{"title":"Data Structures Easy to Advanced","channel":"freeCodeCamp","duration":"8h 03m","youtubeId":"RBSGKlAvoiM","url":"https://www.youtube.com/watch?v=RBSGKlAvoiM","summary":"Full lecture walkthrough with code implementations."}'::jsonb,2),
  ('software-engineer','Algorithms','Intermediate','Solve graph traversal, dynamic programming, sorting, and sliding window problems.','https://neetcode.io/roadmap','NeetCode Free Roadmap','{"title":"Algorithms and Data Structures Tutorial","channel":"freeCodeCamp","duration":"5h 22m","youtubeId":"8hly31xKli0","url":"https://www.youtube.com/watch?v=8hly31xKli0","summary":"Time/space complexity, binary search, sorting, and recursion."}'::jsonb,3),
  ('software-engineer','Git','Beginner','Use interactive rebase, bisect, branching strategies, and clean commit history.','https://learngitbranching.js.org/','Learn Git Branching Interactive','{"title":"Git & GitHub Crash Course","channel":"freeCodeCamp","duration":"1h 08m","youtubeId":"RGOj5yH7evk","url":"https://www.youtube.com/watch?v=RGOj5yH7evk","summary":"Master branching, rebasing, and team pull requests."}'::jsonb,4),
  ('software-engineer','Testing','Intermediate','Write reliable unit, integration, and end-to-end automated test suites.','https://martinfowler.com/testing/','Martin Fowler Testing Guide','{"title":"Software Testing Explained","channel":"Fireship / Tech","duration":"14m 20s","youtubeId":"u6QfIXgjwGQ","url":"https://www.youtube.com/watch?v=u6QfIXgjwGQ","summary":"Practical unit vs integration testing patterns."}'::jsonb,5),
  ('software-engineer','OOP','Intermediate','Apply SOLID principles, encapsulation, composition, and clean design patterns.','https://refactoring.guru/design-patterns','Refactoring Guru Patterns','{"title":"Object Oriented Programming Full Course","channel":"freeCodeCamp","duration":"2h 11m","youtubeId":"SiBw7os-_zI","url":"https://www.youtube.com/watch?v=SiBw7os-_zI","summary":"Abstraction, inheritance, polymorphism, and encapsulation."}'::jsonb,6),
  ('software-engineer','Databases','Advanced','Design normalized schemas, B-tree indexes, transactions, and ACID-safe queries.','https://www.postgresql.org/docs/current/tutorial.html','PostgreSQL Tutorial','{"title":"Database Design Course — Learn how to design databases","channel":"freeCodeCamp","duration":"8h 05m","youtubeId":"ztHopE5Wnpc","url":"https://www.youtube.com/watch?v=ztHopE5Wnpc","summary":"Normalization, keys, relationships, and indexing."}'::jsonb,7),

  ('cybersecurity-analyst','Networking','Beginner','Understand TCP/IP, DNS, HTTP, routing, firewalls, and packet inspection with Wireshark.','https://www.cloudflare.com/learning/network-layer/what-is-the-network-layer/','Cloudflare Networking Learning Center','{"title":"Computer Networking Course","channel":"freeCodeCamp","duration":"4h 24m","youtubeId":"qiQR5rTSshw","url":"https://www.youtube.com/watch?v=qiQR5rTSshw","summary":"Understand packets, ports, DNS, and routing."}'::jsonb,1),
  ('cybersecurity-analyst','Linux','Beginner','Navigate Bash, file permissions, systemd services, logs, and SSH hardening.','https://linuxjourney.com/','Linux Journey Interactive','{"title":"Linux for Ethical Hackers","channel":"freeCodeCamp","duration":"2h 15m","youtubeId":"lZAoFs75_cs","url":"https://www.youtube.com/watch?v=lZAoFs75_cs","summary":"Essential terminal commands, permissions, and bash scripting."}'::jsonb,2),
  ('cybersecurity-analyst','Security Fundamentals','Beginner','Apply CIA triad, least privilege, IAM policies, and OWASP threat categories.','https://owasp.org/www-project-top-ten/','OWASP Top Ten Guide','{"title":"Cybersecurity Full Course","channel":"freeCodeCamp","duration":"4h 12m","youtubeId":"U_P23SqJaDc","url":"https://www.youtube.com/watch?v=U_P23SqJaDc","summary":"Foundational security concepts and SOC operations."}'::jsonb,3),
  ('cybersecurity-analyst','Cryptography','Intermediate','Use TLS/SSL, asymmetric keys, hashing, salted passwords, and PKI certificates.','https://cryptohack.org/','CryptoHack Interactive Challenges','{"title":"Cryptography Full Course","channel":"freeCodeCamp","duration":"2h 05m","youtubeId":"NuyzuNBFWxQ","url":"https://www.youtube.com/watch?v=NuyzuNBFWxQ","summary":"Symmetric encryption, RSA, hashing, and digital signatures."}'::jsonb,4),
  ('cybersecurity-analyst','Penetration Testing','Intermediate','Run authorized vulnerability scans with Nmap, Burp Suite, and remediation reports.','https://portswigger.net/web-security','PortSwigger Web Security Academy','{"title":"Full Ethical Hacking Course","channel":"freeCodeCamp","duration":"15h","youtubeId":"3Kq1MIfTWCE","url":"https://www.youtube.com/watch?v=3Kq1MIfTWCE","summary":"Hands-on enumeration and web vulnerability testing."}'::jsonb,5),
  ('cybersecurity-analyst','SIEM Tools','Advanced','Correlate security logs, build alert rules, and triage anomalies in Splunk or Wazuh.','https://documentation.wazuh.com/current/getting-started/index.html','Wazuh Open Source SIEM Docs','{"title":"SIEM & SOC Analyst Practical Walkthrough","channel":"John Hammond / Security","duration":"48m","youtubeId":"W8s2k8fP0bA","url":"https://www.youtube.com/watch?v=W8s2k8fP0bA","summary":"Analyzing alert telemetry and triaging real security events."}'::jsonb,6),
  ('cybersecurity-analyst','Incident Response','Advanced','Execute containment, eradication, root-cause forensics, and post-incident playbooks.','https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-61r2.pdf','NIST Incident Handling Guide','{"title":"Incident Response Process Explained","channel":"Professor Messer","duration":"22m","youtubeId":"2T14v8K3V5c","url":"https://www.youtube.com/watch?v=2T14v8K3V5c","summary":"NIST incident lifecycle from detection through lessons learned."}'::jsonb,7),

  ('ux-designer','Design Principles','Beginner','Apply visual hierarchy, contrast, spacing rhythm, and WCAG accessibility.','https://lawsofux.com/','Laws of UX Reference','{"title":"UI/UX Design Full Tutorial","channel":"freeCodeCamp","duration":"1h 40m","youtubeId":"c9Wg6Cb_YlU","url":"https://www.youtube.com/watch?v=c9Wg6Cb_YlU","summary":"Core layout, hierarchy, and usability principles."}'::jsonb,1),
  ('ux-designer','User Research','Beginner','Conduct user interviews, usability tests, and synthesize findings into affinity maps.','https://www.nngroup.com/articles/which-ux-research-methods/','NN/g UX Research Methods','{"title":"UX Research Methods Explained","channel":"NNgroup","duration":"12m","youtubeId":"WpzmOH0hrEM","url":"https://www.youtube.com/watch?v=WpzmOH0hrEM","summary":"When to run qualitative interviews vs quantitative tests."}'::jsonb,2),
  ('ux-designer','Wireframing','Beginner','Sketch low-fidelity user flows and information architecture before visual polish.','https://www.figma.com/resource-library/what-is-wireframing/','Figma Wireframing Guide','{"title":"How to Wireframe a Website","channel":"Flux Academy","duration":"16m","youtubeId":"qpH7-KFWZRI","url":"https://www.youtube.com/watch?v=qpH7-KFWZRI","summary":"Turn user journeys into clear low-fidelity layouts."}'::jsonb,3),
  ('ux-designer','Figma','Intermediate','Master auto-layout, component variants, variables, and developer handoff.','https://help.figma.com/hc/en-us/categories/360002051613','Figma Official Help Center','{"title":"Figma Tutorial for Beginners","channel":"AJ&Smart","duration":"24m","youtubeId":"FTFaQWZBqQ8","url":"https://www.youtube.com/watch?v=FTFaQWZBqQ8","summary":"Hands-on Figma workflow for modern product teams."}'::jsonb,4),
  ('ux-designer','Prototyping','Intermediate','Build interactive click-through flows for realistic stakeholder and user testing.','https://help.figma.com/hc/en-us/articles/360040314193-Guide-to-prototyping-in-Figma','Figma Prototyping Guide','{"title":"Figma Interactive Prototyping","channel":"Figma","duration":"18m","youtubeId":"X5QIu38i2cI","url":"https://www.youtube.com/watch?v=X5QIu38i2cI","summary":"Smart animate, overlays, and micro-interactions."}'::jsonb,5),
  ('ux-designer','Design Systems','Advanced','Maintain reusable tokens, typography scales, and accessible UI component libraries.','https://www.designsystems.com/','DesignSystems.com Guides','{"title":"Building a Design System in Figma","channel":"Figma","duration":"45m","youtubeId":"EK-pHkc5EL4","url":"https://www.youtube.com/watch?v=EK-pHkc5EL4","summary":"Tokens, spacing scales, and scalable component libraries."}'::jsonb,6),
  ('ux-designer','Portfolio Building','Advanced','Present 3 focused case studies highlighting research insights, trade-offs, and impact.','https://www.casestudy.club/','UX Case Study Club','{"title":"UX Portfolio Case Study Breakdown","channel":"vaexperience","duration":"20m","youtubeId":"5G35P5j1Z7A","url":"https://www.youtube.com/watch?v=5G35P5j1Z7A","summary":"What hiring managers actually look for in junior UX portfolios."}'::jsonb,7),

  ('digital-marketing-specialist','Marketing Fundamentals','Beginner','Understand customer personas, positioning, value propositions, and full-funnel stages.','https://academy.hubspot.com/courses/digital-marketing','HubSpot Digital Marketing','{"title":"Digital Marketing Full Course","channel":"Simplilearn","duration":"10h","youtubeId":"bixR-KIJKYM","url":"https://www.youtube.com/watch?v=bixR-KIJKYM","summary":"End-to-end digital growth strategy and channels."}'::jsonb,1),
  ('digital-marketing-specialist','SEO','Intermediate','Execute keyword research, on-page optimization, and technical crawl audits.','https://developers.google.com/search/docs/fundamentals/seo-starter-guide','Google SEO Starter Guide','{"title":"Complete SEO Course for Beginners","channel":"Ahrefs","duration":"1h 55m","youtubeId":"xsVTqzratPs","url":"https://www.youtube.com/watch?v=xsVTqzratPs","summary":"Actionable SEO workflows for organic search growth."}'::jsonb,2),
  ('digital-marketing-specialist','Content Marketing','Beginner','Plan editorial calendars that attract organic traffic and build brand trust.','https://ahrefs.com/blog/content-marketing/','Ahrefs Content Marketing Guide','{"title":"Content Marketing Strategy That Works","channel":"Ahrefs","duration":"34m","youtubeId":"0R_3iM1zM1k","url":"https://www.youtube.com/watch?v=0R_3iM1zM1k","summary":"Topic clusters, distribution, and conversion copy."}'::jsonb,3),
  ('digital-marketing-specialist','Social Media Marketing','Beginner','Adapt brand storytelling across LinkedIn, Instagram, YouTube Shorts, and communities.','https://buffer.com/library/social-media-marketing/','Buffer Social Media Library','{"title":"Social Media Marketing Strategy Tutorial","channel":"HubSpot Marketing","duration":"42m","youtubeId":"I2pwcAVonKI","url":"https://www.youtube.com/watch?v=I2pwcAVonKI","summary":"Audience growth, content pillars, and engagement metrics."}'::jsonb,4),
  ('digital-marketing-specialist','Paid Ads','Intermediate','Structure Meta and Google Ads campaigns with clean ROAS, CPC, and A/B creative testing.','https://skillshop.withgoogle.com/','Google Ads Skillshop','{"title":"Google Ads Tutorial for Beginners","channel":"Surfside PPC","duration":"1h 15m","youtubeId":"H9p5B_k2E7c","url":"https://www.youtube.com/watch?v=H9p5B_k2E7c","summary":"Campaign setup, match types, bidding, and conversion tracking."}'::jsonb,5),
  ('digital-marketing-specialist','Analytics','Intermediate','Measure attribution, UTM parameters, retention cohorts, and funnel drop-offs in GA4.','https://support.google.com/analytics/','Google Analytics 4 Help','{"title":"GA4 Tutorial for Beginners","channel":"Analytics Mania","duration":"1h 10m","youtubeId":"gBeMELnxdIg","url":"https://www.youtube.com/watch?v=gBeMELnxdIg","summary":"Configure events, conversions, and funnel explorations."}'::jsonb,6),
  ('digital-marketing-specialist','Email Marketing','Advanced','Build automated welcome drips, lifecycle segmentation, and high-deliverability sequences.','https://reallygoodemails.com/','Really Good Emails Archive','{"title":"Email Marketing Mastery","channel":"HubSpot Marketing","duration":"36m","youtubeId":"gW7K2gX7uN0","url":"https://www.youtube.com/watch?v=gW7K2gX7uN0","summary":"Segmentation, subject line testing, and retention flows."}'::jsonb,7),

  ('graphic-designer','Visual Design Basics','Beginner','Balance composition, grid alignment, contrast, and color harmony.','https://www.canva.com/designschool/','Canva Design School','{"title":"Beginning Graphic Design: Fundamentals","channel":"GCFLearnFree","duration":"45m","youtubeId":"YqQx75OPRa0","url":"https://www.youtube.com/watch?v=YqQx75OPRa0","summary":"Line, shape, form, texture, and layout balance."}'::jsonb,1),
  ('graphic-designer','Typography','Beginner','Pair typefaces thoughtfully and manage kerning, leading, and typographic scale.','https://fonts.google.com/knowledge','Google Fonts Knowledge','{"title":"Typography Tutorial — Rules & Pairing","channel":"The Futur","duration":"28m","youtubeId":"sByzHoiYFX0","url":"https://www.youtube.com/watch?v=sByzHoiYFX0","summary":"Hierarchy, contrast, and pairing display with body fonts."}'::jsonb,2),
  ('graphic-designer','Adobe Photoshop','Intermediate','Retouch imagery, create non-destructive masks, mockups, and color grading.','https://helpx.adobe.com/photoshop/tutorials.html','Adobe Photoshop Tutorials','{"title":"Photoshop for Beginners Full Course","channel":"Envato Tuts+","duration":"2h 52m","youtubeId":"IyR_uYsRdPs","url":"https://www.youtube.com/watch?v=IyR_uYsRdPs","summary":"Layers, masking, blending modes, and retouching."}'::jsonb,3),
  ('graphic-designer','Adobe Illustrator','Intermediate','Craft crisp vector logos, custom iconography, and print-ready artwork.','https://helpx.adobe.com/illustrator/tutorials.html','Adobe Illustrator Tutorials','{"title":"Adobe Illustrator Complete Beginners Course","channel":"Envato Tuts+","duration":"3h 14m","youtubeId":"Ib8UBwu3yGA","url":"https://www.youtube.com/watch?v=Ib8UBwu3yGA","summary":"Pen tool, shape builder, gradients, and vector exports."}'::jsonb,4),
  ('graphic-designer','Branding','Intermediate','Develop cohesive brand systems, logo guidelines, and visual identity kits.','https://www.behance.net/','Behance Branding Showcases','{"title":"How to Build a Brand Identity System","channel":"The Futur","duration":"38m","youtubeId":"x8Z4D_3f_4c","url":"https://www.youtube.com/watch?v=x8Z4D_3f_4c","summary":"Translating brand strategy into visual assets."}'::jsonb,5),
  ('graphic-designer','Portfolio Development','Advanced','Curate high-impact mockups and case narratives tailored to target clients.','https://portfolio.adobe.com/','Adobe Portfolio Builder','{"title":"Graphic Design Portfolio Critique & Tips","channel":"Satori Graphics","duration":"18m","youtubeId":"7f1L6_6iT3o","url":"https://www.youtube.com/watch?v=7f1L6_6iT3o","summary":"Presenting projects cleanly without visual clutter."}'::jsonb,6),
  ('graphic-designer','Client Communication','Advanced','Scope briefs clearly, present design rationale, and manage revisions professionally.','https://thefutur.com/content','The Futur Business Guides','{"title":"How to Present Design Work to Clients","channel":"The Futur","duration":"25m","youtubeId":"B7X8v7x5b9w","url":"https://www.youtube.com/watch?v=B7X8v7x5b9w","summary":"Framing creative decisions around client goals."}'::jsonb,7),

  ('content-writer','Grammar & Style','Beginner','Write crisp, active-voice prose free of fluff and structural ambiguity.','https://owl.purdue.edu/owl/general_writing/index.html','Purdue OWL Style Guide','{"title":"Writing Clearly & Concisely","channel":"Google Developers","duration":"24m","youtubeId":"vN0T1bJ4e5k","url":"https://www.youtube.com/watch?v=vN0T1bJ4e5k","summary":"Eliminate passive voice and tighten every sentence."}'::jsonb,1),
  ('content-writer','Storytelling','Beginner','Hook readers early and structure narratives with clear tension and resolution.','https://developers.google.com/tech-writing','Google Writing Courses','{"title":"The Art of Storytelling in Content","channel":"HubSpot","duration":"22m","youtubeId":"I2pwcAVonKI","url":"https://www.youtube.com/watch?v=I2pwcAVonKI","summary":"Turn dry information into memorable stories."}'::jsonb,2),
  ('content-writer','SEO Writing','Intermediate','Match search intent, optimize headings, and structure scannable long-form guides.','https://ahrefs.com/blog/seo-writing/','Ahrefs SEO Writing Guide','{"title":"How to Write SEO Content That Ranks","channel":"Ahrefs","duration":"28m","youtubeId":"8ydb3f_4Y5M","url":"https://www.youtube.com/watch?v=8ydb3f_4Y5M","summary":"Search intent and content structuring."}'::jsonb,3),
  ('content-writer','Copywriting','Intermediate','Craft landing page headlines, CTAs, and product messaging that converts.','https://copyhackers.com/blog/','Copyhackers Conversion Copy','{"title":"Copywriting Basics for Beginners","channel":"Alex Cattoni","duration":"52m","youtubeId":"s6tL82h6X1k","url":"https://www.youtube.com/watch?v=s6tL82h6X1k","summary":"AIDA, PAS, and customer-voice research."}'::jsonb,4),
  ('content-writer','Editing','Intermediate','Self-edit drafts ruthlessly for flow, factual accuracy, and reader clarity.','https://hemingwayapp.com/','Hemingway Readability Editor','{"title":"How to Edit Your Own Writing","channel":"ShaelinWrites","duration":"19m","youtubeId":"c_wK0fG3f7c","url":"https://www.youtube.com/watch?v=c_wK0fG3f7c","summary":"Line-editing checklist for sharp, polished drafts."}'::jsonb,5),
  ('content-writer','Content Strategy','Advanced','Map editorial calendars to buyer journeys and business objectives.','https://academy.hubspot.com/courses/content-marketing','HubSpot Content Marketing','{"title":"Content Strategy Masterclass","channel":"HubSpot Academy","duration":"35m","youtubeId":"9f8P_k2f7hI","url":"https://www.youtube.com/watch?v=9f8P_k2f7hI","summary":"Plan, measure, and scale content programs."}'::jsonb,6),
  ('content-writer','Audience Research','Advanced','Interview customers and mine community insights for authentic messaging.','https://sparktoro.com/blog/','SparkToro Audience Research','{"title":"Audience Research for Writers","channel":"SparkToro","duration":"26m","youtubeId":"xsVTqzratPs","url":"https://www.youtube.com/watch?v=xsVTqzratPs","summary":"Discovering what your target audience actually asks."}'::jsonb,7),

  ('hr-people-operations','Recruitment & Sourcing','Beginner','Write clear job descriptions and source diverse candidates across channels.','https://rework.withgoogle.com/guides/hiring-design-a-great-process/','Google re:Work Hiring Guide','{"title":"Modern Recruiting & Sourcing","channel":"AIHR","duration":"32m","youtubeId":"aA_1bC4xZ0U","url":"https://www.youtube.com/watch?v=aA_1bC4xZ0U","summary":"Building repeatable, high-quality candidate pipelines."}'::jsonb,1),
  ('hr-people-operations','Interviewing','Beginner','Run structured competency interviews with calibrated scoring rubrics.','https://rework.withgoogle.com/guides/hiring-use-structured-interviewing/','Structured Interviewing Guide','{"title":"Structured Interviewing Workshop","channel":"HR Basics","duration":"28m","youtubeId":"o6D7k8Z_1mU","url":"https://www.youtube.com/watch?v=o6D7k8Z_1mU","summary":"Evaluate candidates consistently and fairly."}'::jsonb,2),
  ('hr-people-operations','Employment Basics','Beginner','Understand contracts, compliance documentation, leave policies, and workplace ethics.','https://handbook.gitlab.com/handbook/people-group/','GitLab People Ops Handbook','{"title":"HR Fundamentals & Compliance","channel":"HR Basics","duration":"35m","youtubeId":"aA_1bC4xZ0U","url":"https://www.youtube.com/watch?v=aA_1bC4xZ0U","summary":"Essential policies and employee lifecycle compliance."}'::jsonb,3),
  ('hr-people-operations','Onboarding','Intermediate','Design 30-60-90 day onboarding checklists that accelerate new-hire ramp-up.','https://rework.withgoogle.com/guides/onboarding/','Google Onboarding Checklist','{"title":"Designing High-Impact Employee Onboarding","channel":"AIHR","duration":"21m","youtubeId":"2T9x3w8K_fQ","url":"https://www.youtube.com/watch?v=2T9x3w8K_fQ","summary":"First-90-day frameworks for retention and clarity."}'::jsonb,4),
  ('hr-people-operations','Performance Management','Intermediate','Facilitate goal-setting cycles, constructive feedback, and fair growth plans.','https://www.aihr.com/blog/performance-management/','AIHR Performance Frameworks','{"title":"Modern Performance Reviews Explained","channel":"AIHR","duration":"18m","youtubeId":"o6D7k8Z_1mU","url":"https://www.youtube.com/watch?v=o6D7k8Z_1mU","summary":"Continuous feedback vs annual evaluations."}'::jsonb,5),
  ('hr-people-operations','HR Analytics','Advanced','Track attrition, retention cohorts, eNPS, and hiring funnel velocity.','https://www.aihr.com/blog/people-analytics/','AIHR People Analytics Guide','{"title":"People Analytics Fundamentals","channel":"AIHR","duration":"24m","youtubeId":"2T9x3w8K_fQ","url":"https://www.youtube.com/watch?v=2T9x3w8K_fQ","summary":"Turning HR spreadsheets into strategic decisions."}'::jsonb,6),
  ('hr-people-operations','Workplace Culture','Advanced','Foster psychological safety, transparent communication, and recognition programs.','https://rework.withgoogle.com/guides/understanding-team-effectiveness/','Project Aristotle Team Guide','{"title":"Psychological Safety & High-Performing Teams","channel":"Google re:Work","duration":"20m","youtubeId":"aA_1bC4xZ0U","url":"https://www.youtube.com/watch?v=aA_1bC4xZ0U","summary":"Research-backed habits of effective organizations."}'::jsonb,7),

  ('project-manager','Project Planning','Beginner','Define clear scopes, milestones, dependencies, and realistic delivery timelines.','https://www.atlassian.com/work-management/project-management','Atlassian PM Guide','{"title":"Project Management Full Course","channel":"Simplilearn / Google PM","duration":"4h 10m","youtubeId":"uWPIsaYpY7U","url":"https://www.youtube.com/watch?v=uWPIsaYpY7U","summary":"Initiation, chartering, WBS, and milestone scheduling."}'::jsonb,1),
  ('project-manager','Agile & Scrum','Beginner','Facilitate sprint planning, daily standups, reviews, and blameless retrospectives.','https://scrumguides.org/scrum-guide.html','The Official Scrum Guide','{"title":"Scrum Framework Explained","channel":"Agile Academy","duration":"21m","youtubeId":"Z9QbYZh1YXY","url":"https://www.youtube.com/watch?v=Z9QbYZh1YXY","summary":"Roles, artifacts, and sprint ceremonies in practice."}'::jsonb,2),
  ('project-manager','Risk Management','Intermediate','Identify bottlenecks early, maintain risk logs, and build contingency plans.','https://www.atlassian.com/team-playbook/plays/pre-mortem','Atlassian Pre-Mortem Play','{"title":"Project Risk Management Step-by-Step","channel":"ProjectManager","duration":"14m","youtubeId":"uWPIsaYpY7U","url":"https://www.youtube.com/watch?v=uWPIsaYpY7U","summary":"Probability-impact matrices and mitigation workflows."}'::jsonb,3),
  ('project-manager','Stakeholder Communication','Intermediate','Write concise executive status updates and align engineering, design, and leadership.','https://www.atlassian.com/team-playbook','Atlassian Team Playbook','{"title":"Managing Stakeholders Effectively","channel":"Adriana Girdler","duration":"18m","youtubeId":"Z9QbYZh1YXY","url":"https://www.youtube.com/watch?v=Z9QbYZh1YXY","summary":"Running crisp status meetings and handling scope creep."}'::jsonb,4),
  ('project-manager','Budgeting','Intermediate','Track resource allocation, vendor costs, and burn rates against project budgets.','https://www.smartsheet.com/content/project-budgeting','Project Budgeting Basics','{"title":"Project Cost & Budget Management","channel":"ProjectManager","duration":"16m","youtubeId":"uWPIsaYpY7U","url":"https://www.youtube.com/watch?v=uWPIsaYpY7U","summary":"Estimating costs and tracking variance."}'::jsonb,5),
  ('project-manager','Tools (Jira, Notion, Asana)','Beginner','Configure workflows, dashboards, and sprint boards for transparent team tracking.','https://www.atlassian.com/software/jira/guides','Jira Official Guides','{"title":"How to Use Jira — Complete Tutorial","channel":"Kevin Stratvert","duration":"25m","youtubeId":"GWxMTv_a6i4","url":"https://www.youtube.com/watch?v=GWxMTv_a6i4","summary":"Epics, backlogs, sprints, and reporting."}'::jsonb,6),
  ('project-manager','Leadership','Advanced','Unblock teams with empathy, resolve conflicts, and foster accountable ownership.','https://www.mindtools.com/pages/main/newMN_LDR.htm','MindTools Leadership Skills','{"title":"Servant Leadership for Project Managers","channel":"Mountain Goat Software","duration":"22m","youtubeId":"Z9QbYZh1YXY","url":"https://www.youtube.com/watch?v=Z9QbYZh1YXY","summary":"Leading cross-functional teams without formal authority."}'::jsonb,7),

  ('sales-development-rep','Sales Fundamentals','Beginner','Understand ICP targeting, buyer personas, and B2B pipeline conversion stages.','https://academy.hubspot.com/courses/inbound-sales','HubSpot Inbound Sales','{"title":"B2B Sales Fundamentals Training","channel":"Patrick Dang","duration":"1h 05m","youtubeId":"vE2zK_i4P4s","url":"https://www.youtube.com/watch?v=vE2zK_i4P4s","summary":"Modern outbound and consultative selling basics."}'::jsonb,1),
  ('sales-development-rep','Cold Outreach','Beginner','Write personalized cold emails, LinkedIn messages, and concise cold call openers.','https://www.gong.io/blog/','Gong Cold Outreach Research','{"title":"Cold Email & Cold Calling Playbook","channel":"Patrick Dang","duration":"30m","youtubeId":"vE2zK_i4P4s","url":"https://www.youtube.com/watch?v=vE2zK_i4P4s","summary":"Writing messages that earn replies without sounding robotic."}'::jsonb,2),
  ('sales-development-rep','Discovery Calls','Intermediate','Qualify prospects using MEDDIC/BANT frameworks and uncover genuine pain points.','https://blog.hubspot.com/sales/sales-discovery-questions','HubSpot Discovery Questions','{"title":"Discovery Call Mastery","channel":"HubSpot Sales","duration":"23m","youtubeId":"8X9_e2K0p3I","url":"https://www.youtube.com/watch?v=8X9_e2K0p3I","summary":"Structuring 15-minute qualification conversations."}'::jsonb,3),
  ('sales-development-rep','Objection Handling','Intermediate','Address budget, timing, and competitor pushback calmly with value framing.','https://blog.hubspot.com/sales/handling-common-sales-objections','Objection Handling Guide','{"title":"Handling Common Sales Objections","channel":"Jeremy Miner / Sales","duration":"19m","youtubeId":"8X9_e2K0p3I","url":"https://www.youtube.com/watch?v=8X9_e2K0p3I","summary":"Acknowledge, clarify, and pivot back to buyer goals."}'::jsonb,4),
  ('sales-development-rep','CRM Tools','Beginner','Keep HubSpot or Salesforce records spotless with clean notes and follow-up tasks.','https://trailhead.salesforce.com/','Salesforce Trailhead','{"title":"HubSpot CRM Tutorial for Beginners","channel":"HubSpot","duration":"34m","youtubeId":"7k_m1P_3G9U","url":"https://www.youtube.com/watch?v=7k_m1P_3G9U","summary":"Pipeline hygiene, task automation, and reporting."}'::jsonb,5),
  ('sales-development-rep','Negotiation','Advanced','Align on next steps, multi-threading, and mutual action plans before AE handoff.','https://www.pon.harvard.edu/daily/negotiation-skills-daily/','Harvard Program on Negotiation','{"title":"Win-Win B2B Negotiation Basics","channel":"Harvard PON","duration":"25m","youtubeId":"vE2zK_i4P4s","url":"https://www.youtube.com/watch?v=vE2zK_i4P4s","summary":"Collaborative framing and mutual commitment."}'::jsonb,6),
  ('sales-development-rep','Product Knowledge','Intermediate','Translate technical features into measurable ROI outcomes for buyers.','https://academy.hubspot.com/','HubSpot Product Positioning','{"title":"Translating Features into Customer Value","channel":"HubSpot Sales","duration":"18m","youtubeId":"8X9_e2K0p3I","url":"https://www.youtube.com/watch?v=8X9_e2K0p3I","summary":"Speak the buyer’s language instead of listing specs."}'::jsonb,7)
on conflict (career_id, skill_name) do update
  set level = excluded.level,
      description = excluded.description,
      resource_url = excluded.resource_url,
      resource_title = excluded.resource_title,
      video_lecture = excluded.video_lecture,
      position = excluded.position;
