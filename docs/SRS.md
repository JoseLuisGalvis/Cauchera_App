# Especificación de Requisitos de Software (SRS / PPIV)

**Proyecto:** Mi Caucho — Plataforma eCommerce para Cauchera  
**Versión:** 1.0 (Etapa E0)  
**Fecha:** 2026-12-18  
**Referencia base:** Prompt Maestro v3.0 (definitivo)  
**Estado:** Pendiente de validación de Gate E0

---

## 1. Identificación del proyecto

### 1.1 Nombre y contexto

- **Nombre del sistema:** Mi Caucho eCommerce (`cauchera`).
- **Contexto académico y comercial:** Proyecto desarrollado en el marco de _Práctica Profesionalizante IV_ con estándares de arquitectura, seguridad y operación aptos para pasar a uso productivo real sin reescritura (Decisión D1).
- **Comercio destinatario:** Mi Caucho, comercio minorista dedicado a la venta de cauchos (neumáticos) para automóviles en la Ciudad Autónoma de Buenos Aires (CABA), Argentina.
- **Moneda y tributación:** Pesos argentinos (`ARS`), precios finales con IVA incluido.

### 1.2 Objetivos

**Objetivo general**  
Construir una aplicación web eCommerce segura, responsiva y mantenible que permita a los clientes de Mi Caucho descubrir cauchos por medida, verificar disponibilidad real y comprar de forma exclusivamente electrónica a través de Mercado Pago para retirar presencialmente en el local, junto con un panel administrativo para operar catálogo, inventario, pedidos y postventa.

**Objetivos específicos**

1. Brindar un catálogo consultable desde dispositivos móviles (desde 360 px) y escritorio, con búsqueda tolerante de medidas, filtros encadenados y ficha técnica clara.
2. Eliminar la sobreventa mediante validación en checkout y descuento transaccional atómico de stock al aprobarse el pago, con reembolso automático ante conflictos de última unidad.
3. Integrar Mercado Pago Checkout Pro de forma segura (preferencias desde backend, webhook firmado con HMAC-SHA256, idempotencia y conciliación periódica) aceptando únicamente medios de pago electrónicos inmediatos.
4. Automatizar la comunicación transaccional por correo electrónico (Brevo SMTP) en español e inglés a lo largo del ciclo de vida del pedido y el retiro presencial.
5. Proveer un panel administrativo protegido por sesión de servidor y auditoría completa para gestionar productos, existencias, estados de pedidos, reembolsos, arrepentimientos y datos del comercio.
6. Cumplir con lineamientos de seguridad OWASP Top 10, accesibilidad WCAG 2.1 AA, rendimiento (Lighthouse ≥ 90) y normativa vigente de comercio electrónico en Argentina.

### 1.3 Alcance (In-Scope)

- Tienda pública en español (por defecto, término comercial _"cauchos"_) e inglés (_"tires"_), con tema claro/oscuro persistente.
- Catálogo dinámico respaldado en MySQL 8 (16 modelos iniciales Bridgestone y Firestone cargados por seed; extensible a cualquier cantidad).
- Carrito sin registro persistente en `localStorage` con revalidación de precios y stock contra la API.
- Checkout de una sola página sin cuenta de comprador, con pago exclusivo por Mercado Pago Checkout Pro (tarjetas, dinero en cuenta y crédito MP) y retiro presencial en local dentro de 7 días corridos.
- Confirmación de pago exclusivamente vía webhook verificado o conciliación contra la API de Mercado Pago.
- Seguimiento público del pedido mediante código no secuencial y token de acceso.
- Notificaciones transaccionales vía Brevo SMTP (ES/EN) y tareas programadas (cancelación de impagos, conciliación, recordatorio día 5 y vencimiento día 8).
- Panel administrativo con autenticación por sesión de servidor, dashboard operativo, ABM de productos e imágenes WebP, control de inventario con movimientos, flujo completo de pedidos, reembolsos, configuración del comercio y auditoría.
- Marco legal aplicable en Argentina: Botón de Arrepentimiento sin registro, Términos y Condiciones, Política de Privacidad, Política de Cookies con banner informativo, datos del proveedor y aviso de entorno de demostración.

### 1.4 Fuera de alcance (Out-of-Scope / Won't)

No se implementarán ni diseñarán extensiones para:

- Envíos a domicilio, logística de terceros o cálculo de fletes.
- Cuentas/registro de compradores, historial de cliente autenticado o programas de puntos.
- Cupones, códigos promocionales o descuentos automáticos.
- Pago en efectivo, transferencia bancaria, pago al retirar o medios diferidos (`ticket`, `atm`: Rapipago, Pago Fácil, cajeros).
- Servicios de taller (montaje, balanceo, alineación) o reserva de turnos.
- Reserva temporal de stock durante el proceso de pago.
- Facturación electrónica integrada (AFIP/ARCA; la emite el comercio en su sistema externo).
- Multisucursal, multimoneda, reseñas de usuarios, chat en vivo u ORM.

### 1.5 Justificación

El comercio minorista de neumáticos suele perder ventas por falta de visibilidad de medidas y stock real desde el celular, y sufre errores operativos cuando los pedidos se coordinan manualmente. Una tienda enfocada en búsqueda rápida por medida, pago inmediato verificado y retiro organizado en local reduce fricción de compra, evita quiebres de inventario y sienta una base técnica sólida y auditable lista para operación comercial real.

### 1.6 Insumos del negocio y datos pendientes (`[[DATO]]`)

Los valores de demostración se cargan en `business_settings`, `seeds.sql` o `.env` y se reemplazan antes del pase a producción real:

| Insumo                          | Valor demo / estado actual                                                                        | Destino                   |
| ------------------------------- | ------------------------------------------------------------------------------------------------- | ------------------------- |
| Nombre comercial                | Mi Caucho                                                                                         | `business_settings`       |
| Dirección de retiro             | Av. Parche y calle Repuesto 1200, CABA                                                            | `business_settings`       |
| Razón social y CUIT             | `[[DATO: Razón social legal y CUIT real]]` (demo: Mi Caucho · CUIT 30-00000000-0)                 | `business_settings`       |
| Horarios de retiro              | `[[DATO: Horarios reales de atención y retiro]]` (demo: Lun–Vie 8–19 h · Sáb 8–13 h)              | `business_settings`       |
| Teléfono y WhatsApp             | `[[DATO: Teléfono comercial y número WhatsApp real]]` (demo: 011 0000-0000)                       | `business_settings`       |
| Email de contacto               | `[[DATO: Email institucional real]]` (demo: contacto@micaucho.example)                            | `business_settings`       |
| Redes sociales                  | `[[DATO: URLs/usuarios reales de Instagram y Facebook]]` (demo: @micaucho)                        | `business_settings`       |
| Logotipo                        | SVG tipográfico "Mi Caucho" (demo)                                                                | `frontend/src/assets`     |
| Precios y stock iniciales       | `[[DATO: Lista real de precios ARS con IVA y existencias iniciales]]` (demo en `seeds.sql`)       | `seeds.sql` / Panel admin |
| Fotos de los 16 cauchos y local | `[[DATO: Fotografías propias o material de prensa autorizado]]`                                   | Panel admin / `frontend`  |
| Credenciales Mercado Pago       | `[[DATO: Access Token, Public Key y Webhook Secret de Mercado Pago Developers (sandbox y prod)]]` | `.env`                    |
| Credenciales Brevo SMTP         | `[[DATO: Usuario SMTP, API/SMTP Key y remitente verificado en Brevo]]`                            | `.env`                    |
| Dominio productivo              | `[[DATO: Dominio productivo propio con DNS y TLS]]` (demo: micaucho.example)                      | VPS / Nginx / MP          |

---

## 2. Glosario

| Término                              | Definición                                                                                                                                                                                                                                |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Caucho**                           | Término comercial oficial de la interfaz en español para referirse a un neumático/cubierta de automóvil (D2). En inglés se utiliza _tire_. El buscador acepta _neumáticos_ y _cubiertas_ como sinónimos.                                  |
| **Medida del caucho**                | Designación estándar del neumático compuesta por ancho en milímetros, relación de perfil en porcentaje, construcción (`R` = radial), diámetro de llanta/rodado en pulgadas, índice de carga e índice de velocidad (ej. `205/55 R16 91V`). |
| **Índice de carga**                  | Código numérico estandarizado que indica la carga máxima en kilogramos que soporta un caucho a presión recomendada (ej. `91` = 615 kg). Se traduce en frontend mediante tabla estándar `tireIndexes.js`.                                  |
| **Índice de velocidad**              | Letra estandarizada que indica la velocidad máxima sostenida en km/h para la cual fue diseñado el caucho (ej. `V` = 240 km/h).                                                                                                            |
| **SKU**                              | Código único interno de identificación de producto (convención del catálogo inicial: marca `BS`/`FS` + línea + ancho/perfil/rodado).                                                                                                      |
| **Stock disponible**                 | Cantidad actual de unidades vendibles en la tabla `inventory`. No se descuenta al crear un pedido, solo al confirmarse el pago aprobado.                                                                                                  |
| **Stock mínimo (`min_stock`)**       | Umbral configurable por producto. Si `0 < stock <= min_stock`, la tienda muestra "Últimas unidades" y el dashboard lo contabiliza como stock bajo.                                                                                        |
| **Preferencia (Checkout Pro)**       | Recurso creado en la API de Mercado Pago que define ítems, importes en ARS, vencimiento (60 min), medios excluidos y URLs de retorno/notificación, devolviendo un `init_point` de redirección.                                            |
| **Webhook**                          | Notificación HTTP POST enviada por Mercado Pago a `/api/v1/webhooks/mercadopago` ante eventos de pago, verificada mediante firma HMAC-SHA256 (`x-signature`).                                                                             |
| **Conciliación de pagos**            | Tarea programada cada 15 minutos que consulta la API de Mercado Pago por `external_reference` para pedidos pendientes > 10 min, garantizando consistencia ante webhooks perdidos.                                                         |
| **Código de retiro (`pickup_code`)** | Código alfanumérico de 8 caracteres (sin caracteres ambiguos `0/O` ni `1/I`) enviado al comprador al pasar el pedido a _Pagado_ y requerido junto con su DNI para retirar en el local.                                                    |
| **Token de acceso de pedido**        | Secreto aleatorio de 32 bytes entregado al comprador en la URL `/pedido/:code?token=` y almacenado exclusivamente en formato hash en MySQL.                                                                                               |
| **Marca `needs_attention`**          | Indicador operativo en un pedido que exige intervención manual del administrador (por ejemplo, fallo en un reembolso automático RN-06 o recepción de un contracargo `charged_back`).                                                      |
| **Botón de Arrepentimiento**         | Mecanismo legal argentino (Res. SCI 424/2020 y Disp. 954/2025) que permite revocar una compra online sin registro dentro de los 10 días corridos.                                                                                         |
| **`Idempotency-Key`**                | Cabecera única enviada por el cliente en `POST /checkout` para garantizar que reintentos o dobles clics no generen pedidos duplicados.                                                                                                    |

