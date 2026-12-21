# Bocetos de Baja Fidelidad (Wireframes) — Mi Caucho

**Proyecto:** Mi Caucho — Plataforma eCommerce para Cauchera (`cauchera`)  
**Versión:** 1.0 (Etapa E1)  
**Alineación obligatoria:** Sección 10 (UX/UI, sistema visual, breakpoints Bootstrap, mobile-first desde 360 px, WCAG 2.1 AA, objetivos táctiles ≥ 44 × 44 px, anillo foco 3 px `--brand-accent`).

---

## Convenciones transversales (en todas las vistas)

- **Aviso fijo superior (modo académico):** `"Sitio de demostración — los pagos se procesan en entorno de prueba"` (discreto, alto contraste).
- **Navbar fija (`sticky-top`):** Logo SVG + "Mi Caucho" | enlaces `Inicio`, `Cauchos` | botón tema sol/luna (`44×44 px`) | selector `ES/EN` (`44×44 px`) | botón carrito con badge numérico y pulso al sumar (`44×44 px`). En `< 992 px`, menú hamburguesa.
- **Banner Cookies (primera visita):** Fijo inferior no intrusivo: aviso de cookie técnica y `localStorage` + enlace `/cookies` + botón `"Entendido"`.
- **Footer (3 columnas en escritorio, apiladas en móvil):** (1) Marca y descripción, (2) Navegación, (3) Contacto, redes y WhatsApp. Franja inferior: **Botón de Arrepentimiento**, Términos, Privacidad, Cookies, Defensa del Consumidor, razón social y CUIT.

---

## 1. Home (`/`)

### Móvil (`360 px`)

```text
+----------------------------------+
| [Aviso demo: pagos en pruebas]   |
+----------------------------------+
| [≡]  [Logo] Mi Caucho  [☀][ES][🛒2]|
+----------------------------------+
|        HERO (Foto local WebP)    |
|  Cauchos de confianza en CABA    |
|  Pago online · Retiro en el local|
|  [       Ver cauchos        ]    |
+----------------------------------+
|  Buscador rápido por medida      |
|  [ Ancho v ] [ Perfil v ]        |
|  [ Diámetro / Rodado v ]         |
|  [      Buscar medida       ]    |
+----------------------------------+
|  ¿Por qué elegir Mi Caucho?      |
|  [Card] Pago seguro Mercado Pago |
|  [Card] Retiro en local (7 días) |
|  [Card] Stock real verificado    |
+----------------------------------+
|  Cauchos destacados              |
|  +----------------------------+  |
|  | [Foto WebP]  [En stock]    |  |
|  | Bridgestone Turanza ER300  |  |
|  | 205/55 R16 91V             |  |
|  | $ 185.000 (700 bold)       |  |
|  | [        Ver más        ]  |  |
|  +----------------------------+  |
|  (1 columna, apilados)           |
+----------------------------------+
|  [Footer apilado + Arrepentim.]  |
+----------------------------------+
```

### Escritorio (`1280 px`)

```text
+----------------------------------------------------------------------------+
| [Aviso demo: Sitio de demostración — pagos en entorno de prueba]           |
+----------------------------------------------------------------------------+
| [Logo] Mi Caucho      Inicio   Cauchos            [☀/🌙] [ES|EN] [🛒 2]    |
+----------------------------------------------------------------------------+
|  HERO (Foto local WebP fondo oscuro con contraste AA)                      |
|    Cauchos de confianza para tu auto en CABA                               |
|    Pagá online con Mercado Pago y retirá en nuestro local                  |
|    [ Ver cauchos (--brand-accent) ]                                        |
+----------------------------------------------------------------------------+
|  Buscador rápido por medida (tarjeta elevada bajo el hero)                 |
|  [ Ancho v ]   [ Perfil v ]   [ Diámetro v ]   [    Buscar medida    ]     |
+----------------------------------------------------------------------------+
|  [ Pago seguro MP ]      [ Retiro presencial ]      [ Stock real ]         |
+----------------------------------------------------------------------------+
|  Cauchos destacados                                         Ver todos ->   |
|  +--------------+  +--------------+  +--------------+  +--------------+    |
|  | [Foto][Stock]|  | [Foto][Últ.] |  | [Foto][Stock]|  | [Foto][Stock]|    |
|  | Marca Modelo |  | Marca Modelo |  | Marca Modelo |  | Marca Modelo |    |
|  | 205/55 R16   |  | 215/55 R17   |  | 175/65 R14   |  | 225/65 R17   |    |
|  | $ Precio     |  | $ Precio     |  | $ Precio     |  | $ Precio     |    |
|  | [ Ver más ]  |  | [ Ver más ]  |  | [ Ver más ]  |  | [ Ver más ]  |    |
|  +--------------+  +--------------+  +--------------+  +--------------+    |
+----------------------------------------------------------------------------+
|  Col 1: Marca/desc    | Col 2: Navegación      | Col 3: Contacto / WA / IG |
|  [Botón de Arrepentimiento] · Términos · Privacidad · Cookies · CUIT       |
+----------------------------------------------------------------------------+
```

