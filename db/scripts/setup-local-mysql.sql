-- Script de preparación única para MySQL 8 local en Windows (ejecutar como root en MySQL Workbench o CLI)
-- Reemplazá las contraseñas [[DATO: ...]] antes de ejecutar y copiá las mismas en cauchera/.env

CREATE DATABASE IF NOT EXISTS cauchera_dev
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

CREATE DATABASE IF NOT EXISTS cauchera_test
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

-- Usuario de la aplicación: SIN permisos DDL (Sección 14 — Seguridad)
CREATE USER IF NOT EXISTS 'cauchera_app'@'localhost' IDENTIFIED BY 'MiCauchoApp2026!';
CREATE USER IF NOT EXISTS 'cauchera_app'@'127.0.0.1' IDENTIFIED BY 'MiCauchoApp2026!';

GRANT SELECT, INSERT, UPDATE, DELETE ON cauchera_dev.* TO 'cauchera_app'@'localhost';
GRANT SELECT, INSERT, UPDATE, DELETE ON cauchera_dev.* TO 'cauchera_app'@'127.0.0.1';
GRANT SELECT, INSERT, UPDATE, DELETE ON cauchera_test.* TO 'cauchera_app'@'localhost';
GRANT SELECT, INSERT, UPDATE, DELETE ON cauchera_test.* TO 'cauchera_app'@'127.0.0.1';

-- Usuario exclusivo para ejecutar migraciones (npm run db:migrate)
CREATE USER IF NOT EXISTS 'cauchera_migrator'@'localhost' IDENTIFIED BY 'MiCauchoMig2026!';
CREATE USER IF NOT EXISTS 'cauchera_migrator'@'127.0.0.1' IDENTIFIED BY 'MiCauchoMig2026!';

GRANT ALL PRIVILEGES ON cauchera_dev.* TO 'cauchera_migrator'@'localhost';
GRANT ALL PRIVILEGES ON cauchera_dev.* TO 'cauchera_migrator'@'127.0.0.1';
GRANT ALL PRIVILEGES ON cauchera_test.* TO 'cauchera_migrator'@'localhost';
GRANT ALL PRIVILEGES ON cauchera_test.* TO 'cauchera_migrator'@'127.0.0.1';

FLUSH PRIVILEGES;

USE cauchera_dev;

-- 1. admins
SELECT * FROM admins LIMIT 100;

-- 2. audit_logs
SELECT * FROM audit_logs LIMIT 100;

-- 3. brands
SELECT * FROM brands LIMIT 100;

-- 4. business_settings
SELECT * FROM business_settings LIMIT 100;

-- 5. inventory
SELECT * FROM inventory LIMIT 100;

-- 6. inventory_movements
SELECT * FROM inventory_movements LIMIT 100;

-- 7. order_items
SELECT * FROM order_items LIMIT 100;

-- 8. order_status_history
SELECT * FROM order_status_history LIMIT 100;

-- 9. orders
SELECT * FROM orders LIMIT 100;

-- 10. payments
SELECT * FROM payments LIMIT 100;

-- 11. product_images
SELECT * FROM product_images LIMIT 100;

-- 12. products
SELECT * FROM products LIMIT 100;

-- 13. schema_migrations
SELECT * FROM schema_migrations LIMIT 100;

-- 14. sessions
SELECT * FROM sessions LIMIT 100;

-- 15. webhook_events
SELECT * FROM webhook_events LIMIT 100;

-- 16. withdrawal_requests
SELECT * FROM withdrawal_requests LIMIT 100;
