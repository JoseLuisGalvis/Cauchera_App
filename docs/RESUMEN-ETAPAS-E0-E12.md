# Proyecto de Referencia — Bitácora Completa de las 13 Etapas (E0 a E12)

**Proyecto:** Mi Caucho — eCommerce de cauchos para autos (CABA, Argentina)  
**Método aplicado:** Construcción incremental por etapas con compuertas de validación (**Gate E0 → Gate E12**), prioridad `Seguridad > Reglas de negocio > Requisitos > Estética`, desarrollo **100 % local en Windows + MySQL 8.3** sin sobreingeniería ni Docker obligatorio.

> Este documento está diseñado junto con el Prompt Maestro original, [README.md](../README.md) y el código fuente en GitHub como **plantilla y guía de referencia** para construir futuros proyectos de software profesionales paso a paso.

---

## Resumen Ejecutivo por Etapa

### E0 — Requisitos (SRS / PPIV)

- **Qué se hizo:** Se especificó formalmente el alcance del sistema antes de escribir código: objetivos, glosario, actores (Visitante, Comprador, Administrador, Mercado Pago, Tareas programadas), **25 Requisitos Funcionales** priorizados con MoSCoW, **10 Requisitos No Funcionales** medibles, **13 Reglas de Negocio (RN-01 a RN-13)**, **15 Casos de Uso (CU-01 a CU-15)**, **29 Criterios de Aceptación** (Dado/Cuando/Entonces) y la **matriz de trazabilidad al 100 %**.
- **Entregable clave:** [docs/SRS.md](SRS.md).
- **Gate E0:** Todos los requisitos funcionales quedaron trazados a casos de uso, criterios de aceptación y pruebas.

---

### E1 — Diseño y Arquitectura

- **Qué se hizo:** Se definió la arquitectura técnica completa: diagramas **C4 (niveles 1 a 3)**, diagrama de secuencia de checkout y webhook de Mercado Pago, máquina de estados del pedido (6 estados), **modelo de datos relacional (16 tablas)**, especificación **OpenAPI 3.0** de los 34 endpoints REST (cada uno trazado a su `x-use-case`), análisis de amenazas **STRIDE**, registro de **15 decisiones arquitectónicas (ADR-01 a ADR-15)** y bocetos responsivos (móvil `360 px` y escritorio `1280 px`).
- **Acuerdo operativo:** Se adoptó la **Opción A** (desarrollo, pruebas y operación 100 % locales en Windows, dejando plantillas de servidor Ubuntu listas como referencia sin requerir VPS).
- **Entregables clave:** [docs/architecture.md](architecture.md), [docs/ADRs.md](ADRs.md), [docs/openapi.yaml](openapi.yaml), [docs/wireframes.md](wireframes.md).
- **Gate E1:** 100 % de los endpoints trazados a casos de uso y validados antes de programar.

---

### E2 — Plan de Trabajo

- **Qué se hizo:** Se descompuso la construcción en **38 tareas ordenadas (`T-3.1` a `T-12.3`)** agrupadas de E3 a E12, cada una con justificación trazada a un requisito o ADR, dependencias explícitas, pruebas asociadas y criterio de finalización.
- **Entregable clave:** [docs/plan.md](plan.md).
- **Gate E2:** 0 tareas sin justificación técnica o de negocio.

---

### E3 — Entorno Técnico Base

- **Qué se hizo:** Se estructuró el monorepo (`backend/` + `frontend/` + `db/` + `scripts/`), se configuraron React 19 + Vite 6 + Bootstrap 5.3 + Bootstrap Icons + `i18next` (ES/EN con persistencia y actualización de `<html lang>`) + `ThemeContext` (Claro/Oscuro persistente), backend Express 4 con `helmet` (CSP), `cors`, `pino`, `AppError`, `errorHandler` y endpoint `GET /api/v1/health`, además de ESLint, Prettier, `.env.example`, `.github/workflows/ci.yml` y el lanzador único `npm run dev` ([scripts/dev.mjs](../scripts/dev.mjs)).
- **Entregables clave:** [package.json](../package.json), [backend/src/app.js](../backend/src/app.js), [frontend/src/styles/tokens.css](../frontend/src/styles/tokens.css), [frontend/src/context/ThemeContext.jsx](../frontend/src/context/ThemeContext.jsx), [frontend/src/i18n/index.js](../frontend/src/i18n/index.js).
- **Gate E3:** `npm run dev` levanta frontend y backend simultáneamente; tema e idioma persisten al recargar.

---

### E4 — Base de Datos MySQL 8

