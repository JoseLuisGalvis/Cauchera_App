# Documento de Arquitectura y Diseño — Mi Caucho

**Proyecto:** Mi Caucho — Plataforma eCommerce para Cauchera (`cauchera`)  
**Versión:** 1.0 (Etapa E1)  
**Fecha:** 2026-12-18  
**Referencias:** [SRS.md](./SRS.md), [ADRs.md](./ADRs.md), [openapi.yaml](./openapi.yaml), [wireframes.md](./wireframes.md)

---

## 1. Arquitectura C4 (Niveles 1 a 3)

### 1.1 Nivel 1 — Diagrama de Contexto del Sistema

```mermaid
flowchart TB
    Visitor["Visitante / Comprador\n(Navegador móvil o escritorio)"]
    Admin["Administrador\n(Panel /admin)"]

    System["Mi Caucho eCommerce\nPlataforma web + API REST\nCatálogo, Carrito, Checkout, Inventario y Pedidos"]

    MP["Mercado Pago\nCheckout Pro API\nPreferencias, Webhooks, Pagos y Reembolsos"]
    Brevo["Brevo SMTP Relay\nEnvío de emails transaccionales ES/EN"]

    Visitor -->|"Navega catálogo, arma carrito,\ncompra y consulta pedido (HTTPS)"| System
    Visitor -->|"Completa pago electrónico\n(redirección Checkout Pro)"| MP
    Admin -->|"Gestiona productos, stock,\npedidos, reembolsos y ajustes (HTTPS)"| System

    System -->|"Crea preferencia, consulta pagos\ny solicita reembolsos (HTTPS / SDK oficial)"| MP
    MP -->|"Envía notificaciones de pago\nfirmadas x-signature (HTTPS Webhook)"| System
    System -->|"Envía correos ES/EN\n(SMTP TLS)"| Brevo
    Brevo -->|"Entrega emails de confirmación,\nretiro, recordatorio y cancelación"| Visitor
```

### 1.2 Nivel 2 — Diagrama de Contenedores

```mermaid
flowchart TB
    Browser["Navegador Web\n(Móvil 360px+ / Escritorio)"]

    subgraph VPS["VPS Ubuntu 24.04 LTS (Producción / Staging)"]
        Nginx["Nginx Reverse Proxy\nTLS Let's Encrypt, HSTS,\nArchivos estáticos SPA y /uploads WebP"]
        SPA["Frontend SPA\nReact 18/19 + Vite (ES2022)\nBootstrap 5.3 + React Context + i18next\n(Admin con React.lazy)"]
        API["Backend API & Jobs\nNode.js LTS + Express + PM2\nAPI REST /api/v1 + node-cron"]
        FS[("Almacenamiento local\nImágenes WebP /uploads\ny logs rotados")]
        DB[("MySQL 8 (InnoDB)\nutf8mb4_0900_ai_ci\nDatos de negocio, sesiones y auditoría")]
    end

    MP["Mercado Pago API\nCheckout Pro"]
    Brevo["Brevo SMTP"]

    Browser -->|"HTTPS (443)"| Nginx
    Nginx -->|"Sirve bundle SPA y WebP"| SPA
    Nginx -->|"Proxy /api/v1/*"| API
    SPA -->|"fetch nativo (apiClient.js)\nJSON + Cookie httpOnly (/admin)"| Nginx
    API -->|"mysql2/promise (SQL parametrizado)"| DB
    API -->|"multer + sharp (WebP)"| FS
    API -->|"SDK mercadopago"| MP
    MP -->|"POST /api/v1/webhooks/mercadopago"| Nginx
    API -->|"Nodemailer SMTP"| Brevo
```

### 1.3 Nivel 3 — Diagrama de Componentes

#### Backend (`backend/src/`)