_Notas:_ AOS (`once: true`, 400 ms) solo en esta pantalla y desactivado con `prefers-reduced-motion`. Botón de Arrepentimiento accesible directamente desde la home.

---

## 2. Catálogo (`/productos`)

### Móvil (`360 px`)

```text
+----------------------------------+
| [≡]  [Logo] Mi Caucho  [☀][ES][🛒2]|
+----------------------------------+
| [🔍 Buscar: 205/55 R16, marca...]|
| [⚙ Filtros (2)]  [Orden: Precio v]|
| 12 cauchos encontrados           |
+----------------------------------+
| (Offcanvas al tocar "Filtros")   |
|  Marca [v] | Modelo [v]          |
|  Ancho [v] | Perfil [v] | Rod.[v]|
|  [x] Solo disponibles            |
|  [Limpiar]  [ Ver 12 resultados ]|
+----------------------------------+
|  +----------------------------+  |
|  | [Foto WebP] [Últ. unidades]|  |
|  | Bridgestone Turanza ER300  |  |
|  | 205/55 R16 91V             |  |
|  | $ 185.000                  |  |
|  | [        Ver más        ]  |  |
|  +----------------------------+  |
|  (1 col <576px; 2 cols 576-991px)|
|  [ < 1 2 > ]                     |
+----------------------------------+
```

### Escritorio (`1280 px`)

```text
+----------------------------------------------------------------------------+
| Navbar                                                                     |
+----------------------------------------------------------------------------+
|  Catálogo de cauchos        [🔍 Buscar: 205/55 R16, cubiertas, modelo...]  |
+------------------+---------------------------------------------------------+
| FILTROS (Sidebar)| 16 cauchos encontrados           [Ordenar: Precio v]    |
|                  |                                                         |
| Marca     [ v ]  | +-----------+ +-----------+ +-----------+ +-----------+ |
| Modelo    [ v ]  | | [Foto]    | | [Foto]    | | [Foto]    | | [Foto]    | |
| Ancho     [ v ]  | | [En stock]| | [Últimas] | | [Sin stk] | | [En stock]| |
| Perfil    [ v ]  | | Marca Mod | | Marca Mod | | Marca Mod | | Marca Mod | |
| Diámetro  [ v ]  | | 205/55R16 | | 215/55R17 | | 225/40R18 | | 175/65R14 | |
| [x] Solo disp.   | | $ Precio  | | $ Precio  | | $ Precio  | | $ Precio  | |
|                  | | [Ver más] | | [Ver más] | | [Ver más] | | [Ver más] | |
| [Limpiar filtros]| +-----------+ +-----------+ +-----------+ +-----------+ |
|                  |                    (4 columnas >= 992px)                |
+------------------+---------------------------------------------------------+
```

_Notas:_ Skeletons mientras carga; estado vacío con botón `"Limpiar filtros"`; filtros reflejados en la URL (`?brand=...&width=...`).

---

## 3. Ficha técnica (`/cauchos/:slug`)

### Móvil (`360 px`)

```text
+----------------------------------+
| Navbar                           |
+----------------------------------+
| Inicio › Cauchos › Turanza ER300 |
| +------------------------------+ |
| |   [Galería principal WebP]   | |
| |   (miniaturas debajo)        | |
| +------------------------------+ |
| Bridgestone Turanza ER300        |
| 205/55 R16 91V  [Últ. unidades]  |
| $ 185.000  (IVA incluido)        |
|                                  |
| [WhatsApp: Consultá por este]    |
| [☎ Llamanos] Lun-Vie 8-19 / Sáb  |
|                                  |
| Especificaciones técnicas        |
|  Ancho: 205 mm | Perfil: 55 %    |
|  Diámetro: R16 | Carga: 91       |
|  Velocidad: V  | Const.: Radial  |
|  Aplicación: Auto sedán          |
|                                  |
| ¿Qué significa la medida?        |
|  205 mm · 55 % · R16" · 615 kg   |
|  · hasta 240 km/h                |
|                                  |
| Descripción comercial propia     |
| Vehículos compatibles (si existe)|
|  "Verificá en el lateral..."     |
+----------------------------------+
| [BARRA INFERIOR FIJA (sticky)]   |
| $ 185.000  [- 2 +] [Agregar 🛒]  |
+----------------------------------+
```

