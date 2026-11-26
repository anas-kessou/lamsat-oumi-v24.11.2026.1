-- =============================================================================
-- LAMSAT OUMI (لمسة أمي) — INITIAL SEED DATA
-- =============================================================================
-- Run AFTER schema.sql in the Supabase SQL Editor.
-- Remember to add your Supabase Auth Admin User UUID into public.admin_users:
--   INSERT INTO public.admin_users (id, email, full_name)
--   VALUES ('<YOUR-AUTH-USER-UUID>', 'admin@lamsatoumi.ma', 'Lamsat Oumi Admin');

INSERT INTO public.application_settings (
  id,
  store_name,
  logo_url,
  whatsapp_number,
  contact_email,
  contact_address_fr,
  contact_address_ar,
  contact_address_en,
  business_description_fr,
  business_description_ar,
  business_description_en,
  instagram_url,
  tiktok_url,
  facebook_url,
  default_order_language,
  min_assortment_kg,
  app_version
) VALUES (
  1,
  'Lamsat Oumi (لمسة أمي)',
  '/assets/aistudio/lamsat_oumi_logo_1786039992093_26127fb4.jpg',
  '212600000000',
  'contact@lamsatoumi.ma',
  'Casablanca, Maroc — Pâtisserie maison sur commande',
  'الدار البيضاء، المغرب — حلويات ومملحات منزلية حسب الطلب',
  'Casablanca, Morocco — Homemade pastries made to order',
  'Maison familiale de pâtisserie marocaine authentique et traiteur salé artisanal. Chaque création est façonnée à la main avec des amandes du terroir, du miel pur et du beurre fermier.',
  'دار عائلية للحلويات المغربية الأصيلة والمملحات المنزلية. كل قطعة تُحضّر يدوياً بأجود اللوز البلدي، العسل الحر والزبدة البلدية.',
  'Family house of authentic Moroccan pastries and artisanal savory catering. Each piece is handcrafted with local almonds, pure honey, and farmhouse butter.',
  'https://instagram.com/lamsatoumi',
  'https://tiktok.com/@lamsatoumi',
  'https://facebook.com/lamsatoumi',
  'fr',
  1.0,
  '24.11.2026.1'
) ON CONFLICT (id) DO NOTHING;

-- Categories
INSERT INTO public.categories (slug, name_fr, name_ar, name_en, description_fr, description_ar, description_en, image_url, display_order)
VALUES
  ('amande-miel', 'Amande & Miel', 'اللوز والعسل', 'Almond & Honey', 'Pâtisseries nobles aux amandes mondées, fleur d''oranger et miel pur.', 'حلويات راقية باللوز البلدي، ماء الزهر والعسل الحر.', 'Noble pastries made with blanched almonds, orange blossom, and pure honey.', '/src/assets/images/cat_almond_honey_1795446467094.jpg', 1),
  ('sales-traiteur', 'Salés Traiteur', 'مملحات الضيافة', 'Savory Catering', 'Mini pastillas, briouates et cigares croustillants préparés à la minute.', 'بسطيلات صغيرة، بريوات وسيكار مقرمش محضر بعناية.', 'Crispy mini pastillas, briouates, and savory rolls prepared fresh.', '/src/assets/images/cat_savory_catering_1795446466623.jpg', 2),
  ('biscuits-fekkas', 'Biscuits & Fekkas', 'الفقاص والغريبة', 'Biscuits & Fekkas', 'Fekkas croquants aux amandes et ghribas fondantes pour l''heure du thé.', 'فقاص مقرمش باللوز وغريبة هشة لوقت الشاي.', 'Crunchy almond fekkas and melt-in-the-mouth ghriba for tea time.', '/src/assets/images/cat_traditional_cakes_1795446466488.jpg', 3),
  ('gateaux-traditionnels', 'Gâteaux Traditionnels', 'حلويات تقليدية', 'Traditional Cakes', 'Recettes transmises de mère en fille pour célébrer chaque instant.', 'وصفات متوارثة أباً عن جد لإحياء أجمل اللحظات.', 'Heritage recipes passed down through generations.', '/src/assets/images/hero_moroccan_pastries_1795446466089.jpg', 4),
  ('epices-feuilletes', 'Épicés & Feuilletés', 'مورقات متبلة', 'Spiced Puff Pastries', 'Feuilletés dorés aux épices marocaines douces, herbes et fromages.', 'مورقات ذهبية بالتوابل المغربية والأعشاب والأجبان.', 'Golden puff pastries infused with gentle Moroccan spices and herbs.', '/src/assets/images/cat_savory_catering_1795446466623.jpg', 5),
  ('specialites-fetes', 'Spécialités Fêtes', 'حلويات المناسبات', 'Festive Specialties', 'Créations d''exception pour l''Aïd, le Ramadan, les mariages et réceptions.', 'إبداعات فاخرة للأعياد، رمضان، الأعراس وحفلات الاستقبال.', 'Signature creations for Eid, Ramadan, weddings, and receptions.', '/src/assets/images/promo_assortment_box_1795446490428.jpg', 6)
ON CONFLICT (slug) DO NOTHING;

