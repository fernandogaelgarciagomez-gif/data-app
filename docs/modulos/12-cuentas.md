# Módulo 12 · Cuentas y perfiles

- Registro con correo o Google (Supabase Auth).
- Una cuenta puede tener varios perfiles (ej. familia), cada uno con su progreso, ajustes y biblioteca.
- Selector de perfil al abrir (tipo Netflix), con avatar y PIN opcional.
- Funciona sin conexión: datos en IndexedDB y sincronización al volver internet (último cambio gana; los intentos solo se agregan, nunca se pisan).
- Modo invitado: usar la app sin cuenta; al crear cuenta se sube lo guardado.

## Tablas en Supabase
| Tabla | Campos |
|---|---|
| perfiles | id, cuenta_id, nombre, avatar, nivel, ajustes (json), creado |
| progreso | perfil_id, leccion_id, completada, mejor_precision, estrellas, intentos |
| intentos | id, perfil_id, partitura_id, fecha, bpm, modo, precision, conteos (json), errores_compas (json) |
| biblioteca | id, perfil_id, titulo, origen, musicxml, creado (los PDF/MP3 originales no se suben) |
| logros | perfil_id, logro_id, fecha |
| sesiones | perfil_id, fecha, minutos |
Seguridad: Row Level Security, cada cuenta solo ve sus perfiles.
