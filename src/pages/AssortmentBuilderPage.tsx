import { Bookmark, Check, Minus, Plus, Scale, ShoppingBag, Trash2, Wand2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ReturnHomeLink } from '../components/ReturnHomeLink';
import { SafeImage } from '../components/SafeImage';
import { Button } from '../components/ui/Button';
import { ZelligeCorners, ZelligeDivider } from '../components/ZelligeDecor';
import { useApp } from '../context/AppContext';
import type { AssortmentCategoryAllocation, OccasionTag } from '../types';
import {
  WEIGHT_OPTIONS_KG,
  calculateWeightPriceMad,
  distributeWeightEqually,
  formatMad,
  formatWeight,
  getCategoryAllocatedTotal,
  getEffectivePricePerKg,
  isAssortmentComplete,
} from '../utils/assortmentMath';
import { sanitizeSingleLine } from '../utils/security';
import { getLocalizedName } from '../utils/whatsapp';

const OCCASIONS: OccasionTag[] = ['Family', 'Ramadan', 'Office', 'Wedding', 'Party', 'Personal'];

export function AssortmentBuilderPage() {
  const {
    language,
    t,
    categories,
    products,
    promotions,
    settings,
    addToCart,
    setIsCartOpen,
    saveFavoriteOrder,
    showToast,
  } = useApp();

  const availableCategories = useMemo(
    () =>
      categories
        .filter((c) => c.is_active && c.allow_in_assortment)
        .sort((a, b) => a.display_order - b.display_order),
    [categories]
  );

  const allowedWeightsKg = useMemo(
    () => WEIGHT_OPTIONS_KG.filter((w) => w >= (settings.min_assortment_kg || 1)),
    [settings.min_assortment_kg]
  );

  const [totalWeightKg, setTotalWeightKg] = useState<number>(2);
  const totalWeightGrams = Math.round(totalWeightKg * 1000);

  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [distributionMode, setDistributionMode] = useState<'automatic' | 'manual'>('automatic');
  const [allocations, setAllocations] = useState<Record<string, number>>({});
  const [selections, setSelections] = useState<Record<string, Record<string, number>>>({});
  const [boxTitle, setBoxTitle] = useState<string>('');

  const [showFavForm, setShowFavForm] = useState(false);
  const [favOccasion, setFavOccasion] = useState<OccasionTag>('Family');

  useEffect(() => {
    if (selectedCategoryIds.length === 0 && availableCategories.length >= 2) {
      const defaults = availableCategories.slice(0, 2).map((c) => c.id);
      setSelectedCategoryIds(defaults);
      setAllocations(distributeWeightEqually(totalWeightGrams, defaults));
    }
  }, [availableCategories, selectedCategoryIds.length, totalWeightGrams]);

  useEffect(() => {
    if (selectedCategoryIds.length === 0) {
      setAllocations({});
      return;
    }
    if (distributionMode === 'automatic') {
      const autoMap = distributeWeightEqually(totalWeightGrams, selectedCategoryIds);
      setAllocations(autoMap);
    } else {
      setAllocations((prev) => {
        const next: Record<string, number> = {};
        let runningSum = 0;
        for (const catId of selectedCategoryIds) {
          const val = Math.max(0, prev[catId] ?? 0);
          next[catId] = val;
          runningSum += val;
        }
        if (runningSum === 0) {
          return distributeWeightEqually(totalWeightGrams, selectedCategoryIds);
        }
        return next;
      });
    }
  }, [totalWeightGrams, selectedCategoryIds, distributionMode]);

  useEffect(() => {
    setSelections((prev) => {
      let changed = false;
      const next: Record<string, Record<string, number>> = { ...prev };
      for (const catId of Object.keys(next)) {
        const cap = allocations[catId] ?? 0;
        const catItems = next[catId] || {};
        const sum = Object.values(catItems).reduce((s, g) => s + g, 0);
        if (sum > cap) {
          changed = true;
          let excess = sum - cap;
          const updatedCat = { ...catItems };
          const keys = Object.keys(updatedCat).reverse();
          for (const pid of keys) {
            if (excess <= 0) break;
            const take = Math.min(updatedCat[pid], excess);
            updatedCat[pid] -= take;
            excess -= take;
            if (updatedCat[pid] <= 0) delete updatedCat[pid];
          }
          next[catId] = updatedCat;
        }
      }
      return changed ? next : prev;
    });
  }, [allocations]);

  const toggleCategory = (catId: string) => {
    setSelectedCategoryIds((prev) => {
      const exists = prev.includes(catId);
      const next = exists ? prev.filter((id) => id !== catId) : [...prev, catId];
      if (distributionMode === 'manual' && !exists) {
        setAllocations((curr) => ({ ...curr, [catId]: curr[catId] ?? 0 }));
      }
      return next;
    });
  };

  const handleManualAllocationChange = (catId: string, rawGrams: number) => {
    const safeRaw = Number.isFinite(rawGrams) ? rawGrams : 0;
    const clean = Math.max(0, Math.min(totalWeightGrams, Math.round(safeRaw)));
    const otherSum = selectedCategoryIds
      .filter((id) => id !== catId)
      .reduce((sum, id) => sum + (allocations[id] ?? 0), 0);
    const maxAllowed = Math.max(0, totalWeightGrams - otherSum);
    const clamped = Math.min(clean, maxAllowed);
    setAllocations((prev) => ({ ...prev, [catId]: clamped }));
  };

  const allocatedSumGrams = selectedCategoryIds.reduce(
    (sum, id) => sum + (allocations[id] ?? 0),
    0
  );
  const remainingToAllocateGrams = totalWeightGrams - allocatedSumGrams;

  const setProductGrams = (catId: string, productId: string, desiredGrams: number) => {
    const safeDesired = Number.isFinite(desiredGrams) ? desiredGrams : 0;
    const catCap = allocations[catId] ?? 0;
    const catItems = selections[catId] ?? {};
    const otherProductsSum = Object.entries(catItems)
      .filter(([pid]) => pid !== productId)
      .reduce((s, [, g]) => s + g, 0);

    const maxAllowed = Math.max(0, catCap - otherProductsSum);
    const clamped = Math.max(0, Math.min(maxAllowed, Math.round(safeDesired)));

    setSelections((prev) => {
      const nextCat = { ...(prev[catId] ?? {}) };
      if (clamped <= 0) {
        delete nextCat[productId];
      } else {
        nextCat[productId] = clamped;
      }
      return { ...prev, [catId]: nextCat };
    });
  };

  const handleAutoFillRemaining = (catId: string, productId: string) => {
    const catCap = allocations[catId] ?? 0;
    const catItems = selections[catId] ?? {};
    const currentTotal = Object.values(catItems).reduce((s, g) => s + g, 0);
    const remaining = Math.max(0, catCap - currentTotal);
    if (remaining <= 0) return;
    const currentProductGrams = catItems[productId] ?? 0;
    setProductGrams(catId, productId, currentProductGrams + remaining);
  };

  const productMap = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const structuredCategories: AssortmentCategoryAllocation[] = useMemo(() => {
    return selectedCategoryIds.map((catId) => {
      const allocatedGrams = allocations[catId] ?? 0;
      const catItems = selections[catId] ?? {};
      const items = Object.entries(catItems)
        .filter(([, g]) => g > 0)
        .map(([productId, weightGrams]) => {
          const product = productMap.get(productId);
          const { pricePerKg } = product
            ? getEffectivePricePerKg(product, promotions)
            : { pricePerKg: 0 };
          return {
            productId,
            weightGrams,
            priceMad: calculateWeightPriceMad(pricePerKg, weightGrams),
          };
        });
      return {
        categoryId: catId,
        allocatedGrams,
        items,
      };
    });
  }, [selectedCategoryIds, allocations, selections, productMap, promotions]);

  const totalSelectedGrams = structuredCategories.reduce(
    (s, c) => s + getCategoryAllocatedTotal(c),
    0
  );

  const totalBoxPriceMad = useMemo(
    () =>
      Math.round(
        structuredCategories.reduce(
          (sum, cat) => sum + cat.items.reduce((cs, item) => cs + item.priceMad, 0),
          0
        ) * 100
      ) / 100,
    [structuredCategories]
  );

  const complete = isAssortmentComplete(totalWeightGrams, structuredCategories);

  const buildAssortmentCartItem = () => ({
    id: `assort-${Date.now()}`,
    type: 'assortment' as const,
    quantity: 1,
    unitPriceMad: totalBoxPriceMad,
    assortment: {
      title: sanitizeSingleLine(boxTitle, 80) || t.builder.boxNamePlaceholder,
      totalWeightGrams,
      distributionMode,
      categories: structuredCategories,
    },
  });

  const handleAddBoxToCart = () => {
    if (!complete) return;
    addToCart(buildAssortmentCartItem());
    setIsCartOpen(true);
  };

  const handleSaveAsFavorite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!complete) return;
    const item = buildAssortmentCartItem();
    saveFavoriteOrder(item.assortment.title, favOccasion, [item]);
    setShowFavForm(false);
    showToast(t.cart.save);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="relative overflow-hidden bg-[#FAF4E9]/90 border border-[#B88A3D]/40 rounded-[10px] p-6 sm:p-8">
        <ZelligeCorners variant="ivory" size="sm" />
        <div className="relative z-10 space-y-3 max-w-2xl">
          <ReturnHomeLink />
          <div className="space-y-2">
            <h1 className="font-display text-4xl font-bold text-[#70452F]">{t.builder.title}</h1>
            <p className="text-sm text-[#70452F]/85">{t.builder.subtitle}</p>
          </div>
        </div>
      </div>

      <ZelligeDivider className="!px-0" />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-8">
          {/* Step 1 */}
          <section className="bg-[#FAF4E9] border border-[#B88A3D]/35 rounded-[10px] p-6 space-y-4">
            <h2 className="font-display text-2xl font-bold text-[#70452F]">
              {t.builder.step1Title}
            </h2>
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
              {allowedWeightsKg.map((kg) => (
                <button
                  key={kg}
                  type="button"
                  onClick={() => setTotalWeightKg(kg)}
                  className={`py-2.5 px-3 rounded-[8px] border text-sm font-semibold tabular-nums transition-colors cursor-pointer ${
                    totalWeightKg === kg
                      ? 'bg-[#70452F] border-[#70452F] text-[#FAF4E9]'
                      : 'bg-[#F3E9D8] border-[#B88A3D]/35 text-[#331D12] hover:border-[#70452F]'
                  }`}
                >
                  {formatWeight(kg * 1000, language)}
                </button>
              ))}
            </div>
          </section>

          {/* Step 2 */}
          <section className="bg-[#FAF4E9] border border-[#B88A3D]/35 rounded-[10px] p-6 space-y-4">
            <h2 className="font-display text-2xl font-bold text-[#70452F]">
              {t.builder.step2Title}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {availableCategories.map((cat) => {
                const selected = selectedCategoryIds.includes(cat.id);
                const catName = getLocalizedName(cat, language);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => toggleCategory(cat.id)}
                    className={`p-3.5 rounded-[8px] border text-start flex items-center gap-3 transition-colors cursor-pointer ${
                      selected
                        ? 'border-[#70452F] bg-[#EFE2CC]'
                        : 'border-[#B88A3D]/30 bg-[#F3E9D8] hover:border-[#B88A3D]'
                    }`}
                  >
                    <SafeImage
                      src={cat.image_url}
                      alt={catName}
                      className="w-12 h-12 rounded-[6px] object-cover shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[#331D12] truncate">{catName}</p>
                    </div>
                    <span
                      className={`w-5 h-5 rounded-[6px] border flex items-center justify-center shrink-0 ${
                        selected
                          ? 'bg-[#B88A3D] border-[#B88A3D] text-white'
                          : 'border-[#B88A3D]/50 bg-[#FAF4E9]'
                      }`}
                    >
                      {selected && <Check className="w-3.5 h-3.5" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Step 3 */}
          <section className="bg-[#FAF4E9] border border-[#B88A3D]/35 rounded-[10px] p-6 space-y-5">
            <h2 className="font-display text-2xl font-bold text-[#70452F]">
              {t.builder.step3Title}
            </h2>

            {selectedCategoryIds.length === 0 ? (
              <p className="text-sm text-[#70452F]">{t.builder.selectAtLeastOneCategory}</p>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setDistributionMode('automatic')}
                    className={`p-4 rounded-[8px] border text-start transition-colors cursor-pointer ${
                      distributionMode === 'automatic'
                        ? 'border-[#70452F] bg-[#EFE2CC]'
                        : 'border-[#B88A3D]/30 bg-[#F3E9D8] hover:border-[#B88A3D]'
                    }`}
                  >
                    <p className="text-sm font-semibold text-[#331D12]">{t.builder.autoDist}</p>
                    <p className="text-xs text-[#70452F] mt-1">{t.builder.autoDistDesc}</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDistributionMode('manual')}
                    className={`p-4 rounded-[8px] border text-start transition-colors cursor-pointer ${
                      distributionMode === 'manual'
                        ? 'border-[#70452F] bg-[#EFE2CC]'
                        : 'border-[#B88A3D]/30 bg-[#F3E9D8] hover:border-[#B88A3D]'
                    }`}
                  >
                    <p className="text-sm font-semibold text-[#331D12]">{t.builder.manualDist}</p>
                    <p className="text-xs text-[#70452F] mt-1">{t.builder.manualDistDesc}</p>
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 rounded-[8px] bg-[#F3E9D8] border border-[#B88A3D]/35 text-xs">
                  <span className="font-medium text-[#70452F]">
                    {t.builder.allocatedTotal} :{' '}
                    <strong className="text-[#331D12] tabular-nums">
                      {formatWeight(allocatedSumGrams, language)}
                    </strong>{' '}
                    / {formatWeight(totalWeightGrams, language)}
                  </span>
                  <span
                    className={`font-semibold tabular-nums ${
                      remainingToAllocateGrams === 0 ? 'text-[#15803D]' : 'text-[#E32636]'
                    }`}
                  >
                    {t.builder.remainingToAllocate} :{' '}
                    {formatWeight(remainingToAllocateGrams, language)}
                  </span>
                </div>

                <div className="space-y-3">
                  {selectedCategoryIds.map((catId) => {
                    const cat = categoryMap.get(catId);
                    const catName = cat ? getLocalizedName(cat, language) : 'Catégorie';
                    const grams = allocations[catId] ?? 0;
                    const otherSum = allocatedSumGrams - grams;
                    const maxCatGrams = totalWeightGrams - otherSum;

                    return (
                      <div
                        key={catId}
                        className="p-4 rounded-[8px] border border-[#B88A3D]/30 bg-[#F3E9D8] space-y-2"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-sm font-semibold text-[#331D12]">{catName}</span>
                          {distributionMode === 'manual' ? (
                            <div className="flex items-center gap-2">
                              <input
                                type="number"
                                min={0}
                                max={maxCatGrams}
                                step={50}
                                value={grams}
                                onChange={(e) =>
                                  handleManualAllocationChange(catId, Number(e.target.value))
                                }
                                className="w-24 px-2.5 py-1.5 rounded-[6px] border border-[#B88A3D]/45 bg-[#FAF4E9] text-sm font-semibold text-end tabular-nums focus:outline-none focus:border-[#70452F]"
                              />
                              <span className="text-xs text-[#70452F]">g</span>
                            </div>
                          ) : (
                            <span className="text-sm font-semibold tabular-nums text-[#331D12]">
                              {formatWeight(grams, language)}
                            </span>
                          )}
                        </div>

                        {distributionMode === 'manual' && (
                          <input
                            type="range"
                            min={0}
                            max={maxCatGrams}
                            step={50}
                            value={grams}
                            onChange={(e) =>
                              handleManualAllocationChange(catId, Number(e.target.value))
                            }
                            className="w-full accent-[#70452F] cursor-pointer"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </section>

          {/* Step 4 */}
          <section className="bg-[#FAF4E9] border border-[#B88A3D]/35 rounded-[10px] p-6 space-y-6">
            <h2 className="font-display text-2xl font-bold text-[#70452F]">
              {t.builder.step4Title}
            </h2>

            {selectedCategoryIds.length === 0 ? (
              <p className="text-sm text-[#70452F]">{t.builder.selectAtLeastOneCategory}</p>
            ) : (
              <div className="space-y-8">
                {selectedCategoryIds.map((catId) => {
                  const cat = categoryMap.get(catId);
                  const catName = cat ? getLocalizedName(cat, language) : 'Catégorie';
                  const catAllocated = allocations[catId] ?? 0;
                  const catItems = selections[catId] ?? {};
                  const catUsed = Object.values(catItems).reduce((s, g) => s + g, 0);
                  const catRemaining = Math.max(0, catAllocated - catUsed);
                  const catProducts = products.filter(
                    (p) =>
                      p.category_id === catId &&
                      p.is_available &&
                      p.allow_in_assortment &&
                      p.selling_mode !== 'unit'
                  );

                  const progressPct =
                    catAllocated > 0 ? Math.min(100, Math.round((catUsed / catAllocated) * 100)) : 0;

                  return (
                    <div
                      key={catId}
                      className="space-y-4 pt-4 first:pt-0 border-t first:border-t-0 border-[#B88A3D]/25"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="font-display text-xl font-bold text-[#331D12]">
                            {catName}
                          </h3>
                          <p className="text-xs text-[#70452F] tabular-nums">
                            {t.builder.remainingInCategory} :{' '}
                            <strong
                              className={
                                catRemaining === 0 && catAllocated > 0
                                  ? 'text-[#15803D]'
                                  : 'text-[#E32636]'
                              }
                            >
                              {formatWeight(catRemaining, language)}
                            </strong>{' '}
                            ({formatWeight(catUsed, language)} /{' '}
                            {formatWeight(catAllocated, language)})
                          </p>
                        </div>
                      </div>

                      <div className="h-2 rounded-[4px] bg-[#E7DAC3] overflow-hidden">
                        <div
                          className={`h-full transition-all duration-200 ${
                            catRemaining === 0 && catAllocated > 0 ? 'bg-[#15803D]' : 'bg-[#B88A3D]'
                          }`}
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>

                      {catProducts.length === 0 ? (
                        <p className="text-xs text-[#70452F]">{t.builder.noProductsInCategory}</p>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                          {catProducts.map((prod) => {
                            const pName = getLocalizedName(prod, language);
                            const currentGrams = catItems[prod.id] ?? 0;
                            const { pricePerKg } = getEffectivePricePerKg(prod, promotions);
                            const linePrice = calculateWeightPriceMad(pricePerKg, currentGrams);

                            return (
                              <div
                                key={prod.id}
                                className={`p-3.5 rounded-[8px] border transition-colors space-y-3 ${
                                  currentGrams > 0
                                    ? 'border-[#B88A3D] bg-[#EFE2CC]/65'
                                    : 'border-[#B88A3D]/30 bg-[#F3E9D8]'
                                }`}
                              >
                                <div className="flex items-start gap-3">
                                  <SafeImage
                                    src={prod.image_url}
                                    alt={pName}
                                    className="w-16 h-16 rounded-[6px] object-cover shrink-0"
                                  />
                                  <div className="flex-1 min-w-0">
                                    <h4 className="text-sm font-semibold text-[#331D12] truncate">
                                      {pName}
                                    </h4>
                                    <p className="text-xs text-[#70452F] tabular-nums">
                                      {formatMad(pricePerKg, language)} {t.catalog.perKg}
                                    </p>
                                    {currentGrams > 0 && (
                                      <p className="text-xs font-bold text-[#70452F] tabular-nums mt-1">
                                        {formatWeight(currentGrams, language)} ·{' '}
                                        {formatMad(linePrice, language)}
                                      </p>
                                    )}
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#B88A3D]/20">
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      disabled={currentGrams < 100}
                                      onClick={() =>
                                        setProductGrams(catId, prod.id, currentGrams - 100)
                                      }
                                      className="px-2 py-1 rounded-[6px] border border-[#B88A3D]/40 bg-[#FAF4E9] text-xs font-medium text-[#331D12] disabled:opacity-35 hover:border-[#70452F] cursor-pointer"
                                    >
                                      -100g
                                    </button>
                                    <button
                                      type="button"
                                      disabled={currentGrams < 50}
                                      onClick={() =>
                                        setProductGrams(catId, prod.id, currentGrams - 50)
                                      }
                                      className="px-2 py-1 rounded-[6px] border border-[#B88A3D]/40 bg-[#FAF4E9] text-xs font-medium text-[#331D12] disabled:opacity-35 hover:border-[#70452F] cursor-pointer"
                                    >
                                      <Minus className="w-3 h-3 inline" /> 50g
                                    </button>
                                    <button
                                      type="button"
                                      disabled={catRemaining < 50}
                                      onClick={() =>
                                        setProductGrams(catId, prod.id, currentGrams + 50)
                                      }
                                      className="px-2 py-1 rounded-[6px] border border-[#B88A3D]/40 bg-[#FAF4E9] text-xs font-medium text-[#331D12] disabled:opacity-35 hover:border-[#70452F] cursor-pointer"
                                    >
                                      <Plus className="w-3 h-3 inline" /> 50g
                                    </button>
                                    <button
                                      type="button"
                                      disabled={catRemaining < 100}
                                      onClick={() =>
                                        setProductGrams(catId, prod.id, currentGrams + 100)
                                      }
                                      className="px-2 py-1 rounded-[6px] border border-[#B88A3D]/40 bg-[#FAF4E9] text-xs font-medium text-[#331D12] disabled:opacity-35 hover:border-[#70452F] cursor-pointer"
                                    >
                                      +100g
                                    </button>
                                  </div>

                                  <div className="flex items-center gap-1.5">
                                    <input
                                      type="number"
                                      min={0}
                                      max={currentGrams + catRemaining}
                                      step={50}
                                      value={currentGrams}
                                      aria-label={`${pName} (${t.builder.customGrams})`}
                                      onChange={(e) =>
                                        setProductGrams(catId, prod.id, Number(e.target.value))
                                      }
                                      className="w-16 px-2 py-1 rounded-[6px] border border-[#B88A3D]/45 bg-[#FAF4E9] text-xs text-end tabular-nums"
                                    />
                                    {catRemaining > 0 && (
                                      <button
                                        type="button"
                                        onClick={() => handleAutoFillRemaining(catId, prod.id)}
                                        title={t.builder.autoFillRemaining}
                                        className="px-2 py-1 rounded-[6px] bg-[#70452F] text-[#FAF4E9] text-[11px] font-medium hover:bg-[#5B3725] flex items-center gap-1 cursor-pointer"
                                      >
                                        <Wand2 className="w-3 h-3" />
                                        <span className="hidden sm:inline">
                                          {t.builder.autoFillRemaining}
                                        </span>
                                      </button>
                                    )}
                                    {currentGrams > 0 && (
                                      <button
                                        type="button"
                                        onClick={() => setProductGrams(catId, prod.id, 0)}
                                        aria-label={t.builder.remove}
                                        className="p-1 text-[#70452F]/70 hover:text-[#E32636] cursor-pointer"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Step 5: Live Sticky Summary */}
        <aside className="relative overflow-hidden lg:col-span-4 lg:sticky lg:top-24 bg-[#FAF4E9] border border-[#B88A3D]/45 rounded-[10px] p-6 space-y-5 shadow-xs">
          <ZelligeCorners variant="subtle" size="sm" />
          <div className="relative z-10 flex items-center gap-2.5 pb-4 border-b border-[#B88A3D]/25">
            <Scale className="w-5 h-5 text-[#B88A3D]" />
            <h2 className="font-display text-2xl font-bold text-[#70452F]">
              {t.builder.step5Title}
            </h2>
          </div>

          <div>
            <input
              type="text"
              maxLength={80}
              value={boxTitle}
              onChange={(e) => setBoxTitle(e.target.value)}
              placeholder={t.builder.boxNamePlaceholder}
              className="w-full px-3.5 py-2 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm text-[#331D12] placeholder:text-[#70452F]/55 focus:outline-none focus:border-[#70452F]"
            />
          </div>

          <div className="space-y-1 text-sm">
            <div className="flex justify-between">
              <span className="text-[#70452F]">{t.builder.totalWeight}</span>
              <span className="font-semibold tabular-nums text-[#331D12]">
                {formatWeight(totalSelectedGrams, language)} /{' '}
                {formatWeight(totalWeightGrams, language)}
              </span>
            </div>
          </div>

          <div className="space-y-3 pt-3 border-t border-[#B88A3D]/25 max-h-[340px] overflow-y-auto">
            {structuredCategories.map((catAlloc) => {
              const cat = categoryMap.get(catAlloc.categoryId);
              const catName = cat ? getLocalizedName(cat, language) : 'Catégorie';
              const usedGrams = getCategoryAllocatedTotal(catAlloc);
              const catSubtotal = catAlloc.items.reduce((s, i) => s + i.priceMad, 0);

              return (
                <div
                  key={catAlloc.categoryId}
                  className="p-3 rounded-[8px] bg-[#F3E9D8] border border-[#B88A3D]/30 space-y-1.5 text-xs"
                >
                  <div className="flex justify-between font-semibold text-[#331D12]">
                    <span>{catName}</span>
                    <span className="tabular-nums">
                      {formatWeight(usedGrams, language)} /{' '}
                      {formatWeight(catAlloc.allocatedGrams, language)}
                    </span>
                  </div>

                  {catAlloc.items.map((item) => {
                    const p = productMap.get(item.productId);
                    return (
                      <div key={item.productId} className="flex justify-between text-[#70452F]">
                        <span className="truncate pe-2">
                          {p ? getLocalizedName(p, language) : 'Produit'} (
                          {formatWeight(item.weightGrams, language)})
                        </span>
                        <span className="tabular-nums shrink-0">
                          {formatMad(item.priceMad, language)}
                        </span>
                      </div>
                    );
                  })}

                  <div className="flex justify-between pt-1 border-t border-[#B88A3D]/20 font-semibold text-[#70452F]">
                    <span>Sous-total</span>
                    <span className="tabular-nums">{formatMad(catSubtotal, language)}</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-4 border-t border-[#B88A3D]/25 space-y-4">
            <div className="flex items-baseline justify-between">
              <span className="text-sm font-medium text-[#70452F]">{t.builder.totalPrice}</span>
              <span className="font-display text-3xl font-bold text-[#331D12] tabular-nums">
                {formatMad(totalBoxPriceMad, language)}
              </span>
            </div>

            <p className={`text-xs leading-relaxed ${complete ? 'text-[#15803D]' : 'text-[#70452F]'}`}>
              {complete ? t.builder.completeMessage : t.builder.incompleteMessage}
            </p>

            <Button
              variant="primary"
              size="lg"
              fullWidth
              disabled={!complete}
              onClick={handleAddBoxToCart}
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{t.builder.addBoxToCart}</span>
            </Button>

            {complete && !showFavForm && (
              <Button
                variant="outline"
                size="md"
                fullWidth
                onClick={() => setShowFavForm(true)}
              >
                <Bookmark className="w-3.5 h-3.5 text-[#B88A3D]" />
                <span>{t.builder.saveFavorite}</span>
              </Button>
            )}

            {showFavForm && (
              <form
                onSubmit={handleSaveAsFavorite}
                className="p-3.5 rounded-[8px] bg-[#F3E9D8] border border-[#B88A3D]/35 space-y-3"
              >
                <div className="flex flex-wrap gap-1.5">
                  {OCCASIONS.map((occ) => (
                    <button
                      key={occ}
                      type="button"
                      onClick={() => setFavOccasion(occ)}
                      className={`px-2.5 py-1 rounded-[6px] text-xs font-semibold border cursor-pointer ${
                        favOccasion === occ
                          ? 'bg-[#70452F] border-[#70452F] text-[#FAF4E9]'
                          : 'bg-[#FAF4E9] border-[#B88A3D]/35 text-[#70452F]'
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
          </div>
        </aside>
      </div>
    </div>
  );
}