-- Sample Products
INSERT INTO public.products (
  category_id, slug, name_fr, name_ar, name_en,
  description_fr, description_ar, description_en,
  ingredients_fr, ingredients_ar, ingredients_en,
  calories_per_100g, image_url, selling_mode, price_per_kg, unit_price,
  unit_label_fr, unit_label_ar, unit_label_en, unit_weight_grams,
  is_featured, is_popular
)
SELECT
  c.id, 'kaab-el-ghazal', 'Kaab El Ghazal (Cornes de Gazelle)', 'كعب الغزال الأصيل', 'Kaab El Ghazal (Gazelle Horns)',
  'Pâte fine dorée garnie d''une farce fondante aux amandes parfumée à l''eau de fleur d''oranger et gomme arabique.',
  'عجين رقيق محشو بعقدة اللوز المنسمة بماء الزهر الحر والمسكة الحرة.',
  'Delicate pastry crescent filled with silky almond paste infused with orange blossom water.',
  'Amandes mondées, beurre fermier, sucre, eau de fleur d''oranger, cannelle, farine.',
  'لوز مفسخ، زبدة بلدية، سكر، ماء الزهر، قرفة، دقيق ممتاز.',
  'Blanched almonds, farmhouse butter, sugar, orange blossom water, cinnamon, flour.',
  420, '/src/assets/images/cat_almond_honey_1795446467094.jpg', 'both', 240, 120,
  'Boîte 500g', 'علبة 500غ', '500g Box', 500, TRUE, TRUE
FROM public.categories c WHERE c.slug = 'amande-miel'
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.products (
  category_id, slug, name_fr, name_ar, name_en,
  description_fr, description_ar, description_en,
  ingredients_fr, ingredients_ar, ingredients_en,
  calories_per_100g, image_url, selling_mode, price_per_kg, unit_price,
  unit_label_fr, unit_label_ar, unit_label_en, unit_weight_grams,
  is_featured, is_popular
)
SELECT
  c.id, 'briouates-amandes-miel', 'Briouates aux Amandes & Miel', 'بريوات باللوز والعسل', 'Almond & Honey Briouates',
  'Feuille de brick croustillante fourrée aux amandes grillées et enrobée de miel pur de fleur d''oranger.',
  'ورقة البسطيلة المقرمشة محشوة باللوز المحمر ومغموسة في العسل الحر.',
  'Crispy golden warqa triangles filled with roasted almond praline and dipped in pure blossom honey.',
  'Amandes grillées, miel pur, feuille de brick, cannelle, beurre, graines de sésame.',
  'لوز محمر، عسل حر، ورقة البسطيلة، قرفة، زبدة، سمسم.',
  'Roasted almonds, pure honey, warqa pastry, cinnamon, butter, sesame seeds.',
  445, '/src/assets/images/hero_moroccan_pastries_1795446466089.jpg', 'both', 220, 110,
  'Boîte 500g', 'علبة 500غ', '500g Box', 500, TRUE, TRUE
FROM public.categories c WHERE c.slug = 'amande-miel'
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.products (
  category_id, slug, name_fr, name_ar, name_en,
  description_fr, description_ar, description_en,
  ingredients_fr, ingredients_ar, ingredients_en,
  calories_per_100g, image_url, selling_mode, price_per_kg, unit_price,
  unit_label_fr, unit_label_ar, unit_label_en, unit_weight_grams,
  is_featured, is_popular
)
SELECT
  c.id, 'mini-pastilla-poulet-amandes', 'Mini Pastillas Poulet & Amandes', 'بسطيلات صغار بالدجاج واللوز', 'Mini Chicken & Almond Pastillas',
  'Bouchées raffinées sucrées-salées au poulet fermier mijoté au safran, amandes torréfiées et cannelle.',
  'بسطيلات مقرمشة محضرة بالدجاج البلدي بالزعفران، اللوز المحمر والقرفة.',
  'Refined sweet-and-savory pastilla bites with saffron-braised chicken, toasted almonds, and cinnamon.',
  'Poulet fermier, amandes, oignons confits, œufs, safran, coriandre, cannelle, feuille de brick.',
  'دجاج بلدي، لوز، بصل معسل، بيض، زعفران حر، قزبر، قرفة، ورقة البسطيلة.',
  'Free-range chicken, almonds, caramelized onions, eggs, saffron, cilantro, cinnamon, warqa pastry.',
  310, '/src/assets/images/cat_savory_catering_1795446466623.jpg', 'both', 230, 115,
  'Plateau 500g', 'طبق 500غ', '500g Tray', 500, TRUE, TRUE
FROM public.categories c WHERE c.slug = 'sales-traiteur'
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.products (
  category_id, slug, name_fr, name_ar, name_en,
  description_fr, description_ar, description_en,
  ingredients_fr, ingredients_ar, ingredients_en,
  calories_per_100g, image_url, selling_mode, price_per_kg, unit_price,
  unit_label_fr, unit_label_ar, unit_label_en, unit_weight_grams,
  is_featured, is_popular
)
SELECT
  c.id, 'fekkas-royal-amandes', 'Fekkas Royal aux Amandes & Sésame', 'فقاص ملكي باللوز والزنجلان', 'Royal Almond & Sesame Fekkas',
  'Biscuit marocain doublement cuit, généreusement garni d''amandes entières, anis vert et sésame doré.',
  'فقاص تقليدي مقرمش غني باللوز الكامل، النافع والزنجلان المحمر.',
  'Twice-baked Moroccan biscuit generously studded with whole roasted almonds, anise, and sesame.',
  'Farine, œufs fermiers, amandes entières, graines de sésame, anis, eau de fleur d''oranger.',
  'دقيق، بيض بلدي، لوز كامل، زنجلان، نافع، ماء الزهر.',
  'Flour, farm eggs, whole almonds, sesame seeds, aniseed, orange blossom water.',
  390, '/src/assets/images/cat_traditional_cakes_1795446466488.jpg', 'both', 110, 55,
  'Sachet 500g', 'كيس 500غ', '500g Bag', 500, FALSE, TRUE
FROM public.categories c WHERE c.slug = 'biscuits-fekkas'
ON CONFLICT (slug) DO NOTHING;