### Escritorio (`1280 px`)

```text
+----------------------------------------------------------------------------+
| Navbar                                                                     |
+----------------------------------------------------------------------------+
| Inicio › Cauchos › Bridgestone Turanza ER300                               |
+-----------------------------------+----------------------------------------+
|  [ Foto principal WebP ]          | Bridgestone                            |
|                                   | Turanza ER300 — 205/55 R16 91V         |
|  [thumb1] [thumb2] [thumb3]       | [Insignia: En stock / Últimas / Sin]   |
|                                   | $ 185.000  (Precio final IVA incluido) |
|                                   |                                        |
|                                   | Cantidad: [ - ] [ 2 ] [ + ] (máx. 8)   |
|                                   | [    Agregar al carrito (--accent)   ] |
|                                   |                                        |
|                                   | [💬 Consultá por WhatsApp] [☎ Llamanos]|
|                                   | Horarios: Lun–Vie 8–19 h · Sáb 8–13 h  |
+-----------------------------------+----------------------------------------+
|  Especificaciones técnicas (sin   | ¿Qué significa la medida? (tabla       |
|  campos vacíos)                   | automática desde tireIndexes.js)       |
|  Ancho | Perfil | Rodado | Carga  | 205 mm · 55% · Radial 16" · 615 kg     |
|  Velocidad | Construcción | Uso   | · 240 km/h                             |
+-----------------------------------+----------------------------------------+
|  Descripción                      | Vehículos compatibles (guía orient.)   |
|  Texto propio de Mi Caucho        | (solo si hay dato + aviso de manual)   |
+-----------------------------------+----------------------------------------+
```

---

## 4. Carrito (Offcanvas y `/carrito`)

### Móvil (`360 px` — Offcanvas pantalla completa / `/carrito`)

```text
+----------------------------------+
| Tu carrito (2)              [✕]  |
+----------------------------------+
| [⚠ Aviso amarillo si cambió      |
|  precio o stock al revalidar]    |
+----------------------------------+
| +------------------------------+ |
| | [Foto] Turanza ER300         | |
| | 205/55 R16 91V  [🗑 Quitar]  | |
| | [- 2 +]           $ 370.000  | |
| +------------------------------+ |
| (Toast: "Quitado" [Deshacer 5s]) |
+----------------------------------+
| Total (IVA inc.)      $ 370.000  |
| Retiro en local CABA (sin envío) |
| [      Ir al checkout       ]    |
| [      Seguir comprando     ]    |
+----------------------------------+
```

### Escritorio (`1280 px` — Página `/carrito`; en offcanvas: panel lateral derecho)

```text
+----------------------------------------------------------------------------+
| Navbar                                                                     |
+----------------------------------------------------------------------------+
|  Tu carrito                                                                |
|  [⚠ Banner amarillo en ítem afectado si cambió precio o stock al abrir]    |
+-----------------------------------------------+----------------------------+
| ÍTEMS                                         | RESUMEN                    |
| [Foto] Bridgestone Turanza ER300              | Subtotal (2)    $ 370.000  |
|        205/55 R16 91V · $ 185.000 c/u         | Retiro en local    Gratis  |
|        [ - ] [ 2 ] [ + ]   $ 370.000  [🗑]    | -------------------------- |
| --------------------------------------------- | Total           $ 370.000  |
| [Toast: Producto quitado — Deshacer (5 s)]    | [   Ir al checkout   ]     |
+-----------------------------------------------+----------------------------+
```

---

## 5. Checkout (`/checkout`, una sola página)

### Móvil (`360 px`)

