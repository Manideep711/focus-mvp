-- Routines: an action can repeat on chosen weekdays (0 = Sunday … 6 = Saturday).
-- save_workspace copies columns dynamically, so no function change is needed.
alter table public.tasks
  add column repeat_days smallint[] not null default '{}'
  check (repeat_days <@ array[0,1,2,3,4,5,6]::smallint[] and cardinality(repeat_days) <= 7);
