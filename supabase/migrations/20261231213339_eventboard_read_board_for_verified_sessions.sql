-- Lecture par la fonction serveur après vérification de la session et des droits.
-- Les politiques RLS et les privilèges des utilisateurs restent inchangés.
grant select (id, donnees, version, updated_at) on table public.parametres to service_role;
