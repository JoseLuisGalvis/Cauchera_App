# Mi Caucho — eCommerce de Cauchos para Autos (CABA, Argentina)

Aplicación web eCommerce lista para producción para venta de cauchos con **stock real en MySQL 8**, **pago electrónico inmediato vía Mercado Pago Checkout Pro** (sin efectivo ni cupones) y **retiro presencial en el local** (plazo de 7 días corridos, sin envíos ni registro de compradores).

---

## Arquitectura y Stack

- **Frontend:** React 19, Vite 6, React Router, Bootstrap 5.3 + Bootstrap Icons, `i18next` (ES/EN), tema Claro/Oscuro persistente.
- **Backend:** Node.js 22 LTS, Express 4, SQL parametrizado puro con `mysql2/promise` (sin ORM), sesiones administrativas con `express-session` + `express-mysql-session` (cookie `httpOnly`, `SameSite=Strict`, CSRF por `Origin`), `zod` (`.strict()`), `helmet`, `pino`, `sharp` (conversión WebP), `mercadopago` SDK oficial, `nodemailer` (Brevo SMTP), `node-cron`.
- **Base de datos:** MySQL 8.x (16 tablas, InnoDB, `utf8mb4_0900_ai_ci`, `CHECK` constraints, `ON DELETE RESTRICT`).

---

## Requisitos previos (Local — Windows sin Docker)

1. **Node.js 22 LTS** (`node -v`)
2. **MySQL Server 8.x** local (`127.0.0.1:3306`) + MySQL Workbench (opcional)

---

## Instalación y puesta en marcha local

### 1. Instalar dependencias

```bash
npm install
```

### 2. Configurar variables de entorno

Copiá `.env.example` a `.env` en la raíz del proyecto y completá tus valores locales:

| Variable                                                              | Descripción                                                                           |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `PORT` / `APP_URL` / `FRONTEND_ORIGIN`                                | Puertos y orígenes locales (`3000`, `http://localhost:3000`, `http://localhost:5173`) |
| `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_DATABASE`                          | Conexión a MySQL (`127.0.0.1`, `3306`, `cauchera_dev`)                                |
| `MYSQL_USER`, `MYSQL_PASSWORD`                                        | Usuario de aplicación (solo `SELECT/INSERT/UPDATE/DELETE`, sin DDL)                   |
| `MYSQL_MIGRATE_USER`, `MYSQL_MIGRATE_PASSWORD`                        | Usuario con permisos DDL para migraciones, backups y restauración                     |
| `SESSION_SECRET`                                                      | Cadena aleatoria larga (≥ 32 caracteres)                                              |
| `MP_ACCESS_TOKEN`                                                     | Access Token de **Prueba** (Sandbox) en local o **Producción** en servidor real       |
| `MP_WEBHOOK_SECRET`                                                   | Clave secreta de Webhooks de Mercado Pago                                             |
| `MP_NOTIFICATION_URL`                                                 | URL pública HTTPS de `/api/v1/webhooks/mercadopago`                                   |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM_EMAIL` | Credenciales SMTP de Brevo para envío real de correos transaccionales                 |

> **Seguridad:** `.env` nunca se sube a Git. El frontend no recibe ni conoce ninguna credencial privada.

### 3. Preparar la base de datos MySQL

Ejecutá `db/scripts/setup-local-mysql.sql` en MySQL Workbench (o CLI) una única vez para crear las bases `cauchera_dev` / `cauchera_test` y sus usuarios, y luego:

```bash
npm run db:migrate
npm run db:seed
npm run admin:create
```

### 4. Levantar la aplicación en desarrollo

```bash
npm run dev
```

- **Tienda pública:** `http://localhost:5173`
- **Panel administrativo:** `http://localhost:5173/admin/login`
- **Healthcheck API:** `http://localhost:3000/api/v1/health`

---

## Comandos principales

| Comando                                                 | Acción                                                                                                          |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `npm run dev`                                           | Levanta backend (puerto `3000`) y frontend (puerto `5173`) en simultáneo                                        |
| `npm run build`                                         | Compila el frontend productivo en `frontend/dist/`                                                              |
| `npm test`                                              | Ejecuta pruebas unitarias e integración (backend + frontend)                                                    |
| `RUN_DB_INTEGRATION=true npm run test:coverage`         | Ejecuta integración real contra `cauchera_test` y valida cobertura ≥ 80 % en `orders`, `payments` e `inventory` |
| `npm run test:e2e`                                      | Ejecuta suite Playwright + auditoría `axe-core` WCAG 2.1 AA en móvil (`390 px`) y escritorio (`1280 px`)        |
| `npm run lint` / `npm run format:check`                 | Verifica ESLint y Prettier                                                                                      |
| `npm run db:backup`                                     | Genera respaldo comprimido `.sql.gz` en `backups/` con retención de 14 días                                     |
| `npm run db:restore -- backups/<archivo>.sql.gz [base]` | Restaura un respaldo `.sql.gz` sobre la base indicada                                                           |

---

## Documentación del proyecto

- [docs/SRS.md](docs/SRS.md) — Requisitos funcionales, no funcionales, reglas RN-01..RN-13, casos de uso y trazabilidad (E0)
- [docs/architecture.md](docs/architecture.md) — Arquitectura C4, secuencias, máquina de estados, DER y STRIDE (E1)
- [docs/ADRs.md](docs/ADRs.md) — Decisiones arquitectónicas ADR-01..ADR-15 (E1)
- [docs/openapi.yaml](docs/openapi.yaml) — Especificación REST OpenAPI 3.0 (E1)
- [docs/plan.md](docs/plan.md) — Plan de trabajo E3–E12 (E2)
- [docs/e11-qa-report.md](docs/e11-qa-report.md) — Reporte de cobertura, E2E, accesibilidad WCAG 2.1 AA, Web Vitals y OWASP (E11)
- [docs/operations.md](docs/operations.md) — Manual operativo, respaldo/restauración, plantillas `deploy/` y checklist de pase a producción (E12)
- [docs/RESUMEN-ETAPAS-E0-E12.md](docs/RESUMEN-ETAPAS-E0-E12.md) — Bitácora completa de las 13 etapas (E0 a E12) como proyecto de referencia para futuros desarrollos
