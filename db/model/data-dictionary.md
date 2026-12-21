# Diccionario de Datos — Mi Caucho (`001_init.sql`)

**Motor:** MySQL 8 · **Almacenamiento:** InnoDB · **Collation:** `utf8mb4_0900_ai_ci` · **Zona horaria:** UTC (`DATETIME`)  
**Integridad referencial:** Todas las claves foráneas usan `ON DELETE RESTRICT`.

| Tabla | Propósito | Claves y Restricciones Clave |
| --- | --- | --- |
| `admins` | Operadores autenticados del panel `/admin`. | PK `id`; UK `email`; `failed_attempts`, `locked_until` (bloqueo 15 min tras 5 fallos). |
| `brands` | Marcas de cauchos (Bridgestone, Firestone, etc.). | PK `id`; UK `name`. |
| `products` | Catálogo de cauchos con especificaciones, precios ARS e info bilingüe. | PK `id`; UK `sku`, `slug`; FK `brand_id -> brands(id)`; `CHECK (price > 0)`; índices en `brand_id`, `(width, profile, rim_diameter)`, `is_active`. |
| `product_images` | Galería WebP asociada a cada producto. | PK `id`; FK `product_id -> products(id)`; índice `(product_id, sort_order)`. |
| `inventory` | Existencias actuales y stock mínimo por producto (relación 1:1). | PK/FK `product_id -> products(id)`; `CHECK (stock >= 0)`; `CHECK (min_stock >= 0)`. |
| `inventory_movements` | Libro mayor de movimientos de stock (`IN`, `OUT`, `ADJUST`, `SALE`, `RETURN`). | PK `id`; FKs `product_id`, `order_id`, `admin_id`; `CHECK (quantity <> 0)`. |
| `orders` | Pedidos de compra sin cuenta, con acceso por código + hash de token. | PK `id`; UK `public_code`, `idempotency_key`, `pickup_code`; `ENUM` 6 estados; `CHECK (total > 0)`; índices `(status, created_at)`, `(customer_email)`, `(needs_attention)`. |
| `order_items` | Copia inmutable de SKU, nombre, medida y precio unitario (RN-01). | PK `id`; FKs `order_id`, `product_id`; `CHECK (unit_price > 0)`, `CHECK (quantity > 0)`, `CHECK (line_total > 0)`. |
| `order_status_history` | Trazabilidad inmutable de cada transición de estado del pedido. | PK `id`; FKs `order_id`, `admin_id`; `actor_type ENUM('CUSTOMER','SYSTEM','ADMIN')`. |
| `payments` | Pagos registrados desde Mercado Pago y su payload oficial. | PK `id`; UK `mp_payment_id`; FK `order_id`; `CHECK (amount > 0)`; `raw_response JSON`. |
| `webhook_events` | Registro idempotente de notificaciones recibidas de Mercado Pago. | PK `id`; UK `event_id`; `payload JSON`, `processed_at`, `error`. |
| `withdrawal_requests` | Solicitudes del Botón de Arrepentimiento (10 días corridos, RN-12). | PK `id`; FKs `order_id`, `resolved_by -> admins(id)`. |
| `business_settings` | Parámetros del comercio (nombre, CUIT, dirección, horarios, `max_units_per_order`). | PK `setting_key`. |
| `audit_logs` | Auditoría completa (`before_data`, `after_data`, IP) de acciones admin. | PK `id`; FK `admin_id -> admins(id)`. |
| `sessions` | Almacén de sesiones de servidor (`express-mysql-session`). | PK `session_id`; `expires`, `data`. |
| `schema_migrations` | Control de versiones SQL aplicadas por `npm run db:migrate`. | PK `version`; `applied_at`. |
