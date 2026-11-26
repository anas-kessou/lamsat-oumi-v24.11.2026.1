import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  AdminOrderRecord,
  CartItem,
  Language,
  LocalOrderRecord,
  OrderStatus,
  Product,
  Promotion,
} from '../types';
import { recomputeAuthoritativeCart, sanitizeMultiline, sanitizeSingleLine } from '../utils/security';

export interface WhatsappOrderHandoffResult {
  saved: boolean;
  reference: string;
  totalMad: number;
  error?: string;
}

export function generateOrderReference(): string {
  const now = new Date();
  const y = now.getFullYear().toString().slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const randBytes = new Uint8Array(3);
  crypto.getRandomValues(randBytes);
  const randHex = Array.from(randBytes, (b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
  return `LO-${y}${m}${d}-${randHex}`;
}

/**
 * Records a WhatsApp handoff order atomically via the server-side
 * `public.create_whatsapp_order` PostgreSQL RPC (SECURITY DEFINER).
 * Prices, totals, status, and reference are authoritatively computed server-side.
 */
export async function recordWhatsappHandoffOrder(params: {
  reference: string;
  items: CartItem[];
  products: Product[];
  promotions?: Promotion[];
  customerNotes: string;
  language: Language;
  whatsappMessage: string;
}): Promise<WhatsappOrderHandoffResult> {
  const {
    reference,
    items,
    products,
    promotions = [],
    customerNotes,
    language,
    whatsappMessage,
  } = params;

  const fallbackRef = sanitizeSingleLine(reference, 40) || generateOrderReference();
  const cleanNotes = sanitizeMultiline(customerNotes, 500);
  const cleanSnapshot = sanitizeMultiline(whatsappMessage, 4000);
  const { items: verifiedItems, totalMad: authoritativeTotal } = recomputeAuthoritativeCart(
    items,
    products,
    promotions
  );

  if (verifiedItems.length === 0) {
    return {
      saved: false,
      reference: fallbackRef,
      totalMad: 0,
      error: 'Panier vide ou invalide.',
    };
  }

  if (!isSupabaseConfigured || !supabase) {
    return {
      saved: false,
      reference: fallbackRef,
      totalMad: authoritativeTotal,
    };
  }

  const rpcItems = verifiedItems.map((item) => {
    if (item.type === 'individual') {
      return {
        type: 'individual',
        productId: item.productId,
        purchaseMode: item.purchaseMode,
        weightGrams: item.weightGrams,
        quantity: item.quantity,
      };
    }
    return {
      type: 'assortment',
      quantity: item.quantity,
      assortment: {
        title: item.assortment.title,
        totalWeightGrams: item.assortment.totalWeightGrams,
        distributionMode: item.assortment.distributionMode,
        categories: item.assortment.categories.map((catAlloc) => ({
          categoryId: catAlloc.categoryId,
          allocatedGrams: catAlloc.allocatedGrams,
          items: catAlloc.items.map((pItem) => ({
            productId: pItem.productId,
            weightGrams: pItem.weightGrams,
          })),
        })),
      },
    };
  });

  try {
    const { data, error } = await supabase.rpc('create_whatsapp_order', {
      p_language: language,
      p_customer_notes: cleanNotes,
      p_items: rpcItems,
      p_whatsapp_message: cleanSnapshot,
    });

    if (error) {
      return {
        saved: false,
        reference: fallbackRef,
        totalMad: authoritativeTotal,
        error: error.message || 'Erreur lors de l’enregistrement de la commande.',
      };
    }

    const row = Array.isArray(data) ? data[0] : data;
    const serverRef =
      row && typeof row.order_reference === 'string' && row.order_reference
        ? row.order_reference
        : fallbackRef;
    const serverTotal =
      row && row.total_amount_mad !== undefined && row.total_amount_mad !== null
        ? Number(row.total_amount_mad)
        : authoritativeTotal;

    return {
      saved: true,
      reference: serverRef,
      totalMad: Number.isFinite(serverTotal) ? serverTotal : authoritativeTotal,
    };
  } catch (err) {
    return {
      saved: false,
      reference: fallbackRef,
      totalMad: authoritativeTotal,
      error:
        err instanceof Error ? err.message : 'Erreur réseau lors de l’enregistrement de la commande.',
    };
  }
}

export async function fetchAdminOrders(): Promise<AdminOrderRecord[]> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Configuration Supabase requise pour consulter les commandes.');
  }

  const { data, error } = await supabase
    .from('orders')
    .select(
      'id, order_reference, language, status, total_amount_mad, customer_notes, whatsapp_message_snapshot, admin_internal_notes, created_at, updated_at'
    )
    .order('created_at', { ascending: false })
    .limit(100);

  if (error) throw error;
  return (data ?? []).map((o) => ({
    ...o,
    total_amount_mad: Number(o.total_amount_mad),
  }));
}

export async function updateAdminOrderStatus(
  orderId: string,
  status: OrderStatus,
  adminInternalNotes?: string
): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Configuration Supabase requise pour modifier les commandes.');
  }

  const cleanAdminNotes =
    adminInternalNotes !== undefined ? sanitizeMultiline(adminInternalNotes, 600) : undefined;

  const updatePayload: { status: OrderStatus; admin_internal_notes?: string } = { status };
  if (cleanAdminNotes !== undefined) {
    updatePayload.admin_internal_notes = cleanAdminNotes;
  }

  const { error } = await supabase.from('orders').update(updatePayload).eq('id', orderId);
  if (error) throw error;
}

export function buildLocalOrderRecord(params: {
  reference: string;
  items: CartItem[];
  totalMad: number;
  customerNotes: string;
  language: Language;
  whatsappMessage: string;
}): LocalOrderRecord {
  return {
    id: `local-${Date.now()}`,
    reference: sanitizeSingleLine(params.reference, 40),
    items: params.items,
    totalMad: Math.max(0, Math.round(Number(params.totalMad || 0) * 100) / 100),
    customerNotes: sanitizeMultiline(params.customerNotes, 500),
    language: params.language,
    whatsappMessage: sanitizeMultiline(params.whatsappMessage, 4000),
    status: 'whatsapp_handoff',
    createdAt: new Date().toISOString(),
  };
}
