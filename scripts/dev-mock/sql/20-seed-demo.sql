-- Local dev only (docker-compose.dev.yml). Never run against Supabase.
--
-- Demo inventory for the mock user, shaped to exercise every UI state:
--   * 6 folders (one nested), varied sizes, plus items with no folder
--   * low-stock items (quantity <= min_quantity), including quantity 0
--   * "missing info" items: no image, price 0, or empty SKU
--   * created_at / updated_at spread over the last ~60 days (charts, "recently added")
--   * images are inline SVG data URIs (no network, no third-party assets)

DO $$
DECLARE
  uid CONSTANT UUID := '00000000-0000-0000-0000-000000000001';
BEGIN
  INSERT INTO folders (id, name, parent_id, color, created_at, user_id) VALUES
    ('10000000-0000-0000-0000-000000000001', 'Kitchen',      NULL, '#4F5BD5', NOW() - INTERVAL '58 days', uid),
    ('10000000-0000-0000-0000-000000000002', 'Garage',       NULL, '#4F5BD5', NOW() - INTERVAL '55 days', uid),
    ('10000000-0000-0000-0000-000000000003', 'Office',       NULL, '#4F5BD5', NOW() - INTERVAL '50 days', uid),
    ('10000000-0000-0000-0000-000000000004', 'Electronics',  NULL, '#4F5BD5', NOW() - INTERVAL '41 days', uid),
    ('10000000-0000-0000-0000-000000000005', 'Camping gear', NULL, '#4F5BD5', NOW() - INTERVAL '30 days', uid),
    ('10000000-0000-0000-0000-000000000006', 'Cables',
      '10000000-0000-0000-0000-000000000004',                    '#4F5BD5', NOW() - INTERVAL '20 days', uid);
END $$;

