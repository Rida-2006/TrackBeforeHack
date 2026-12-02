# Standalone Supabase response workspace

1. Create a new standalone Supabase project and run `setup.sql` once in its SQL Editor.
2. In **Authentication → Users**, create and confirm one test user for each role. Keep public signup disabled for this workspace if you want accounts to be invitation-only.
3. Replace the example UUIDs below with the three user IDs from Authentication and run this query in the SQL Editor. Each user belongs to one organization. The SQL Editor is used by the project owner to assign roles.

```sql
with org as (
  insert into public.response_organizations (name)
  values ('TrackBeforeHack Demo') returning id
)
insert into public.response_members (user_id, organization_id, role)
select members.user_id, org.id, members.role
from org cross join (values
  ('00000000-0000-0000-0000-000000000001'::uuid, 'client'),
  ('00000000-0000-0000-0000-000000000002'::uuid, 'administrator'),
  ('00000000-0000-0000-0000-000000000003'::uuid, 'supervisor')
) as members(user_id, role);
```

4. Set the project URL and publishable key in `.env.local` at the app root. Both values are intended for browser use. Keep service-role and secret keys out of the frontend.

```dotenv
VITE_RESPONSE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_RESPONSE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_YOUR_KEY
```

5. Restart the dev server. Open **Dashboard → Data Sources → Shared incident response**, or go to `/response`.

As an administrator, record an incident in Data Sources and share it from the same browser, then propose a fix. Sign in as the supervisor to approve it, then sign back in as the administrator to record the fix outcome and recovery verification. Sign in as a client to verify read-only access to your organization's shared incidents.

Shared incidents are snapshots of browser-stored prototype findings. Remediation is performed by a person after approval and recorded in the workspace. Incident alert delivery needs a separate email sender integration.
