import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  DEFAULT_SETTINGS,
  SEED_CATEGORIES,
  SEED_PRODUCTS,
  SEED_PROMOTIONS,
} from '../data/seedCatalog';
import { TRANSLATIONS } from '../i18n/translations';
import { isSupabaseConfigured } from '../lib/supabase';
import { fetchPublicStorefrontData } from '../services/catalogService';
import {
  clampFiniteNumber,
  isSafeImageSrc,
  sanitizeCartItem,
  sanitizeSingleLine,
  validateStoredCart,
  validateStoredFavoriteProductIds,
  validateStoredFavorites,
  validateStoredOrderHistory,
} from '../utils/security';
import { getLocalizedStoreName } from '../utils/whatsapp';
import type {
  ApplicationSettings,
  CartItem,
  Category,
  FavoriteOrder,
  Language,
  LocalOrderRecord,
  OccasionTag,
  Product,
  Promotion,
} from '../types';

const LS_KEYS = {
  LANGUAGE: 'lamsat_oumi_lang_v1',
  CART: 'lamsat_oumi_cart_v1',
  FAVORITES: 'lamsat_oumi_favorites_v1',
  FAVORITE_PRODUCTS: 'lamsat_oumi_fav_products_v1',
  HISTORY: 'lamsat_oumi_history_v1',
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

interface AppContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (typeof TRANSLATIONS)['fr'];
  isRtl: boolean;

  isLoadingCatalog: boolean;
  hasCatalogLoaded: boolean;
  catalogError: string | null;
  refreshCatalog: () => Promise<void>;

  settings: ApplicationSettings;
  categories: Category[];
  products: Product[];
  promotions: Promotion[];

  activeSeoProduct: Product | null;
  setActiveSeoProduct: (product: Product | null) => void;

  cart: CartItem[];
  cartCount: number;
  cartTotalMad: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  addToCart: (item: CartItem) => void;
  updateCartItemQuantity: (itemId: string, quantity: number) => void;
  updateCartItemWeight: (itemId: string, weightGrams: number, newUnitPriceMad: number) => void;
  removeCartItem: (itemId: string) => void;
  clearCart: () => void;
  replaceCartWithItems: (items: CartItem[]) => void;

  favorites: FavoriteOrder[];
  saveFavoriteOrder: (name: string, occasion: OccasionTag, items: CartItem[]) => void;
  deleteFavoriteOrder: (id: string) => void;

  favoriteProductIds: string[];
  isProductFavorite: (productId: string) => boolean;
  toggleFavoriteProduct: (productId: string) => void;

  orderHistory: LocalOrderRecord[];
  addLocalOrderHistory: (record: LocalOrderRecord) => void;

  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => {
    const stored = loadJson<Language>(LS_KEYS.LANGUAGE, 'fr');
    return stored === 'ar' || stored === 'en' || stored === 'fr' ? stored : 'fr';
  });

  const [isLoadingCatalog, setIsLoadingCatalog] = useState(true);
  const [hasCatalogLoaded, setHasCatalogLoaded] = useState(false);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [settings, setSettings] = useState<ApplicationSettings>(DEFAULT_SETTINGS);
  const [categories, setCategories] = useState<Category[]>(
    isSupabaseConfigured ? [] : SEED_CATEGORIES
  );
  const [products, setProducts] = useState<Product[]>(
    isSupabaseConfigured ? [] : SEED_PRODUCTS
  );
  const [promotions, setPromotions] = useState<Promotion[]>(
    isSupabaseConfigured ? [] : SEED_PROMOTIONS
  );
  const [activeSeoProduct, setActiveSeoProduct] = useState<Product | null>(null);

  const inFlightRefreshRef = useRef<Promise<void> | null>(null);

  const [cart, setCart] = useState<CartItem[]>(() =>
    validateStoredCart(loadJson<unknown>(LS_KEYS.CART, []))
  );
  const [favorites, setFavorites] = useState<FavoriteOrder[]>(() =>
    validateStoredFavorites(loadJson<unknown>(LS_KEYS.FAVORITES, []))
  );
  const [favoriteProductIds, setFavoriteProductIds] = useState<string[]>(() =>
    validateStoredFavoriteProductIds(loadJson<unknown>(LS_KEYS.FAVORITE_PRODUCTS, []))
  );
  const [orderHistory, setOrderHistory] = useState<LocalOrderRecord[]>(() =>
    validateStoredOrderHistory(loadJson<unknown>(LS_KEYS.HISTORY, []))
  );

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    try {
      localStorage.setItem(LS_KEYS.LANGUAGE, JSON.stringify(lang));
    } catch {
      // ignore
    }
  }, []);

  const isRtl = language === 'ar';

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
    const localizedBrand = getLocalizedStoreName(settings.store_name, language);
    if (window.location.hash === '#lamsatoumiadmin-one') {
      document.title = `Administration — ${localizedBrand}`;
    } else if (language === 'ar') {
      document.title = `${localizedBrand} — حلويات ومملحات مغربية منزلية أصيلة`;
    } else if (language === 'en') {
      document.title = `${localizedBrand} — Artisanal Moroccan Pastries & Savory Catering`;
    } else {
      document.title = `${localizedBrand} — Pâtisserie Marocaine Artisanale & Traiteur`;
    }
  }, [language, isRtl, settings.store_name]);

  useEffect(() => {
    const logoUrl = settings.logo_url;
    if (!isSafeImageSrc(logoUrl)) return;
    const safeLogoUrl = logoUrl.trim();

    let cancelled = false;
    const setFaviconHref = (href: string, type?: string) => {
      let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      if (type) link.type = type;
      link.href = href;
    };

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      try {
        const size = 64;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setFaviconHref(safeLogoUrl);
          return;
        }
        ctx.beginPath();
        ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(img, 0, 0, size, size);
        setFaviconHref(canvas.toDataURL('image/png'), 'image/png');
      } catch {
        setFaviconHref(safeLogoUrl);
      }
    };
    img.onerror = () => {
      if (!cancelled) setFaviconHref(safeLogoUrl);
    };
    img.src = safeLogoUrl;

    return () => {
      cancelled = true;
    };
  }, [settings.logo_url]);

  const refreshCatalog = useCallback(async () => {
    if (inFlightRefreshRef.current) {
      return inFlightRefreshRef.current;
    }

    const task = (async () => {
      setIsLoadingCatalog(true);
      setCatalogError(null);
      try {
        const data = await fetchPublicStorefrontData();
        setCategories(data.categories);
        setProducts(data.products);
        setPromotions(data.promotions);
        setSettings(data.settings);
      } catch (err) {
        setCatalogError(err instanceof Error ? err.message : 'Erreur de chargement du catalogue.');
      } finally {
        setIsLoadingCatalog(false);
        setHasCatalogLoaded(true);
        inFlightRefreshRef.current = null;
      }
    })();

    inFlightRefreshRef.current = task;
    return task;
  }, []);

  useEffect(() => {
    void refreshCatalog();
  }, [refreshCatalog]);

  useEffect(() => {
    try {
      localStorage.setItem(LS_KEYS.CART, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(LS_KEYS.FAVORITES, JSON.stringify(favorites));
    } catch {
      // ignore
    }
  }, [favorites]);

  useEffect(() => {
    try {
      localStorage.setItem(LS_KEYS.FAVORITE_PRODUCTS, JSON.stringify(favoriteProductIds));
    } catch {
      // ignore
    }
  }, [favoriteProductIds]);

  useEffect(() => {
    try {
      localStorage.setItem(LS_KEYS.HISTORY, JSON.stringify(orderHistory));
    } catch {
      // ignore
    }
  }, [orderHistory]);

  const addToCart = useCallback(
    (newItem: CartItem) => {
      const sanitizedItem = sanitizeCartItem(newItem);
      if (!sanitizedItem) return;

      setCart((prev) => {
        if (sanitizedItem.type === 'individual') {
          const idx = prev.findIndex(
            (i) =>
              i.type === 'individual' &&
              i.productId === sanitizedItem.productId &&
              i.purchaseMode === sanitizedItem.purchaseMode &&
              i.weightGrams === sanitizedItem.weightGrams
          );
          if (idx >= 0) {
            return prev.map((item, i) =>
              i === idx
                ? {
                    ...item,
                    quantity: Math.min(100, item.quantity + sanitizedItem.quantity),
                  }
                : item
            );
          }
        }
        return [...prev.slice(0, 49), sanitizedItem];
      });
      showToast(TRANSLATIONS[language].cart.addedToast);
    },
    [language, showToast]
  );

  const updateCartItemQuantity = useCallback((itemId: string, quantity: number) => {
    const cleanQty = Math.round(clampFiniteNumber(quantity, 0, 100, 0));
    if (cleanQty <= 0) {
      setCart((prev) => prev.filter((item) => item.id !== itemId));
      return;
    }
    setCart((prev) =>
      prev.map((item) => (item.id === itemId ? { ...item, quantity: cleanQty } : item))
    );
  }, []);

  const updateCartItemWeight = useCallback(
    (itemId: string, weightGrams: number, newUnitPriceMad: number) => {
      const cleanWeight = Math.round(clampFiniteNumber(weightGrams, 50, 50_000, 0));
      const cleanPrice = Math.round(clampFiniteNumber(newUnitPriceMad, 0, 100_000, -1) * 100) / 100;
      if (cleanWeight < 50 || cleanPrice < 0) return;
      setCart((prev) =>
        prev.map((item) =>
          item.id === itemId && item.type === 'individual'
            ? { ...item, weightGrams: cleanWeight, unitPriceMad: cleanPrice }
            : item
        )
      );
    },
    []
  );

  const removeCartItem = useCallback((itemId: string) => {
    setCart((prev) => prev.filter((item) => item.id !== itemId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const replaceCartWithItems = useCallback((items: CartItem[]) => {
    const validated = validateStoredCart(items);
    setCart(
      validated.map((item) => ({
        ...item,
        id: `${item.type}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      }))
    );
  }, []);

  const saveFavoriteOrder = useCallback(
    (name: string, occasion: OccasionTag, items: CartItem[]) => {
      const validated = validateStoredCart(items);
      if (validated.length === 0) return;
      const totalMad =
        Math.round(
          validated.reduce((s, item) => s + item.unitPriceMad * item.quantity, 0) * 100
        ) / 100;
      const fav: FavoriteOrder = {
        id: `fav-${Date.now()}`,
        name:
          sanitizeSingleLine(name, 80) ||
          TRANSLATIONS[language].builder.boxNamePlaceholder,
        occasion,
        items: JSON.parse(JSON.stringify(validated)) as CartItem[],
        totalMad,
        createdAt: new Date().toISOString(),
      };
      setFavorites((prev) => [fav, ...prev].slice(0, 50));
    },
    [language]
  );

  const deleteFavoriteOrder = useCallback((id: string) => {
    setFavorites((prev) => prev.filter((f) => f.id !== id));
  }, []);

  const favoriteProductSet = useMemo(
    () => new Set(favoriteProductIds),
    [favoriteProductIds]
  );

  const isProductFavorite = useCallback(
    (productId: string) => favoriteProductSet.has(productId),
    [favoriteProductSet]
  );

  const toggleFavoriteProduct = useCallback((productId: string) => {
    const cleanId = sanitizeSingleLine(productId, 80);
    if (!cleanId) return;
    setFavoriteProductIds((prev) =>
      prev.includes(cleanId)
        ? prev.filter((id) => id !== cleanId)
        : [cleanId, ...prev].slice(0, 100)
    );
  }, []);

  const addLocalOrderHistory = useCallback((record: LocalOrderRecord) => {
    setOrderHistory((prev) => validateStoredOrderHistory([record, ...prev]).slice(0, 40));
  }, []);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const cartTotalMad = useMemo(
    () =>
      Math.round(
        cart.reduce((sum, item) => sum + item.unitPriceMad * item.quantity, 0) * 100
      ) / 100,
    [cart]
  );

  const t = TRANSLATIONS[language];

  const value: AppContextValue = {
    language,
    setLanguage,
    t,
    isRtl,
    isLoadingCatalog,
    hasCatalogLoaded,
    catalogError,
    refreshCatalog,
    settings,
    categories,
    products,
    promotions,
    activeSeoProduct,
    setActiveSeoProduct,
    cart,
    cartCount,
    cartTotalMad,
    isCartOpen,
    setIsCartOpen,
    addToCart,
    updateCartItemQuantity,
    updateCartItemWeight,
    removeCartItem,
    clearCart,
    replaceCartWithItems,
    favorites,
    saveFavoriteOrder,
    deleteFavoriteOrder,
    favoriteProductIds,
    isProductFavorite,
    toggleFavoriteProduct,
    orderHistory,
    addLocalOrderHistory,
    toastMessage,
    showToast,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