WITH f AS (
  SELECT name, id FROM folders WHERE user_id = '00000000-0000-0000-0000-000000000001'
),
seed (name, description, qty, min_qty, price, sku, folder, tags, has_image, days_ago) AS (
  VALUES
  -- Kitchen
  ('Chef''s knife 8"',        'Stainless steel chef''s knife with a wooden handle.', 4, 2,  89.00, 'KIT-001', 'Kitchen', ARRAY['kitchen','tools'],         true,  57),
  ('Cast iron skillet',       '12-inch pre-seasoned cast iron skillet.',              2, 1,  45.50, 'KIT-002', 'Kitchen', ARRAY['kitchen','cookware'],      true,  52),
  ('Espresso beans 1kg',      'Medium roast whole beans.',                            1, 3,  24.90, 'KIT-003', 'Kitchen', ARRAY['kitchen','consumable'],    true,  12),
  ('Dish soap',               'Refill bottle, 1L.',                                   0, 2,   4.20, 'KIT-004', 'Kitchen', ARRAY['cleaning','consumable'],   false,  6),
  ('Glass storage jars',      'Set of 6 airtight jars.',                             12, 4,  32.00, 'KIT-005', 'Kitchen', ARRAY['kitchen','storage'],       true,  44),
  ('Stand mixer',             '5-quart tilt-head stand mixer.',                       1, 0, 329.00, 'KIT-006', 'Kitchen', ARRAY['kitchen','appliance'],     true,  38),
  ('Paper towels',            '12-roll pack.',                                        3, 4,  18.00, '',        'Kitchen', ARRAY['consumable'],              false,  3),
  -- Garage
  ('Cordless drill',          '18V drill with two batteries.',                        2, 1, 149.00, 'GAR-001', 'Garage',  ARRAY['tools','power-tools'],     true,  54),
  ('Socket set',              '94-piece metric and imperial set.',                    1, 1,  79.99, 'GAR-002', 'Garage',  ARRAY['tools'],                   true,  49),
  ('Motor oil 5W-30',         '5-quart jug, synthetic.',                              2, 2,  27.50, 'GAR-003', 'Garage',  ARRAY['car','consumable'],        false, 27),
  ('Tire inflator',           'Portable 12V air compressor.',                         1, 0,  59.00, 'GAR-004', 'Garage',  ARRAY['car'],                     true,  33),
  ('Work gloves',             'Nitrile-coated, size L.',                              8, 4,   0.00, 'GAR-005', 'Garage',  ARRAY['safety'],                  true,  15),
  ('Extension cord 25ft',     'Outdoor rated, 3-prong.',                              3, 1,  22.00, 'GAR-006', 'Garage',  ARRAY['electrical'],              true,  40),
  -- Office
  ('Printer paper A4',        '500-sheet ream, 80gsm.',                              10, 5,   6.50, 'OFF-001', 'Office',  ARRAY['office','consumable'],     true,  46),
  ('Toner cartridge',         'Black, high-yield.',                                   1, 2,  68.00, 'OFF-002', 'Office',  ARRAY['office','printer'],        true,  22),
  ('Sticky notes',            '12 pads, assorted colors.',                           24, 6,   9.99, 'OFF-003', 'Office',  ARRAY['office','consumable'],     false, 18),
  ('Ergonomic chair',         'Mesh back, adjustable lumbar support.',                1, 0, 289.00, 'OFF-004', 'Office',  ARRAY['furniture'],               true,  50),
  ('Desk lamp',               'LED with dimmer and USB port.',                        2, 0,  39.00, 'OFF-005', 'Office',  ARRAY['furniture','lighting'],    true,   9),
  ('Whiteboard markers',      'Pack of 8, fine tip.',                                 2, 3,  11.40, 'OFF-006', 'Office',  ARRAY['office','consumable'],     true,   4),
  -- Electronics
  ('Laptop 14"',              '16GB RAM, 512GB SSD.',                                 2, 0, 1199.00,'ELE-001', 'Electronics', ARRAY['computer'],            true,  41),
  ('27" monitor',             '1440p IPS display.',                                   3, 1, 279.00, 'ELE-002', 'Electronics', ARRAY['computer','display'],  true,  36),
  ('Wireless mouse',          'Rechargeable, silent clicks.',                         5, 2,  29.00, 'ELE-003', 'Electronics', ARRAY['computer','accessory'],true,  24),
  ('Mechanical keyboard',     'Tenkeyless, brown switches.',                          2, 1,  95.00, 'ELE-004', 'Electronics', ARRAY['computer','accessory'],false, 19),
  ('Noise-cancelling headphones','Over-ear, Bluetooth.',                              1, 1, 249.00, 'ELE-005', 'Electronics', ARRAY['audio'],               true,  13),
  ('AA batteries',            'Pack of 24, alkaline.',                                0, 1,  16.00, 'ELE-006', 'Electronics', ARRAY['consumable'],          true,   7),
  ('Webcam 1080p',            'With privacy shutter.',                                1, 0,   0.00, '',        'Electronics', ARRAY['computer','video'],    false,  2),
  -- Cables (nested under Electronics)
  ('USB-C cable 2m',          '100W charging, braided.',                              6, 3,  14.00, 'CAB-001', 'Cables', ARRAY['cable','usb-c'],            true,  20),
  ('HDMI cable 1.5m',         '4K 60Hz.',                                             2, 2,  12.00, 'CAB-002', 'Cables', ARRAY['cable','video'],            true,  17),
  ('Ethernet cable Cat6',     '5m, snagless.',                                        4, 1,   8.50, 'CAB-003', 'Cables', ARRAY['cable','network'],          false, 11),
  -- Camping gear
  ('2-person tent',           'Lightweight backpacking tent.',                        1, 0, 219.00, 'CMP-001', 'Camping gear', ARRAY['camping','shelter'],  true,  29),
  ('Sleeping bag',            'Rated to -5°C.',                                       2, 0, 139.00, 'CMP-002', 'Camping gear', ARRAY['camping','sleep'],    true,  28),
  ('Headlamp',                '350 lumens, rechargeable.',                            3, 2,  34.00, 'CMP-003', 'Camping gear', ARRAY['camping','lighting'], true,  23),
  ('Camp stove fuel',         'Isobutane canister, 230g.',                            1, 2,   7.99, 'CMP-004', 'Camping gear', ARRAY['camping','consumable'],true,  8),
  ('Water filter',            'Squeeze filter, 1L pouch.',                            1, 1,  39.95, 'CMP-005', 'Camping gear', ARRAY['camping','water'],    false, 14),
  -- No folder
  ('Umbrella',                'Compact, auto-open.',                                  2, 0,  19.00, 'MISC-001', NULL, ARRAY['outdoor'],                     true,  35),
  ('Gift wrap roll',          'Kraft paper, 10m.',                                    1, 1,   6.00, 'MISC-002', NULL, ARRAY[]::text[],                      false, 10),
  ('First aid kit',           '120-piece home kit.',                                  1, 1,  29.00, 'MISC-003', NULL, ARRAY['safety'],                      true,  31),
  ('Light bulbs E27',         'LED, warm white, 4-pack.',                             2, 2,  15.00, 'MISC-004', NULL, ARRAY['lighting','consumable'],       true,   5),
  ('Picture frames',          'Set of 3, 8x10.',                                      3, 0,   0.00, 'MISC-005', NULL, ARRAY['decor'],                       false,  1),
  ('Yoga mat',                '6mm, non-slip.',                                       1, 0,  42.00, 'MISC-006', NULL, ARRAY['fitness'],                     true,   0)
)
INSERT INTO items (name, description, quantity, min_quantity, price, sku, folder_id, tags,
                   image_url, created_at, updated_at, user_id)
SELECT
  s.name, s.description, s.qty, s.min_qty, s.price, s.sku, f.id, s.tags,
  CASE WHEN s.has_image THEN
    'data:image/svg+xml;base64,' || replace(encode(convert_to(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">'
      || '<rect width="400" height="300" fill="#EEF0FD"/>'
      || '<text x="200" y="170" font-family="sans-serif" font-size="72" fill="#4F5BD5" text-anchor="middle">'
      || upper(left(s.name, 2))
      || '</text></svg>', 'UTF8'), 'base64'), E'\n', '')
  END,
  NOW() - make_interval(days => s.days_ago),
  NOW() - make_interval(days => GREATEST(s.days_ago - 1, 0)),
  '00000000-0000-0000-0000-000000000001'
FROM seed s
LEFT JOIN f ON f.name = s.folder;
