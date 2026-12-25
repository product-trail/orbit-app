-- Orbit — make user deletion work (Supabase dashboard AND the /admin page).
-- Run this in the Supabase SQL editor (Project > SQL Editor > New query).
--
-- Problem: workspaces.created_by, initiatives.owner_id, work_items.owner_id /
-- created_by, ideas.created_by, comments.user_id, standups.user_id and
-- activity_logs.user_id all reference profiles(id) with no ON DELETE rule, so
-- deleting an auth user failed with "Database error deleting user" whenever
-- that user had created or owned anything.
--
-- Fix: a BEFORE DELETE trigger on profiles (fires when auth.users cascades to
-- profiles) that hands the user's work over to the workspace owner first.
--
--   Per workspace the user belongs to / created:
--     1. successor = another owner of that workspace (earliest joined);
--     2. otherwise the earliest-joined remaining member, promoted to owner;
--     3. otherwise nobody is left, so the (empty) workspace is deleted.
--   The successor takes over workspaces.created_by, initiatives.owner_id,
--   work_items.owner_id / created_by and ideas.created_by.
--   The user's own comments, standups and activity-log rows are deleted.

create or replace function handle_user_deletion()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  ws record;
  successor uuid;
begin
  for ws in
    select w.id from workspaces w where w.created_by = old.id
    union
    select m.workspace_id from workspace_members m where m.user_id = old.id
  loop
    -- 1. Another existing owner.
    select m.user_id into successor
    from workspace_members m
    where m.workspace_id = ws.id and m.user_id <> old.id and m.role = 'owner'
    order by m.created_at
    limit 1;

    -- 2. Otherwise promote the earliest-joined remaining member.
    if successor is null then
      select m.user_id into successor
      from workspace_members m
      where m.workspace_id = ws.id and m.user_id <> old.id
      order by m.created_at
      limit 1;

      if successor is not null then
        update workspace_members
        set role = 'owner'
        where workspace_id = ws.id and user_id = successor;
      end if;
    end if;

    -- 3. Nobody left: remove the empty workspace (cascades to its contents).
    if successor is null then
      delete from workspaces where id = ws.id;
      continue;
    end if;

    update workspaces   set created_by = successor where id = ws.id and created_by = old.id;
    update initiatives  set owner_id   = successor where workspace_id = ws.id and owner_id   = old.id;
    update work_items   set owner_id   = successor where workspace_id = ws.id and owner_id   = old.id;
    update work_items   set created_by = successor where workspace_id = ws.id and created_by = old.id;
    update ideas        set created_by = successor where workspace_id = ws.id and created_by = old.id;
  end loop;

  delete from comments      where user_id = old.id;
  delete from standups      where user_id = old.id;
  delete from activity_logs where user_id = old.id;

  return old;
end;
$$;

create trigger on_profile_deleted
  before delete on profiles
  for each row execute function handle_user_deletion();
