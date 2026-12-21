# Reporte de Calidad, Accesibilidad, Rendimiento y Seguridad (Etapa E11)

**Proyecto:** Mi Caucho — eCommerce de cauchos para autos (CABA, Argentina)  
**Entorno verificado:** Windows 11 · Node.js v22.21.1 · MySQL Server 8.3 local (`cauchera_dev` / `cauchera_test`) · Google Chrome (Playwright)

---

## 1. Cobertura de Módulos Críticos (`npm run test:coverage`)

Meta exigida (Sección 16): **≥ 80 %** en `orders`, `payments` e `inventory`.

| Módulo            |  Statements |    Functions |       Lines | Meta ≥ 80 %  |
| ----------------- | ----------: | -----------: | ----------: | ------------ |
| `inventory`       | **93.68 %** | **100.00 %** | **93.54 %** | Cumplida     |
| `orders`          | **83.37 %** |  **97.36 %** | **84.30 %** | Cumplida     |
| `payments`        | **85.34 %** | **100.00 %** | **85.34 %** | Cumplida     |
| **Total crítico** | **85.38 %** |  **98.33 %** | **85.98 %** | **Cumplida** |

- Suite Backend: **11 suites / 41 pruebas en verde** (MySQL real `cauchera_test`).
- Suite Frontend: **6 suites / 13 pruebas en verde**.
- Suite E2E Playwright (`desktop-chrome` 1280×800 + `mobile-chrome` 390×844): **6/6 pruebas en verde**.

---

## 2. Matriz de los 10 Escenarios Críticos Obligatorios (Sección 16)

| #   | Escenario crítico                                                                                 | Prueba automatizada que lo verifica                                                            | Resultado |
| --- | ------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | --------- |
| 1   | Producto agotado; stock insuficiente al checkout; precio modificado entre carrito y checkout      | `backend/tests/checkout-e8.integration.test.js` + `frontend/tests/cart.test.js`                | En verde  |
| 2   | Dos pagos aprobados por la última unidad: 1 Pagado y 1 cancelado + reembolso automático (RN-06)   | `backend/tests/checkout-e8.integration.test.js`                                                | En verde  |
| 3   | Doble clic en "Pagar": un solo pedido (`Idempotency-Key`)                                         | `backend/tests/checkout-e8.integration.test.js`                                                | En verde  |
| 4   | Webhook duplicado, firma inválida (401), importe distinto y llegada antes que el navegador        | `backend/tests/checkout-e8.integration.test.js`                                                | En verde  |
| 5   | Pago rechazado + reintento (RN-09); cancelación impagos > 60 min (RN-08); `in_process` preservado | `backend/tests/checkout-e8.integration.test.js`                                                | En verde  |
| 6   | Cancelación de pedido pagado con reembolso total MP y devolución de stock (`RETURN`)              | `backend/tests/orders-e9.integration.test.js`                                                  | En verde  |
| 7   | Recordatorio único día 5 y marca "Retiro vencido" día 8 en dashboard y listado                    | `backend/tests/orders-e9.integration.test.js`                                                  | En verde  |
| 8   | Pedido sin token o token ajeno (404); rutas admin sin sesión (401); fuerza bruta login (423)      | `backend/tests/checkout-e8.integration.test.js` + `backend/tests/admin-e5.integration.test.js` | En verde  |
| 9   | Cambio de idioma y tema sin perder carrito; persistencia tras recargar + CookieBanner             | `e2e/storefront.spec.js` (Desktop 1280px + Mobile 390px)                                       | En verde  |
| 10  | Navegación completa solo con teclado (`Tab` + `Enter` + `:focus-visible`)                         | `e2e/storefront.spec.js` (Desktop 1280px + Mobile 390px)                                       | En verde  |

---

## 3. Auditoría de Accesibilidad WCAG 2.1 AA (`@axe-core/playwright`)