- **Qué se hizo:** Se diseñaron y desplegaron en MySQL Server 8.3 local (`cauchera_dev` y `cauchera_test`) las **16 tablas InnoDB** (`utf8mb4_0900_ai_ci`, claves foráneas `ON DELETE RESTRICT`, restricciones `CHECK (stock >= 0)`, `CHECK (price > 0)`, `CHECK (quantity > 0)`), los **16 modelos iniciales** de Bridgestone y Firestone con inventario y 14 parámetros en `business_settings`, scripts de migración (`migrate.js`), carga inicial (`seed.js`), creación segura de administrador (`create-admin.js`), script de creación local de usuarios/bases (`setup-local-mysql.sql`), diagrama **DER** y diccionario de datos.
- **Detalle clave aprendido:** Separación de privilegios en MySQL (usuario de app sin permisos DDL vs. usuario migrador) y zona horaria UTC (`SET time_zone = '+00:00'`) para evitar desfases con la hora local de Argentina (`UTC-3`).
- **Entregables clave:** [db/migrations/001_init.sql](../db/migrations/001_init.sql), [db/seeds/seeds.sql](../db/seeds/seeds.sql), [db/scripts/setup-local-mysql.sql](../db/scripts/setup-local-mysql.sql), [db/model/DER.png](../db/model/DER.png), [db/model/data-dictionary.md](../db/model/data-dictionary.md).
- **Gate E4:** Migraciones, seeds, usuario admin y restricciones de integridad verificados en vivo en MySQL Workbench y pruebas de integración.

---

### E5 — Panel Administrativo (Paso 1: Abastecer)

- **Qué se hizo:** Se implementó la autenticación segura con `express-session` + `express-mysql-session` (cookie `httpOnly`, `SameSite=Strict`, `bcrypt` costo 12, bloqueo 15 min tras 5 fallos, CSRF por header `Origin`), **Dashboard con 9 KPIs en tiempo real**, ABM completo de cauchos (sin borrado físico, **RN-13**), subida y conversión automática de imágenes a **WebP** (`multer` + `sharp`, máx. 5 MB), control de inventario con movimientos atómicos (`IN`, `OUT`, `ADJUST`, historial y stock mínimo **RN-07**), configuración editable del comercio y auditoría de cada acción en `audit_logs`.
- **Entregables clave:** [backend/src/modules/admin-auth/](../backend/src/modules/admin-auth/), [backend/src/modules/products/](../backend/src/modules/products/), [backend/src/modules/inventory/](../backend/src/modules/inventory/), [backend/src/modules/settings/](../backend/src/modules/settings/), [frontend/src/pages/admin/](../frontend/src/pages/admin/).
- **Gate E5:** Rutas admin devuelven `401` sin sesión; tablas pasan a tarjetas en `< 768 px`; todo el panel carga diferido con `React.lazy`.

---

### E6 — Tienda Pública (Pasos 2 y 3: Descubrir y Elegir)

- **Qué se hizo:** Se construyó la tienda pública conectada a MySQL: **Home** con hero WebP, buscador rápido por medida, 3 beneficios y productos destacados; **Catálogo** (`/productos`) con filtros reflejados en la URL, selects encadenados, grilla 4/2/1, offcanvas móvil con _"Ver N resultados"_, skeletons y **buscador tolerante** (`205/55R16`, `205 55 16`, sinónimos `cauchos`/`neumáticos`/`cubiertas`); **Ficha de producto** (`/cauchos/:slug`) con galería, especificaciones dinámicas, guía _"¿Qué significa la medida?"_ (`tireIndexes.js`), vehículos compatibles condicionales, barra fija móvil, WhatsApp prellenado, `tel:`, SEO (Open Graph, JSON-LD `Product`, `robots.txt`, `sitemap.xml`) y página 404 con buscador.
- **Entregables clave:** [backend/src/modules/products/searchParser.js](../backend/src/modules/products/searchParser.js), [frontend/src/pages/Home.jsx](../frontend/src/pages/Home.jsx), [frontend/src/pages/Products.jsx](../frontend/src/pages/Products.jsx), [frontend/src/pages/ProductDetail.jsx](../frontend/src/pages/ProductDetail.jsx), [frontend/src/utils/tireIndexes.js](../frontend/src/utils/tireIndexes.js).
- **Gate E6:** Catálogo real desde MySQL, búsqueda tolerante probada y experiencia fluida en móvil y escritorio.

---

### E7 — Carrito de Compras (Paso 3: Elegir)