```mermaid
flowchart LR
    subgraph HTTP["Capa HTTP y Seguridad"]
        MW["Middlewares:\nrequestId, pino-http, helmet, cors,\nrateLimit, session (MySQL), auth,\noriginCheck (CSRF), validate (Zod)"]
        ERR["errorHandler + AppError"]
    end

    subgraph MOD["Módulos de Dominio (routes -> controller -> service -> repository)"]
        MProd["products\nCatálogo, filtros, búsqueda,\nimágenes WebP"]
        MInv["inventory\nStock, mínimos,\nmovimientos IN/OUT/ADJUST/SALE/RETURN"]
        MOrd["orders\nCheckout, transiciones,\nentrega, reembolso, consulta pública"]
        MPay["payments\nWebhook HMAC, idempotencia,\nvalidación importe, RN-05/RN-06"]
        MAuth["admin-auth\nLogin bcrypt, bloqueo 5 intentos,\nsesión MySQL"]
        MSet["settings\nConfiguración pública y admin,\ndashboard y audit_logs"]
        MWith["withdrawals\nBotón de Arrepentimiento (10 días)"]
    end

    subgraph JOBS["Tareas Programadas (node-cron)"]
        JRec["reconcilePayments.job\n(c/15 min)"]
        JCan["cancelUnpaidOrders.job\n(c/15 min)"]
        JPick["pickupReminders.job\n(diario: día 5 y día 8)"]
    end

    subgraph EXT["Adaptadores e Infraestructura"]
        AMP["mercadoPago.adapter.js\n(SDK oficial mercadopago)"]
        AMail["mailer.adapter.js\n(Nodemailer + plantillas ES/EN)"]
        DBPool["config/db.js\nPool mysql2 + withTransaction()"]
    end

    MW --> MProd & MInv & MOrd & MPay & MAuth & MSet & MWith
    MOrd --> MInv
    MPay --> MOrd & MInv
    MWith --> MOrd
    JRec --> MPay
    JCan --> MOrd
    JPick --> MOrd & AMail

    MOrd & MPay --> AMP
    MOrd & MPay & MWith --> AMail
    MProd & MInv & MOrd & MPay & MAuth & MSet & MWith --> DBPool
    MProd & MInv & MOrd & MPay & MAuth & MSet & MWith -.->|"next(AppError)"| ERR
```

#### Frontend (`frontend/src/`)

```mermaid
flowchart TB
    Router["app/Router (React Router)\nRutas públicas + /admin/* (React.lazy)"]
    Providers["app/Providers\nThemeContext (Light/Dark)\nCartContext (localStorage)\ni18next (ES/EN)"]

    PubPages["pages/ Públicas\nHome, Products, ProductDetail,\nCart, Checkout, OrderStatus,\nLegal (Terms/Privacy/Cookies/Withdrawal), NotFound"]
    AdmPages["pages/admin/ (Lazy)\nLogin, Dashboard, Products,\nInventory, Orders, Withdrawals, Settings"]

    Comp["components/\nNavbar, Footer, ProductCard, Filters,\nQuantitySelector, CartOffcanvas,\nCookieBanner, DemoBanner, Toasts"]
    Hooks["hooks/\nuseProducts, useCart, useSettings, useAdminAuth"]
    Api["services/\napiClient.js (fetch nativo),\nproducts.api, checkout.api, admin.api"]
    Utils["utils/\nformatPrice, formatTireSize, tireIndexes"]

    Providers --> Router
    Router --> PubPages & AdmPages
    PubPages & AdmPages --> Comp & Hooks & Utils
    Hooks --> Api
```

---

## 2. Diagrama de secuencia — Checkout, Webhook y Conciliación

