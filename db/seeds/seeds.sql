-- Mi Caucho — Seed inicial idempotente (Anexo A: 16 modelos — 8 Bridgestone y 8 Firestone)
-- Precios y existencias corresponden a valores de demostración editables desde el panel admin.

SET NAMES utf8mb4;
SET time_zone = '+00:00';

-- 1. Marcas
INSERT INTO brands (name) VALUES
  ('Bridgestone'),
  ('Firestone')
ON DUPLICATE KEY UPDATE name = VALUES(name);

-- 2. Catálogo inicial (16 modelos exactos del Anexo A)
INSERT INTO products (
  sku, slug, brand_id, model, width, profile, rim_diameter,
  load_index, speed_index, construction, application,
  description_es, description_en,
  compatible_vehicles_es, compatible_vehicles_en,
  price, is_active, is_featured
)
VALUES
  (
    'BS-ER370-2155517', 'bridgestone-turanza-er370-215-55-r17-94v',
    (SELECT id FROM brands WHERE name = 'Bridgestone'),
    'Turanza ER370', 215, 55, 17, '94', 'V', 'R', 'Auto sedán',
    'Caucho radial Bridgestone Turanza ER370 en medida 215/55 R17 94V, diseñado para uso diario en autos sedán en ciudad y ruta.',
    'Bridgestone Turanza ER370 radial tire in 215/55 R17 94V size, designed for everyday sedan driving in city and highway conditions.',
    NULL, NULL,
    245000.00, 1, 1
  ),
  (
    'BS-DHPS-2256517', 'bridgestone-dueler-hp-sport-as-225-65-r17-102t',
    (SELECT id FROM brands WHERE name = 'Bridgestone'),
    'Dueler H/P Sport AS', 225, 65, 17, '102', 'T', 'R', 'SUV',
    'Caucho radial Bridgestone Dueler H/P Sport AS en medida 225/65 R17 102T, pensado para vehículos SUV de uso urbano y rutero.',
    'Bridgestone Dueler H/P Sport AS radial tire in 225/65 R17 102T size, intended for SUVs used on urban and highway roads.',
    NULL, NULL,
    279000.00, 1, 1
  ),
  (
    'FS-F600-1756514', 'firestone-f-600-175-65-r14-82t',
    (SELECT id FROM brands WHERE name = 'Firestone'),
    'F-600', 175, 65, 14, '82', 'T', 'R', 'Auto compacto',
    'Caucho radial Firestone F-600 en medida 175/65 R14 82T, opción práctica para autos compactos de circulación urbana.',
    'Firestone F-600 radial tire in 175/65 R14 82T size, a practical choice for compact cars in daily city driving.',
    NULL, NULL,
    118000.00, 1, 1
  ),
  (
    'FS-GTV-1855515', 'firestone-firehawk-gtv-185-55-r15-82v',
    (SELECT id FROM brands WHERE name = 'Firestone'),
    'Firehawk GTV', 185, 55, 15, '82', 'V', 'R', 'Auto',
    'Caucho radial Firestone Firehawk GTV en medida 185/55 R15 82V, orientado a automóviles de pasajeros con rodado 15.',
    'Firestone Firehawk GTV radial tire in 185/55 R15 82V size, tailored for passenger cars equipped with 15-inch rims.',
    NULL, NULL,
    149000.00, 1, 0
  ),
  (
    'FS-FH900-2056015', 'firestone-firehawk-900-205-60-r15-91h',
    (SELECT id FROM brands WHERE name = 'Firestone'),
    'Firehawk 900', 205, 60, 15, '91', 'H', 'R', 'Auto',
    'Caucho radial Firestone Firehawk 900 en medida 205/60 R15 91H, diseñado para automóviles medianos de uso cotidiano.',
    'Firestone Firehawk 900 radial tire in 205/60 R15 91H size, designed for mid-size passenger cars in everyday use.',
    NULL, NULL,
    162000.00, 1, 0
  ),
  (
    'FS-AS-2156516', 'firestone-all-season-215-65-r16-98t',
    (SELECT id FROM brands WHERE name = 'Firestone'),
    'All Season', 215, 65, 16, '98', 'T', 'R', 'Auto / SUV',
    'Caucho radial Firestone All Season en medida 215/65 R16 98T, adecuado para autos y SUV compactos durante todo el año.',
    'Firestone All Season radial tire in 215/65 R16 98T size, suited for passenger cars and compact SUVs throughout the year.',
    NULL, NULL,
    212000.00, 1, 0
  ),
  (
    'FS-F700-1757014', 'firestone-f-700-175-70-r14-84t',
    (SELECT id FROM brands WHERE name = 'Firestone'),
    'F-700', 175, 70, 14, '84', 'T', 'R', 'Auto compacto',
    'Caucho radial Firestone F-700 en medida 175/70 R14 84T, pensado para autos compactos con rodado 14.',
    'Firestone F-700 radial tire in 175/70 R14 84T size, built for compact passenger vehicles with 14-inch wheels.',
    NULL, NULL,
    115000.00, 1, 0
  ),
  (
    'FS-F700-1856015', 'firestone-f-700-185-60-r15-84h',
    (SELECT id FROM brands WHERE name = 'Firestone'),
    'F-700', 185, 60, 15, '84', 'H', 'R', 'Auto',
    'Caucho radial Firestone F-700 en medida 185/60 R15 84H, ideal para automóviles urbanos y de ruta con llanta 15.',
    'Firestone F-700 radial tire in 185/60 R15 84H size, suited for city and highway cars running 15-inch rims.',
    NULL, NULL,
    138000.00, 1, 0
  ),
  (
    'FS-F600-2056515', 'firestone-f-600-205-65-r15-94t',
    (SELECT id FROM brands WHERE name = 'Firestone'),
    'F-600', 205, 65, 15, '94', 'T', 'R', 'Auto',
    'Caucho radial Firestone F-600 en medida 205/65 R15 94T, concebido para vehículos de pasajeros con mayor capacidad de carga en rodado 15.',
    'Firestone F-600 radial tire in 205/65 R15 94T size, suited for passenger cars requiring 94 load rating on 15-inch wheels.',
    NULL, NULL,
    158000.00, 1, 0
  ),
  (
    'FS-DATLT-2357515', 'firestone-destination-at-lt-235-75-r15-104s',
    (SELECT id FROM brands WHERE name = 'Firestone'),
    'Destination A/T LT', 235, 75, 15, '104', 'S', 'R', 'Pick-up / 4x4',
    'Caucho radial Firestone Destination A/T LT en medida 235/75 R15 104S, pensado para pick-ups y vehículos 4x4 de uso mixto.',
    'Firestone Destination A/T LT radial tire in 235/75 R15 104S size, made for pick-ups and 4x4 vehicles in mixed road use.',
    NULL, NULL,
    265000.00, 1, 0
  ),
  (
    'BS-EP150-1856515', 'bridgestone-ecopia-ep150-185-65-r15-88h',
    (SELECT id FROM brands WHERE name = 'Bridgestone'),
    'Ecopia EP150', 185, 65, 15, '88', 'H', 'R', 'Auto',
    'Caucho radial Bridgestone Ecopia EP150 en medida 185/65 R15 88H, orientado a autos de uso diario en ciudad y autopista.',
    'Bridgestone Ecopia EP150 radial tire in 185/65 R15 88H size, intended for daily passenger car commuting.',
    NULL, NULL,
    154000.00, 1, 0
  ),
  (
    'BS-EP150-1956515', 'bridgestone-ecopia-ep150-195-65-r15-91h',
    (SELECT id FROM brands WHERE name = 'Bridgestone'),
    'Ecopia EP150', 195, 65, 15, '91', 'H', 'R', 'Auto',
    'Caucho radial Bridgestone Ecopia EP150 en medida 195/65 R15 91H, opción equilibrada para automóviles medianos de rodado 15.',
    'Bridgestone Ecopia EP150 radial tire in 195/65 R15 91H size, a balanced option for mid-size 15-inch passenger cars.',
    NULL, NULL,
    168000.00, 1, 0
  ),
  (
    'BS-ER300-2055516', 'bridgestone-turanza-er300-205-55-r16-91v',
    (SELECT id FROM brands WHERE name = 'Bridgestone'),
    'Turanza ER300', 205, 55, 16, '91', 'V', 'R', 'Auto sedán',
    'Caucho radial Bridgestone Turanza ER300 en medida 205/55 R16 91V, desarrollado para autos sedán medianos en trayectos urbanos y ruteros.',
    'Bridgestone Turanza ER300 radial tire in 205/55 R16 91V size, developed for mid-size sedans on city and highway trips.',
    NULL, NULL,
    198000.00, 1, 1
  ),
  (
    'BS-T005-2254517', 'bridgestone-turanza-t005-225-45-r17-91w',
    (SELECT id FROM brands WHERE name = 'Bridgestone'),
    'Turanza T005', 225, 45, 17, '91', 'W', 'R', 'Auto sedán',
    'Caucho radial Bridgestone Turanza T005 en medida 225/45 R17 91W, orientado a sedanes de perfil bajo con rodado 17.',
    'Bridgestone Turanza T005 radial tire in 225/45 R17 91W size, tailored for low-profile 17-inch sedans.',
    NULL, NULL,
    259000.00, 1, 0
  ),
  (
    'BS-S001-2254018', 'bridgestone-potenza-s001-225-40-r18-92y',
    (SELECT id FROM brands WHERE name = 'Bridgestone'),
    'Potenza S001', 225, 40, 18, '92', 'Y', 'R', 'Deportivo',
    'Caucho radial Bridgestone Potenza S001 en medida 225/40 R18 92Y, línea orientada a vehículos de perfil deportivo con llanta 18.',
    'Bridgestone Potenza S001 radial tire in 225/40 R18 92Y size, a sporty line made for 18-inch performance vehicles.',
    NULL, NULL,
    315000.00, 1, 0
  ),
  (
    'BS-DHT684-2255518', 'bridgestone-dueler-ht-684-ii-225-55-r18-98h',
    (SELECT id FROM brands WHERE name = 'Bridgestone'),
    'Dueler H/T 684 II', 225, 55, 18, '98', 'H', 'R', 'SUV',
    'Caucho radial Bridgestone Dueler H/T 684 II en medida 225/55 R18 98H, pensado para SUV de uso principal en asfalto.',
    'Bridgestone Dueler H/T 684 II radial tire in 225/55 R18 98H size, built for SUVs primarily driven on paved roads.',
    NULL, NULL,
    296000.00, 1, 0
  )
