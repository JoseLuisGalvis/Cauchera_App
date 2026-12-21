# Manual Operativo y Guía de Pase a Producción — Mi Caucho (Etapa E12)

---

## 1. Operación diaria (Panel Administrativo)

Accesible en `/admin/login` (sesión `httpOnly` de 30 min por inactividad; bloqueo de 15 min tras 5 intentos fallidos).

1. **Resumen (`/admin`):** revisá cada mañana los indicadores **Requieren atención**, **Retiros vencidos (+7 días)**, **Sin stock** y **Stock bajo**. Cada tarjeta lleva directamente al listado filtrado.
2. **Pedidos (`/admin/orders`):**
   - `PENDING_PAYMENT`: si un cliente reporta haber pagado y el webhook aún no llegó, usá **Verificar pago en MP** (también corre conciliación automática cada 15 min).
   - `PAID` → **Pasar a En preparación** → **Marcar Disponible para retirar** (envía email automático ES/EN con dirección, horarios, mapa y plazo de 7 días corridos).
   - `READY_FOR_PICKUP` → cuando llega el comprador, usá **Registrar entrega** ingresando el **código de retiro de 8 caracteres** y confirmando visualmente el **DNI** → el pedido pasa a `DELIVERED`.
   - **Reembolso total y cancelación:** acción irreversible; emite reembolso en Mercado Pago, registra movimiento `RETURN` en inventario y notifica al cliente.
3. **Arrepentimientos (`/admin/withdrawals`):** revisá las solicitudes enviadas desde `/arrepentimiento` (plazo legal 10 días corridos, Ley 24.240 Art. 34). Si corresponde reembolso, ejecutalo desde el pedido enlazado y actualizá la solicitud a `COMPLETED` con notas.
4. **Cauchos e Inventario (`/admin/products`, `/admin/inventory`):** nunca se eliminan productos (RN-13); se desactivan para preservar pedidos históricos. Todo movimiento de stock (`IN`, `OUT`, `ADJUST`) exige motivo y queda auditado.
5. **Comercio (`/admin/settings`):** actualizá razón social, CUIT, dirección, horarios ES/EN, WhatsApp, redes, máximo por pedido (RN-02) y el interruptor de **Sitio de demostración**.

---

## 2. Tareas automáticas y alertas operativas

| Tarea                       | Frecuencia  | Función                                                                                     |
| --------------------------- | ----------- | ------------------------------------------------------------------------------------------- |
| `reconcilePayments.job.js`  | Cada 15 min | Concilia en Mercado Pago pedidos pendientes > 10 min ante webhooks perdidos                 |
| `cancelUnpaidOrders.job.js` | Cada 15 min | Cancela impagos > 60 min (preservando pagos `in_process`, RN-08)                            |
| `pickupReminders.job.js`    | Cada 1 hora | Envía recordatorio único el día 5 y marca `needs_attention` / Retiro vencido desde el día 8 |

**Alertas automáticas por email:** el backend despacha alertas a `contactEmail` (o `SMTP_FROM_EMAIL`) mediante `backend/src/utils/alerts.js` cuando ocurre un contracargo (`charged_back`), falla un reembolso automático/manual (`needs_attention`) o falla el procesamiento de un webhook.

---

## 3. Respaldo y restauración de MySQL (Probado en local)

### Crear un backup ahora

```bash
npm run db:backup
```

Genera un archivo `backups/cauchera_dev_<fecha>.sql.gz` y elimina automáticamente copias con más de **14 días** de antigüedad (`BACKUP_RETENTION_DAYS=14`).

Para respaldar otra base (ej. `cauchera_test`):

```bash
npm run db:backup -- cauchera_test
```

### Restaurar un backup

```bash
npm run db:restore -- backups/<archivo>.sql.gz cauchera_dev
```

### Programar backup diario automático

