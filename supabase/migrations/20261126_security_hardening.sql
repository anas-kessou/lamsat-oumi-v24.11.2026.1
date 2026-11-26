-- =============================================================================
-- LAMSAT OUMI (لمسة أمي) — SECURITY HARDENING MIGRATION (2026-11-26)
-- =============================================================================
-- Idempotent migration for existing Supabase deployments.
-- Run this in Supabase Dashboard -> SQL Editor on existing projects,
-- or run /supabase/schema.sql cleanly on fresh projects.

-- 1. Pin search_path on trigger helper
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- 2. Harden public.is_admin(): fail closed unless auth.uid() IS NOT NULL,
--    server-controlled app_metadata.role = 'admin', AND active admin_users record exists.
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT
    auth.uid() IS NOT NULL
    AND (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
    AND EXISTS (
      SELECT 1
      FROM public.admin_users
      WHERE id = auth.uid()
        AND is_active = TRUE
        AND role = 'admin'
    );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_admin() FROM anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- 3. Harden admin_users RLS and revoke client write privileges
DROP POLICY IF EXISTS "admin_users_self_read" ON public.admin_users;
CREATE POLICY "admin_users_self_read" ON public.admin_users
  FOR SELECT TO authenticated
  USING (
    auth.uid() = id
    AND is_active = TRUE
    AND role = 'admin'
    AND (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

REVOKE INSERT, UPDATE, DELETE ON public.admin_users FROM anon, authenticated;

-- 4. Decouple public catalog SELECT policies from public.is_admin()
DROP POLICY IF EXISTS "categories_public_read_active" ON public.categories;
CREATE POLICY "categories_public_read_active" ON public.categories
  FOR SELECT TO anon, authenticated
  USING (is_active = TRUE);

DROP POLICY IF EXISTS "products_public_read" ON public.products;
CREATE POLICY "products_public_read" ON public.products
  FOR SELECT TO anon, authenticated
  USING (
    is_available = TRUE
    AND EXISTS (
      SELECT 1
      FROM public.categories c
      WHERE c.id = category_id
        AND c.is_active = TRUE
    )
  );

DROP POLICY IF EXISTS "promotions_public_read_active" ON public.promotions;
CREATE POLICY "promotions_public_read_active" ON public.promotions
  FOR SELECT TO anon, authenticated
  USING (is_active = TRUE AND start_date <= NOW() AND end_date >= NOW());

DROP POLICY IF EXISTS "promotion_products_public_read" ON public.promotion_products;
CREATE POLICY "promotion_products_public_read" ON public.promotion_products
  FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.promotions p
      WHERE p.id = promotion_id
        AND p.is_active = TRUE
        AND p.start_date <= NOW()
        AND p.end_date >= NOW()
    )
  );

-- 5. Restrict application_settings public SELECT to explicit storefront columns
--    and create dedicated admin_private_settings table for internal admin config.
REVOKE ALL ON public.application_settings FROM anon;
GRANT SELECT (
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
  whatsapp_greeting_fr,
  whatsapp_greeting_ar,
  whatsapp_greeting_en,
  delivery_info_fr,
  delivery_info_ar,
  delivery_info_en,
  min_assortment_kg,
  app_version,
  updated_at
) ON public.application_settings TO anon;

CREATE TABLE IF NOT EXISTS public.admin_private_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  internal_ops_notes TEXT NOT NULL DEFAULT '',
  escalation_webhook_url TEXT NOT NULL DEFAULT '',
  audit_email TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_admin_private_settings_updated_at ON public.admin_private_settings;
CREATE TRIGGER trg_admin_private_settings_updated_at
  BEFORE UPDATE ON public.admin_private_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.admin_private_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admin_private_settings FROM PUBLIC;
REVOKE ALL ON public.admin_private_settings FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.admin_private_settings TO authenticated;

DROP POLICY IF EXISTS "admin_private_settings_admin_all" ON public.admin_private_settings;
CREATE POLICY "admin_private_settings_admin_all" ON public.admin_private_settings
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 6. Remove direct public INSERT policies & table grants on orders/children
DROP POLICY IF EXISTS "orders_public_insert_handoff" ON public.orders;
DROP POLICY IF EXISTS "order_items_public_insert" ON public.order_items;
DROP POLICY IF EXISTS "custom_assortments_public_insert" ON public.custom_assortments;
DROP POLICY IF EXISTS "assortment_categories_public_insert" ON public.assortment_categories;
DROP POLICY IF EXISTS "assortment_items_public_insert" ON public.assortment_items;

REVOKE ALL ON public.orders FROM anon;
REVOKE ALL ON public.order_items FROM anon;
REVOKE ALL ON public.custom_assortments FROM anon;
REVOKE ALL ON public.assortment_categories FROM anon;
REVOKE ALL ON public.assortment_items FROM anon;
REVOKE ALL ON public.favorites FROM anon;

-- 7. Install atomic server-side order creation RPC
CREATE OR REPLACE FUNCTION public.create_whatsapp_order(
  p_language TEXT DEFAULT 'fr',
  p_customer_notes TEXT DEFAULT '',
  p_items JSONB DEFAULT '[]'::jsonb,
  p_whatsapp_message TEXT DEFAULT ''
)
RETURNS TABLE (
  order_reference TEXT,
  total_amount_mad NUMERIC
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_lang TEXT;
  v_notes TEXT;
  v_snapshot TEXT;
  v_order_ref TEXT;
  v_order_id UUID;
  v_min_assort_grams INTEGER := 1000;
  v_order_total NUMERIC(12, 2) := 0;

  v_item JSONB;
  v_item_type TEXT;
  v_quantity INTEGER;

  v_prod RECORD;
  v_promo RECORD;
  v_cat RECORD;

  v_product_id UUID;
  v_purchase_mode TEXT;
  v_weight_grams INTEGER;
  v_eff_price_per_kg NUMERIC(10, 2);
  v_unit_price_mad NUMERIC(10, 2);
  v_subtotal_mad NUMERIC(12, 2);
  v_prod_title TEXT;

  v_assort JSONB;
  v_assort_title TEXT;
  v_total_weight_grams INTEGER;
  v_dist_mode TEXT;
  v_cats_json JSONB;
  v_order_item_id UUID;
  v_assortment_id UUID;
  v_box_price_mad NUMERIC(12, 2);
  v_sum_cat_alloc INTEGER;

  v_cat_obj JSONB;
  v_cat_id UUID;
  v_cat_alloc_grams INTEGER;
  v_cat_title TEXT;
  v_assort_cat_id UUID;
  v_cat_items_json JSONB;
  v_cat_items_sum INTEGER;

  v_p_obj JSONB;
  v_p_id UUID;
  v_p_weight INTEGER;
  v_p_price NUMERIC(10, 2);
  v_p_title TEXT;
BEGIN
  IF p_language IS NULL OR p_language NOT IN ('fr', 'ar', 'en') THEN
    RAISE EXCEPTION 'Invalid order language';
  END IF;
  v_lang := p_language;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' THEN
    RAISE EXCEPTION 'Order items must be a non-empty JSON array';
  END IF;
  IF jsonb_array_length(p_items) < 1 OR jsonb_array_length(p_items) > 50 THEN
    RAISE EXCEPTION 'Order item count must be between 1 and 50';
  END IF;

  v_notes := LEFT(
    regexp_replace(
      replace(COALESCE(p_customer_notes, ''), E'\r\n', E'\n'),
      E'[\\x00-\\x08\\x0B\\x0C\\x0E-\\x1F\\x7F]',
      '',
      'g'
    ),
    500
  );

  v_snapshot := LEFT(
    regexp_replace(
      replace(COALESCE(p_whatsapp_message, ''), E'\r\n', E'\n'),
      E'[\\x00-\\x08\\x0B\\x0C\\x0E-\\x1F\\x7F]',
      '',
      'g'
    ),
    4000
  );

  SELECT COALESCE(GREATEST(500, LEAST(6000, ROUND(min_assortment_kg * 1000)::INTEGER)), 1000)
  INTO v_min_assort_grams
  FROM public.application_settings
  WHERE id = 1;

  IF v_min_assort_grams IS NULL THEN
    v_min_assort_grams := 1000;
  END IF;

  v_order_ref :=
    'LO-' ||
    to_char(NOW() AT TIME ZONE 'UTC', 'YYMMDD') ||
    '-' ||
    upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  INSERT INTO public.orders (
    order_reference,
    language,
    status,
    total_amount_mad,
    customer_notes,
    whatsapp_message_snapshot,
    admin_internal_notes
  )
  VALUES (
    v_order_ref,
    v_lang,
    'whatsapp_handoff',
    0,
    v_notes,
    v_snapshot,
    ''
  )
  RETURNING id INTO v_order_id;

  FOR v_item IN SELECT value FROM jsonb_array_elements(p_items)
  LOOP
    IF jsonb_typeof(v_item) <> 'object' THEN
      RAISE EXCEPTION 'Invalid cart item payload';
    END IF;

    v_item_type := v_item ->> 'type';
    v_quantity := (v_item ->> 'quantity')::INTEGER;
    IF v_quantity IS NULL OR v_quantity < 1 OR v_quantity > 100 THEN
      RAISE EXCEPTION 'Invalid item quantity';
    END IF;

    IF v_item_type = 'individual' THEN
      v_product_id := (v_item ->> 'productId')::UUID;
      v_purchase_mode := v_item ->> 'purchaseMode';
      IF v_purchase_mode IS NULL OR v_purchase_mode NOT IN ('weight', 'unit') THEN
        RAISE EXCEPTION 'Invalid purchase mode';
      END IF;

      SELECT p.*, c.is_active AS category_is_active
      INTO v_prod
      FROM public.products p
      JOIN public.categories c ON c.id = p.category_id
      WHERE p.id = v_product_id;

      IF NOT FOUND OR v_prod.is_available IS DISTINCT FROM TRUE OR v_prod.category_is_active IS DISTINCT FROM TRUE THEN
        RAISE EXCEPTION 'Product is unavailable or inactive';
      END IF;

      IF v_prod.selling_mode = 'unit' AND v_purchase_mode = 'weight' THEN
        RAISE EXCEPTION 'Weight purchase mode is not supported for this product';
      END IF;
      IF v_prod.selling_mode = 'weight' AND v_purchase_mode = 'unit' THEN
        RAISE EXCEPTION 'Unit purchase mode is not supported for this product';
      END IF;

      SELECT pr.*
      INTO v_promo
      FROM public.promotions pr
      LEFT JOIN public.promotion_products pp
        ON pp.promotion_id = pr.id AND pp.product_id = v_prod.id
      WHERE pr.is_active = TRUE
        AND pr.start_date <= NOW()
        AND pr.end_date >= NOW()
        AND (pp.product_id IS NOT NULL OR pr.target_category_id = v_prod.category_id)
      ORDER BY COALESCE(pr.discount_percentage, 0) DESC, pr.created_at DESC
      LIMIT 1;

      IF v_purchase_mode = 'weight' THEN
        v_weight_grams := (v_item ->> 'weightGrams')::INTEGER;
        IF v_weight_grams IS NULL
           OR v_weight_grams < GREATEST(50, v_prod.min_weight_grams)
           OR v_weight_grams > 50000 THEN
          RAISE EXCEPTION 'Invalid weight for individual product';
        END IF;

        v_eff_price_per_kg := v_prod.price_per_kg;
        IF v_promo.id IS NOT NULL THEN
          IF v_promo.promotional_price IS NOT NULL
             AND v_promo.promotional_price > 0
             AND v_promo.promotional_price < v_prod.price_per_kg THEN
            v_eff_price_per_kg := v_promo.promotional_price;
          ELSIF v_promo.discount_percentage IS NOT NULL AND v_promo.discount_percentage > 0 THEN
            v_eff_price_per_kg := ROUND(v_prod.price_per_kg * (1 - v_promo.discount_percentage / 100.0), 2);
          END IF;
        END IF;

        v_unit_price_mad := ROUND((v_eff_price_per_kg * v_weight_grams) / 1000.0, 2);
      ELSE
        v_weight_grams := GREATEST(50, v_prod.unit_weight_grams);
        v_unit_price_mad := v_prod.unit_price;
        IF v_promo.id IS NOT NULL
           AND v_promo.discount_percentage IS NOT NULL
           AND v_promo.discount_percentage > 0 THEN
          v_unit_price_mad := ROUND(v_prod.unit_price * (1 - v_promo.discount_percentage / 100.0), 2);
        END IF;
      END IF;

      v_subtotal_mad := ROUND(v_unit_price_mad * v_quantity, 2);
      v_prod_title := CASE v_lang
        WHEN 'ar' THEN v_prod.name_ar
        WHEN 'en' THEN v_prod.name_en
        ELSE v_prod.name_fr
      END;

      INSERT INTO public.order_items (
        order_id,
        product_id,
        item_type,
        title_snapshot,
        quantity,
        weight_grams,
        unit_price_mad,
        subtotal_mad
      )
      VALUES (
        v_order_id,
        v_prod.id,
        'individual',
        v_prod_title,
        v_quantity,
        v_weight_grams,
        v_unit_price_mad,
        v_subtotal_mad
      );

      v_order_total := v_order_total + v_subtotal_mad;

    ELSIF v_item_type = 'assortment' THEN
      v_assort := v_item -> 'assortment';
      IF v_assort IS NULL OR jsonb_typeof(v_assort) <> 'object' THEN
        RAISE EXCEPTION 'Invalid assortment payload';
      END IF;

      v_assort_title := COALESCE(
        NULLIF(
          trim(
            LEFT(
              regexp_replace(COALESCE(v_assort ->> 'title', ''), E'[\\x00-\\x1F\\x7F]', ' ', 'g'),
              80
            )
          ),
          ''
        ),
        'Assortiment personnalisé'
      );

      v_total_weight_grams := (v_assort ->> 'totalWeightGrams')::INTEGER;
      IF v_total_weight_grams IS NULL
         OR v_total_weight_grams < v_min_assort_grams
         OR v_total_weight_grams > 6000 THEN
        RAISE EXCEPTION 'Invalid assortment total weight';
      END IF;

      v_dist_mode := CASE
        WHEN (v_assort ->> 'distributionMode') = 'manual' THEN 'manual'
        ELSE 'automatic'
      END;

      v_cats_json := v_assort -> 'categories';
      IF v_cats_json IS NULL
         OR jsonb_typeof(v_cats_json) <> 'array'
         OR jsonb_array_length(v_cats_json) < 1 THEN
        RAISE EXCEPTION 'Assortment must contain at least one category';
      END IF;

      INSERT INTO public.order_items (
        order_id,
        product_id,
        item_type,
        title_snapshot,
        quantity,
        weight_grams,
        unit_price_mad,
        subtotal_mad
      )
      VALUES (
        v_order_id,
        NULL,
        'assortment',
        v_assort_title,
        v_quantity,
        v_total_weight_grams,
        0,
        0
      )
      RETURNING id INTO v_order_item_id;

      INSERT INTO public.custom_assortments (
        order_item_id,
        title,
        total_weight_grams,
        distribution_mode,
        total_price_mad
      )
      VALUES (
        v_order_item_id,
        v_assort_title,
        v_total_weight_grams,
        v_dist_mode,
        0
      )
      RETURNING id INTO v_assortment_id;

      v_box_price_mad := 0;
      v_sum_cat_alloc := 0;

      FOR v_cat_obj IN SELECT value FROM jsonb_array_elements(v_cats_json)
      LOOP
        IF jsonb_typeof(v_cat_obj) <> 'object' THEN
          RAISE EXCEPTION 'Invalid assortment category payload';
        END IF;

        v_cat_id := (v_cat_obj ->> 'categoryId')::UUID;
        v_cat_alloc_grams := (v_cat_obj ->> 'allocatedGrams')::INTEGER;
        IF v_cat_alloc_grams IS NULL OR v_cat_alloc_grams <= 0 OR v_cat_alloc_grams > 6000 THEN
          RAISE EXCEPTION 'Invalid category allocated weight';
        END IF;

        SELECT c.*
        INTO v_cat
        FROM public.categories c
        WHERE c.id = v_cat_id;

        IF NOT FOUND OR v_cat.is_active IS DISTINCT FROM TRUE OR v_cat.allow_in_assortment IS DISTINCT FROM TRUE THEN
          RAISE EXCEPTION 'Category unavailable for assortment';
        END IF;

        v_cat_title := CASE v_lang
          WHEN 'ar' THEN v_cat.name_ar
          WHEN 'en' THEN v_cat.name_en
          ELSE v_cat.name_fr
        END;

        INSERT INTO public.assortment_categories (
          assortment_id,
          category_id,
          category_name_snapshot,
          allocated_weight_grams
        )
        VALUES (
          v_assortment_id,
          v_cat.id,
          v_cat_title,
          v_cat_alloc_grams
        )
        RETURNING id INTO v_assort_cat_id;

        v_cat_items_json := v_cat_obj -> 'items';
        IF v_cat_items_json IS NULL
           OR jsonb_typeof(v_cat_items_json) <> 'array'
           OR jsonb_array_length(v_cat_items_json) < 1 THEN
          RAISE EXCEPTION 'Assortment category must contain at least one item';
        END IF;

        v_cat_items_sum := 0;

        FOR v_p_obj IN SELECT value FROM jsonb_array_elements(v_cat_items_json)
        LOOP
          IF jsonb_typeof(v_p_obj) <> 'object' THEN
            RAISE EXCEPTION 'Invalid assortment item payload';
          END IF;

          v_p_id := (v_p_obj ->> 'productId')::UUID;
          v_p_weight := (v_p_obj ->> 'weightGrams')::INTEGER;
          IF v_p_weight IS NULL OR v_p_weight <= 0 OR v_p_weight > 6000 THEN
            RAISE EXCEPTION 'Invalid assortment item weight';
          END IF;

          SELECT p.*
          INTO v_prod
          FROM public.products p
          WHERE p.id = v_p_id;

          IF NOT FOUND
             OR v_prod.is_available IS DISTINCT FROM TRUE
             OR v_prod.allow_in_assortment IS DISTINCT FROM TRUE
             OR v_prod.category_id <> v_cat.id
             OR v_prod.selling_mode NOT IN ('weight', 'both') THEN
            RAISE EXCEPTION 'Product is ineligible for assortment category';
          END IF;

          SELECT pr.*
          INTO v_promo
          FROM public.promotions pr
          LEFT JOIN public.promotion_products pp
            ON pp.promotion_id = pr.id AND pp.product_id = v_prod.id
          WHERE pr.is_active = TRUE
            AND pr.start_date <= NOW()
            AND pr.end_date >= NOW()
            AND (pp.product_id IS NOT NULL OR pr.target_category_id = v_prod.category_id)
          ORDER BY COALESCE(pr.discount_percentage, 0) DESC, pr.created_at DESC
          LIMIT 1;

          v_eff_price_per_kg := v_prod.price_per_kg;
          IF v_promo.id IS NOT NULL THEN
            IF v_promo.promotional_price IS NOT NULL
               AND v_promo.promotional_price > 0
               AND v_promo.promotional_price < v_prod.price_per_kg THEN
              v_eff_price_per_kg := v_promo.promotional_price;
            ELSIF v_promo.discount_percentage IS NOT NULL AND v_promo.discount_percentage > 0 THEN
              v_eff_price_per_kg := ROUND(v_prod.price_per_kg * (1 - v_promo.discount_percentage / 100.0), 2);
            END IF;
          END IF;

          v_p_price := ROUND((v_eff_price_per_kg * v_p_weight) / 1000.0, 2);
          v_p_title := CASE v_lang
            WHEN 'ar' THEN v_prod.name_ar
            WHEN 'en' THEN v_prod.name_en
            ELSE v_prod.name_fr
          END;

          INSERT INTO public.assortment_items (
            assortment_category_id,
            product_id,
            product_name_snapshot,
            weight_grams,
            price_mad
          )
          VALUES (
            v_assort_cat_id,
            v_prod.id,
            v_p_title,
            v_p_weight,
            v_p_price
          );

          v_cat_items_sum := v_cat_items_sum + v_p_weight;
          v_box_price_mad := v_box_price_mad + v_p_price;
        END LOOP;

        IF v_cat_items_sum <> v_cat_alloc_grams THEN
          RAISE EXCEPTION 'Assortment category items sum (%) does not match allocated weight (%)', v_cat_items_sum, v_cat_alloc_grams;
        END IF;

        v_sum_cat_alloc := v_sum_cat_alloc + v_cat_alloc_grams;
      END LOOP;

      IF v_sum_cat_alloc <> v_total_weight_grams THEN
        RAISE EXCEPTION 'Assortment category allocations (%) do not equal total box weight (%)', v_sum_cat_alloc, v_total_weight_grams;
      END IF;

      UPDATE public.custom_assortments
      SET total_price_mad = ROUND(v_box_price_mad, 2)
      WHERE id = v_assortment_id;

      UPDATE public.order_items
      SET
        unit_price_mad = ROUND(v_box_price_mad, 2),
        subtotal_mad = ROUND(v_box_price_mad * v_quantity, 2)
      WHERE id = v_order_item_id;

      v_order_total := v_order_total + ROUND(v_box_price_mad * v_quantity, 2);
    ELSE
      RAISE EXCEPTION 'Unsupported cart item type: %', v_item_type;
    END IF;
  END LOOP;

  UPDATE public.orders
  SET total_amount_mad = ROUND(v_order_total, 2)
  WHERE id = v_order_id;

  RETURN QUERY SELECT v_order_ref, ROUND(v_order_total, 2);
END;
$$;

REVOKE ALL ON FUNCTION public.create_whatsapp_order(TEXT, TEXT, JSONB, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_whatsapp_order(TEXT, TEXT, JSONB, TEXT) TO anon, authenticated;

-- 8. Tighten storage UPDATE policy with explicit WITH CHECK
DROP POLICY IF EXISTS "admin_update_lamsat_buckets" ON storage.objects;
CREATE POLICY "admin_update_lamsat_buckets" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id IN ('product-images', 'category-images', 'promotion-banners', 'brand-assets')
    AND public.is_admin()
  )
  WITH CHECK (
    bucket_id IN ('product-images', 'category-images', 'promotion-banners', 'brand-assets')
    AND public.is_admin()
  );
