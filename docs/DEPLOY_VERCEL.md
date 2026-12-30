# Despliegue en Vercel + Mercado Pago + Google Calendar API (WTP)

Esta guía conecta el frontend y las Vercel Serverless Functions (`/api`) para habilitar pagos reales con Mercado Pago y sincronización automática 24/7 con Google Calendar.

---

## 1. Desplegar el proyecto en Vercel (Gratis)
1. Entrá a https://vercel.com/new con tu cuenta de GitHub e importá el repo `Te0w12o3/wtp-microapps`.
2. En **Environment Variables**, cargá las 6 variables de tu `.env.local` (`VITE_FIREBASE_*`) más las variables de servidor abajo.
3. Hacé clic en **Deploy**.
4. Copiá el dominio asignado (ej. `https://wtp-microapps.vercel.app`) y agregalo en:
   - **Firebase Console** → Authentication → Settings → **Authorized domains** (solo el dominio, sin `https://`).
   - Variable `APP_URL` en Vercel (`https://wtp-microapps.vercel.app`).

---

## 2. Cuenta de Servicio Firebase (Admin SDK)
1. En **Firebase Console** (`wtp-microapps`) → Configuración del proyecto → **Cuentas de servicio**.
2. Hacé clic en **Generar nueva clave privada** (descarga un JSON).
3. Pegá el contenido completo en una sola línea dentro de la variable `FIREBASE_SERVICE_ACCOUNT_JSON` en Vercel.

---

## 3. Mercado Pago Real (Checkout Pro + Webhooks)
1. Entrá a https://www.mercadopago.com.ar/developers/panel/app y creá una aplicación (**Pagos online → Checkout Pro**).
2. Copiá el **Access Token de Producción** (o de Prueba para testear con usuarios de prueba de MP) y guardalo en Vercel como `MP_ACCESS_TOKEN`.
3. El endpoint `/api/mp/create-preference` envía `notification_url = ${APP_URL}/api/mp/webhook` automáticamente en cada cobro.
4. *(Opcional)* Cuando ya cobres solo por Mercado Pago real, actualizá `firestore.rules` para quitar permisos de edición de `plan`/`subscriptionStatus` desde el cliente.

---

## 4. Google Calendar API (24/7)
1. Entrá a https://console.cloud.google.com/ con `wentinckteo@gmail.com` y seleccioná el proyecto **WTP Apps** (`wtp-microapps`).
2. **APIs y servicios → Biblioteca**: buscá **Google Calendar API** y hacé clic en **Habilitar**.
3. **Google Auth Platform / Pantalla de consentimiento OAuth**:
   - Tipo: **Externo** (nombre `WTP`, email de soporte `wentinckteo@gmail.com`).
   - Alcances (Scopes): agregá `https://www.googleapis.com/auth/calendar.events` y `https://www.googleapis.com/auth/calendar.readonly`.
   - **Usuarios de prueba**: agregá tu mail y el de tu cuñada (así funciona gratis sin esperar verificación de Google).
4. **Credenciales → Crear credenciales → ID de cliente de OAuth** (tipo **Aplicación web**):
   - Orígenes autorizados: `https://tu-proyecto.vercel.app` (y `http://localhost:5173` si usás `vercel dev`).
   - URI de redirección autorizada: `https://tu-proyecto.vercel.app/api/calendar/callback`.
5. Cargá `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` y un texto aleatorio en `OAUTH_STATE_SECRET` dentro de Vercel y redeployá.

---

## 5. Emails Automáticos de Confirmación (Brevo — 300 mails/día gratis)
1. Creá una cuenta gratuita en https://www.brevo.com/ y verificá tu email remitente (**Senders, Domains & Dedicated IPs → Senders**, ej. `wentinckteo@gmail.com`, sin necesidad de dominio propio al inicio).
2. Entrá a **SMTP & API → API Keys** y generá una nueva clave (`xkeysib-...`).
3. Cargá estas variables en Vercel:
   - `BREVO_API_KEY` = tu clave generada
   - `BREVO_SENDER_EMAIL` = el email verificado en Brevo
   - `BREVO_SENDER_NAME` = `WTP Turnos`
4. Al reservar (o al aprobar una seña o reprogramar), `/api/bookings/send-confirmation` enviará automáticamente el mail al cliente y el aviso al dueño.

---

## 6. WhatsApp Automático Transaccional (Opcional — Brevo WhatsApp Business API)
Si querés que además del mail salga un WhatsApp automático al cliente sin tocar ningún botón:
1. En Brevo → **Campañas / Transaccional → WhatsApp**, conectá un número de **WhatsApp Business API** (puede ser un número oficial de **WTP Turnos** para todos los negocios, así los dueños no pierden su WhatsApp Business del celular).
2. Creá y aprobá en Brevo una plantilla tipo **Utilidad** con los parámetros `CLIENT_NAME`, `BUSINESS_NAME`, `SERVICE_NAME`, `DATE`, `TIME`, `STATUS` y copiá su **Template ID** numérico.
3. Cargá en Vercel:
   - `BREVO_WHATSAPP_SENDER` = número conectado con código país (ej. `5491155554444`)
   - `BREVO_WHATSAPP_TEMPLATE_ID` = ID numérico de la plantilla aprobada
4. Al redesplegar, cada reserva, seña aprobada o reprogramación mandará mail + WhatsApp automáticamente.
