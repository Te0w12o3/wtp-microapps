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

### Completado en Producción (`https://wtp-microapps.vercel.app`)
- [x] Micro-App de Turnos completa: muro estilo Facebook editable (logo, portada, colores, vista desktop/móvil), servicios, múltiples franjas horarias por día, días bloqueados, tiempo entre turnos configurable y encadenado sin superposiciones entre servicios de distinta duración.
- [x] Seña opcional por transferencia (porcentaje o monto fijo, Alias/CBU/Titular, estado `Pendiente de seña` y aprobación en Agenda).
- [x] Reprogramación libre de turnos desde Agenda con aviso automático por email y actualización en Google Calendar.
- [x] Backend en Vercel (`/api/*`) con Mercado Pago Checkout Pro + Webhook, Google Calendar OAuth 24/7 multi-tenant por negocio y emails automáticos vía Brevo.
- [x] Reglas de Firestore endurecidas para pagos reales (solo Admin SDK activa planes o registra pagos).
- [x] Web pública (`LandingPage.tsx`, `AuthPage.tsx`, `CheckoutPage.tsx`, `plans.ts`) rediseñada en lenguaje 100% comercial para negocios de turnos (cero jerga técnica) y destacando pagos con tarjeta de débito, crédito y Mercado Pago.

### Próximos pasos (antes de escalar al público masivo)
- [ ] **Verificación oficial OAuth de Google Calendar (cuando haya dominio propio):**
  - Comprar y conectar dominio propio (ej. `wtp.app`) en Vercel, Firebase Authorized Domains y Google Search Console.
  - Crear páginas públicas `/privacidad` (Política de Privacidad) y `/terminos` (Términos y Condiciones) diseñadas con Stitch.
  - Declarar los alcances (`calendar.events`, `calendar.readonly`) en Google Auth Platform → Acceso a datos y enviar video corto (~1 min) a revisión gratuita de Google para eliminar el cartel *"Google no verificó esta app"* y el límite de 100 negocios.
- [ ] **Notificaciones automáticas por WhatsApp (futuro):** conectar WhatsApp Business API en Brevo (la API Key ya quedó con permiso *WhatsApp transaccional: Todos*) para enviar confirmaciones y recordatorios por WhatsApp además de o en reemplazo del email.
- [ ] **Precios definitivos y suscripciones automáticas:** definir precios finales en `src/config/plans.ts` y `api/mp/create-preference.ts`; evaluar cobro recurrente mensual (Mercado Pago Preapproval) o vencimiento de membresías (`planExpiresAt`).
- [ ] **Conectar repo GitHub directamente en Vercel Settings → Git** (`Te0w12o3/wtp-microapps`) para que cada `git push` despliegue solo sin lanzar redeploy manual.

### Fase 3 — Crecimiento y Nuevas Micro-Apps
- [ ] Desarrollar las siguientes micro-apps del catálogo (*Presupuestos Express*, *Gestión de Señas y Clientes*).
- [ ] Sistema de referidos y pauta (Reels / Meta Ads) para rubros de estética, masajes, peluquería y consultorios.

---

## 6. Prompt Sugerido para Retomar en la Otra PC
> *"Leé `docs/stitch.json` y `docs/HANDOFF.md`. Acabo de clonar el repo y levantar el proyecto. Empecemos por la Fase 1 del handoff: diseñar en Stitch (usando el mismo proyecto y designSystem) e implementar la Micro-App de Turnos + Google Calendar."*
