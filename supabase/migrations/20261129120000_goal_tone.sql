-- Goal colour chosen by the user (1–6). Null means a colour is derived from the goal's id.
-- save_workspace copies columns dynamically, so no function change is needed.
alter table public.goals
  add column if not exists tone smallint check (tone between 1 and 6);