---

## 3. Actores

| ID     | Actor                         | Tipo                       | Descripción y responsabilidades                                                                                                                                                                                                           |
| ------ | ----------------------------- | -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **A1** | **Visitante**                 | Humano (no autenticado)    | Navega la home y el catálogo, busca por medida o sinónimos, aplica filtros, consulta fichas técnicas, lee páginas legales y cambia tema/idioma.                                                                                           |
| **A2** | **Comprador**                 | Humano (no autenticado)    | Visitante que agrega productos al carrito, completa el checkout sin cuenta, abona en Mercado Pago, consulta el estado de su pedido con código + token, retira el pedido con código + DNI y puede enviar una solicitud de arrepentimiento. |
| **A3** | **Administrador**             | Humano (autenticado)       | Operador del comercio con sesión activa en `/admin`. Administra productos, fotos, inventario, pedidos, entregas, reembolsos, arrepentimientos y configuración del comercio.                                                               |
| **A4** | **Mercado Pago**              | Sistema externo            | Pasarela Checkout Pro que emite preferencias, procesa pagos electrónicos inmediatos, envía webhooks firmados, responde consultas de estado de pagos y ejecuta reembolsos totales.                                                         |
| **A5** | **Tareas programadas (Cron)** | Sistema interno            | Jobs automáticos en el backend: `reconcilePayments` (cada 15 min), `cancelUnpaidOrders` (cada 15 min) y `pickupReminders` (recordatorio día 5 y marca "Retiro vencido" día 8).                                                            |
| **A6** | **Brevo SMTP**                | Sistema externo (auxiliar) | Servicio relay SMTP utilizado por el adaptador de correo (`mailer.adapter.js`) para entregar emails transaccionales al comprador y alertas operativas.                                                                                    |

---

## 4. Requisitos Funcionales (RF)

