# WTP — Handoff y Backlog del Proyecto

Documento de continuidad para retomar el desarrollo en otra computadora y otra sesión de Antigravity.

---

## 1. Contexto y Objetivo del Proyecto
- **Marca / Plataforma madre:** `WTP` (en mayúsculas, dominio objetivo `wtp.app`).
- **Modelo de negocio:** Fábrica de micro-apps SaaS bajo membresía para profesionales independientes y pequeños comercios.
- **Primer caso real (Cliente Cero):** Micro-app de **Agenda de Turnos + Google Calendar** para masajista (cuñada del dueño), pensada multi-tenant desde el día 1 (`/r/:slug`).

---

## 2. Stack, Reglas de Trabajo y Setup en Nueva PC
- **Stack:** Vite 6 + React 19 + TypeScript + Tailwind CSS v4 (`@tailwindcss/vite`) + React Router v7 + Lucide React + Firebase Web SDK v11.
- **Reglas obligatorias del usuario:**
  - **Diseños con Stitch:** Todas las páginas/vistas nuevas deben diseñarse primero usando **Stitch (`StitchMCP`)** reutilizando el proyecto y `designSystem` existentes (`docs/stitch.json`).
  - **Seguridad Firestore:** Cualquier modificación a `firestore.rules` debe delegarse al subagente `firestore-rules-author`.
- **Notas de terminal:**
  - En **Windows PowerShell** usar `npm.cmd` y `npx.cmd` (la política de ejecución bloquea `npm.ps1`/`npx.ps1`).
  - En **WSL / Linux** usar `npm` y `npx` normales.
- **Setup inicial en otra computadora:**
  ```bash
  git clone git@github.com:Te0w12o3/wtp-microapps.git
  cd wtp-microapps
  cp .env.example .env.local
  npm install
  npm run dev
  ```
  > **Importante:** `.env.local` está ignorado en `.gitignore`. Copiar manualmente los 6 valores `VITE_FIREBASE_*` desde la PC original (o desde Firebase Console → Project Settings → Web App `WTP Web` en `wtp-microapps`).

---

## 3. Recursos e IDs Activos

### GitHub
- **Repositorio SSH:** `git@github.com:Te0w12o3/wtp-microapps.git`
- **Rama principal:** `main`

### Firebase (`wentinckteo@gmail.com`)
- **Proyecto activo:** `wtp-microapps` (Project Number: `299833920241`, Display Name: `WTP Apps`)
- **Web App ID:** `1:299833920241:web:81346e7592735f453b3750`
- **Firestore:** instancia `(default)`, edición `STANDARD` (`FIRESTORE_NATIVE`), región `southamerica-east1`
- **Auth habilitado:** Email/Contraseña + Google Sign-In (`oAuthBrandDisplayName: "WTP"`)
- **Proyecto obsoleto:** `nexoapps-studio` ya no se usa; puede eliminarse desde Firebase Console.

### Stitch (`StitchMCP`)
- **Project ID:** `198948660140229580` (`WTP - Plataforma de Micro-Apps`)
- **Design System:** `assets/8f98188ff71b40e4a5865f2199e91f6b` (`WTP Precision SaaS`)
- **Pantallas existentes (detalles en `docs/stitch.json`):**
  - Landing Page: `5bb51671fcd14636a7a4547196de7a55`
  - Auth: `44180f3f95bf4db7803ae4cc5856345d`
  - Checkout: `b151b27188144e95b5318f4be2b800df`
  - Dashboard: `6762e73365884ec38878460735329287`

---

## 4. Qué Ya Está Implementado y Probado

### Código fuente
- **Configuración:** `src/config/brand.ts` (`WTP`, `wtp.app`), `src/config/plans.ts` (planes de prueba `free`, `pro`, `studio` con toggle mensual/anual -20%).
- **Firebase y Auth:** `src/lib/firebase.ts`, `src/contexts/AuthContext.tsx` (manejo de sesión, creación automática de `users/{uid}`, errores traducidos en `mapAuthError`), `src/components/ProtectedRoute.tsx`.
- **Servicios Firestore:** `src/services/payments.ts` (`processSandboxCheckout`, `getUserPayments`), `src/services/microapps.ts` (`createMicroApp`, `getUserMicroApps`, `sanitizeSlug`).
- **Vistas:** `src/pages/LandingPage.tsx` (`/`), `src/pages/AuthPage.tsx` (`/auth`), `src/pages/CheckoutPage.tsx` (`/checkout`), `src/pages/DashboardPage.tsx` (`/dashboard`), `src/components/BrandLogo.tsx`, `src/App.tsx`.
- **Infraestructura:** `firebase.json`, `.firebaserc`, `firestore.rules` (reglas por propietario para `users`, `payments` y `microapps`, desplegadas en `wtp-microapps`).