```mermaid
sequenceDiagram
    autonumber
    actor Buyer as Comprador
    participant FE as Frontend SPA
    participant API as Backend API
    participant DB as MySQL 8
    participant MP as Mercado Pago API
    participant Mail as Brevo SMTP

    Note over Buyer,FE: Fase 1 — Checkout (sin reserva de stock, RN-03 / RN-04)
    Buyer->>FE: Completa datos, acepta legales y pulsa "Pagar con MP"
    FE->>FE: Deshabilita botón + genera Idempotency-Key
    FE->>API: POST /api/v1/checkout (Idempotency-Key, items, customer)
    API->>DB: Verifica Idempotency-Key, lee precios reales y stock
    alt Cambio de precio o stock insuficiente (RN-03)
        API-->>FE: 409 Conflict (detalle de diferencias)
        FE-->>Buyer: Muestra aviso sin perder el carrito
    else Validación OK
        API->>DB: Transacción: INSERT orders (PENDING_PAYMENT), order_items (snapshot), order_status_history
        API->>MP: Crear Preferencia (ARS, expira 60m, excluye ticket/atm, X-Idempotency-Key=orderId)
        MP-->>API: { id: preference_id, init_point }
        API->>DB: UPDATE orders SET preference_id = ?
        API-->>FE: 201 Created { code, token, initPoint }
        FE->>MP: Redirige al comprador a initPoint
    end

    Note over Buyer,MP: Fase 2 — Pago y retorno
    Buyer->>MP: Completa pago electrónico inmediato
    MP-->>Buyer: Redirige a /pedido/:code?token= (back_urls)
    FE->>API: GET /api/v1/orders/:code?token= (polling c/5s hasta 2 min si sigue pendiente)

    Note over MP,Mail: Fase 3 — Confirmación segura por Webhook (o conciliación c/15 min)
    MP->>API: POST /api/v1/webhooks/mercadopago (x-signature, x-request-id, data.id)
    API->>API: Valida firma HMAC-SHA256 con SDK oficial
    alt Firma inválida
        API-->>MP: 401 Unauthorized + log de seguridad
    else Firma válida
        API->>DB: INSERT IGNORE / UNIQUE webhook_events (event_id)
        alt Evento duplicado
            API-->>MP: 200 OK (termina sin reprocesar)
        else Evento nuevo
            API-->>MP: 200 OK (respuesta inmediata)
            API->>MP: GET /v1/payments/{data.id} (con Access Token)
            MP-->>API: Datos oficiales del pago (status, amount, currency, external_reference)
            API->>DB: Busca order por external_reference y verifica amount == total && currency == ARS
            API->>DB: UPSERT payments (mp_payment_id único)
            opt status == approved AND order.status == PENDING_PAYMENT
                API->>DB: BEGIN TRANSACTION
                API->>DB: UPDATE inventory SET stock = stock - qty WHERE product_id = ? AND stock >= qty
                alt Stock disponible para todos los ítems (RN-05)
                    API->>DB: INSERT inventory_movements (SALE)
                    API->>DB: UPDATE orders SET status='PAID', pickup_code=? + INSERT order_status_history
                    API->>DB: COMMIT
                    API->>Mail: Envía email "Pago confirmado" con pickup_code (ES/EN)
                else Conflicto de última unidad: 0 filas afectadas (RN-06)
                    API->>DB: ROLLBACK
                    API->>MP: Solicita reembolso total (refund)
                    alt Reembolso exitoso
                        API->>DB: UPDATE orders SET status='CANCELLED' + order_status_history + payments='REFUNDED'
                        API->>Mail: Envía email de disculpa por falta de stock (ES/EN)
                    else Reembolso falla
                        API->>DB: UPDATE orders SET needs_attention=1, attention_reason='AUTO_REFUND_FAILED'
                    end
                end
            end
        end
    end
```

---

## 3. Máquina de estados

### 3.1 Estados del Pedido (`orders.status`)

Todas las transiciones se validan en `orders.service.js`, se registran en `order_status_history` (actor, fecha UTC, motivo) y cualquier transición no permitida responde `409 Conflict`.

```mermaid
stateDiagram-v2
    [*] --> PENDING_PAYMENT: Checkout validado (RN-03)

    PENDING_PAYMENT --> PAID: Sistema (webhook / conciliación + RN-05)
    PENDING_PAYMENT --> CANCELLED: Sistema (RN-08 >60m sin in_process) o Admin

    PAID --> PREPARING: Admin
    PAID --> CANCELLED: Sistema (RN-06 sin stock + reembolso) o Admin con reembolso (RN-11)

    PREPARING --> READY_FOR_PICKUP: Admin (fija ready_at + envía email)

    READY_FOR_PICKUP --> DELIVERED: Admin (código retiro + DNI, fija delivered_at)
    READY_FOR_PICKUP --> CANCELLED: Admin con reembolso (RN-11 / retiro vencido / arrepentimiento)

    DELIVERED --> [*]
    CANCELLED --> [*]
```

| Código `ENUM` en BD | Etiqueta ES             | Etiqueta EN      | Final |
| ------------------- | ----------------------- | ---------------- | ----- |
| `PENDING_PAYMENT`   | Pendiente de pago       | Pending payment  | No    |
| `PAID`              | Pagado                  | Paid             | No    |
| `PREPARING`         | Preparando pedido       | Preparing order  | No    |
| `READY_FOR_PICKUP`  | Disponible para retirar | Ready for pickup | No    |
| `DELIVERED`         | Entregado               | Delivered        | Sí    |
| `CANCELLED`         | Cancelado               | Cancelled        | Sí    |

### 3.2 Mapeo de estados de Pago (`payments.status`)

| Estado en Mercado Pago                | Código `ENUM` interno | Etiqueta ES | Efecto adicional                                                              |
| ------------------------------------- | --------------------- | ----------- | ----------------------------------------------------------------------------- |
| `approved`                            | `APPROVED`            | Aprobado    | Dispara RN-05 / RN-06 si el pedido está en `PENDING_PAYMENT`                  |
| `pending`, `in_process`, `authorized` | `PENDING`             | Pendiente   | Si es `in_process`, protege el pedido de RN-08                                |
| `rejected`                            | `REJECTED`            | Rechazado   | Permite reintento de pago mientras siga vigente (RN-09)                       |
| `cancelled`                           | `CANCELLED`           | Cancelado   | Elegible para cancelación tras 60 min (RN-08)                                 |
| `refunded`                            | `REFUNDED`            | Reembolsado | Registra devolución financiera                                                |
| `charged_back`                        | `REFUNDED`            | Reembolsado | Marca el pedido con `needs_attention = 1` y `attention_reason = 'CHARGEBACK'` |

