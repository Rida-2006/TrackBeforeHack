-- Run on a new standalone Supabase project.
begin;

create table public.response_organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null
);

create table public.response_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  organization_id uuid not null references public.response_organizations(id),
  role text not null check (role in ('client', 'administrator', 'supervisor'))
);

create table public.response_incidents (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.response_organizations(id),
  source_id text not null check (char_length(source_id) between 1 and 120),
  title text not null check (char_length(btrim(title)) between 1 and 500),
  severity text not null check (severity in ('Medium', 'High', 'Critical')),
  deadline_at timestamptz not null,
  guidance text not null check (char_length(btrim(guidance)) between 1 and 2000),
  created_at timestamptz not null default now(),
  unique (organization_id, source_id),
  unique (organization_id, id)
);

create table public.response_fixes (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  incident_id uuid not null,
  proposal text not null check (char_length(btrim(proposal)) between 1 and 2000),
  status text not null default 'proposed' check (status in ('proposed', 'approved', 'rejected')),
  proposed_by uuid not null references auth.users(id),
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  outcome text check (char_length(btrim(outcome)) between 1 and 2000),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (organization_id, incident_id) references public.response_incidents(organization_id, id)
);

alter table public.response_organizations enable row level security;
alter table public.response_members enable row level security;
alter table public.response_incidents enable row level security;
alter table public.response_fixes enable row level security;

revoke all on public.response_organizations, public.response_members, public.response_incidents, public.response_fixes from public, anon, authenticated;
grant select on public.response_members, public.response_incidents, public.response_fixes to authenticated;

create policy "Read own membership" on public.response_members for select to authenticated
  using (user_id = (select auth.uid()));
create policy "Read own organization incidents" on public.response_incidents for select to authenticated
  using (organization_id in (select organization_id from public.response_members where user_id = (select auth.uid())));
create policy "Read own organization fixes" on public.response_fixes for select to authenticated
  using (organization_id in (select organization_id from public.response_members where user_id = (select auth.uid())));

create function public.publish_response_incident(
  p_source_id text, p_title text, p_severity text, p_deadline_at timestamptz, p_guidance text
) returns void language plpgsql security definer set search_path = '' as $$
declare organization uuid;
begin
  select organization_id into organization from public.response_members
    where user_id = auth.uid() and role = 'administrator';
  if not found then raise exception 'Administrator access required' using errcode = '42501'; end if;
  insert into public.response_incidents (organization_id, source_id, title, severity, deadline_at, guidance)
    values (organization, p_source_id, p_title, p_severity, p_deadline_at, p_guidance)
    on conflict (organization_id, source_id) do nothing;
end;
$$;

create function public.propose_response_fix(p_incident_id uuid, p_proposal text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  insert into public.response_fixes (organization_id, incident_id, proposal, proposed_by)
    select i.organization_id, i.id, p_proposal, m.user_id
    from public.response_members m
    join public.response_incidents i on i.organization_id = m.organization_id
    where m.user_id = auth.uid() and m.role = 'administrator' and i.id = p_incident_id;
  if not found then raise exception 'Incident unavailable for proposal' using errcode = '42501'; end if;
end;
$$;

create function public.review_response_fix(p_fix_id uuid, p_approve boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_approve is null then raise exception 'Review decision required' using errcode = '22023'; end if;
  update public.response_fixes f set
    status = case when p_approve then 'approved' else 'rejected' end,
    reviewed_by = m.user_id, reviewed_at = now()
    from public.response_members m
    where f.id = p_fix_id and f.status = 'proposed' and f.proposed_by <> m.user_id
      and f.organization_id = m.organization_id and m.user_id = auth.uid() and m.role = 'supervisor';
  if not found then raise exception 'Fix unavailable for review' using errcode = '42501'; end if;
end;
$$;

create function public.complete_response_fix(p_fix_id uuid, p_outcome text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_outcome is null or char_length(btrim(p_outcome)) not between 1 and 2000 then
    raise exception 'Provide a remediation outcome' using errcode = '22023';
  end if;
  update public.response_fixes f set outcome = btrim(p_outcome), completed_at = now()
    from public.response_members m
    where f.id = p_fix_id and f.status = 'approved' and f.completed_at is null
      and f.organization_id = m.organization_id and m.user_id = auth.uid() and m.role = 'administrator';
  if not found then raise exception 'Fix unavailable for completion' using errcode = '42501'; end if;
end;
$$;

revoke execute on function public.publish_response_incident(text, text, text, timestamptz, text),
  public.propose_response_fix(uuid, text), public.review_response_fix(uuid, boolean),
  public.complete_response_fix(uuid, text) from public, anon, authenticated;
grant execute on function public.publish_response_incident(text, text, text, timestamptz, text),
  public.propose_response_fix(uuid, text), public.review_response_fix(uuid, boolean),
  public.complete_response_fix(uuid, text) to authenticated;

commit;