- **Qué se hizo:** Se creó `CartContext` con persistencia en `localStorage`, límite automático de unidades por stock real y máximo por pedido (**RN-02**), botón **Deshacer durante 5 segundos** al quitar ítems, pulso animado en el contador de la Navbar, vista lateral/pantalla completa (`CartOffcanvas`) + página `/carrito`, y **revalidación automática contra la API** al abrir el carrito resaltando en amarillo cualquier cambio de precio o stock hecho desde el admin.
- **Entregables clave:** [frontend/src/context/CartContext.jsx](../frontend/src/context/CartContext.jsx), [frontend/src/utils/cartReconciler.js](../frontend/src/utils/cartReconciler.js), [frontend/src/components/CartOffcanvas.jsx](../frontend/src/components/CartOffcanvas.jsx), [frontend/src/pages/Cart.jsx](../frontend/src/pages/Cart.jsx).
- **Gate E7:** Un cambio de precio o stock en el panel se refleja y avisa visualmente al abrir el carrito.

---

### E8 — Checkout y Mercado Pago (Pasos 4, 5 y 6: Comprar, Pagar, Confirmar)

- **Qué se hizo:** Se integró **Mercado Pago Checkout Pro** usando el SDK oficial (`mercadopago` v3.7) excluyendo medios en efectivo (`ticket` y `atm`, **RN-03**): checkout en una sola pantalla sin registro con validación `onBlur`, `Idempotency-Key` anti doble clic, recálculo de precios desde MySQL, snapshot inmutable de ítems (**RN-01**), sin reservar stock al crear el pedido (**RN-04**), token aleatorio de 32 bytes hasheado en base, webhook firmado (`x-signature`) e idempotente (`webhook_events`), descuento atómico de stock solo al aprobarse el pago (**RN-05**), resolución de carrera por última unidad con rollback y reembolso automático (**RN-06**), reintento de pago (**RN-09**), email "Pago confirmado" con código de retiro de 8 caracteres y tareas programadas cada 15 min (`reconcilePayments.job.js` y `cancelUnpaidOrders.job.js` preservando `in_process`, **RN-08**).
- **Validación real en vivo:** Se creó un comprador de prueba oficial en Mercado Pago Sandbox (`MLA`) y se concretó un pago real de prueba aprobado (**Operación `#195409551307`**) en Checkout Pro desde incógnito.
- **Entregables clave:** [backend/src/adapters/mercadoPago.adapter.js](../backend/src/adapters/mercadoPago.adapter.js), [backend/src/modules/orders/](../backend/src/modules/orders/), [backend/src/modules/payments/](../backend/src/modules/payments/), [frontend/src/pages/Checkout.jsx](../frontend/src/pages/Checkout.jsx), [frontend/src/pages/OrderStatus.jsx](../frontend/src/pages/OrderStatus.jsx).
- **Gate E8:** Compra real en Sandbox validada, cero sobreventa y webhooks inválidos/duplicados neutralizados.

---

### E9 — Gestión de Pedidos y Retiro (Pasos 7, 8 y 9: Preparar, Avisar, Retirar)

- **Qué se hizo:** Se construyó la operación completa de pedidos en el panel administrativo: listado con filtros (`status`, `needsAttention`, `expiredPickup`, búsqueda `q`), vista de detalle con pagos e historial completo, máquina de estados estricta (`409` en transiciones inválidas), verificación manual contra Mercado Pago, entrega presencial exigiendo **código de retiro + verificación de DNI** (**RN-10**), reembolso total en Mercado Pago con **devolución atómica de stock (`RETURN`)** (**RN-11**), plantillas de email ES/EN restantes (_Disponible para retirar_, _Recordatorio día 5_, _Pedido cancelado_) y job horario (`pickupReminders.job.js`) que avisa una sola vez el día 5 y marca **Retiro vencido** desde el día 8.
- **Entregables clave:** [backend/src/modules/orders/adminOrders.service.js](../backend/src/modules/orders/adminOrders.service.js), [backend/src/emails/templates.js](../backend/src/emails/templates.js), [backend/src/jobs/pickupReminders.job.js](../backend/src/jobs/pickupReminders.job.js), [frontend/src/pages/admin/AdminOrders.jsx](../frontend/src/pages/admin/AdminOrders.jsx).
- **Gate E9:** Flujo completo `PAID → PREPARING → READY_FOR_PICKUP → DELIVERED` y reembolso + `RETURN` probados con historial y auditoría.

---

### E10 — Postventa y Marco Legal (Paso 10: Postventa)