```text
+----------------------------------+
| Navbar                           |
+----------------------------------+
| Finalizar compra                 |
|                                  |
| 1. Tus datos                     |
| Nombre *         [____________]  |
| Apellido *       [____________]  |
| Email *          [____________]  |
|  (error bajo campo al blur)      |
| Teléfono *       [____________]  |
| DNI *            [____________]  |
|                                  |
| 2. Retiro presencial             |
| Av. Parche y Repuesto 1200, CABA |
| Horarios: Lun-Vie 8-19 / Sáb 8-13|
| [Mapa estático -> Google Maps]   |
| Plazo: 7 días corridos desde     |
| "Disponible para retirar".       |
|                                  |
| 3. Resumen del pedido            |
| 2x Turanza ER300       $ 370.000 |
| Total                  $ 370.000 |
| [ ] Acepto Términos y Cond.      |
| [ ] Acepto Política Privacidad   |
|                                  |
| [ Pagar con Mercado Pago (⏳) ]  |
+----------------------------------+
```

### Escritorio (`1280 px` — Resumen fijo a la derecha)

```text
+----------------------------------------------------------------------------+
| Navbar                                                                     |
+----------------------------------------------------------------------------+
| Finalizar compra (sin registro)                                            |
+---------------------------------------------+------------------------------+
| 1. Tus datos                                | 3. RESUMEN (position:sticky) |
| [ Nombre * ]        [ Apellido * ]          | 2x Bridgestone Turanza ER300 |
| [ Email * (type=email) ]                    |    205/55 R16     $ 370.000  |
| [ Teléfono * ]      [ DNI * (numeric) ]     | ---------------------------- |
|                                             | Total (IVA inc.)  $ 370.000  |
| 2. Retiro en el local (única modalidad)     |                              |
| Dirección: Av. Parche y Repuesto 1200, CABA | [ ] Acepto Términos y Cond.  |
| Horarios: Lun–Vie 8–19 h · Sáb 8–13 h       | [ ] Acepto Privacidad        |
| [ Imagen mapa estático -> Google Maps ]     |                              |
| Aviso: 7 días corridos desde aviso de retiro| [ Pagar con Mercado Pago ]   |
+---------------------------------------------+------------------------------+
```

_Notas:_ Al pulsar "Pagar con Mercado Pago", el botón se deshabilita con spinner y envía `Idempotency-Key`. Ante `409`, muestra el detalle de cambios sin perder el carrito.

---

## 6. Estado del pedido (`/pedido/:code?token=`)

### Móvil (`360 px`) y Escritorio (`1280 px` — centrado máx. 840 px)

```text
+---------------------------------------------------+
| Pedido #MC-8K4P9Q2W                               |
|                                                   |
| [Estado A — Pago pendiente (polling c/5s, 2 min)] |
| ⏳ Estamos confirmando tu pago...                 |
|                                                   |
| [Estado B — Pago aprobado / Pagado]               |
| ✅ ¡Pago confirmado!                              |
| +-----------------------------------------------+ |
| |  CÓDIGO DE RETIRO                             | |
| |     K 7 M 9 P 3 Q 4     [ 📋 Copiar ]         | |
| |  Presentá este código + tu DNI al retirar.    | |
| +-----------------------------------------------+ |
|                                                   |
| [Estado C — Pago rechazado (RN-09)]               |
| ❌ El pago fue rechazado.                         |
| [      Reintentar pago con Mercado Pago      ]    |
|                                                   |
| Línea de tiempo:                                  |
|  (●) Pedido creado        18/12 10:30             |
|  (●) Pagado               18/12 10:32             |
|  (○) Preparando pedido                            |
|  (○) Disponible para retirar                      |
|  (○) Entregado                                    |
|                                                   |
| Detalle de ítems y total · Datos de retiro        |
+---------------------------------------------------+
```

---

## Verificación contra la Sección 10

- [x] Mobile-first desde `360 px` con objetivos táctiles ≥ `44 × 44 px`.
- [x] Breakpoints Bootstrap (`<576` 1 col, `576–991` 2 cols, `>=992` 4 cols + sidebar).
- [x] Ficha técnica incluye barra inferior fija móvil, "¿Qué significa la medida?", vehículos compatibles condicional, WhatsApp y `tel:`.
- [x] Carrito con offcanvas (pantalla completa en móvil / lateral en escritorio), deshacer 5 s y aviso amarillo de revalidación.
- [x] Checkout en 1 página con resumen fijo a la derecha en escritorio, validación `blur`, mapa de retiro y spinner anti doble clic.
- [x] Estado del pedido con línea de tiempo, polling 5 s / 2 min, código de retiro grande y copiable, y botón "Reintentar pago".
- [x] Footer de 3 columnas (apiladas en móvil), Botón de Arrepentimiento desde la home, banner de Cookies y aviso de demostración.
