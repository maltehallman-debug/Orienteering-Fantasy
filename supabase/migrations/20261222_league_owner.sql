-- Who made a league can rename it, take members out of it and delete it. Nobody else can.
-- Only the name can be changed: never the code or the owner. Deleting a league takes its memberships with it (foreign key).
revoke update on public.leagues from anon, authenticated;
grant update (name) on public.leagues to authenticated;

drop policy if exists "leagues rename own" on public.leagues;
create policy "leagues rename own" on public.leagues for update to authenticated
  using (owner = (select auth.uid())) with check (owner = (select auth.uid()));

drop policy if exists "leagues delete own" on public.leagues;
create policy "leagues delete own" on public.leagues for delete to authenticated
  using (owner = (select auth.uid()));

drop policy if exists "members removed by owner" on public.league_members;
create policy "members removed by owner" on public.league_members for delete to authenticated
  using (exists (select 1 from public.leagues l where l.code = league_members.code and l.owner = (select auth.uid())));
