import { Bookmark, Check, CheckCircle2, Clock, Copy, ExternalLink, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import {
  buildLocalOrderRecord,
  generateOrderReference,
  recordWhatsappHandoffOrder,
} from '../services/orderService';
import type { OccasionTag } from '../types';
import {
  calculateWeightPriceMad,
  formatMad,
  formatWeight,
  getEffectivePricePerKg,
} from '../utils/assortmentMath';
import {
  buildWhatsappOrderMessage,
  buildWhatsappUrl,
  getLocalizedName,
  isSafeExternalUrl,
  isValidWhatsappNumber,
} from '../utils/whatsapp';
import { recomputeAuthoritativeCart, sanitizeMultiline, sanitizeSingleLine } from '../utils/security';
import { Button, buttonClasses } from './ui/Button';
import { WhatsappIcon } from './WhatsappIcon';
import { ZelligeCorner, ZelligePatternBg } from './ZelligeDecor';

const OCCASIONS: OccasionTag[] = ['Family', 'Ramadan', 'Office', 'Wedding', 'Party', 'Personal'];

export function CartDrawer() {
  const {
    language,
    t,
    isCartOpen,
    setIsCartOpen,
    cart,
    cartTotalMad,
    products,
    categories,
    promotions,
    settings,
    updateCartItemQuantity,
    updateCartItemWeight,
    removeCartItem,
    clearCart,
    saveFavoriteOrder,
    addLocalOrderHistory,
    showToast,
  } = useApp();

  const [customerNotes, setCustomerNotes] = useState('');
  const [showFavForm, setShowFavForm] = useState(false);
  const [favName, setFavName] = useState('');
  const [favOccasion, setFavOccasion] = useState<OccasionTag>('Family');

  const [handoffState, setHandoffState] = useState<{
    url: string;
    message: string;
    reference: string;
    dbError?: string;
  } | null>(null);
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [copied, setCopied] = useState(false);

  const productMap = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  useEffect(() => {
    if (!isCartOpen) {
      setHandoffState(null);
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsCartOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isCartOpen, setIsCartOpen]);

  useEffect(() => {
    if (cart.length > 0 && handoffState) {
      setHandoffState(null);
    }
  }, [cart.length, handoffState]);

  if (!isCartOpen) return null;

  const handleSaveFavorite = (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    saveFavoriteOrder(sanitizeSingleLine(favName, 80), favOccasion, cart);
    setFavName('');
    setShowFavForm(false);
    showToast(t.cart.save);
  };

  const handlePrepareWhatsappOrder = async () => {
    if (cart.length === 0 || submittingOrder) return;

    setSubmittingOrder(true);
    try {
      const cleanNotes = sanitizeMultiline(customerNotes, 500);
      const clientReference = generateOrderReference();
      const { items: verifiedCartItems, totalMad: authoritativeTotal } =
        recomputeAuthoritativeCart(cart, products, promotions);

      if (verifiedCartItems.length === 0) {
        return;
      }

      const authoritativeMessage = buildWhatsappOrderMessage({
        items: verifiedCartItems,
        products,
        categories,
        settings,
        language,
        customerNotes: cleanNotes,
      });

      const handoffResult = await recordWhatsappHandoffOrder({
        reference: clientReference,
        items: verifiedCartItems,
        products,
        promotions,
        customerNotes: cleanNotes,
        language,
        whatsappMessage: authoritativeMessage,
      });

      const finalReference = handoffResult.reference || clientReference;
      const finalTotal = handoffResult.totalMad || authoritativeTotal;

      const validPhone = isValidWhatsappNumber(settings.whatsapp_number);
      const url = validPhone
        ? buildWhatsappUrl(settings.whatsapp_number, authoritativeMessage)
        : '';

      const localRecord = buildLocalOrderRecord({
        reference: finalReference,
        items: verifiedCartItems,
        totalMad: finalTotal,
        customerNotes: cleanNotes,
        language,
        whatsappMessage: authoritativeMessage,
      });

      addLocalOrderHistory(localRecord);

      if (validPhone && isSafeExternalUrl(url)) {
        setHandoffState({
          url,
          message: authoritativeMessage,
          reference: finalReference,
          dbError: handoffResult.error,
        });
        clearCart();
        setCustomerNotes('');
        setShowFavForm(false);
        setFavName('');

        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.target = '_blank';
        anchor.rel = 'noopener noreferrer';
        document.body.appendChild(anchor);
        anchor.click();
        document.body.removeChild(anchor);
      } else {
        showToast(
          language === 'ar'
            ? 'تم حفظ الطلب في السجل، لكن رقم واتساب غير مهيأ حالياً.'
            : language === 'en'
            ? 'Order saved to history, but no valid WhatsApp number is configured.'
            : 'Commande enregistrée dans l’historique, mais le numéro WhatsApp n’est pas configuré.'
        );
      }
    } finally {
      setSubmittingOrder(false);
    }
  };

  const handleCopyMessage = async () => {
    if (!handoffState) return;
    try {
      await navigator.clipboard.writeText(handoffState.message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const individualItems = cart.filter((i) => i.type === 'individual');
  const assortmentItems = cart.filter((i) => i.type === 'assortment');

  return createPortal(
    <div className="fixed inset-0 z-[70] flex justify-end bg-[#331D12]/55 backdrop-blur-xs">
      <div className="flex-1" onClick={() => setIsCartOpen(false)} aria-hidden="true" />
      <aside
        className="relative w-full max-w-lg bg-[#F3E9D8] h-full flex flex-col border-s border-[#B88A3D]/40 shadow-2xl overflow-hidden"
        aria-label={t.cart.title}
      >
        <ZelligePatternBg variant="subtle" />

        {/* Header */}
        <div className="relative z-10 px-6 py-4 bg-[#FAF4E9] border-b border-[#B88A3D]/35 flex items-center justify-between gap-4 overflow-hidden">
          <ZelligeCorner position="top-left" variant="subtle" size="sm" />
          <div className="relative z-10 flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#70452F]" />
            <h2 className="font-display text-2xl font-bold text-[#331D12]">{t.cart.title}</h2>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            aria-label="Fermer le panier"
            className="relative z-10 w-9 h-9 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-[#70452F] hover:border-[#70452F] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Cart Content */}
        <div className="relative z-10 flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {cart.length === 0 ? (
            handoffState ? (
              <div className="py-8 space-y-5">
                <div className="p-5 rounded-[12px] bg-[#FAF4E9] border border-[#25D366]/45 space-y-3 shadow-xs">
                  <div className="flex items-center gap-2.5 text-[#15803D]">
                    <CheckCircle2 className="w-6 h-6 shrink-0" aria-hidden="true" />
                    <div>
                      <h3 className="font-display text-xl font-bold text-[#331D12]">
                        {language === 'ar'
                          ? 'تم تجهيز الطلب وحفظه في السجل'
                          : language === 'en'
                          ? 'Order prepared & saved to history'
                          : 'Commande enregistrée dans l’historique'}
                      </h3>
                      <p className="text-xs font-bold text-[#70452F] tabular-nums">
                        Ref: {handoffState.reference}
                      </p>
                    </div>
                  </div>

                  {handoffState.dbError && (
                    <div
                      role="alert"
                      className="p-2.5 rounded-[8px] bg-[#FEF2F2] border border-[#E32636]/35 text-[11px] text-[#9E2A2B]"
                    >
                      {language === 'ar'
                        ? 'تعذر حفظ نسخة الطلب في الخادم مؤقتاً، لكن تم حفظه في السجل ويمكنك إرساله مباشرة عبر واتساب.'
                        : language === 'en'
                        ? 'Could not sync to the server right now, but your order is in local history and ready to send via WhatsApp.'
                        : 'La synchronisation serveur a échoué temporairement, mais la commande est dans votre historique et prête pour WhatsApp.'}
                    </div>
                  )}

                  <p className="text-xs text-[#70452F] leading-relaxed">{t.cart.whatsappNotice}</p>

                  <div className="flex flex-wrap gap-2 pt-1">
                    {handoffState.url && isSafeExternalUrl(handoffState.url) && (
                      <a
                        href={handoffState.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={buttonClasses({ variant: 'whatsapp', size: 'sm' })}
                      >
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.cart.fallbackLink}</span>
                      </a>
                    )}
                    <Button variant="outline" size="sm" onClick={handleCopyMessage}>
                      {copied ? (
                        <Check className="w-3.5 h-3.5 text-[#25D366]" aria-hidden="true" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>{copied ? t.cart.copied : t.cart.copyMessage}</span>
                    </Button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3">
                  <Link
                    to="/history"
                    onClick={() => setIsCartOpen(false)}
                    className={buttonClasses({ variant: 'brown', size: 'md' })}
                  >
                    <Clock className="w-4 h-4" aria-hidden="true" />
                    <span>{t.nav.history}</span>
                  </Link>
                  <Link
                    to="/catalog"
                    onClick={() => setIsCartOpen(false)}
                    className={buttonClasses({ variant: 'outline', size: 'md' })}
                  >
                    <span>{t.cart.continueShopping}</span>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="py-16 text-center space-y-4">
                <div className="w-14 h-14 mx-auto rounded-[10px] bg-[#FAF4E9] border border-[#B88A3D]/40 flex items-center justify-center text-[#70452F]">
                  <ShoppingBag className="w-6 h-6" />
                </div>
                <h3 className="font-display text-2xl font-bold text-[#331D12]">
                  {t.cart.emptyTitle}
                </h3>
                <p className="text-sm text-[#70452F] max-w-xs mx-auto">{t.cart.emptyDesc}</p>
                <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                  <Link
                    to="/assortment"
                    onClick={() => setIsCartOpen(false)}
                    className={buttonClasses({ variant: 'primary', size: 'md' })}
                  >
                    {t.cart.buildAssortment}
                  </Link>
                  <Link
                    to="/catalog"
                    onClick={() => setIsCartOpen(false)}
                    className={buttonClasses({ variant: 'outline', size: 'md' })}
                  >
                    {t.cart.continueShopping}
                  </Link>
                </div>
              </div>
            )
          ) : (
            <>
              {individualItems.length > 0 && (
                <section className="space-y-3">
                  <h3 className="text-xs font-semibold tracking-wide text-[#70452F]">
                    {t.cart.individualItems}
                  </h3>
                  <div className="space-y-3">
                    {individualItems.map((item) => {
                      const product = productMap.get(item.productId);
                      const name = product ? getLocalizedName(product, language) : 'Produit';
                      const { pricePerKg } = product
                        ? getEffectivePricePerKg(product, promotions)
                        : { pricePerKg: 0 };
                      const step = product?.weight_step_grams || 50;
                      const minW = product?.min_weight_grams || 250;

                      return (
                        <div
                          key={item.id}
                          className="bg-[#FAF4E9] border border-[#B88A3D]/30 rounded-[10px] p-4 space-y-3"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <h4 className="font-semibold text-sm text-[#331D12]">{name}</h4>
                              <p className="text-xs text-[#70452F] tabular-nums mt-0.5">
                                {item.purchaseMode === 'weight'
                                  ? `${formatWeight(item.weightGrams, language)} · ${formatMad(item.unitPriceMad, language)}`
                                  : `${
                                      product
                                        ? language === 'ar'
                                          ? product.unit_label_ar
                                          : language === 'en'
                                          ? product.unit_label_en
                                          : product.unit_label_fr
                                        : ''
                                    } · ${formatMad(item.unitPriceMad, language)}`}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeCartItem(item.id)}
                              aria-label="Supprimer"
                              className="text-[#70452F]/70 hover:text-[#E32636] p-1 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#B88A3D]/20">
                            {item.purchaseMode === 'weight' && product ? (
                              <div className="flex items-center gap-1.5 text-xs">
                                <button
                                  type="button"
                                  disabled={item.weightGrams - step < minW}
                                  onClick={() => {
                                    const nextW = item.weightGrams - step;
                                    updateCartItemWeight(
                                      item.id,
                                      nextW,
                                      calculateWeightPriceMad(pricePerKg, nextW)
                                    );
                                  }}
                                  className="px-2 py-1 rounded-[6px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-[#331D12] disabled:opacity-40 cursor-pointer"
                                >
                                  -{step}g
                                </button>
                                <span className="px-1.5 font-semibold tabular-nums text-[#331D12]">
                                  {formatWeight(item.weightGrams, language)}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const nextW = item.weightGrams + step;
                                    updateCartItemWeight(
                                      item.id,
                                      nextW,
                                      calculateWeightPriceMad(pricePerKg, nextW)
                                    );
                                  }}
                                  className="px-2 py-1 rounded-[6px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-[#331D12] cursor-pointer"
                                >
                                  +{step}g
                                </button>
                              </div>
                            ) : (
                              <span />
                            )}

                            <div className="flex items-center gap-3">
                              <div className="flex items-center border border-[#B88A3D]/40 bg-[#F3E9D8] rounded-[8px]">
                                <button
                                  type="button"
                                  onClick={() => updateCartItemQuantity(item.id, item.quantity - 1)}
                                  className="p-1.5 text-[#70452F] hover:text-[#331D12] cursor-pointer"
                                  aria-label="Diminuer quantité"
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </button>
                                <span className="px-2.5 text-xs font-semibold tabular-nums">
                                  {item.quantity}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => updateCartItemQuantity(item.id, item.quantity + 1)}
                                  className="p-1.5 text-[#70452F] hover:text-[#331D12] cursor-pointer"
                                  aria-label="Augmenter quantité"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              <span className="text-sm font-bold text-[#331D12] tabular-nums min-w-[70px] text-end">
                                {formatMad(item.unitPriceMad * item.quantity, language)}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {assortmentItems.length > 0 && (
                <section className="space-y-3">
                  <h3 className="text-xs font-semibold tracking-wide text-[#70452F]">
                    {t.cart.customBoxes}
                  </h3>
                  <div className="space-y-3">
                    {assortmentItems.map((item) => (
                      <div
                        key={item.id}
                        className="bg-[#FAF4E9] border border-[#B88A3D]/30 rounded-[10px] p-4 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h4 className="font-display text-lg font-bold text-[#331D12]">
                              {item.assortment.title}
                            </h4>
                            <p className="text-xs text-[#70452F] tabular-nums">
                              {formatWeight(item.assortment.totalWeightGrams, language)} ·{' '}
                              {formatMad(item.unitPriceMad, language)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeCartItem(item.id)}
                            aria-label="Supprimer l'assortiment"
                            className="text-[#70452F]/70 hover:text-[#E32636] p-1 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="space-y-2 pt-2 border-t border-[#B88A3D]/20 text-xs">
                          {item.assortment.categories.map((catAlloc) => {
                            const cat = categoryMap.get(catAlloc.categoryId);
                            const catName = cat ? getLocalizedName(cat, language) : 'Catégorie';
                            return (
                              <div key={catAlloc.categoryId} className="space-y-0.5">
                                <div className="flex justify-between font-semibold text-[#331D12]">
                                  <span>{catName}</span>
                                  <span className="tabular-nums">
                                    {formatWeight(catAlloc.allocatedGrams, language)}
                                  </span>
                                </div>
                                {catAlloc.items.map((pItem) => {
                                  const prod = productMap.get(pItem.productId);
                                  return (
                                    <div
                                      key={pItem.productId}
                                      className="flex justify-between text-[#70452F] ps-3"
                                    >
                                      <span>
                                        {prod ? getLocalizedName(prod, language) : 'Produit'} (
                                        {formatWeight(pItem.weightGrams, language)})
                                      </span>
                                      <span className="tabular-nums">
                                        {formatMad(pItem.priceMad, language)}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            );
                          })}
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-[#B88A3D]/20">
                          <div className="flex items-center border border-[#B88A3D]/40 bg-[#F3E9D8] rounded-[8px]">
                            <button
                              type="button"
                              onClick={() => updateCartItemQuantity(item.id, item.quantity - 1)}
                              className="p-1.5 text-[#70452F] hover:text-[#331D12] cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="px-2.5 text-xs font-semibold tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateCartItemQuantity(item.id, item.quantity + 1)}
                              className="p-1.5 text-[#70452F] hover:text-[#331D12] cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <span className="text-sm font-bold text-[#331D12] tabular-nums">
                            {formatMad(item.unitPriceMad * item.quantity, language)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Notes */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#70452F]" htmlFor="cart-notes">
                  {t.cart.notesLabel}
                </label>
                <textarea
                  id="cart-notes"
                  rows={2}
                  maxLength={500}
                  value={customerNotes}
                  onChange={(e) => {
                    setCustomerNotes(e.target.value);
                    setHandoffState(null);
                  }}
                  placeholder={t.cart.notesPlaceholder}
                  className="w-full rounded-[8px] border border-[#B88A3D]/40 bg-[#FAF4E9] px-3 py-2 text-sm text-[#331D12] placeholder:text-[#70452F]/55 focus:outline-none focus:border-[#70452F]"
                />
              </div>

              {/* Save as favorite */}
              {!showFavForm ? (
                <div className="flex items-center justify-between text-xs pt-1">
                  <button
                    type="button"
                    onClick={() => setShowFavForm(true)}
                    className="inline-flex items-center gap-1.5 text-[#70452F] hover:text-[#331D12] font-semibold cursor-pointer"
                  >
                    <Bookmark className="w-3.5 h-3.5 text-[#B88A3D]" />
                    <span>{t.cart.saveAsFavorite}</span>
                  </button>
                  <button
                    type="button"
                    onClick={clearCart}
                    className="text-[#70452F]/70 hover:text-[#E32636] cursor-pointer"
                  >
                    {t.cart.clearCart}
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleSaveFavorite}
                  className="p-4 rounded-[10px] bg-[#FAF4E9] border border-[#B88A3D]/35 space-y-3"
                >
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={favName}
                    onChange={(e) => setFavName(e.target.value)}
                    placeholder={t.cart.favoriteNamePlaceholder}
                    className="w-full rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] px-3 py-2 text-sm focus:outline-none focus:border-[#70452F]"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {OCCASIONS.map((occ) => (
                      <button
                        key={occ}
                        type="button"
                        onClick={() => setFavOccasion(occ)}
                        className={`px-2.5 py-1 rounded-[6px] text-xs font-semibold border transition-colors cursor-pointer ${
                          favOccasion === occ
                            ? 'bg-[#70452F] border-[#70452F] text-[#FAF4E9]'
                            : 'bg-[#F3E9D8] border-[#B88A3D]/35 text-[#70452F]'
                        }`}
                      >
                        {t.favorites.occasions[occ]}
                      </button>
                    ))}
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button variant="ghost" size="sm" onClick={() => setShowFavForm(false)}>
                      {t.cart.cancel}
                    </Button>
                    <Button type="submit" variant="brown" size="sm">
                      {t.cart.save}
                    </Button>
                  </div>
                </form>
              )}
            </>
          )}
        </div>

        {/* Footer Checkout Action */}
        {cart.length > 0 && (
          <div className="relative z-10 p-6 bg-[#FAF4E9] border-t border-[#B88A3D]/35 space-y-3 overflow-hidden">
            <ZelligeCorner position="bottom-right" variant="subtle" size="sm" />
            <div className="relative z-10 flex items-baseline justify-between">
              <span className="text-sm font-medium text-[#70452F]">{t.cart.totalLabel}</span>
              <span className="font-display text-2xl font-bold text-[#331D12] tabular-nums">
                {formatMad(cartTotalMad, language)}
              </span>
            </div>

            <Button
              variant="primary"
              size="lg"
              fullWidth
              disabled={submittingOrder}
              onClick={handlePrepareWhatsappOrder}
            >
              <WhatsappIcon className="w-5 h-5 text-white" />
              <span>{t.cart.whatsappCta}</span>
            </Button>

            <Button
              variant="ghost"
              size="sm"
              fullWidth
              onClick={() => setIsCartOpen(false)}
            >
              {t.cart.continueShopping}
            </Button>
          </div>
        )}
      </aside>
    </div>,
    document.body
  );
}
