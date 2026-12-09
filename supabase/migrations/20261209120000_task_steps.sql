-- Pasos de una tarea: lista de comprobación [{ id, text, done }] dentro de cada tarea.
-- Columna nueva con valor por defecto: no cambia ni borra nada de lo que ya existe.
alter table public.tasks add column if not exists steps jsonb not null default '[]'::jsonb;
alter table public.tasks add constraint tasks_steps_is_array check (jsonb_typeof(steps) = 'array');