Ejecutada en **6 rutas principales** (`/`, `/productos`, `/cauchos/:slug`, `/checkout`, `/arrepentimiento`, `/terminos`) en **modo claro y modo oscuro**, tanto en **1280×800** como en **390×844**.

- **Hallazgos detectados y corregidos durante E11:**
  1. `.btn-outline-secondary` sobre fondo claro `#f1f5f9` tenía contraste `4.28:1` → corregido a `--text-muted` (`#475569`, contraste **`6.6:1`**).
  2. Enlaces de Bootstrap (`#0d6efd`) sobre `#f1f5f9` tenían `4.1:1` → ajustados a `#1d4ed8` en claro (**`6.1:1`**) y `#93c5fd` en oscuro (**`7.9:1`**).
  3. `.btn-outline-success` en modo oscuro (`#198754` sobre `#0f172a`) tenía `3.94:1` → ajustado a `#4ade80` (**`10.2:1`**).
- **Resultado final post-corrección:** **0 violaciones `critical`, 0 violaciones `serious`** en las 12 combinaciones ruta × tema × viewport.

---

## 4. Rendimiento y Core Web Vitals (Build Productivo — Móvil 390×844)

| Ruta                                            |    FCP | LCP (meta < 2500 ms) | CLS (meta < 0.1) | Estado |
| ----------------------------------------------- | -----: | -------------------: | ---------------: | ------ |
| `/` (Home)                                      | 940 ms |           **940 ms** |       **0.0007** | Cumple |
| `/productos` (Catálogo)                         | 140 ms |           **356 ms** |       **0.0016** | Cumple |
| `/cauchos/:slug` (Ficha — post-fix `minHeight`) | 872 ms |           **872 ms** |       **0.0007** | Cumple |
| `/checkout`                                     |  88 ms |            **88 ms** |       **0.0034** | Cumple |

- Bundle principal storefront: `145.59 kB` gzip; panel admin completamente diferido (`React.lazy`, chunks de `1 kB` a `4.36 kB` gzip); imágenes WebP servidas con `loading="lazy"` y dimensiones declaradas.

---

## 5. Revisión de Seguridad OWASP Top 10 (Sección 14)

| Control                                                                                   | Verificación                                                       | Estado |
| ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | ------ |
| Helmet + CSP estricta (`self` + Mercado Pago) + HSTS                                      | Verificado en `backend/src/app.js` y headers HTTP                  | OK     |
| Contraseñas `bcrypt` costo 12 + bloqueo 15 min tras 5 fallos                              | Verificado en `adminAuth.service.js` y tests E5                    | OK     |
| Sesión `httpOnly`, `Secure` (prod), `SameSite=Strict`, idle 30 min, regeneración en login | Verificado en `middlewares/session.js` y `adminAuth.controller.js` | OK     |
| CSRF `SameSite=Strict` + verificación de `Origin` en mutaciones `/admin`                  | Verificado en `middlewares/auth.js` y tests E5/E9/E10              | OK     |
| Validación Zod `.strict()` en todos los módulos (6/6 archivos `.schemas.js`)              | Verificación estática automática: 0 faltantes                      | OK     |
| SQL 100 % parametrizado (`?`), sin ORM, usuario app sin DDL                               | Verificado en repositorios y `setup-local-mysql.sql`               | OK     |
| XSS: 0 usos de `dangerouslySetInnerHTML`, `innerHTML` ni `eval` (49 archivos FE + 60 BE)  | Verificación estática automática: 0 hallazgos                      | OK     |
| Rate limiting (login 5/15m, checkout 10/15m, pedidos 60/h, arrepentimiento 5/h)           | Verificado en `middlewares/rateLimit.js`                           | OK     |
| Webhooks firmados (`x-signature`), idempotentes (`webhook_events`) y monto verificado     | Verificado en `payments.service.js` y tests E8                     | OK     |
| Secretos fuera de Git (`.env.example` sin tokens reales) y `npm audit --audit-level=high` | **0 vulnerabilidades**; `.env.example` limpio                      | OK     |
