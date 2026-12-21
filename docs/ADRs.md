# Registro de Decisiones de Arquitectura (ADRs)

**Proyecto:** Mi Caucho — Plataforma eCommerce para Cauchera (`cauchera`)  
**Versión:** 1.0 (Etapa E1)  
**Estado:** Todas las decisiones `D1` a `D15` son decisiones cerradas del Prompt Maestro v3.0.

---

## ADR-01 (D1) — Calidad de producción sobre contexto académico

- **Estado:** Aceptada (Cerrada)
- **Contexto:** El sistema nace como proyecto de Práctica Profesionalizante IV, pero debe poder pasar a operación comercial real para Mi Caucho sin reescritura.
- **Decisión:** Aplicar desde E0 estándares productivos (arquitectura en capas, SQL parametrizado, seguridad OWASP, pruebas automatizadas, despliegue reproducible) manteniendo un aviso visible de entorno de demostración desactivable en producción.
- **Consecuencias:** Mayor rigor en validaciones, testing y documentación; transición a producción reducida a checklist operativo de E12 (credenciales, dominio, revisión legal).

## ADR-02 (D2) — Terminología comercial "Cauchos" / "Tires" con sinónimos

- **Estado:** Aceptada (Cerrada)
- **Contexto:** En Argentina conviven los términos "neumáticos", "cubiertas" y "cauchos", pero la identidad comercial de Mi Caucho adopta "cauchos" en español y "tires" en inglés.
- **Decisión:** Usar exclusivamente "cauchos" (ES) y "tires" (EN) en la interfaz, normalizando "neumáticos" y "cubiertas" como sinónimos equivalentes en el buscador del catálogo.
- **Consecuencias:** Coherencia de marca sin perder descubribilidad cuando un comprador busca con términos alternativos.

## ADR-03 (D3) — Gestión de stock sin reserva previa al pago

- **Estado:** Aceptada (Cerrada)
- **Contexto:** Reservar stock al crear pedidos impagos bloquea mercadería ante carritos abandonados y añade complejidad de liberación distribuida.
- **Decisión:** Validar stock en `POST /checkout` sin modificar `inventory.stock` (RN-03, RN-04) y descontarlo atómicamente solo al aprobarse el pago (`UPDATE inventory SET stock = stock - ? WHERE product_id = ? AND stock >= ?`, RN-05). Ante conflicto de última unidad, revertir y emitir reembolso total automático (RN-06), mitigando expectativas con la insignia "Últimas unidades" (RN-07).
- **Consecuencias:** Inventario simple y libre de bloqueos fantasma; requiere manejo transaccional estricto y flujo automático de reembolso + bandera `needs_attention`.

## ADR-04 (D4) — Pasarela Mercado Pago Checkout Pro con SDK oficial

- **Estado:** Aceptada (Cerrada)
- **Contexto:** Se requiere cobrar en ARS en Argentina sin tocar ni almacenar datos de tarjetas (cumplimiento PCI-DSS simplificado).
- **Decisión:** Integrar Mercado Pago Checkout Pro (redirección vía Preferencias) usando el SDK oficial `mercadopago` para Node.js, encapsulado en `mercadoPago.adapter.js`, validando webhooks con firma `x-signature` y conciliación periódica.
- **Consecuencias:** Cero manejo de datos de tarjeta en el servidor propio; redirección externa controlada mediante verificación server-side del estado del pago.

## ADR-05 (D5) — Exclusión de medios de pago diferidos (`ticket` y `atm`)

- **Estado:** Aceptada (Cerrada)
- **Contexto:** Los medios en efectivo/cupón (Rapipago, Pago Fácil, cajeros) demoran horas o días en acreditarse, lo que incrementa el riesgo de quiebre de stock bajo el modelo sin reserva (D3).
- **Decisión:** Configurar `payment_methods.excluded_payment_types` excluyendo `ticket` y `atm` en cada preferencia de Mercado Pago, admitiendo únicamente tarjetas, dinero en cuenta y crédito de Mercado Pago.
- **Consecuencias:** Confirmación de pago casi inmediata, reduciendo drásticamente escenarios de RN-06 y simplificando la operación de retiro.

## ADR-06 (D6) — Plazo de retiro presencial de 7 días corridos

- **Estado:** Aceptada (Cerrada)
- **Contexto:** El local tiene espacio físico limitado para guardar pedidos ya pagos sin retirar.
- **Decisión:** Fijar un plazo de 7 días corridos a partir de la transición a _Disponible para retirar_ (`ready_at`), enviando un recordatorio automático al día 5 y destacando el pedido como "Retiro vencido" al día 8 en el dashboard para decisión del admin.
- **Consecuencias:** Regla clara en Términos, checkout y emails; requiere almacenar `ready_at` y `pickup_reminder_sent_at` para el job `pickupReminders`.

## ADR-07 (D7) — Exclusión de servicios de taller y envíos

- **Estado:** Aceptada (Cerrada)
- **Contexto:** El alcance comercial del comercio digital es venta directa de cauchos con retiro presencial.
- **Decisión:** No implementar módulos de turnos de taller (montaje, balanceo, alineación) ni envíos/fletes.
- **Consecuencias:** Flujo de compra directo en 3 pantallas (ficha → carrito → checkout) sin dependencias logísticas ni calendarios de taller.

