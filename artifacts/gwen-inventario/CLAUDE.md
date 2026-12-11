# Gwen Inventario

App móvil de gestión de inventarios (proyecto de tesis). Expo + React Native + TypeScript, con Clean Architecture.

## Stack
React Native 0.81.5, Expo ~54, Expo Router ~6, TypeScript ~5.9, Supabase (@supabase/supabase-js), Zod, TanStack React Query.

## Mapa de carpetas
- app/: rutas delgadas (Expo Router).
- src/domain/: modelos de negocio y contratos de repositorios.
- src/data/: base de datos local, repositorios y cliente Supabase.
- src/presentation/: pantallas, widgets y contextos (Auth, Product).
- src/services/: inventario, voz, alertas y productos.

## Comandos (pnpm; monorepo, el lockfile está en la raíz del repositorio)
- Verificar tipos: pnpm typecheck (probado: termina sin errores).
- No ejecutar dev, build ni serve sin pedir permiso: dev usa variables de Replit y no se sabe qué hacen build y serve.

## Reglas de trabajo
- Trabajar solo dentro de artifacts/gwen-inventario.
- No hacer commit ni push sin permiso.
- No leer ni mostrar archivos .env, claves ni credenciales.
- Hacer cambios pequeños y ejecutar pnpm typecheck al terminar.
- No mezclar capas: presentación, dominio y datos van separados.
- Convenciones de nombres: pendiente de verificar.

## Memoria
- Al empezar, lee MEMORIA.md y confía en él antes de releer archivos del proyecto.
- Al terminar cualquier cambio de código, usa el skill actualizar-memoria.
- No releas archivos que MEMORIA.md ya resume, salvo que vayas a modificarlos.
