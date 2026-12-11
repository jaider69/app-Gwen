---
name: actualizar-memoria
description: Úsalo al terminar cualquier cambio de código en este proyecto, para registrar en MEMORIA.md qué se modificó y así no tener que releer los archivos en la próxima sesión.
---

# Actualizar memoria

Haz esto al terminar una tarea que modificó archivos:

1. Ejecuta `git diff --stat` para ver qué archivos cambiaron. No releas los archivos completos.
2. Abre MEMORIA.md y añade una línea al inicio de "Cambios recientes" con: fecha, archivos tocados y por qué (máximo 2 líneas).
3. Si el cambio hace falsa otra nota, corrígela o bórrala.
4. Si el archivo supera 60 líneas, resume o elimina las entradas más viejas.
5. Si el cambio no se ha comprobado con pnpm typecheck, escríbelo como "sin verificar".

Reglas:
- No pegues código ni claves, tokens o contenido de archivos .env.
- No inventes: anota solo lo que hiciste o verificaste.
- No hagas commit ni push.