ON DUPLICATE KEY UPDATE
  model = VALUES(model),
  price = VALUES(price),
  is_featured = VALUES(is_featured);

-- 3. Inventario inicial de demostración (incluye casos normales y stock bajo <= min_stock)
INSERT INTO inventory (product_id, stock, min_stock)
SELECT
  p.id,
  CASE p.sku
    WHEN 'BS-S001-2254018' THEN 3
    WHEN 'FS-DATLT-2357515' THEN 4
    WHEN 'BS-T005-2254517' THEN 2
    ELSE 16
  END AS stock,
  4 AS min_stock
FROM products p
ON DUPLICATE KEY UPDATE
  min_stock = VALUES(min_stock);

-- 4. Configuración del comercio (valores demo Sección 4 — editables desde /admin/settings)
INSERT INTO business_settings (setting_key, setting_value, is_public) VALUES
  ('trade_name', 'Mi Caucho', 1),
  ('legal_name', 'Mi Caucho (demo)', 1),
  ('cuit', '30-00000000-0 (demo)', 1),
  ('address', 'Av. Parche y calle Repuesto 1200, CABA', 1),
  ('maps_url', 'https://maps.google.com/?q=Ciudad+Autonoma+de+Buenos+Aires', 1),
  ('pickup_hours_es', 'Lunes a viernes 8 a 19 h · Sábados 8 a 13 h (demo)', 1),
  ('pickup_hours_en', 'Monday to Friday 8 AM–7 PM · Saturdays 8 AM–1 PM (demo)', 1),
  ('phone', '011 0000-0000', 1),
  ('whatsapp', '5491100000000', 1),
  ('contact_email', 'contacto@micaucho.example', 1),
  ('instagram_url', 'https://instagram.com/micaucho', 1),
  ('facebook_url', 'https://facebook.com/micaucho', 1),
  ('max_units_per_order', '8', 1),
  ('demo_mode', 'true', 1)
ON DUPLICATE KEY UPDATE
  setting_value = VALUES(setting_value),
  is_public = VALUES(is_public);
