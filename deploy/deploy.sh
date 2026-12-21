#!/usr/bin/env bash
# Script de despliegue idempotente para VPS Ubuntu 24.04 (referencia)
set -euo pipefail

APP_DIR="${APP_DIR:-/var/www/cauchera}"
cd "$APP_DIR"

echo "1/5 Actualizando código..."
git pull --ff-only

echo "2/5 Instalando dependencias..."
npm ci

echo "3/5 Ejecutando migraciones de MySQL..."
npm run db:migrate

echo "4/5 Compilando frontend productivo..."
npm run build

echo "5/5 Recargando backend con PM2..."
pm2 startOrReload deploy/ecosystem.config.cjs --update-env
pm2 save

echo "Verificando /api/v1/health..."
curl -fsS http://127.0.0.1:3000/api/v1/health
echo ""
echo "Despliegue completado."
