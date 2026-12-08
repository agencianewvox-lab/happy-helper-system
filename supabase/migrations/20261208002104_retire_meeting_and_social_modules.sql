-- Pause only the two retired schedulers. Preserve content, jobs, devices and accounts.
select cron.alter_job(jobid, active := false)
from cron.job
where jobname in ('panel-meeting-transcription', 'panel-social-publisher');

alter policy social_posts_read on public.social_posts using ((select app_private.is_master()));
alter policy social_history_read on public.social_history using ((select app_private.is_master()));
alter policy social_comments_read on public.social_comments using ((select app_private.is_master()));
alter policy social_member_read on public.social_members using ((select app_private.is_master()));
alter policy social_publication_read on public.social_publications using ((select app_private.is_master()));
alter policy social_instagram_read on public.social_instagram_accounts using ((select app_private.is_master()));
alter policy social_asset_read on storage.objects
  using (bucket_id = 'social-assets' and (select app_private.is_master()));
alter policy social_asset_upload on storage.objects with check (false);

create or replace function public.set_team_role(p_profile_id uuid,p_role text,p_expected_role text) returns void
language plpgsql security definer set search_path='' as $$
declare target public.profiles; sid uuid;
begin
 if not app_private.is_owner() then raise exception 'owner_required' using errcode='42501';end if;
 sid:=nullif(auth.jwt()->>'session_id','')::uuid;
 if sid is null or not exists(select 1 from auth.sessions where id=sid and user_id=auth.uid()) then raise exception 'session_expired' using errcode='42501';end if;
 if p_role is null or p_role not in('admin','gestor') then raise exception 'invalid_role';end if;
 select * into target from public.profiles where id=p_profile_id for update;
 if not found or target.is_master then raise exception 'protected_profile' using errcode='42501';end if;
 if target.role is distinct from p_expected_role then raise exception 'profile_changed' using errcode='40001';end if;
 update public.profiles set role=p_role where id=target.id;
end; $$;
revoke all on function public.set_team_role(uuid,text,text) from public,anon,authenticated;
grant execute on function public.set_team_role(uuid,text,text) to authenticated;