- **Qué se hizo:** Se implementó el cumplimiento legal argentino: **Botón de Arrepentimiento** (`/arrepentimiento`) visible desde la Home y el Footer sin registro previo, validando código de pedido + email exacto (`404` si no coincide) y plazo legal de **10 días corridos** (**RN-12**, Ley 24.240 Art. 34 / Res. 424/2020), con constancia por email ES/EN y bandeja administrativa (`/admin/withdrawals`) auditada. Además se publicaron `/terminos`, `/privacidad` (Ley 25.326 / AAIP), `/cookies` y el `CookieBanner` persistente en primera visita.
- **Entregables clave:** [backend/src/modules/withdrawals/](../backend/src/modules/withdrawals/), [frontend/src/pages/Withdrawal.jsx](../frontend/src/pages/Withdrawal.jsx), [frontend/src/pages/LegalPage.jsx](../frontend/src/pages/LegalPage.jsx), [frontend/src/components/CookieBanner.jsx](../frontend/src/components/CookieBanner.jsx), [frontend/src/pages/admin/AdminWithdrawals.jsx](../frontend/src/pages/admin/AdminWithdrawals.jsx).
- **Gate E10:** Botón de Arrepentimiento operativo desde la Home sin login, legales completos y aviso demo activo.

---

### E11 — Pruebas Integrales, Accesibilidad, Rendimiento y Seguridad

- **Qué se hizo:** Se configuró cobertura real (`@vitest/coverage-v8`) logrando **> 83 % en los 3 módulos críticos** (`inventory` 93.54 %, `orders` 84.08 %, `payments` 83.19 %), se verificaron los **10 escenarios críticos obligatorios**, se creó la suite **E2E Playwright + `@axe-core/playwright`** en Desktop (`1280×800`) y Mobile (`390×844`) en ambos temas (corrigiendo 3 contrastes reales hasta llegar a **0 violaciones serias/críticas WCAG 2.1 AA**), se midieron **Core Web Vitals** sobre el build productivo (corrigiendo CLS en Ficha de `1.969` a `0.0007`, con `LCP < 1 s`) y se completó la revisión **OWASP Top 10** (`0 vulnerabilidades`).
- **Entregables clave:** [backend/vitest.config.js](../backend/vitest.config.js), [playwright.config.js](../playwright.config.js), [e2e/storefront.spec.js](../e2e/storefront.spec.js), [docs/e11-qa-report.md](e11-qa-report.md).
- **Gate E11:** 10/10 escenarios críticos en verde, cobertura ≥ 80 %, 0 hallazgos de accesibilidad serios y OWASP aprobado.

---

### E12 — Operación, Respaldos, Alertas y Documentación Final

- **Qué se hizo:** Siguiendo la Opción A (100 % local), se crearon y probaron en vivo sobre MySQL 8.3 los scripts `npm run db:backup` y `npm run db:restore` (`.sql.gz` con retención de 14 días y restauración verificada sin pérdida de datos), se agregaron alertas operativas por email ante `needs_attention` / contracargos / webhooks fallidos, se redactaron [README.md](../README.md) y el manual operativo + checklist de pase a producción real ([docs/operations.md](operations.md)), y se dejaron listas las plantillas de referencia en `deploy/` para un futuro servidor Ubuntu 24.04.
- **Entregables clave:** [db/scripts/backup.js](../db/scripts/backup.js), [db/scripts/restore.js](../db/scripts/restore.js), [backend/src/utils/alerts.js](../backend/src/utils/alerts.js), [README.md](../README.md), [docs/operations.md](operations.md), [deploy/](../deploy/).
- **Gate E12:** Backup/restauración verificados en vivo, suite completa (`41` backend + `13` frontend + `6` E2E) en verde, `0` vulnerabilidades y documentación autocontenida completa.

---

## Cómo reutilizar este repositorio como plantilla para futuros proyectos

1. **Disciplina de etapas (`E0 → E12`):** Nunca programar antes de cerrar requisitos (`E0`), contratos/modelo de datos (`E1`) y plan (`E2`).
2. **Estructura reutilizable:** Monorepo limpio (`backend/` modular por dominio, `frontend/` por páginas/componentes/servicios, `db/` con migraciones SQL numeradas, `e2e/` con Playwright + `axe-core`, `docs/` con toda la ingeniería).
3. **Prácticas probadas en producción local:**
   - SQL parametrizado puro + transacciones atómicas (`FOR UPDATE`) en operaciones críticas de inventario y dinero.
   - Integraciones externas aisladas en `adapters/` (fáciles de probar con mocks y de mantener).
   - Validación estricta (`Zod .strict()`), sesiones `httpOnly` + CSRF, rate limiting y auditoría desde el día 1.
   - Calidad continua en cada etapa: `lint` + `format` + `test:coverage` + `test:e2e` + `npm audit --audit-level=high`.