### Pruebas realizadas
- Registro con email/contraseña + activación de membresía de prueba (`$9.900 ARS`) + escritura en Firestore + redirección a `/dashboard` verificadas por el usuario.
- **Pendiente menor:** re-probar el botón **Continuar con Google** después del último fix de `authorizedRedirectUris` en `firebase.json` (si arroja `auth/unauthorized-domain`, verificar que `localhost` esté en Firebase Console → Authentication → Settings → Authorized domains).

---

## 5. Tareas Pendientes (Backlog Priorizado)

### Fase 1 — Micro-App de Turnos + Google Calendar (Próximo paso)
- [ ] **Diseño en Stitch:** Generar en el proyecto `198948660140229580` (usando `assets/8f98188ff71b40e4a5865f2199e91f6b`) las 3 vistas nuevas:
  1. Panel de configuración de la micro-app (`/app/:appId`): servicios, horarios semanales, bloqueos, WhatsApp y conexión Google Calendar.
  2. Agenda de turnos del profesional (`/app/:appId/turnos`): listado, filtros, cancelación y botón directo a WhatsApp.
  3. Página pública de reservas mobile-first (`/r/:slug`): flujo sin login para clientes (servicio → fecha → horario → datos → confirmación).
- [ ] **Servicios y horarios en Firestore:** CRUD de servicios (nombre, duración, precio, tiempo de colchón/descanso), grilla horaria por día y bloqueo de fechas puntuales.
- [ ] **Motor de reserva pública (`/r/:slug`):** Cálculo de slots disponibles evitando superposiciones, creación de reserva y botón de confirmación gratuita por `wa.me/`.
- [ ] **Reglas de seguridad (`firestore-rules-author`):** Permitir lectura pública controlada por `slug` de configuración/servicios/disponibilidad y creación validada de turnos sin exponer datos privados de otros clientes.
- [ ] **Google Cloud Console & Google Calendar API:**
  - En `https://console.cloud.google.com/` (proyecto `wtp-microapps`), habilitar **Google Calendar API**.
  - Configurar pantalla de consentimiento OAuth (tipo **Externo**, alcance `https://www.googleapis.com/auth/calendar.events`, agregar emails de prueba) y credenciales OAuth Web (`http://localhost:5173` y `https://wtp-microapps.web.app`).
  - Integrar lectura de bloques ocupados (`freeBusy`) y creación automática de eventos en el Google Calendar de la profesional.
- [ ] **Navegación y Deploy:** Conectar tarjeta de `DashboardPage.tsx` hacia `/app/:appId` y desplegar en Firebase Hosting (`https://wtp-microapps.web.app`) para prueba real con la cuñada.

### Fase 2 — Monetización y Producción
- [ ] Definir y actualizar precios reales en `src/config/plans.ts`.
- [ ] Reemplazar Checkout Sandbox en `src/services/payments.ts` por integración real con **Mercado Pago** (Cloud Functions + webhooks oficiales) y restringir actualización de `plan`/`subscriptionStatus` en `firestore.rules` solo a Admin SDK.
- [ ] Vincular dominio propio (`wtp.app`) en Firebase Hosting y Authorized Domains.
- [ ] Incorporar cobro de señas en reservas y ficha simple de clientes (historial + notas).

### Fase 3 — Crecimiento y Nuevas Micro-Apps
- [ ] Desarrollar las siguientes micro-apps del catálogo (*Presupuestos Express*, *Gestión de Señas y Clientes*).
- [ ] Agregar badge viral *"Turnos con WTP"* en el plan Inicial gratuito, sistema de referidos y pauta (Reels / Meta Ads) para el rubro estética/bienestar.

---

## 6. Prompt Sugerido para Retomar en la Otra PC
> *"Leé `docs/stitch.json` y `docs/HANDOFF.md`. Acabo de clonar el repo y levantar el proyecto. Empecemos por la Fase 1 del handoff: diseñar en Stitch (usando el mismo proyecto y designSystem) e implementar la Micro-App de Turnos + Google Calendar."*