---

## 4. Modelo de Datos (DER y Diccionario de Datos)

Motor: **MySQL 8**, almacenamiento **InnoDB**, juego de caracteres **`utf8mb4`**, collation **`utf8mb4_0900_ai_ci`**. Todas las fechas en **UTC (`DATETIME`)**. Todas las FKs con **`ON DELETE RESTRICT`** (excepto borrado de `product_images` explícito por el admin sobre el hijo).

### 4.1 Diagrama Entidad-Relación (DER)

```mermaid
erDiagram
    brands ||--o{ products : "categorizes"
    products ||--o{ product_images : "has"
    products ||--|| inventory : "tracks"
    products ||--o{ inventory_movements : "logs"
    products ||--o{ order_items : "referenced_by"

    orders ||--|{ order_items : "contains"
    orders ||--o{ order_status_history : "records"
    orders ||--o{ payments : "paid_by"
    orders ||--o{ inventory_movements : "triggers"
    orders ||--o{ withdrawal_requests : "revoked_by"

    admins ||--o{ inventory_movements : "executes"
    admins ||--o{ order_status_history : "changes"
    admins ||--o{ withdrawal_requests : "resolves"
    admins ||--o{ audit_logs : "audited_in"

    brands {
        INT id PK
        VARCHAR name UK
    }

    products {
        INT id PK
        VARCHAR sku UK
        VARCHAR slug UK
        INT brand_id FK
        VARCHAR model
        SMALLINT width
        SMALLINT profile
        SMALLINT rim_diameter
        VARCHAR load_index
        VARCHAR speed_index
        VARCHAR construction
        VARCHAR application
        TEXT description_es
        TEXT description_en
        TEXT compatible_vehicles_es
        TEXT compatible_vehicles_en
        DECIMAL price
        TINYINT is_active
        TINYINT is_featured
        DATETIME created_at
        DATETIME updated_at
    }

    product_images {
        INT id PK
        INT product_id FK
        VARCHAR path
        VARCHAR alt_es
        VARCHAR alt_en
        SMALLINT sort_order
    }

    inventory {
        INT product_id PK,FK
        INT stock
        INT min_stock
        DATETIME updated_at
    }

    inventory_movements {
        BIGINT id PK
        INT product_id FK
        ENUM type
        INT quantity
        VARCHAR reason
        BIGINT order_id FK
        INT admin_id FK
        DATETIME created_at
    }

    orders {
        BIGINT id PK
        VARCHAR public_code UK
        CHAR access_token_hash
        VARCHAR idempotency_key UK
        VARCHAR customer_first_name
        VARCHAR customer_last_name
        VARCHAR customer_email
        VARCHAR customer_phone
        VARCHAR customer_dni
        ENUM customer_locale
        ENUM status
        DECIMAL total
        VARCHAR preference_id
        VARCHAR pickup_code UK
        TINYINT needs_attention
        VARCHAR attention_reason
        DATETIME ready_at
        DATETIME pickup_reminder_sent_at
        DATETIME delivered_at
        DATETIME created_at
        DATETIME updated_at
    }

    order_items {
        BIGINT id PK
        BIGINT order_id FK
        INT product_id FK
        VARCHAR sku
        VARCHAR product_name
        VARCHAR tire_size
        DECIMAL unit_price
        INT quantity
        DECIMAL line_total
    }

    order_status_history {
        BIGINT id PK
        BIGINT order_id FK
        ENUM from_status
        ENUM to_status
        ENUM actor_type
        INT admin_id FK
        VARCHAR reason
        DATETIME created_at
    }

    payments {
        BIGINT id PK
        BIGINT order_id FK
        VARCHAR mp_payment_id UK
        ENUM status
        VARCHAR status_detail
        DECIMAL amount
        VARCHAR payment_type
        JSON raw_response
        DATETIME created_at
        DATETIME updated_at
    }

    webhook_events {
        BIGINT id PK
        VARCHAR provider
        VARCHAR event_id UK
        VARCHAR topic
        JSON payload
        DATETIME processed_at
        TEXT error
        DATETIME created_at
    }

    withdrawal_requests {
        BIGINT id PK
        BIGINT order_id FK
        VARCHAR email
        TEXT reason
        ENUM status
        INT resolved_by FK
        TEXT resolution_notes
        DATETIME created_at
        DATETIME updated_at
    }

    admins {
        INT id PK
        VARCHAR email UK
        VARCHAR password_hash
        TINYINT is_active
        TINYINT failed_attempts
        DATETIME locked_until
        DATETIME last_login_at
        DATETIME created_at
        DATETIME updated_at
    }

    business_settings {
        VARCHAR setting_key PK
        TEXT setting_value
        TINYINT is_public
        DATETIME updated_at
    }

    audit_logs {
        BIGINT id PK
        INT admin_id FK
        VARCHAR action
        VARCHAR entity
        VARCHAR entity_id
        JSON before_data
        JSON after_data
        VARCHAR ip
        DATETIME created_at
    }

    sessions {
        VARCHAR session_id PK
        INT expires
        MEDIUMTEXT data
    }

    schema_migrations {
        VARCHAR version PK
        DATETIME applied_at
    }
```

