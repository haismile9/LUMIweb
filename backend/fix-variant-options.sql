-- Fix product variants: Add options and selectedOptions
-- Product ID: cmkviif9v00018ibnl63ino4b

-- Step 1: Create product option "Màu sắc"
INSERT INTO "product_options" ("id", "productId", "name", "position")
VALUES ('opt_color_001', 'cmkviif9v00018ibnl63ino4b', 'Màu sắc', 0);

-- Step 2: Create option values
INSERT INTO "product_option_values" ("id", "optionId", "name", "position")
VALUES 
  ('optval_bac', 'opt_color_001', 'Bạc', 0),
  ('optval_den', 'opt_color_001', 'Đen', 1);

-- Step 3: Update variants with selectedOptions
UPDATE "product_variants"
SET "selectedOptions" = '[{"name":"Màu sắc","value":"Bạc"}]'::jsonb
WHERE "id" = 'cmkviif9v00028ibnmo044vc5' AND "title" = 'Bạc';

UPDATE "product_variants"
SET "selectedOptions" = '[{"name":"Màu sắc","value":"Đen"}]'::jsonb
WHERE "id" = 'cmkviif9v00038ibnu4r3dkkg' AND "title" = 'Đen';

-- Verify
SELECT p.title as product_title, 
       v.title as variant_title, 
       v.selectedOptions,
       o.name as option_name
FROM products p
LEFT JOIN product_variants v ON v."productId" = p.id
LEFT JOIN product_options o ON o."productId" = p.id
WHERE p.id = 'cmkviif9v00018ibnl63ino4b';