- **En Windows (Programador de tareas):** crear una tarea diaria (ej. `03:00`) que ejecute `cmd /c "cd /d C:\Users\Jose\Desktop\cauchera && npm run db:backup"`.
- **En Linux/Ubuntu (cron):**
  ```cron
  0 3 * * * cd /var/www/cauchera && /usr/bin/npm run db:backup >> /var/log/micaucho/backup.log 2>&1
  ```

---

## 4. Monitoreo de salud (`/api/v1/health`)

- Endpoint público: `GET /api/v1/health` → responde `200 OK` (`{"status":"ok","db":"up"}`) cuando Express y MySQL responden, o `503` si la base no está disponible.
- En producción, configurar un monitor HTTP externo gratuito (ej. UptimeRobot / Better Stack) cada 5 minutos con alerta por email ante 2 fallos consecutivos.

---

## 5. Plantillas de referencia para futuro VPS Ubuntu 24.04 (`deploy/`)

Cuando decidas publicar la tienda en un servidor Ubuntu 24.04, la carpeta `deploy/` contiene las configuraciones listas para copiar y completar:

| Archivo                       | Propósito                                                                                                                        |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `deploy/nginx-micaucho.conf`  | Reverse proxy `/api/`, estáticos SPA `frontend/dist`, `/uploads/`, TLS Let's Encrypt y HSTS                                      |
| `deploy/ecosystem.config.cjs` | Proceso PM2 productivo (`micaucho-api`) con reinicio automático y logs                                                           |
| `deploy/ufw-firewall.sh`      | Reglas de firewall UFW dejando abiertos únicamente los puertos `22`, `80` y `443`                                                |
| `deploy/logrotate-micaucho`   | Rotación diaria de logs con retención de 14 días                                                                                 |
| `deploy/deploy.sh`            | Despliegue reproducible (`git pull` → `npm ci` → `npm run db:migrate` → `npm run build` → `pm2 reload` → verificación `/health`) |

---

## 6. Checklist obligatorio de pase a producción real (Go-Live)

Antes de recibir compras con dinero real, completar y verificar cada punto:

- [ ] **Dominio y HTTPS:** dominio propio apuntando al servidor con certificado TLS válido (Let's Encrypt) y redirección HTTP → HTTPS verificada.
- [ ] **Datos reales del comercio:** cargar en `/admin/settings` la razón social real, CUIT, domicilio real de retiro en CABA, horarios, teléfono, WhatsApp, email de contacto y redes (sin ningún `[[DATO]]` ni texto `(demo)`).
- [ ] **Credenciales productivas de Mercado Pago:** reemplazar `MP_ACCESS_TOKEN` de prueba por el de **Producción** únicamente en el `.env` del servidor.
- [ ] **Webhook productivo en Mercado Pago:** registrar `https://<tu-dominio>/api/v1/webhooks/mercadopago` en Mercado Pago Developers, copiar la clave secreta a `MP_WEBHOOK_SECRET` y configurar `MP_NOTIFICATION_URL`.
- [ ] **Correo transaccional Brevo:** verificar dominio/remitente en Brevo y cargar `SMTP_USER` / `SMTP_PASS` reales; confirmar recepción en ES y EN.
- [ ] **Revisión legal profesional:** validar Términos y Condiciones, Política de Privacidad (Ley 25.326), Política de Cookies y flujo del Botón de Arrepentimiento (Ley 24.240 / Res. 424/2020) con un abogado.
- [ ] **Prueba real de bajo monto y reembolso:** publicar un producto de prueba de bajo monto, realizar una compra real con tarjeta propia, verificar webhook → stock → email, emitir el reembolso total desde `/admin/orders` y verificar restitución de stock (`RETURN`).
- [ ] **Desactivar aviso de demostración:** desmarcar _"Mostrar aviso de sitio de demostración"_ en `/admin/settings`.
- [ ] **Respaldos y monitoreo activos:** verificar el cron diario de `npm run db:backup` y el monitor externo sobre `https://<tu-dominio>/api/v1/health`.