### 4.2 Diccionario de datos y restricciones

1. **`admins`**: `id INT UNSIGNED AUTO_INCREMENT PK`, `email VARCHAR(191) NOT NULL UNIQUE`, `password_hash VARCHAR(255) NOT NULL`, `is_active TINYINT(1) NOT NULL DEFAULT 1`, `failed_attempts TINYINT UNSIGNED NOT NULL DEFAULT 0`, `locked_until DATETIME NULL`, `last_login_at DATETIME NULL`, `created_at DATETIME NOT NULL`, `updated_at DATETIME NOT NULL`.
2. **`brands`**: `id INT UNSIGNED AUTO_INCREMENT PK`, `name VARCHAR(100) NOT NULL UNIQUE`.
3. **`products`**: `id INT UNSIGNED AUTO_INCREMENT PK`, `sku VARCHAR(64) NOT NULL UNIQUE`, `slug VARCHAR(191) NOT NULL UNIQUE`, `brand_id INT UNSIGNED NOT NULL FK -> brands(id) ON DELETE RESTRICT`, `model VARCHAR(120) NOT NULL`, `width SMALLINT UNSIGNED NOT NULL`, `profile SMALLINT UNSIGNED NOT NULL`, `rim_diameter SMALLINT UNSIGNED NOT NULL`, `load_index VARCHAR(10) NOT NULL`, `speed_index VARCHAR(5) NOT NULL`, `construction VARCHAR(20) NOT NULL DEFAULT 'R'`, `application VARCHAR(80) NOT NULL`, `description_es TEXT NOT NULL`, `description_en TEXT NOT NULL`, `compatible_vehicles_es TEXT NULL`, `compatible_vehicles_en TEXT NULL`, `price DECIMAL(12,2) NOT NULL CHECK (price > 0)`, `is_active TINYINT(1) NOT NULL DEFAULT 1`, `is_featured TINYINT(1) NOT NULL DEFAULT 0`, `created_at DATETIME NOT NULL`, `updated_at DATETIME NOT NULL`.
   - **Índices:** `idx_products_brand (brand_id)`, `idx_products_size (width, profile, rim_diameter)`, `idx_products_active (is_active)`.
4. **`product_images`**: `id INT UNSIGNED AUTO_INCREMENT PK`, `product_id INT UNSIGNED NOT NULL FK -> products(id) ON DELETE RESTRICT`, `path VARCHAR(255) NOT NULL`, `alt_es VARCHAR(200) NOT NULL`, `alt_en VARCHAR(200) NOT NULL`, `sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 0`.
   - **Índices:** `idx_product_images_product (product_id, sort_order)`.
5. **`inventory`**: `product_id INT UNSIGNED PRIMARY KEY FK -> products(id) ON DELETE RESTRICT`, `stock INT NOT NULL DEFAULT 0 CHECK (stock >= 0)`, `min_stock INT NOT NULL DEFAULT 4 CHECK (min_stock >= 0)`, `updated_at DATETIME NOT NULL`.
6. **`inventory_movements`**: `id BIGINT UNSIGNED AUTO_INCREMENT PK`, `product_id INT UNSIGNED NOT NULL FK -> products(id) ON DELETE RESTRICT`, `type ENUM('IN','OUT','ADJUST','SALE','RETURN') NOT NULL`, `quantity INT NOT NULL` (cantidad con signo o absoluta > 0 según tipo; en diseño se guarda delta firmado distinto de 0 o magnitud positiva con validación en service: `CHECK (quantity <> 0)`), `reason VARCHAR(255) NOT NULL`, `order_id BIGINT UNSIGNED NULL FK -> orders(id) ON DELETE RESTRICT`, `admin_id INT UNSIGNED NULL FK -> admins(id) ON DELETE RESTRICT`, `created_at DATETIME NOT NULL`.
   - **Índices:** `idx_inv_movements_product (product_id, created_at)`, `idx_inv_movements_order (order_id)`.
