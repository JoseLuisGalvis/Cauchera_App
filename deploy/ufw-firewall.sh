#!/usr/bin/env bash
# Plantilla UFW para VPS Ubuntu 24.04 — solo SSH (22), HTTP (80) y HTTPS (443)
set -euo pipefail

sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 22/tcp comment 'SSH'
sudo ufw allow 80/tcp comment 'HTTP (redirect a HTTPS)'
sudo ufw allow 443/tcp comment 'HTTPS'
sudo ufw --force enable
sudo ufw status verbose