## ADR-08 (D8) — Correos transaccionales con Brevo SMTP y Nodemailer

- **Estado:** Aceptada (Cerrada)
- **Contexto:** Se necesitan notificaciones confiables en ES y EN (confirmación, retiro, recordatorio, cancelación, arrepentimiento) con plan gratuito/productivo accesible.
- **Decisión:** Utilizar Brevo vía SMTP relay mediante `nodemailer`, encapsulado en `mailer.adapter.js` con plantillas HTML versionadas en `backend/src/emails/`.
- **Consecuencias:** Desacoplamiento del proveedor (cambiar de relay implica editar un solo archivo); exige remitente verificado en Brevo antes de producción.

## ADR-09 (D9) — Acceso a datos con SQL puro (`mysql2/promise`) y MySQL Workbench

- **Estado:** Aceptada (Cerrada)
- **Contexto:** Se prioriza control total sobre transacciones, locks atómicos de stock (`UPDATE ... WHERE stock >= ?`), rendimiento y trazabilidad académica sin magia de ORM.
- **Decisión:** Utilizar exclusivamente `mysql2/promise` con pool de conexiones, consultas 100 % parametrizadas y helper `withTransaction(fn)`. Modelado, DER y administración con MySQL Workbench (`cauchera.mwb`).
- **Consecuencias:** SQL explícito, legible y auditable; requiere disciplina en repositorios para mantener consultas limpias y parametrizadas.

## ADR-10 (D10) — Migraciones SQL numeradas con script propio

- **Estado:** Aceptada (Cerrada)
- **Contexto:** Mantener reproducibilidad del esquema entre desarrollo, CI, staging y producción sin agregar dependencias externas pesadas.
- **Decisión:** Versionar archivos `db/migrations/001_init.sql`, `002_...sql` aplicados en orden por `db/scripts/migrate.js` (`npm run db:migrate`), registrando versiones ejecutadas en `schema_migrations`.
- **Consecuencias:** Cero dependencias extra de migración; control explícito del orden y verificación en cada despliegue.

## ADR-11 (D11) — Autenticación admin por sesión de servidor (sin JWT)

- **Estado:** Aceptada (Cerrada)
- **Contexto:** El panel admin es consumido desde el mismo sitio en navegador y requiere revocación inmediata de sesiones, expiración por inactividad (30 min) y protección contra XSS.
- **Decisión:** Usar `express-session` respaldado por `express-mysql-session` (tabla `sessions`) con cookie `httpOnly`, `Secure`, `SameSite=Strict`, regeneración de ID al login y verificación del header `Origin` contra CSRF. Sin JWT.
- **Consecuencias:** Revocación instantánea al cerrar sesión o desactivar un admin; ningún token expuesto en `localStorage`.

## ADR-12 (D12) — Estado en frontend con React Context (sin Redux)

- **Estado:** Aceptada (Cerrada)
- **Contexto:** El estado global del cliente se limita a carrito, tema e idioma; los datos de servidor se consultan mediante hooks simples (`useProducts`, `useCart`).
- **Decisión:** Gestionar carrito (`CartContext`), tema (`ThemeContext`) e idioma (`i18next`) con React Context y `localStorage`, usando `fetch` nativo envuelto en `apiClient.js` (sin Redux ni Axios).
- **Consecuencias:** Menor tamaño de bundle (favoreciendo LCP < 2,5 s) y código directo sin boilerplate.

## ADR-13 (D13) — Hosting: Docker local + VPS Ubuntu 24.04 LTS en Staging/Producción

- **Estado:** Aceptada (Cerrada)
- **Contexto:** Se requiere entorno local simple y despliegue económico, transparente y estándar para producción.
- **Decisión:** Usar Docker Compose en desarrollo/pruebas para MySQL 8, y un VPS Ubuntu 24.04 LTS con Nginx (estáticos + reverse proxy TLS Let's Encrypt), PM2 y MySQL 8 para staging y producción.
- **Consecuencias:** Infraestructura predecible, bajo costo operativo y facilidad para backups con `mysqldump` y rotación de logs.

## ADR-14 (D14) — Túnel HTTPS temporal para webhooks en desarrollo

- **Estado:** Aceptada (Cerrada)
- **Contexto:** Mercado Pago exige una URL pública HTTPS para entregar webhooks reales durante pruebas en sandbox.
- **Decisión:** Exponer el backend local mediante túnel temporal (`ngrok` o `cloudflared`) apuntando `notification_url` al túnel durante el desarrollo local.
- **Consecuencias:** Permite probar el flujo real de webhooks firmados antes de desplegar en staging sin abrir puertos del equipo local.

## ADR-15 (D15) — Código en inglés y textos visibles 100 % vía i18next (ES/EN)

- **Estado:** Aceptada (Cerrada)
- **Contexto:** El código profesional y los Conventional Commits se estandarizan en inglés, mientras que la tienda debe operar en español por defecto y en inglés.
- **Decisión:** Escribir identificadores, rutas de archivos, código fuente y commits en inglés; externalizar el 100 % de las cadenas visibles en `frontend/src/i18n/es.json` y `en.json` y en plantillas de email ES/EN.
- **Consecuencias:** Cero textos hardcodeados en JSX; cambio de idioma instantáneo y mantenimiento ordenado del código.