7. **`orders`**: `id BIGINT UNSIGNED AUTO_INCREMENT PK`, `public_code VARCHAR(24) NOT NULL UNIQUE`, `access_token_hash CHAR(64) NOT NULL` (SHA-256 hex del token de 32 bytes), `idempotency_key VARCHAR(128) NULL UNIQUE`, `customer_first_name VARCHAR(80) NOT NULL`, `customer_last_name VARCHAR(80) NOT NULL`, `customer_email VARCHAR(191) NOT NULL`, `customer_phone VARCHAR(40) NOT NULL`, `customer_dni VARCHAR(20) NOT NULL`, `customer_locale ENUM('es','en') NOT NULL DEFAULT 'es'`, `status ENUM('PENDING_PAYMENT','PAID','PREPARING','READY_FOR_PICKUP','DELIVERED','CANCELLED') NOT NULL DEFAULT 'PENDING_PAYMENT'`, `total DECIMAL(12,2) NOT NULL CHECK (total > 0)`, `preference_id VARCHAR(128) NULL`, `pickup_code VARCHAR(12) NULL UNIQUE`, `needs_attention TINYINT(1) NOT NULL DEFAULT 0`, `attention_reason VARCHAR(255) NULL`, `ready_at DATETIME NULL`, `pickup_reminder_sent_at DATETIME NULL`, `delivered_at DATETIME NULL`, `created_at DATETIME NOT NULL`, `updated_at DATETIME NOT NULL`.
   - **Índices:** `idx_orders_status_created (status, created_at)`, `idx_orders_customer_email (customer_email)`, `idx_orders_needs_attention (needs_attention)`.
8. **`order_items`**: `id BIGINT UNSIGNED AUTO_INCREMENT PK`, `order_id BIGINT UNSIGNED NOT NULL FK -> orders(id) ON DELETE RESTRICT`, `product_id INT UNSIGNED NOT NULL FK -> products(id) ON DELETE RESTRICT`, `sku VARCHAR(64) NOT NULL`, `product_name VARCHAR(180) NOT NULL`, `tire_size VARCHAR(40) NOT NULL`, `unit_price DECIMAL(12,2) NOT NULL CHECK (unit_price > 0)`, `quantity INT UNSIGNED NOT NULL CHECK (quantity > 0)`, `line_total DECIMAL(12,2) NOT NULL CHECK (line_total > 0)`.
   - **Índices:** `idx_order_items_order (order_id)`.
9. **`order_status_history`**: `id BIGINT UNSIGNED AUTO_INCREMENT PK`, `order_id BIGINT UNSIGNED NOT NULL FK -> orders(id) ON DELETE RESTRICT`, `from_status ENUM('PENDING_PAYMENT','PAID','PREPARING','READY_FOR_PICKUP','DELIVERED','CANCELLED') NULL`, `to_status ENUM('PENDING_PAYMENT','PAID','PREPARING','READY_FOR_PICKUP','DELIVERED','CANCELLED') NOT NULL`, `actor_type ENUM('CUSTOMER','SYSTEM','ADMIN') NOT NULL`, `admin_id INT UNSIGNED NULL FK -> admins(id) ON DELETE RESTRICT`, `reason VARCHAR(255) NULL`, `created_at DATETIME NOT NULL`.
   - **Índices:** `idx_order_history_order (order_id, created_at)`.
10. **`payments`**: `id BIGINT UNSIGNED AUTO_INCREMENT PK`, `order_id BIGINT UNSIGNED NOT NULL FK -> orders(id) ON DELETE RESTRICT`, `mp_payment_id VARCHAR(64) NOT NULL UNIQUE`, `status ENUM('APPROVED','PENDING','REJECTED','CANCELLED','REFUNDED') NOT NULL`, `status_detail VARCHAR(100) NULL`, `amount DECIMAL(12,2) NOT NULL CHECK (amount > 0)`, `payment_type VARCHAR(50) NULL`, `raw_response JSON NOT NULL`, `created_at DATETIME NOT NULL`, `updated_at DATETIME NOT NULL`.
    - **Índices:** `idx_payments_order (order_id)`.
