export type Language = 'fr' | 'ar' | 'en';

export type SellingMode = 'weight' | 'unit' | 'both';

export type OccasionTag = 'Family' | 'Ramadan' | 'Office' | 'Wedding' | 'Party' | 'Personal';

export type OrderStatus =
  | 'draft'
  | 'whatsapp_handoff'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'delivered'
  | 'cancelled';

export interface Category {
  id: string;
  slug: string;
  name_fr: string;
  name_ar: string;
  name_en: string;
  description_fr: string;
  description_ar: string;
  description_en: string;
  image_url: string;
  is_active: boolean;
  allow_in_assortment: boolean;
  display_order: number;
  created_at?: string;
  updated_at?: string;
}

export interface Product {
  id: string;
  category_id: string;
  slug: string;
  name_fr: string;
  name_ar: string;
  name_en: string;
  description_fr: string;
  description_ar: string;
  description_en: string;
  ingredients_fr: string;
  ingredients_ar: string;
  ingredients_en: string;
  calories_per_100g: number | null;
  nutrition_notes: string;
  image_url: string;
  selling_mode: SellingMode;
  price_per_kg: number;
  unit_price: number;
  unit_label_fr: string;
  unit_label_ar: string;
  unit_label_en: string;
  unit_weight_grams: number;
  min_weight_grams: number;
  weight_step_grams: number;
  is_available: boolean;
  is_featured: boolean;
  is_popular: boolean;
  is_seasonal: boolean;
  allow_in_assortment: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface Promotion {
  id: string;
  title?: string;
  title_fr: string;
  title_ar: string;
  title_en: string;
  subtitle_fr: string;
  subtitle_ar: string;
  subtitle_en: string;
  banner_image_url: string;
  discount_percentage: number | null;
  promotional_price: number | null;
  target_category_id: string | null;
  product_ids?: string[];
  start_date: string | null;
  end_date: string | null;
  is_active: boolean;
  display_order: number;
  created_at?: string;
  updated_at?: string;
}

export interface ApplicationSettings {
  id: number;
  store_name: string;
  logo_url: string;
  whatsapp_number: string;
  contact_email: string;
  contact_address_fr: string;
  contact_address_ar: string;
  contact_address_en: string;
  business_description_fr: string;
  business_description_ar: string;
  business_description_en: string;
  instagram_url: string;
  tiktok_url: string;
  facebook_url: string;
  default_order_language: Language;
  whatsapp_greeting_fr: string;
  whatsapp_greeting_ar: string;
  whatsapp_greeting_en: string;
  delivery_info_fr: string;
  delivery_info_ar: string;
  delivery_info_en: string;
  min_assortment_kg: number;
  app_version: string;
  updated_at?: string;
}

export interface AssortmentProductItem {
  productId: string;
  weightGrams: number;
  priceMad: number;
}

export interface AssortmentCategoryAllocation {
  categoryId: string;
  allocatedGrams: number;
  items: AssortmentProductItem[];
}

export interface CustomAssortmentPayload {
  title: string;
  totalWeightGrams: number;
  distributionMode: 'automatic' | 'manual';
  categories: AssortmentCategoryAllocation[];
}

export interface IndividualCartItem {
  id: string;
  type: 'individual';
  productId: string;
  purchaseMode: 'weight' | 'unit';
  weightGrams: number; // used when purchaseMode === 'weight'
  quantity: number;
  unitPriceMad: number; // price per selected weight or per unit
}

export interface AssortmentCartItem {
  id: string;
  type: 'assortment';
  quantity: number;
  unitPriceMad: number; // total price of 1 assortment box
  assortment: CustomAssortmentPayload;
}

export type CartItem = IndividualCartItem | AssortmentCartItem;

export interface FavoriteOrder {
  id: string;
  name: string;
  occasion: OccasionTag;
  items: CartItem[];
  totalMad: number;
  createdAt: string;
}

export interface LocalOrderRecord {
  id: string;
  reference: string;
  items: CartItem[];
  totalMad: number;
  customerNotes: string;
  language: Language;
  whatsappMessage: string;
  status: OrderStatus;
  createdAt: string;
}

export interface AdminOrderRecord {
  id: string;
  order_reference: string;
  language: Language;
  status: OrderStatus;
  total_amount_mad: number;
  customer_notes: string;
  whatsapp_message_snapshot: string;
  admin_internal_notes: string;
  created_at: string;
  updated_at: string;
}
