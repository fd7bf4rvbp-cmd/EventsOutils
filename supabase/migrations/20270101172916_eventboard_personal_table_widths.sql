alter table public.eb_sort drop constraint eb_sort_tab_check,
 add constraint eb_sort_tab_check check (tab in (0,4,5,6,7,8));