11. **`webhook_events`**: `id BIGINT UNSIGNED AUTO_INCREMENT PK`, `provider VARCHAR(40) NOT NULL DEFAULT 'mercadopago'`, `event_id VARCHAR(128) NOT NULL UNIQUE`, `topic VARCHAR(80) NOT NULL`, `payload JSON NOT NULL`, `processed_at DATETIME NULL`, `error TEXT NULL`, `created_at DATETIME NOT NULL`.
12. **`withdrawal_requests`**: `id BIGINT UNSIGNED AUTO_INCREMENT PK`, `order_id BIGINT UNSIGNED NOT NULL FK -> orders(id) ON DELETE RESTRICT`, `email VARCHAR(191) NOT NULL`, `reason TEXT NULL`, `status ENUM('PENDING','APPROVED','REJECTED','COMPLETED') NOT NULL DEFAULT 'PENDING'`, `resolved_by INT UNSIGNED NULL FK -> admins(id) ON DELETE RESTRICT`, `resolution_notes TEXT NULL`, `created_at DATETIME NOT NULL`, `updated_at DATETIME NOT NULL`.
    - **Índices:** `idx_withdrawals_order (order_id)`, `idx_withdrawals_status (status)`.
13. **`business_settings`**: `setting_key VARCHAR(80) PRIMARY KEY`, `setting_value TEXT NOT NULL`, `is_public TINYINT(1) NOT NULL DEFAULT 1`, `updated_at DATETIME NOT NULL`.
    - Claves previstas: `trade_name`, `legal_name`, `cuit`, `address`, `maps_url`, `pickup_hours_es`, `pickup_hours_en`, `phone`, `whatsapp`, `contact_email`, `instagram_url`, `facebook_url`, `max_units_per_order`, `demo_mode`.
14. **`audit_logs`**: `id BIGINT UNSIGNED AUTO_INCREMENT PK`, `admin_id INT UNSIGNED NOT NULL FK -> admins(id) ON DELETE RESTRICT`, `action VARCHAR(80) NOT NULL`, `entity VARCHAR(60) NOT NULL`, `entity_id VARCHAR(64) NOT NULL`, `before_data JSON NULL`, `after_data JSON NULL`, `ip VARCHAR(45) NULL`, `created_at DATETIME NOT NULL`.
    - **Índices:** `idx_audit_entity (entity, entity_id)`, `idx_audit_admin_created (admin_id, created_at)`.
15. **`sessions`**: Esquema estándar de `express-mysql-session` (`session_id VARCHAR(128) PK`, `expires INT UNSIGNED NOT NULL`, `data MEDIUMTEXT`).
16. **`schema_migrations`**: `version VARCHAR(120) PRIMARY KEY`, `applied_at DATETIME NOT NULL`.

---

## 5. Modelo de amenazas (STRIDE breve)

| Categoría STRIDE                             | Amenaza concreta en Mi Caucho                                                                                                                                                                                   | Controles obligatorios (Sección 14 / Diseño)                                                                                                                                                                                                                                                                                                                                                      |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **S — Spoofing** (Suplantación)              | 1) Webhook falso simulando ser Mercado Pago para aprobar un pedido sin pagar.<br>2) Fuerza bruta sobre `/admin/auth/login`.<br>3) Acceso a `/pedido/:code` de terceros.                                         | 1) Validación HMAC-SHA256 de `x-signature` con SDK oficial + consulta posterior del pago a API MP + verificación de importe/moneda.<br>2) `bcrypt` costo 12 + rate limit 5/15 min + bloqueo 15 min tras 5 fallos.<br>3) Código no secuencial + token aleatorio 32 bytes almacenado como SHA-256 (`404` ante fallo) + rate limit 60/h.                                                             |
| **T — Tampering** (Manipulación)             | 1) Cliente modifica precios en el carrito o payload de checkout.<br>2) Inyección SQL en filtros o búsqueda.<br>3) CSRF en acciones del panel admin.<br>4) Subida de archivos maliciosos como fotos de producto. | 1) Backend ignora precios del cliente y recalcula todo desde MySQL (RN-03) + Zod `.strict()`.<br>2) `mysql2/promise` 100 % parametrizado + usuario MySQL sin permisos DDL.<br>3) Cookie `SameSite=Strict` + verificación estricta del header `Origin` en mutaciones `/admin`.<br>4) Validación por contenido mágico (JPG/PNG/WebP ≤ 5 MB), renombrado seguro y recodificación a WebP con `sharp`. |
| **R — Repudiation** (Repudio)                | 1) Admin niega haber modificado stock, precios o cancelado/reembolsado un pedido.<br>2) Disputa sobre estado histórico de pedido o entrega.                                                                     | 1) `audit_logs` inmutable con `admin_id`, acción, entidad, `before_data`, `after_data`, IP y timestamp UTC.<br>2) `order_status_history` en toda transición + registro de `pickup_code` validado en entrega + `inventory_movements` con motivo obligatorio.                                                                                                                                       |
| **I — Information Disclosure** (Divulgación) | 1) Exposición de secretos/credenciales o datos personales (DNI, tokens, contraseñas) en logs o respuestas.<br>2) XSS robando sesión admin o alterando checkout.<br>3) Tráfico en texto plano.                   | 1) Secretos solo en `.env`; sanitización en `pino` (redactando passwords, cookies, tokens y DNI); respuestas de pedido con datos mínimos.<br>2) Escape nativo de React, prohibido `dangerouslySetInnerHTML`, Helmet con CSP estricta, cookie `httpOnly`.<br>3) HTTPS obligatorio con HSTS + TLS Let's Encrypt.                                                                                    |
| **D — Denial of Service** (Denegación)       | 1) Flood de creación de pedidos/preferencias o solicitudes de arrepentimiento.<br>2) Doble clic o reintentos creando pedidos duplicados.<br>3) Sobrecarga por tamaño de imágenes o paginación sin límite.       | 1) `express-rate-limit` (checkout 10/15 min, login 5/15 min, pedido 60/h, arrepentimiento 5/h).<br>2) `Idempotency-Key` en checkout y `event_id` único en webhooks.<br>3) Límite de paginación `limit <= 50` y subida `<= 5 MB`.                                                                                                                                                                  |
| **E — Elevation of Privilege** (Elevación)   | 1) Visitante accede a endpoints `/api/v1/admin/*`.<br>2) Fijación de sesión o abuso de sesiones abandonadas.<br>3) Sobreventa concurrente explotando condiciones de carrera.                                    | 1) Middleware `requireAdminSession` global en `/admin/*` (401 sin sesión) y sin registro público.<br>2) Regeneración de ID de sesión al loguear + expiración por 30 min de inactividad.<br>3) Transacción ACID con `UPDATE inventory ... WHERE stock >= ?` atómico + reembolso automático RN-06.                                                                                                  |