Prioridades según escala **MoSCoW** (_Must_, _Should_, _Could_; los ítems _Won't_ se documentan en la sección 1.4).

### 4.1 Tienda pública — Descubrir y Elegir

| ID        | Prioridad | Descripción                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| --------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **RF-01** | Must      | **Home y buscador rápido:** El sistema debe presentar una página de inicio con imagen hero del local en WebP, título, subtítulo, botón "Ver cauchos", buscador rápido por medida (ancho / perfil / diámetro), bloque de 3 beneficios (pago seguro con Mercado Pago, retiro en el local, stock real) y sección de productos destacados.                                                                                                                                                                                                                                                                                                                                                                                                                            |
| **RF-02** | Must      | **Catálogo de cauchos:** El sistema debe listar los productos activos desde MySQL con paginación (`page`, `limit` ≤ 50). Cada tarjeta debe mostrar foto, marca, modelo, medida formateada (`205/55 R16 91V`), precio final en ARS con IVA, insignia de disponibilidad (_En stock_, _Últimas unidades_ según RN-07, o _Sin stock_) y botón "Ver más". Durante la carga debe mostrar skeletons y ante ausencia de resultados un estado vacío con botón "Limpiar filtros".                                                                                                                                                                                                                                                                                           |
| **RF-03** | Must      | **Filtros encadenados y ordenamiento:** El catálogo debe permitir filtrar por marca, modelo, medida (selects encadenados de ancho, perfil y diámetro alimentados por `GET /filters`), solo disponibles (`inStock`) y ordenar por precio. Los filtros activos deben reflejarse en los parámetros de la URL y en móvil abrirse mediante un offcanvas con botón "Ver N resultados".                                                                                                                                                                                                                                                                                                                                                                                  |
| **RF-04** | Must      | **Búsqueda tolerante y sinónimos:** El buscador del catálogo debe normalizar formatos equivalentes de medida (`205/55R16`, `205 55 16`, `205/55 R16`) y aceptar los términos "cauchos", "neumáticos" y "cubiertas" como sinónimos equivalentes en español (D2).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| **RF-05** | Must      | **Ficha técnica del producto:** En `/cauchos/:slug`, el sistema debe mostrar breadcrumb (`Inicio › Cauchos › producto`), galería de fotos, tabla de especificaciones técnicas (ancho, perfil, diámetro, índice de carga, índice de velocidad, construcción, aplicación; omitiendo campos sin dato), descripción propia, precio, disponibilidad, selector de cantidad, botón "Agregar al carrito" (barra inferior fija en móvil), bloque "¿Qué significa la medida?" calculado con `tireIndexes.js`, bloque orientativo "Vehículos compatibles" (solo si el admin cargó el dato, con aclaración de verificación), botón de WhatsApp con mensaje prellenado (`Hola, consulto por el caucho [modelo] [medida]`) y enlace telefónico `tel:` con horarios de atención. |
| **RF-06** | Must      | **Internacionalización y tema visual:** La interfaz debe soportar español (por defecto) e inglés mediante i18next (`es.json` / `en.json`, sin textos visibles embebidos en código), actualizando `<html lang>` y respetando D2; y tema Claro/Oscuro mediante Bootstrap `data-bs-theme` + tokens CSS. Ambas preferencias deben detectarse en la primera visita (idioma del navegador y `prefers-color-scheme`) y persistir en `localStorage` sin afectar el carrito.                                                                                                                                                                                                                                                                                               |

### 4.2 Carrito

| ID        | Prioridad | Descripción                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| --------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **RF-07** | Must      | **Gestión del carrito:** El sistema debe ofrecer vista de carrito en offcanvas y en página `/carrito`, persistiendo `productId` y `quantity` en `localStorage`. Debe permitir agregar productos, editar cantidades respetando el stock disponible y el máximo configurable por producto/pedido (RN-02), quitar ítems con opción "Deshacer" durante 5 segundos y mostrar subtotales y total actualizado. El ícono de la navbar debe mostrar el contador con un pulso breve al sumar. |
| **RF-08** | Must      | **Revalidación contra el backend:** Al abrir el carrito (offcanvas o página), el sistema debe consultar precios y stock vigentes al backend; si un precio o disponibilidad cambió, debe actualizar la información y marcar visualmente en amarillo los ítems afectados antes de avanzar al checkout.                                                                                                                                                                                |

### 4.3 Checkout, Mercado Pago y Confirmación

| ID        | Prioridad | Descripción                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| --------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **RF-09** | Must      | **Checkout sin registro:** En `/checkout` (una sola página, resumen fijo a la derecha en escritorio), el comprador debe poder ingresar sus datos (nombre, apellido, email, teléfono, DNI con validación al salir del campo y atributos `autocomplete`/`type`/`inputmode`), visualizar la tarjeta de retiro (dirección, horarios, mapa estático enlazado a Google Maps y aviso de plazo de 7 días), revisar el resumen, aceptar Términos y Política de Privacidad, y pulsar "Pagar con Mercado Pago" (botón deshabilitado con spinner tras el primer clic).                                                                                                                                                                                                                                                                                  |
| **RF-10** | Must      | **Creación de pedido y preferencia Checkout Pro:** `POST /api/v1/checkout` debe exigir `Idempotency-Key`, validar datos con Zod `.strict()`, recalcular precios desde MySQL y verificar `stock >= cantidad` y RN-02 sin descontar ni reservar stock (RN-03, RN-04). Ante cambios de precio o stock insuficiente, debe responder `409` con el detalle sin borrar el carrito. Si valida, debe guardar el pedido como _Pendiente de pago_ con copia inmutable de ítems (RN-01), generar código público no secuencial y token aleatorio de 32 bytes (guardando solo su hash), crear la preferencia en Mercado Pago (`ARS`, `external_reference`, `expires: true` a 60 min, excluyendo `ticket` y `atm`, `X-Idempotency-Key` = id de pedido, `back_urls`, `notification_url`), guardar `preference_id` y devolver `code`, `token` e `initPoint`. |
| **RF-11** | Must      | **Webhook verificado y aprobación de pago:** `POST /api/v1/webhooks/mercadopago` debe validar la firma HMAC-SHA256 (`x-signature`) con el SDK oficial (respondiendo `401` + log de seguridad si es inválida), registrar el evento en `webhook_events` de forma idempotente (respondiendo `200` si ya existía), responder `200` de inmediato y procesar consultando el pago real a la API de Mercado Pago, verificando coincidencia de importe y moneda, registrando/actualizando `payments` (`mp_payment_id` único) y, si quedó `approved` y el pedido sigue pendiente, ejecutar en transacción el descuento atómico de stock (RN-05), registrar el movimiento `SALE`, generar `pickup_code` (RN-10), pasar el pedido a _Pagado_ y disparar el email de confirmación. Ningún pedido se confirma por parámetros de `back_urls`.              |
| **RF-12** | Must      | **Conflicto de stock y contracargo:** Si al aprobar un pago falla el descuento atómico de stock por falta de existencias (RN-06), el sistema debe revertir la transacción, solicitar reembolso total a Mercado Pago, pasar el pedido a _Cancelado_ (motivo: sin stock) y enviar email de disculpa. Si el reembolso automático falla o si llega un estado `charged_back`, el pedido debe marcarse `needs_attention = true` con su motivo (`attention_reason`) para gestión inmediata en el dashboard.                                                                                                                                                                                                                                                                                                                                        |
| **RF-13** | Must      | **Seguimiento público del pedido y reintento:** En `/pedido/:code?token=` (`GET /api/v1/orders/:code?token=`), el comprador debe ver la línea de tiempo del pedido y sus datos mínimos. Si el pago está pendiente, debe mostrar "Estamos confirmando tu pago" y reconsultar cada 5 s durante 2 minutos. Si está _Pagado_ o superior, debe mostrar el código de retiro grande y copiable. Si el pago fue rechazado y el pedido sigue _Pendiente de pago_ dentro de la vigencia, debe ofrecer "Reintentar pago" (`POST /api/v1/orders/:code/retry-payment`, RN-09).                                                                                                                                                                                                                                                                           |
| **RF-14** | Must      | **Conciliación y cancelación de impagos:** El sistema debe ejecutar cada 15 minutos: (a) `reconcilePayments`, consultando en Mercado Pago por `external_reference` los pedidos pendientes con más de 10 minutos y aplicando la misma lógica idempotente del webhook; y (b) `cancelUnpaidOrders`, cancelando pedidos _Pendiente de pago_ con más de 60 minutos sin pago o con último pago rechazado/cancelado, manteniendo intactos aquellos cuyo último pago esté `in_process` (RN-08).                                                                                                                                                                                                                                                                                                                                                     |

### 4.4 Comunicaciones transaccionales

| ID        | Prioridad | Descripción                                                                                                                                                                                                                                                                                                                                                                                                                               |
| --------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **RF-15** | Must      | **Emails transaccionales (ES/EN):** Mediante `mailer.adapter.js` (Nodemailer + Brevo SMTP), el sistema debe enviar correos en el idioma correspondiente para: (1) Pago confirmado (con código de retiro), (2) Disponible para retirar (dirección, horarios y plazo de 7 días), (3) Recordatorio de retiro al día 5, (4) Pedido cancelado (incluyendo variante de disculpa RN-06), y (5) Acuse/resolución de solicitud de arrepentimiento. |

### 4.5 Panel administrativo

| ID        | Prioridad | Descripción                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| --------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **RF-16** | Must      | **Autenticación y sesión de administrador:** El panel `/admin` debe protegerse mediante `express-session` almacenado en MySQL (`sessions`), cookie `httpOnly`, `Secure`, `SameSite=Strict`, regeneración de ID al iniciar sesión, vencimiento por 30 minutos de inactividad y bloqueo de cuenta por 15 minutos tras 5 intentos fallidos de login. No existirá registro público; los administradores se crean con `npm run admin:create`.                                                                                                                                                                                                  |
| **RF-17** | Must      | **Dashboard operativo:** `GET /api/v1/admin/dashboard` debe mostrar indicadores en tiempo real: productos activos, productos sin stock, productos con stock bajo (`stock <= min_stock`), pedidos pendientes de pago, pedidos pagados, pedidos con `needs_attention`, pedidos con retiro vencido (> 7 días desde `ready_at`), y total de ventas del día y del mes.                                                                                                                                                                                                                                                                         |
| **RF-18** | Must      | **ABM de productos e imágenes:** El administrador debe poder listar, crear y editar productos con todas sus especificaciones (SKU, slug, marca, modelo, medida, carga, velocidad, construcción, aplicación, descripciones ES/EN, vehículos compatibles ES/EN, precio ARS), activar/desactivar sin borrado físico (RN-13) y subir/eliminar imágenes (validando contenido JPG/PNG/WebP ≤ 5 MB, renombrando y convirtiendo a WebP con `sharp`).                                                                                                                                                                                              |
| **RF-19** | Must      | **Gestión de inventario:** El administrador debe poder consultar existencias y mínimos, registrar movimientos de entrada (`IN`), salida (`OUT`) o ajuste (`ADJUST`) con motivo obligatorio impidiendo stock negativo, modificar `min_stock` y consultar el historial completo de `inventory_movements`.                                                                                                                                                                                                                                                                                                                                   |
| **RF-20** | Must      | **Gestión de pedidos, entrega y reembolsos:** El administrador debe poder listar y filtrar pedidos, consultar su detalle (ítems, pagos, historial de estados), ejecutar exclusivamente las transiciones permitidas de la sección 7 (respondiendo `409` ante transiciones inválidas y guardando cada cambio en `order_status_history`), pasar a _Disponible para retirar_ disparando el email correspondiente, registrar _Entregado_ validando `pickup_code` + DNI del comprador, y cancelar pedidos pagados o disponibles para retirar ejecutando reembolso total vía Mercado Pago y devolución de stock con movimiento `RETURN` (RN-11). |
| **RF-21** | Must      | **Configuración del comercio y auditoría:** El administrador debe poder consultar y actualizar `business_settings` (nombre, razón social, CUIT, dirección, horarios, teléfono/WhatsApp, email, redes, cantidad máxima por pedido). Toda acción administrativa de creación, modificación, cambio de estado o reembolso debe quedar registrada en `audit_logs` (admin, acción, entidad, id, `before`, `after`, IP, fecha UTC).                                                                                                                                                                                                              |

### 4.6 Postventa, Marco Legal y Operación

| ID        | Prioridad | Descripción                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| --------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **RF-22** | Must      | **Botón de Arrepentimiento:** Debe existir un enlace visible desde la home y el footer hacia `/arrepentimiento`, donde el comprador sin registro puede solicitar la revocación dentro de los 10 días corridos desde la compra ingresando código de pedido, email y motivo (`POST /api/v1/withdrawal-requests`, RN-12). En el panel admin, el operador debe poder listar y resolver solicitudes (cancelando con reembolso si no se retiró, o reembolsando tras verificar devolución presencial sin uso si ya se retiró).                                               |
| **RF-23** | Must      | **Páginas legales, cookies y aviso demo:** El sitio debe publicar páginas dedicadas para Términos y Condiciones, Política de Privacidad (Ley 25.326) y Política de Cookies (`/cookies`), mostrar en la primera visita un banner informativo sobre la cookie técnica y `localStorage` con enlace a `/cookies` y botón "Entendido" (persistido), exhibir en el footer razón social, CUIT, domicilio y enlace a Defensa del Consumidor, y mostrar un aviso fijo de "Sitio de demostración — los pagos se procesan en entorno de prueba" mientras esté en modo académico. |
| **RF-24** | Must      | **Seguimiento automático de plazos de retiro:** La tarea `pickupReminders` debe detectar pedidos en estado _Disponible para retirar_ que alcancen el día 5 desde `ready_at` para enviar un email recordatorio único, y a partir del día 8 señalarlos como "Retiro vencido" en el dashboard para decisión del administrador (RN-10).                                                                                                                                                                                                                                   |
| **RF-25** | Should    | **Salud, páginas de sistema y SEO básico:** El backend debe exponer `GET /api/v1/health` validando proceso y conexión a MySQL (`200` / `503`). El frontend debe contar con página 404 con buscador, pantalla de error general con botón "Reintentar", título/descripción por ruta, metadatos Open Graph, `sitemap.xml`, `robots.txt` y datos estructurados JSON-LD `Product` en la ficha técnica.                                                                                                                                                                     |

---

## 5. Requisitos No Funcionales (RNF)

| ID         | Categoría                              | Descripción y meta medible                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ---------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **RNF-01** | **Rendimiento**                        | LCP < 2,5 s en perfil móvil 4G; puntaje Lighthouse ≥ 90 en Rendimiento, Accesibilidad y Buenas Prácticas en Home, Catálogo, Ficha y Checkout. Panel admin cargado bajo demanda (`React.lazy`). Imágenes en WebP con `srcset`, `loading="lazy"` y `width`/`height` declarados.                                                                                                                                                                                                                                                                                                                                                                                                              |
| **RNF-02** | **Responsividad y UX**                 | Diseño mobile-first desde 360 px hasta escritorio (grilla 1 col < 576 px, 2 cols 576–991 px, 4 cols ≥ 992 px). Objetivos táctiles ≥ 44 × 44 px. Anillo de foco visible de 3 px en `--brand-accent`. Recorrido de compra en máximo 3 pantallas (ficha → carrito → checkout). Tablas del panel admin convertidas a tarjetas debajo de 768 px. AOS exclusivamente en la home (`once: true`, 400 ms) y desactivado con `prefers-reduced-motion`.                                                                                                                                                                                                                                               |
| **RNF-03** | **Accesibilidad**                      | Cumplimiento WCAG 2.1 nivel AA (contraste, semántica HTML, etiquetas de formularios, `aria-*`) en tema Claro y Oscuro; navegación completa 100 % operable solo con teclado; 0 violaciones críticas o serias en auditoría `axe`.                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| **RNF-04** | **Seguridad (OWASP Top 10)**           | HTTPS + HSTS; Helmet con CSP restringida al dominio propio y Mercado Pago; contraseñas con `bcrypt` costo 12; sesión `httpOnly`/`Secure`/`SameSite=Strict` + verificación de `Origin` en mutaciones `/admin`; validación Zod `.strict()` en todos los endpoints; SQL 100 % parametrizado con usuario BD sin permisos DDL; prohibido `dangerouslySetInnerHTML`; rate limiting (login 5/15 min, checkout 10/15 min por IP, consulta pedido 60/h, arrepentimiento 5/h); CORS restringido al dominio frontend; tokens públicos de 32 bytes almacenados solo como hash; logs sin contraseñas, tokens ni DNI completos; `npm audit --audit-level=high` en CI; cero datos de tarjeta almacenados. |
| **RNF-05** | **Integridad de datos y concurrencia** | Base de datos MySQL 8 con motor InnoDB y collation `utf8mb4_0900_ai_ci`. Restricciones a nivel motor: `CHECK (stock >= 0)`, `CHECK (price > 0)`, `CHECK (quantity > 0)` y claves foráneas `ON DELETE RESTRICT`. Descuento de stock atómico dentro de transacción `withTransaction` para impedir sobreventa concurrente. Todas las fechas persistidas en UTC (`DATETIME`) y presentadas al usuario en zona horaria de Argentina.                                                                                                                                                                                                                                                            |
| **RNF-06** | **Confiabilidad e idempotencia**       | Prevención de duplicados mediante `Idempotency-Key` en checkout, `X-Idempotency-Key` en Mercado Pago, clave única `event_id` en `webhook_events` y clave única `mp_payment_id` en `payments`. Recuperación automática de webhooks perdidos en ≤ 15 minutos mediante `reconcilePayments`.                                                                                                                                                                                                                                                                                                                                                                                                   |
| **RNF-07** | **Mantenibilidad y Clean Code**        | Backend estructurado en `routes → controller → service → repository` + adaptadores externos (`mercadoPago.adapter.js`, `mailer.adapter.js`); manejo centralizado de errores con `AppError` y `errorHandler`. Identificadores, archivos y commits (Conventional Commits) en inglés; textos visibles únicamente vía `es.json`/`en.json`. ESLint y Prettier en verde en CI. Sin dependencias fuera del stack aprobado.                                                                                                                                                                                                                                                                        |
| **RNF-08** | **Compatibilidad y operación**         | Compatibilidad verificada en versiones actuales de Chrome, Firefox, Safari y Edge, y en navegadores móviles Android e iOS. Entorno local reproducible con Docker Compose (MySQL dev/test). Despliegue objetivo en VPS Ubuntu 24.04 LTS con Nginx, PM2, MySQL 8, Let's Encrypt, firewall (22/80/443) y backup diario con retención de 14 días.                                                                                                                                                                                                                                                                                                                                              |
| **RNF-09** | **Verificabilidad y testing**          | Cobertura de pruebas automatizadas ≥ 80 % en módulos `orders`, `payments` e `inventory`. Suite compuesta por pruebas unitarias (Vitest), integración contra MySQL en Docker (Vitest + Supertest) y E2E (Playwright en 390 px y 1280 px) ejecutadas en GitHub Actions.                                                                                                                                                                                                                                                                                                                                                                                                                      |
| **RNF-10** | **Cumplimiento legal (Argentina)**     | Adecuación funcional a Ley 24.240 (precios finales e información del proveedor), Res. SCI 424/2020 y Disp. 954/2025 (Botón de Arrepentimiento), y Ley 25.326 (Política de Privacidad y consentimiento). Sujeto a validación legal profesional antes del pase a producción comercial real.                                                                                                                                                                                                                                                                                                                                                                                                  |

---

## 6. Reglas de negocio (RN-01 a RN-13)

| ID        | Regla                                                                                                                                                                                                                                                                                                                                                                                                          | Impacto técnico / verificación                                                  |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| **RN-01** | **Precio final y copia inmutable:** Todos los precios son finales en ARS con IVA incluido. Cada línea de `order_items` guarda una copia del SKU, nombre, medida y precio unitario vigente al momento de la compra.                                                                                                                                                                                             | Cambios posteriores en `products` no alteran pedidos existentes.                |
| **RN-02** | **Cantidad máxima:** Máximo 8 unidades por producto y por pedido (valor configurable en `business_settings`).                                                                                                                                                                                                                                                                                                  | Validado en UI (carrito/ficha) y estrictamente en `POST /checkout`.             |
| **RN-03** | **Validación al comprar:** Al crear el pedido, el backend recalcula precios desde MySQL y verifica `stock >= cantidad` por ítem. Si hubo cambios de precio o stock insuficiente, responde `409` con el detalle y el frontend lo muestra sin vaciar el carrito.                                                                                                                                                 | Previene manipulación de precios desde el cliente y compras sin stock.          |
| **RN-04** | **Sin reserva de stock:** Crear un pedido en estado _Pendiente de pago_ no modifica `inventory.stock`.                                                                                                                                                                                                                                                                                                         | Evita bloqueo de stock por carritos abandonados.                                |
| **RN-05** | **Descuento atómico al aprobar:** Al confirmarse un pago `approved`, dentro de una transacción se ejecuta `UPDATE inventory SET stock = stock - ? WHERE product_id = ? AND stock >= ?` por cada ítem, se inserta un movimiento `SALE` y el pedido pasa a _Pagado_.                                                                                                                                             | Garantiza atomicidad ante concurrencia.                                         |
| **RN-06** | **Sin stock al aprobar (conflicto de última unidad):** Si alguna actualización de RN-05 afecta 0 filas, se hace `ROLLBACK`, se solicita reembolso total a Mercado Pago, el pedido pasa a _Cancelado_ (motivo: sin stock) y se envía email de disculpa. Si el reembolso falla, se marca `needs_attention = true`.                                                                                               | Cero sobreventa y resolución automática justa.                                  |
| **RN-07** | **Aviso de escasez:** Cuando `0 < stock <= min_stock`, la tarjeta y la ficha muestran la insignia "Últimas unidades".                                                                                                                                                                                                                                                                                          | Mitiga expectativas frente a RN-06.                                             |
| **RN-08** | **Vencimiento de pedidos impagos:** La preferencia vence a los 60 minutos. Cada 15 minutos, `cancelUnpaidOrders` cancela pedidos _Pendiente de pago_ con más de 60 minutos sin pago o con el último pago rechazado/cancelado. Los pedidos con pago en revisión (`in_process`) NO se cancelan hasta resolución de Mercado Pago.                                                                                 | Mantiene limpio el listado de pedidos sin cancelar pagos legítimos en revisión. |
| **RN-09** | **Pago rechazado:** Un pago `rejected` mantiene el pedido en _Pendiente de pago_; el comprador puede reintentar generando una nueva preferencia desde `/pedido/:code?token=` mientras no haya vencido.                                                                                                                                                                                                         | Recupera ventas ante rechazos temporales de tarjeta.                            |
| **RN-10** | **Retiro presencial y plazos:** El código de retiro (8 caracteres alfanuméricos sin `0/O` ni `1/I`) se genera y envía al pasar a _Pagado_. La entrega exige código + DNI del comprador. El plazo es de 7 días corridos desde _Disponible para retirar_ (`ready_at`): al día 5 se envía recordatorio; al día 8 figura como "Retiro vencido" en el dashboard para que el admin contacte o cancele con reembolso. | Trazabilidad de entrega y gestión ordenada del depósito.                        |
| **RN-11** | **Cancelación de pedido pagado:** Solo el administrador puede cancelar un pedido _Pagado_ o _Disponible para retirar_, lo cual ejecuta reembolso total por Mercado Pago y reingresa el stock con movimiento `RETURN`.                                                                                                                                                                                          | Consistencia financiera y de inventario.                                        |
| **RN-12** | **Botón de Arrepentimiento:** Cualquier comprador puede solicitar revocación sin registro usando código de pedido + email dentro de los 10 días corridos. Si el pedido no fue retirado, el admin cancela con reembolso. Si ya fue retirado, el cliente devuelve los cauchos sin uso en el local y el admin reembolsa tras verificarlos.                                                                        | Cumplimiento legal (Res. SCI 424/2020 y Disp. 954/2025).                        |
| **RN-13** | **Baja lógica de productos:** Desactivar un producto (`is_active = 0`) lo oculta de la tienda pero no lo elimina ni modifica pedidos históricos.                                                                                                                                                                                                                                                               | Preserva integridad referencial (`ON DELETE RESTRICT`) e historial.             |

---

## 7. Restricciones

1. **Decisiones de arquitectura cerradas (D1–D15):** No se reabren ni reemplazan el stack (React + Vite JS ES2022 + Bootstrap 5.3 + React Context + fetch nativo; Node.js LTS + Express + `mysql2/promise` SQL puro + Zod + `express-session` MySQL; MySQL 8 InnoDB; Mercado Pago Checkout Pro con SDK oficial; Brevo SMTP vía Nodemailer; Docker Compose local y VPS Ubuntu 24.04 con Nginx + PM2).
2. **Restricciones de modalidad comercial:** Venta exclusivamente con pago electrónico inmediato (sin `ticket` ni `atm`, sin efectivo/transferencia) y retiro presencial único en CABA (sin envíos ni servicios de taller).
3. **Restricciones de datos:** Prohibido inventar especificaciones técnicas de neumáticos o datos comerciales no provistos; cualquier faltante se marca con `[[DATO: descripción]]`.
4. **Restricciones de proceso y calidad:** Migraciones SQL numeradas aplicadas por script propio (`schema_migrations`), sin librerías externas de migración ni ORM; cobertura ≥ 80 % en módulos críticos; prioridad de resolución de conflictos: `Seguridad > Reglas de negocio > Requisitos > Estética`.
5. **Restricción legal:** Los textos legales generados en el proyecto académico deben ser revisados por un profesional matriculado antes de operar comercialmente con dinero real.

---

## 8. Casos de Uso (CU)

### CU-01 — Explorar, filtrar y buscar cauchos en el catálogo

- **Actor:** Visitante (A1).
- **Requisitos / Reglas:** RF-01, RF-02, RF-03, RF-04, RF-06, RN-01, RN-07.
- **Precondiciones:** La aplicación está accesible y existen productos activos en MySQL.
- **Flujo principal:**
  1. El visitante ingresa a la Home o a `/productos` (o utiliza el buscador rápido por medida desde la Home).
  2. El frontend consulta `GET /api/v1/filters` y `GET /api/v1/products` con los parámetros de la URL mientras muestra skeletons.
  3. El sistema retorna productos activos paginados y opciones válidas de marcas y medidas.
  4. El visitante aplica filtros (marca, modelo, ancho/perfil/diámetro encadenados, solo disponibles, orden por precio) o escribe una consulta de texto/medida.
  5. El frontend actualiza la URL, vuelve a consultar el catálogo y renderiza las tarjetas con insignia de stock.
- **Flujos alternativos:**
  - _FA-01 (Búsqueda tolerante):_ El visitante escribe `205 55 16`, `205/55R16` o `"cubierta 205/55 16"`; el backend normaliza el patrón y sinónimos y devuelve los cauchos coincidentes.
  - _FA-02 (Móvil):_ En anchos `< 992 px`, el visitante abre el offcanvas de filtros, selecciona criterios y pulsa "Ver N resultados".
  - _FA-03 (Sin resultados):_ El sistema muestra un estado vacío con botón "Limpiar filtros" que restablece la búsqueda.
- **Excepciones:**
  - _EX-01:_ Parámetros de filtro inválidos → backend responde `400` y frontend muestra mensaje amigable.
  - _EX-02:_ Error de red o servidor → pantalla/alerta con botón "Reintentar".
- **Postcondiciones:** El visitante visualiza el listado filtrado y sincronizado con la URL.

---

### CU-02 — Consultar ficha técnica de un caucho

- **Actor:** Visitante (A1).
- **Requisitos / Reglas:** RF-05, RF-06, RN-01, RN-02, RN-07.
- **Precondiciones:** El producto existe y está activo (`is_active = 1`).
- **Flujo principal:**
  1. El visitante selecciona un caucho desde el catálogo o accede directamente a `/cauchos/:slug`.
  2. El frontend solicita `GET /api/v1/products/:slug` y `GET /api/v1/settings/public`.
  3. El sistema muestra galería WebP, precio ARS con IVA, insignia de disponibilidad, tabla de especificaciones (omitiendo datos nulos/vacíos), bloque "¿Qué significa la medida?" con equivalencias en kg y km/h desde `tireIndexes.js`, descripción propia y botones de WhatsApp / Llamar con horarios.
  4. Si el producto tiene stock, el visitante puede elegir cantidad (1 hasta `min(stock, max_per_order)`) y pulsar "Agregar al carrito".
- **Flujos alternativos:**
  - _FA-01 (Vehículos compatibles):_ Si `compatible_vehicles_es/en` tiene contenido, se muestra el bloque orientativo con la advertencia de verificación en el lateral del caucho o manual.
  - _FA-02 (Sin stock):_ Se deshabilita el botón de agregar al carrito y se muestra la insignia "Sin stock".
- **Excepciones:**
  - _EX-01 (Producto inexistente o desactivado):_ Backend responde `404` y frontend muestra la página 404 con buscador.
- **Postcondiciones:** El visitante obtuvo la información técnica completa y, opcionalmente, añadió el producto al carrito.

---

### CU-03 — Gestionar carrito de compras y revalidar disponibilidad/precios

- **Actor:** Comprador (A2).
- **Requisitos / Reglas:** RF-07, RF-08, RN-02, RN-03.
- **Precondiciones:** El comprador navega en la tienda con `localStorage` habilitado.
- **Flujo principal:**
  1. El comprador agrega uno o más cauchos desde la ficha técnica; `CartContext` guarda `{ productId, quantity }` en `localStorage` y dispara el pulso en el contador de la navbar.
  2. El comprador abre el carrito (offcanvas o `/carrito`).
  3. El frontend consulta al backend los datos vigentes de los productos en el carrito para revalidar precios, estado activo y stock.
  4. El comprador ajusta cantidades (respetando límite de stock y RN-02) o quita ítems.
  5. El comprador pulsa "Ir al checkout".
- **Flujos alternativos:**
  - _FA-01 (Cambio de precio o stock):_ Si algún precio cambió, un producto se desactivó o su stock disminuyó por debajo de la cantidad elegida, la línea se marca en amarillo con aviso explícito y se ajusta/informa antes de continuar.
  - _FA-02 (Deshacer eliminación):_ Al quitar un ítem, se ofrece un toast/aviso con botón "Deshacer" durante 5 segundos que restaura la línea.
  - _FA-03 (Cambio de tema o idioma):_ El carrito mantiene intactos sus ítems y cantidades tras cambiar idioma/tema o recargar la página.
- **Excepciones:**
  - _EX-01:_ Si el backend no responde al revalidar, se notifica al usuario y se ofrece reintentar antes de habilitar el checkout.
- **Postcondiciones:** El carrito queda consistente con la base de datos y listo para el checkout.

---

### CU-04 — Realizar checkout y generar pago en Mercado Pago

- **Actor:** Comprador (A2), Mercado Pago (A4).
- **Requisitos / Reglas:** RF-09, RF-10, RN-01, RN-02, RN-03, RN-04, D4, D5.
- **Precondiciones:** El carrito contiene al menos un ítem válido.
- **Flujo principal:**
  1. El comprador ingresa a `/checkout`, completa nombre, apellido, email, teléfono y DNI (validados en el evento `onBlur`).
  2. Revisa la tarjeta de retiro (dirección, horarios, mapa y plazo de 7 días) y el resumen de compra, y marca las casillas de Términos y Política de Privacidad.
  3. Pulsa "Pagar con Mercado Pago"; el botón se deshabilita con spinner y envía `POST /api/v1/checkout` con un `Idempotency-Key` único.
  4. El backend valida la entrada (Zod `.strict()`), verifica rate limit, lee precios y stock reales en MySQL, comprueba `stock >= quantity` y máximo por pedido (RN-02, RN-03) sin modificar el stock (RN-04).
  5. El backend crea el pedido (_Pendiente de pago_), `order_items` con snapshot de precio/medida (RN-01), `order_status_history`, genera `public_code` y `access_token` (guardando solo el hash).
  6. El backend invoca `mercadoPago.adapter.js` creando la preferencia Checkout Pro (ARS, vencimiento 60 min, excluyendo `ticket` y `atm`, `X-Idempotency-Key` = id del pedido), guarda `preference_id` y devuelve `{ code, token, initPoint }` (`201`).
  7. El frontend redirige al comprador al `initPoint` de Mercado Pago.
- **Flujos alternativos:**
  - _FA-01 (Doble clic / reintento con misma `Idempotency-Key`):_ El backend detecta la clave idempotente y retorna la respuesta del pedido ya creado sin duplicarlo.
- **Excepciones:**
  - _EX-01 (Stock insuficiente o cambio de precio — RN-03):_ Backend responde `409` con el detalle de cada ítem afectado; el frontend muestra el aviso y conserva el carrito sin perder los datos.
  - _EX-02 (Datos inválidos):_ Backend responde `400` con errores de validación por campo.
  - _EX-03 (Rate limit excedido):_ Backend responde `429`.
  - _EX-04 (Error de comunicación con Mercado Pago):_ El pedido no queda inconsistente y se informa error reintentable al comprador.
- **Postcondiciones:** Existe un pedido _Pendiente de pago_ con `preference_id` asociado y el comprador está en Mercado Pago para completar el abono.

---

### CU-05 — Procesar confirmación de pago (Webhook y Conciliación)

- **Actor:** Mercado Pago (A4), Tareas programadas (A5), Brevo SMTP (A6).
- **Requisitos / Reglas:** RF-11, RF-12, RF-14, RF-15, RN-05, RN-06, RN-10.
- **Precondiciones:** Existe un pedido creado con `external_reference = public_code`.
- **Flujo principal (vía Webhook):**
  1. Mercado Pago envía `POST /api/v1/webhooks/mercadopago` con cabeceras `x-signature` y `x-request-id`.
  2. El backend valida la firma HMAC-SHA256 con el SDK oficial.
  3. Inserta el evento en `webhook_events` (`event_id` único) y responde `200` inmediatamente.
  4. Consulta el pago real a la API de Mercado Pago usando el access token del servidor.
  5. Busca el pedido por `external_reference`, verifica coincidencia exacta de importe (`amount == order.total`) y moneda (`ARS`), y registra/actualiza el pago en `payments` (`mp_payment_id` único).
  6. Si el estado en MP es `approved` y el pedido sigue en _Pendiente de pago_, inicia una transacción: ejecuta `UPDATE inventory SET stock = stock - ? WHERE product_id = ? AND stock >= ?` para cada ítem, registra movimientos `SALE` en `inventory_movements`, genera `pickup_code` (8 chars sin `0/O`, `1/I`), cambia el pedido a _Pagado_ y escribe en `order_status_history`.
  7. Envía el email "Pago confirmado" con el código de retiro vía Brevo.
- **Flujos alternativos:**
  - _FA-01 (Webhook duplicado):_ `event_id` ya existe en `webhook_events` → responde `200` y finaliza sin reprocesar.
  - _FA-02 (Conciliación periódica):_ Si el webhook se perdió, `reconcilePayments.job.js` (cada 15 min) consulta pedidos pendientes > 10 min por `external_reference` en Mercado Pago y ejecuta los pasos 5 a 7.
  - _FA-03 (Pago `in_process` / `pending` / `rejected`):_ Se actualiza `payments` según el mapeo de estados de la sección 7; el pedido permanece en _Pendiente de pago_.
  - _FA-04 (Contracargo `charged_back`):_ El pago pasa a _Reembolsado_ y el pedido se marca `needs_attention = true` con motivo.
- **Excepciones:**
  - _EX-01 (Firma inválida):_ Responde `401` y registra log de seguridad; no modifica datos.
  - _EX-02 (Importe o moneda no coinciden):_ Registra alerta de seguridad/error en `webhook_events` y no aprueba el pedido.
  - _EX-03 (Sin stock al aprobar — RN-06):_ Se revierte la transacción, se solicita reembolso total a Mercado Pago, el pedido pasa a _Cancelado_ (motivo: sin stock) y se envía email de disculpa. Si falla el reembolso, el pedido queda con `needs_attention = true`.
- **Postcondiciones:** El stock, el pago, el estado del pedido y el historial quedan sincronizados sin duplicidad ni sobreventa.

---

### CU-06 — Consultar estado del pedido y reintentar pago rechazado

- **Actor:** Comprador (A2), Mercado Pago (A4).
- **Requisitos / Reglas:** RF-13, RN-09, RN-10.
- **Precondiciones:** El comprador posee el enlace `/pedido/:code?token=` (obtenido tras el checkout o desde los retornos de Mercado Pago).
- **Flujo principal:**
  1. El comprador accede a `/pedido/:code?token=`.
  2. El frontend solicita `GET /api/v1/orders/:code?token=`.
  3. El backend verifica el hash del token contra `orders.access_token_hash` y devuelve datos mínimos del pedido, línea de tiempo y estado de pago.
  4. Si el pedido está _Pagado_, _Preparando pedido_ o _Disponible para retirar_, se muestra el código de retiro grande con botón "Copiar".
- **Flujos alternativos:**
  - _FA-01 (Pago aún pendiente tras volver de MP):_ Se muestra "Estamos confirmando tu pago" y el frontend reconsulta cada 5 s durante hasta 2 minutos.
  - _FA-02 (Pago rechazado — RN-09):_ Si el último pago está rechazado y el pedido sigue _Pendiente de pago_ sin vencer, se muestra el botón "Reintentar pago", que invoca `POST /api/v1/orders/:code/retry-payment` para obtener una nueva preferencia y redirigir a Mercado Pago.
- **Excepciones:**
  - _EX-01 (Token ausente o incorrecto / código inexistente):_ El backend responde `404` (sin revelar existencia del pedido).
  - _EX-02 (Reintento sobre pedido ya pagado o cancelado):_ Backend responde `409`.
- **Postcondiciones:** El comprador conoce el estado verificado de su pedido desde el backend (nunca desde parámetros de `back_urls`).

---

### CU-07 — Cancelar automáticamente pedidos impagos vencidos

- **Actor:** Tareas programadas (A5).
- **Requisitos / Reglas:** RF-14, RN-08.
- **Precondiciones:** Job `cancelUnpaidOrders` programado cada 15 minutos.
- **Flujo principal:**
  1. El job busca pedidos en estado _Pendiente de pago_ con `created_at` anterior a 60 minutos cuyo último pago no exista o esté en estado `rejected` o `cancelled`.
  2. Para cada pedido encontrado, cambia su estado a _Cancelado_, registra la transición en `order_status_history` con actor `SYSTEM` y motivo de vencimiento impago.
- **Flujos alternativos:**
  - _FA-01 (Pago `in_process`):_ El pedido es excluido de la cancelación y se mantiene en espera de resolución de Mercado Pago.
- **Excepciones:**
  - _EX-01:_ Ante fallo transitorio de BD, se registra el error con Pino sin interrumpir el proceso y se reintenta en la siguiente corrida.
- **Postcondiciones:** Los pedidos vencidos impagos quedan cerrados como _Cancelado_ sin tocar el inventario.

---

### CU-08 — Autenticarse en el panel administrativo

- **Actor:** Administrador (A3).
- **Requisitos / Reglas:** RF-16, RNF-04.
- **Precondiciones:** Existe una cuenta admin activa creada previamente mediante `npm run admin:create`.
- **Flujo principal:**
  1. El administrador ingresa a `/admin/login` e introduce email y contraseña.
  2. El frontend envía `POST /api/v1/admin/auth/login`.
  3. El backend verifica rate limit (5/15 min), valida credenciales con `bcrypt`, comprueba que la cuenta no esté bloqueada (`locked_until`) y esté activa.
  4. Reinicia `failed_attempts = 0`, actualiza `last_login_at`, regenera el ID de sesión, guarda la sesión en MySQL y emite cookie `httpOnly`, `Secure`, `SameSite=Strict`.
  5. Redirige al dashboard administrativo.
- **Flujos alternativos:**
  - _FA-01 (Cierre de sesión):_ `POST /api/v1/admin/auth/logout` destruye la sesión en MySQL y limpia la cookie.
  - _FA-02 (Inactividad):_ Pasados 30 minutos sin actividad, la sesión expira y cualquier ruta admin retorna `401`.
- **Excepciones:**
  - _EX-01 (Credenciales incorrectas):_ Incrementa `failed_attempts`; al llegar a 5 intentos fallidos establece `locked_until = NOW() + 15 min` y responde error genérico (`401`/`423`) sin revelar si el email existe.
  - _EX-02 (Acceso sin sesión a rutas `/admin/*`):_ Middleware de autenticación responde `401`.
- **Postcondiciones:** Sesión administrativa autenticada y auditable.

---

### CU-09 — Administrar catálogo de productos e imágenes

- **Actor:** Administrador (A3).
- **Requisitos / Reglas:** RF-18, RF-21, RN-01, RN-13.
- **Precondiciones:** Administrador autenticado con sesión válida.
- **Flujo principal:**
  1. El administrador accede a la sección Productos del panel (`/admin/products`).
  2. Crea o edita un producto (`POST` / `PUT /api/v1/admin/products`) completando SKU, slug, marca, modelo, especificaciones, descripciones ES/EN, vehículos compatibles opcionales y precio ARS (> 0).
  3. Sube una o más imágenes (`POST /api/v1/admin/products/:id/images`); el backend valida tipo real (JPG/PNG/WebP) y tamaño ≤ 5 MB, convierte a WebP con `sharp` y guarda el archivo renombrado y su registro en `product_images`.
  4. El sistema registra la operación en `audit_logs` con `before`/`after`.
- **Flujos alternativos:**
  - _FA-01 (Activar / Desactivar — RN-13):_ `PATCH /api/v1/admin/products/:id/status` cambia `is_active` sin borrar el producto ni afectar pedidos previos.
  - _FA-02 (Eliminar imagen):_ `DELETE /api/v1/admin/products/:id/images/:imageId` quita la imagen del registro y del almacenamiento.
- **Excepciones:**
  - _EX-01 (SKU o slug duplicado, precio ≤ 0):_ Responde `409` o `400` con detalle de validación.
  - _EX-02 (Archivo inválido o > 5 MB):_ Responde `400` rechazando la carga.
- **Postcondiciones:** El catálogo en MySQL queda actualizado y disponible inmediatamente en la tienda (si está activo).

---

### CU-10 — Gestionar inventario y movimientos de stock

- **Actor:** Administrador (A3).
- **Requisitos / Reglas:** RF-19, RF-21, RN-07.
- **Precondiciones:** Administrador autenticado; el producto existe con su registro en `inventory`.
- **Flujo principal:**
  1. El administrador accede a Inventario (`GET /api/v1/admin/inventory`) visualizando existencias actuales y stock mínimo.
  2. Selecciona un producto y registra un movimiento `IN`, `OUT` o `ADJUST` indicando cantidad y motivo obligatorio (`POST /api/v1/admin/inventory/:productId/movements`).
  3. Dentro de una transacción, el backend actualiza `inventory.stock`, inserta el registro en `inventory_movements` y audita la acción en `audit_logs`.
- **Flujos alternativos:**
  - _FA-01 (Actualizar mínimo):_ `PATCH /api/v1/admin/inventory/:productId/min-stock` ajusta `min_stock` y registra auditoría.
  - _FA-02 (Ver historial):_ `GET /api/v1/admin/inventory/:productId/movements` lista todos los movimientos (`IN`, `OUT`, `ADJUST`, `SALE`, `RETURN`).
- **Excepciones:**
  - _EX-01 (Movimiento dejaría stock < 0):_ La validación y el `CHECK (stock >= 0)` rechazan la operación con `409`/`400`.
- **Postcondiciones:** Existencias actualizadas con trazabilidad completa de cada movimiento.

---

### CU-11 — Gestionar pedidos, preparar, avisar disponibilidad y registrar entrega

- **Actor:** Administrador (A3), Comprador (A2), Brevo SMTP (A6).
- **Requisitos / Reglas:** RF-15, RF-20, RF-21, RN-10.
- **Precondiciones:** Existe un pedido en estado _Pagado_.
- **Flujo principal:**
  1. El administrador consulta el listado de pedidos (`GET /api/v1/admin/orders`) y abre el detalle (`GET /api/v1/admin/orders/:id`), verificando el pago aprobado.
  2. Cambia el estado de _Pagado_ → _Preparando pedido_ (`PATCH /api/v1/admin/orders/:id/status`).
  3. Una vez separados los cauchos, cambia de _Preparando pedido_ → _Disponible para retirar_. El sistema guarda `ready_at`, registra historial/auditoría y envía el email "Disponible para retirar" con dirección, horarios y plazo de 7 días.
  4. El comprador se presenta en el local con su código de retiro y DNI.
  5. El administrador ingresa el código de retiro y confirma la verificación de DNI (`POST /api/v1/admin/orders/:id/deliver`); el pedido pasa a _Entregado_ (`delivered_at`), quedando registrado en historial y auditoría.
- **Flujos alternativos:**
  - _FA-01 (Móvil):_ El administrador realiza el flujo desde celular (360 px) con tablas adaptadas a tarjetas y modales de confirmación.
- **Excepciones:**
  - _EX-01 (Transición no permitida según tabla de estados):_ Backend responde `409`.
  - _EX-02 (Código de retiro incorrecto):_ Backend responde `400`/`409` sin marcar la entrega.
- **Postcondiciones:** El pedido finaliza en estado _Entregado_ con registro completo de actor y timestamps.

---

### CU-12 — Cancelar pedido pagado y emitir reembolso total

- **Actor:** Administrador (A3), Mercado Pago (A4), Brevo SMTP (A6).
- **Requisitos / Reglas:** RF-15, RF-20, RF-21, RN-11.
- **Precondiciones:** Pedido en estado _Pagado_ o _Disponible para retirar_ (incluyendo pedidos con retiro vencido > 7 días).
- **Flujo principal:**
  1. En el detalle del pedido, el administrador selecciona "Cancelar y reembolsar", ingresa el motivo y confirma en el modal de acción irreversible.
  2. El frontend envía `POST /api/v1/admin/orders/:id/refund`.
  3. El backend solicita el reembolso total del `mp_payment_id` a través de `mercadoPago.adapter.js`.
  4. Al confirmarse el reembolso, dentro de una transacción actualiza `payments` a _Reembolsado_, devuelve las cantidades a `inventory.stock`, registra movimientos `RETURN`, pasa el pedido a _Cancelado_, escribe en `order_status_history` y `audit_logs`.
  5. Envía el email "Pedido cancelado" al comprador.
- **Excepciones:**
  - _EX-01 (Fallo en API de reembolso de Mercado Pago):_ No altera stock ni estado del pedido, informa el error al admin y registra el incidente.
  - _EX-02 (Pedido en estado no reembolsable, ej. *Entregado* o ya *Cancelado*):_ Responde `409`.
- **Postcondiciones:** Pago reembolsado en Mercado Pago, pedido _Cancelado_ y stock restituido.

---

### CU-13 — Gestionar recordatorios y vencimientos de retiro

- **Actor:** Tareas programadas (A5), Brevo SMTP (A6), Administrador (A3).
- **Requisitos / Reglas:** RF-15, RF-17, RF-24, RN-10.
- **Precondiciones:** Existen pedidos en estado _Disponible para retirar_ con `ready_at` definido.
- **Flujo principal:**
  1. `pickupReminders.job.js` identifica pedidos en _Disponible para retirar_ con 5 días corridos desde `ready_at` a los que aún no se les envió recordatorio, y les envía el email recordatorio indicando el vencimiento del plazo de 7 días.
  2. Al cumplirse el día 8 desde `ready_at` sin entrega, el pedido queda contabilizado y destacado como "Retiro vencido" en el dashboard del administrador.
  3. El administrador decide contactar al comprador o ejecutar CU-12 (cancelación con reembolso).
- **Postcondiciones:** El cliente es avisado oportunamente y el comercio no pierde visibilidad de mercadería retenida.

---

### CU-14 — Solicitar y resolver arrepentimiento de compra

- **Actor:** Comprador (A2), Administrador (A3), Mercado Pago (A4), Brevo SMTP (A6).
- **Requisitos / Reglas:** RF-15, RF-22, RN-12.
- **Precondiciones:** Existe un pedido realizado dentro de los últimos 10 días corridos.
- **Flujo principal:**
  1. El comprador hace clic en el "Botón de Arrepentimiento" visible desde la home o footer (`/arrepentimiento`).
  2. Ingresa código público de pedido, email utilizado en la compra y motivo opcional (`POST /api/v1/withdrawal-requests`).
  3. El backend valida rate limit (5/h), existencia del pedido con ese email y que esté dentro de los 10 días corridos, registra la solicitud en `withdrawal_requests` (`201`) y envía acuse de recibo por email.
  4. El administrador visualiza la solicitud en `/admin/withdrawal-requests`, la revisa y la resuelve (`PATCH /api/v1/admin/withdrawal-requests/:id`):
     - Si el pedido no fue retirado, ejecuta la cancelación con reembolso y restitución de stock (CU-12).
     - Si el pedido ya fue retirado, coordina la devolución sin uso en el local, verifica el estado de los cauchos y luego procesa el reembolso y la restitución correspondiente.
- **Excepciones:**
  - _EX-01 (Pedido y email no coinciden):_ Responde `404`.
  - _EX-02 (Plazo de 10 días corridos vencido):_ Responde `400` indicando que superó el plazo legal.
- **Postcondiciones:** Solicitud registrada, atendida y auditada conforme a la normativa vigente.

---

### CU-15 — Administrar configuración del comercio y consultar dashboard/auditoría

- **Actor:** Administrador (A3).
- **Requisitos / Reglas:** RF-17, RF-21, RN-02.
- **Precondiciones:** Administrador autenticado.
- **Flujo principal:**
  1. El administrador consulta el dashboard (`GET /api/v1/admin/dashboard`) para monitorear inventario, pedidos, alertas `needs_attention`, retiros vencidos y ventas del día/mes.
  2. Accede a Configuración (`GET /api/v1/admin/settings`) y actualiza datos del comercio (nombre, razón social, CUIT, dirección, horarios, teléfonos, redes o máximo de unidades por pedido) mediante `PUT /api/v1/admin/settings`.
  3. El backend valida los datos, actualiza `business_settings` y registra la modificación en `audit_logs`.
- **Postcondiciones:** Los cambios se reflejan inmediatamente en `GET /api/v1/settings/public` (footer, checkout, WhatsApp, límites).

---

## 9. Criterios de aceptación (Dado / Cuando / Entonces)

| ID        | RF    | Criterio de aceptación                                                                                                                                                                                                                                                                                                                                                                             |
| --------- | ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **CA-01** | RF-01 | **Dado** un visitante en la Home, **cuando** carga la página en móvil (360 px) o escritorio (1280 px), **entonces** visualiza hero WebP, buscador rápido por medida (ancho/perfil/diámetro), 3 beneficios y productos destacados, y al buscar una medida es dirigido al catálogo filtrado.                                                                                                         |
| **CA-02** | RF-02 | **Dado** un catálogo con productos activos en MySQL, **cuando** el visitante abre `/productos`, **entonces** se listan paginados (≤ 50) con precio ARS con IVA y la insignia correcta (_En stock_ si `stock > min_stock`, _Últimas unidades_ si `0 < stock <= min_stock`, _Sin stock_ si `stock = 0`).                                                                                             |
| **CA-03** | RF-03 | **Dado** el visitante en el catálogo, **cuando** selecciona marca, medida encadenada, "Solo disponibles" u orden por precio, **entonces** los filtros se reflejan en la URL, al recargar la página el estado persiste y en `< 992 px` los filtros operan en un offcanvas con "Ver N resultados".                                                                                                   |
| **CA-04** | RF-04 | **Dado** el producto Bridgestone Turanza ER300 `205/55 R16`, **cuando** el visitante busca `205/55R16`, `205 55 16`, `205/55 R16` o `cubiertas 205 55 16`, **entonces** todas las búsquedas devuelven el producto en los resultados.                                                                                                                                                               |
| **CA-05** | RF-05 | **Dado** un producto activo con medida `205/55 R16 91V` y sin campo `compatible_vehicles`, **cuando** el visitante abre `/cauchos/:slug`, **entonces** ve especificaciones no vacías, la tabla "¿Qué significa la medida?" (615 kg y 240 km/h), botón de WhatsApp prellenado, enlace `tel:` y NO se renderiza el bloque de vehículos compatibles.                                                  |
| **CA-06** | RF-06 | **Dado** un visitante con ítems en el carrito, **cuando** cambia el idioma de ES a EN y el tema de Light a Dark y recarga el navegador, **entonces** `<html lang="en">`, todos los textos pasan a inglés ("tires"), el tema permanece Dark y el carrito conserva todos sus ítems.                                                                                                                  |
| **CA-07** | RF-07 | **Dado** un comprador con un producto de stock 10 y `max_per_order = 8`, **cuando** intenta subir la cantidad en el carrito, **entonces** el límite se topa en 8; si quita el ítem, puede restaurarlo pulsando "Deshacer" dentro de los 5 segundos.                                                                                                                                                |
| **CA-08** | RF-08 | **Dado** un comprador con un caucho en el carrito cuyo precio o stock fue modificado desde el panel admin, **cuando** abre el carrito, **entonces** se revalida contra la API, el precio/disponibilidad se actualiza y la línea modificada aparece resaltada en amarillo con aviso.                                                                                                                |
| **CA-09** | RF-09 | **Dado** un comprador en `/checkout`, **cuando** deja un campo obligatorio inválido y sale del campo (`blur`), **entonces** ve el error debajo del campo; cuando completa todo válido, acepta Términos y Privacidad y pulsa "Pagar con Mercado Pago", el botón se deshabilita con spinner.                                                                                                         |
| **CA-10** | RF-10 | **Dado** un `POST /api/v1/checkout` válido con `Idempotency-Key`, **cuando** se ejecuta dos veces con la misma clave (doble clic), **entonces** se crea un único pedido _Pendiente de pago_ sin descontar stock, la preferencia excluye `ticket` y `atm` con vencimiento a 60 min y ambas respuestas devuelven el mismo pedido.                                                                    |
| **CA-11** | RF-10 | **Dado** un carrito cuyo producto bajó de stock o cambió de precio antes del envío, **cuando** se invoca `POST /api/v1/checkout`, **entonces** el backend responde `409` con el detalle de la diferencia y el frontend lo muestra sin borrar el carrito.                                                                                                                                           |
| **CA-12** | RF-11 | **Dado** un webhook de Mercado Pago con firma `x-signature` inválida, **cuando** llega a `POST /api/v1/webhooks/mercadopago`, **entonces** responde `401`, registra log de seguridad y no modifica pedido ni stock.                                                                                                                                                                                |
| **CA-13** | RF-11 | **Dado** un webhook válido con pago `approved` e importe exacto para un pedido pendiente, **cuando** se procesa una o múltiples veces (duplicado), **entonces** el stock se descuenta exactamente una vez con movimiento `SALE`, el pedido pasa a _Pagado_ con `pickup_code` válido (8 chars sin `0/O`, `1/I`) y el webhook repetido responde `200` sin efectos secundarios.                       |
| **CA-14** | RF-12 | **Dado** un producto con stock = 1 y dos pedidos pendientes distintos por 1 unidad cada uno, **cuando** ambos reciben pago `approved`, **entonces** el primero queda _Pagado_ (stock = 0) y el segundo revierte su transacción, dispara reembolso total a Mercado Pago, queda _Cancelado_ (motivo: sin stock) y envía email de disculpa; si el reembolso falla, se marca `needs_attention = true`. |
| **CA-15** | RF-13 | **Dado** un pedido creado con código y token, **cuando** alguien accede a `/pedido/:code` sin token o con token ajeno, **entonces** la API responde `404`; con token válido muestra línea de tiempo, hace polling cada 5 s/2 min si está pendiente, muestra código copiable si está pagado y permite "Reintentar pago" si el último pago fue rechazado.                                            |
| **CA-16** | RF-14 | **Dado** un pedido _Pendiente de pago_ con 65 minutos sin pago (o rechazado) y otro con 65 minutos con pago `in_process`, **cuando** corre `cancelUnpaidOrders`, **entonces** el primero pasa a _Cancelado_ y el segundo permanece _Pendiente de pago_.                                                                                                                                            |
| **CA-17** | RF-14 | **Dado** un pedido pendiente con 12 minutos cuyo webhook se perdió pero cuyo pago ya figura `approved` en Mercado Pago, **cuando** corre `reconcilePayments`, **entonces** procesa el pago y pasa el pedido a _Pagado_ con descuento de stock.                                                                                                                                                     |
| **CA-18** | RF-15 | **Dado** las transiciones a _Pagado_, _Disponible para retirar_, recordatorio día 5, _Cancelado_ y solicitud de arrepentimiento, **cuando** se disparan, **entonces** `mailer.adapter.js` envía el correo correspondiente vía Brevo con plantilla HTML en el idioma del pedido/usuario (ES o EN).                                                                                                  |
| **CA-19** | RF-16 | **Dado** un usuario no autenticado, **cuando** solicita cualquier ruta `/api/v1/admin/*` (excepto login), **entonces** recibe `401`; tras 5 intentos fallidos de login la cuenta se bloquea 15 minutos; tras un login exitoso la cookie es `httpOnly`, `Secure` (en HTTPS) y `SameSite=Strict`.                                                                                                    |
| **CA-20** | RF-17 | **Dado** productos con stock 0, stock bajo, pedidos `needs_attention`, retiros vencidos y ventas pagadas hoy/este mes, **cuando** el admin consulta `GET /api/v1/admin/dashboard`, **entonces** todos los contadores y totales coinciden exactamente con MySQL.                                                                                                                                    |
| **CA-21** | RF-18 | **Dado** un admin autenticado, **cuando** crea un producto con foto JPG/PNG ≤ 5 MB, **entonces** la imagen se valida por contenido y se almacena en WebP; cuando desactiva el producto, desaparece de la tienda pero permanece intacto en pedidos históricos.                                                                                                                                      |
| **CA-22** | RF-19 | **Dado** un producto con stock 5, **cuando** el admin registra una entrada de +4 con motivo, **entonces** el stock pasa a 9 y figura en el historial; cuando intenta una salida de 12, la operación se rechaza manteniendo stock ≥ 0.                                                                                                                                                              |
| **CA-23** | RF-20 | **Dado** un pedido _Pagado_, **cuando** el admin intenta pasarlo directamente a _Entregado_ saltando pasos, **entonces** responde `409`; siguiendo _Pagado → Preparando → Disponible para retirar → Entregado_ (con `pickup_code` válido) todas las transiciones se persisten en `order_status_history` y `audit_logs`.                                                                            |
| **CA-24** | RF-20 | **Dado** un pedido _Pagado_ o _Disponible para retirar_, **cuando** el admin ejecuta `POST /api/v1/admin/orders/:id/refund`, **entonces** se solicita reembolso total en Mercado Pago, el pedido pasa a _Cancelado_, se restituye el stock con movimiento `RETURN` y se notifica al comprador.                                                                                                     |
| **CA-25** | RF-21 | **Dado** un admin que actualiza horarios o `max_per_order` en `PUT /api/v1/admin/settings`, **cuando** un visitante consulta `GET /api/v1/settings/public`, **entonces** recibe los valores actualizados y el cambio consta en `audit_logs` con `before` y `after`.                                                                                                                                |
| **CA-26** | RF-22 | **Dado** un comprador con un pedido de hace 5 días, **cuando** accede al Botón de Arrepentimiento desde la Home sin iniciar sesión y envía código + email, **entonces** se crea la solicitud (`201`) y el admin puede gestionarla en `/admin/withdrawal-requests`; si el pedido tiene 11 días corridos, se rechaza con `400`.                                                                      |
| **CA-27** | RF-23 | **Dado** un visitante en su primera visita, **cuando** carga la tienda, **entonces** ve el banner de Cookies con enlace a `/cookies` y botón "Entendido" (que no reaparece al aceptarlo), el aviso de sitio de demostración, y en el footer los datos del proveedor y enlaces legales.                                                                                                             |
| **CA-28** | RF-24 | **Dado** un pedido en _Disponible para retirar_ hace 5 días y otro hace 8 días, **cuando** corre `pickupReminders`, **entonces** el primero recibe un único email recordatorio y el segundo aparece como "Retiro vencido" en el dashboard.                                                                                                                                                         |
| **CA-29** | RF-25 | **Dado** el backend en ejecución, **cuando** se consulta `GET /api/v1/health`, **entonces** responde `200` si MySQL responde y `503` si la base no está disponible; una ruta inexistente en frontend muestra página 404 con buscador; la ficha técnica incluye JSON-LD `Product`.                                                                                                                  |

---

## 10. Matriz de trazabilidad

Cada requisito funcional cuenta con al menos un criterio de aceptación, caso de uso, endpoint (cuando aplica) y prueba verificable.

| RF        | Reglas (RN)                | Caso de Uso                       | Criterio de Aceptación | Endpoint(s) `/api/v1`                                                                                                                             | Prueba / Verificación                                                                                                        |
| --------- | -------------------------- | --------------------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| **RF-01** | RN-01, RN-07               | CU-01                             | CA-01                  | `GET /products`, `GET /filters`, `GET /settings/public`                                                                                           | E2E (Playwright 390/1280) + Lighthouse Home                                                                                  |
| **RF-02** | RN-01, RN-07, RN-13        | CU-01                             | CA-02                  | `GET /products`                                                                                                                                   | Integración (Supertest) + E2E catálogo 4/2/1                                                                                 |
| **RF-03** | —                          | CU-01                             | CA-03                  | `GET /products`, `GET /filters`                                                                                                                   | Integración + E2E filtros URL y offcanvas móvil                                                                              |
| **RF-04** | —                          | CU-01                             | CA-04                  | `GET /products?q=`                                                                                                                                | Unitarias (normalizador medida/sinónimos) + Integración                                                                      |
| **RF-05** | RN-01, RN-02, RN-07        | CU-02                             | CA-05                  | `GET /products/:slug`, `GET /settings/public`                                                                                                     | Unitarias (`tireIndexes`, `formatTireSize`) + E2E + Lighthouse Ficha                                                         |
| **RF-06** | —                          | CU-01, CU-02, CU-03               | CA-06                  | — (Frontend i18n/Theme)                                                                                                                           | E2E cambio ES/EN y Dark/Light con persistencia + axe                                                                         |
| **RF-07** | RN-02                      | CU-03                             | CA-07                  | `GET /settings/public`                                                                                                                            | Unitarias (`CartContext`/totales) + E2E carrito                                                                              |
| **RF-08** | RN-01, RN-03               | CU-03                             | CA-08                  | `GET /products` / revalidación                                                                                                                    | Integración + E2E cambio admin → aviso en carrito                                                                            |
| **RF-09** | RN-02                      | CU-04                             | CA-09                  | `GET /settings/public`                                                                                                                            | Unitarias (Zod checkout) + E2E teclado/validación + Lighthouse                                                               |
| **RF-10** | RN-01, RN-02, RN-03, RN-04 | CU-04                             | CA-10, CA-11           | `POST /checkout`                                                                                                                                  | Integración (409 precio/stock, Idempotency-Key, sin descuento) + Unitarias                                                   |
| **RF-11** | RN-05, RN-10               | CU-05                             | CA-12, CA-13           | `POST /webhooks/mercadopago`                                                                                                                      | Integración (firma inválida 401, duplicado 200, importe distinto, descuento atómico)                                         |
| **RF-12** | RN-06                      | CU-05                             | CA-14                  | `POST /webhooks/mercadopago`                                                                                                                      | Integración concurrencia última unidad (2 pagos aprobados → 1 Pagado + 1 reembolso/Cancelado)                                |
| **RF-13** | RN-09, RN-10               | CU-06                             | CA-15                  | `GET /orders/:code?token=`, `POST /orders/:code/retry-payment`                                                                                    | Integración (404 sin token/token ajeno, reintento) + E2E                                                                     |
| **RF-14** | RN-08                      | CU-05, CU-07                      | CA-16, CA-17           | Jobs `reconcilePayments`, `cancelUnpaidOrders`                                                                                                    | Integración + Unitarias (impago > 60 min vs `in_process`)                                                                    |
| **RF-15** | RN-06, RN-10, RN-11, RN-12 | CU-05, CU-11, CU-12, CU-13, CU-14 | CA-18                  | Adaptador `mailer.adapter.js`                                                                                                                     | Unitarias (plantillas ES/EN) + Integración (mock SMTP) + verificación Brevo                                                  |
| **RF-16** | —                          | CU-08                             | CA-19                  | `POST /admin/auth/login`, `POST /admin/auth/logout`, `GET /admin/auth/me`                                                                         | Integración (401 sin sesión, bloqueo 5 intentos, cookie flags, CSRF Origin)                                                  |
| **RF-17** | RN-06, RN-07, RN-10        | CU-15                             | CA-20                  | `GET /admin/dashboard`                                                                                                                            | Integración (cálculo de métricas contra MySQL)                                                                               |
| **RF-18** | RN-01, RN-13               | CU-09                             | CA-21                  | `GET/POST /admin/products`, `GET/PUT /admin/products/:id`, `PATCH /admin/products/:id/status`, `POST/DELETE /admin/products/:id/images`           | Integración (ABM, WebP, validación archivo, baja lógica) + E2E admin 360 px                                                  |
| **RF-19** | RN-07                      | CU-10                             | CA-22                  | `GET /admin/inventory`, `POST/GET /admin/inventory/:productId/movements`, `PATCH /admin/inventory/:productId/min-stock`                           | Integración (movimientos, rechazo stock < 0, historial)                                                                      |
| **RF-20** | RN-10, RN-11               | CU-11, CU-12                      | CA-23, CA-24           | `GET /admin/orders`, `GET /admin/orders/:id`, `PATCH /admin/orders/:id/status`, `POST /admin/orders/:id/deliver`, `POST /admin/orders/:id/refund` | Unitarias (máquina de estados) + Integración (409 transición inválida, entrega con código, reembolso + `RETURN`) + E2E móvil |
| **RF-21** | RN-02                      | CU-09..CU-12, CU-15               | CA-25                  | `GET/PUT /admin/settings`                                                                                                                         | Integración (actualización + registro en `audit_logs`)                                                                       |
| **RF-22** | RN-12                      | CU-14                             | CA-26                  | `POST /withdrawal-requests`, `GET/PATCH /admin/withdrawal-requests`                                                                               | Integración (plazo 10 días, rate limit, resolución) + E2E desde Home                                                         |
| **RF-23** | —                          | CU-01, CU-04                      | CA-27                  | `GET /settings/public`                                                                                                                            | E2E (banner Cookies, páginas legales, footer proveedor, aviso demo)                                                          |
| **RF-24** | RN-10                      | CU-13                             | CA-28                  | Job `pickupReminders`                                                                                                                             | Integración (día 5 recordatorio único, día 8 retiro vencido)                                                                 |
| **RF-25** | —                          | CU-01, CU-02                      | CA-29                  | `GET /health`                                                                                                                                     | Integración (`/health` 200/503) + E2E 404 + verificación SEO/JSON-LD                                                         |

---

## 11. Verificación del Gate E0

- [x] Identificación completa del proyecto (nombre, objetivos, alcance, fuera de alcance, justificación e insumos `[[DATO]]`).
- [x] Glosario de dominio y técnico definido.
- [x] Actores identificados (Visitante, Comprador, Administrador, Mercado Pago, Tareas programadas, Brevo SMTP).
- [x] 25 Requisitos Funcionales (`RF-01` a `RF-25`) con prioridad MoSCoW.
- [x] 10 Requisitos No Funcionales (`RNF-01` a `RNF-10`) con metas medibles.
- [x] Reglas de negocio `RN-01` a `RN-13` y restricciones alineadas con D1–D15.
- [x] 15 Casos de Uso (`CU-01` a `CU-15`) con precondiciones, flujo principal, alternativos, excepciones y postcondiciones.
- [x] 29 Criterios de Aceptación (`CA-01` a `CA-29`) en formato Dado / Cuando / Entonces cubriendo el 100 % de los RF.
- [x] Matriz de trazabilidad completa (`RF → RN → CU → CA → Endpoint → Prueba`).
