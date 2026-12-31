alter table public.eb_access drop constraint eb_access_profile_check,
 add constraint eb_access_profile_check check (profile in ('admin','editor','observer'));
grant update (donnees,version,updated_at) on public.parametres to service_role;