---

## 6. Trazabilidad OpenAPI → Casos de Uso

Todo endpoint definido en [openapi.yaml](./openapi.yaml) corresponde a uno o más casos de uso del [SRS.md](./SRS.md):

| Método y Ruta (`/api/v1`)                      | Caso(s) de Uso                         |
| ---------------------------------------------- | -------------------------------------- |
| `GET /products`                                | CU-01, CU-03                           |
| `GET /products/{slug}`                         | CU-02                                  |
| `GET /filters`                                 | CU-01                                  |
| `GET /settings/public`                         | CU-01, CU-02, CU-03, CU-04, CU-15      |
| `POST /checkout`                               | CU-04                                  |
| `GET /orders/{code}`                           | CU-06                                  |
| `POST /orders/{code}/retry-payment`            | CU-06                                  |
| `POST /webhooks/mercadopago`                   | CU-05                                  |
| `POST /withdrawal-requests`                    | CU-14                                  |
| `GET /health`                                  | Operación / RF-25 (Salud del servicio) |
| `POST /admin/auth/login`                       | CU-08                                  |
| `POST /admin/auth/logout`                      | CU-08                                  |
| `GET /admin/auth/me`                           | CU-08                                  |
| `GET /admin/dashboard`                         | CU-13, CU-15                           |
| `GET /admin/products`                          | CU-09                                  |
| `POST /admin/products`                         | CU-09                                  |
| `GET /admin/products/{id}`                     | CU-09                                  |
| `PUT /admin/products/{id}`                     | CU-09                                  |
| `PATCH /admin/products/{id}/status`            | CU-09                                  |
| `POST /admin/products/{id}/images`             | CU-09                                  |
| `DELETE /admin/products/{id}/images/{imageId}` | CU-09                                  |
| `GET /admin/inventory`                         | CU-10                                  |
| `POST /admin/inventory/{productId}/movements`  | CU-10                                  |
| `GET /admin/inventory/{productId}/movements`   | CU-10                                  |
| `PATCH /admin/inventory/{productId}/min-stock` | CU-10                                  |
| `GET /admin/orders`                            | CU-11                                  |
| `GET /admin/orders/{id}`                       | CU-11, CU-12                           |
| `PATCH /admin/orders/{id}/status`              | CU-11                                  |
| `POST /admin/orders/{id}/deliver`              | CU-11                                  |
| `POST /admin/orders/{id}/refund`               | CU-12, CU-14                           |
| `GET /admin/withdrawal-requests`               | CU-14                                  |
| `PATCH /admin/withdrawal-requests/{id}`        | CU-14                                  |
| `GET /admin/settings`                          | CU-15                                  |
| `PUT /admin/settings`                          | CU-15                                  |
