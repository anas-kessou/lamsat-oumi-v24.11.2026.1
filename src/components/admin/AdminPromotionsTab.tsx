import {
  ArrowDown,
  ArrowUp,
  Calendar,
  ChevronDown,
  Edit2,
  Eye,
  EyeOff,
  ImagePlus,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  deletePromotion,
  setPromotionActiveStatus,
  updatePromotionOrders,
  upsertPromotion,
} from '../../services/catalogService';
import type { Promotion } from '../../types';
import {
  formatMad,
  getPromotionScheduleStatus,
  type PromotionScheduleStatus,
} from '../../utils/assortmentMath';
import { extractErrorMessage, validateImageUploadFile } from '../../utils/security';
import { SafeImage } from '../SafeImage';
import { Button } from '../ui/Button';

const STATUS_BADGES: Record<
  PromotionScheduleStatus,
  { label: string; className: string }
> = {
  active: {
    label: 'Active sur l’accueil',
    className: 'bg-[#15803D]/12 text-[#15803D] border-[#15803D]/30',
  },
  inactive: {
    label: 'Désactivée',
    className: 'bg-[#70452F]/10 text-[#70452F] border-[#70452F]/25',
  },
  scheduled: {
    label: 'Planifiée',
    className: 'bg-[#B88A3D]/15 text-[#8B6220] border-[#B88A3D]/40',
  },
  expired: {
    label: 'Expirée',
    className: 'bg-[#E32636]/10 text-[#E32636] border-[#E32636]/30',
  },
};

function formatDateBadge(value: string | null | undefined): string {
  if (!value) return '';
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) return '';
  return new Date(ms).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function AdminPromotionsTab() {
  const { promotions, categories, products, refreshCatalog } = useApp();

  const [editing, setEditing] = useState<Partial<Promotion> | null>(null);
  const [originalImageUrl, setOriginalImageUrl] = useState<string>('');
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [previewObjectUrl, setPreviewObjectUrl] = useState<string | null>(null);
  const [showDiscountOptions, setShowDiscountOptions] = useState(false);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const sortedPromotions = useMemo(
    () =>
      [...promotions].sort((a, b) => {
        const orderDiff = (a.display_order ?? 0) - (b.display_order ?? 0);
        if (orderDiff !== 0) return orderDiff;
        return Date.parse(b.created_at || '') - Date.parse(a.created_at || '');
      }),
    [promotions]
  );

  // Clean up local object URL whenever preview changes or unmounts
  useEffect(() => {
    return () => {
      if (previewObjectUrl) {
        URL.revokeObjectURL(previewObjectUrl);
      }
    };
  }, [previewObjectUrl]);

  const closeEditor = () => {
    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl);
    }
    setPreviewObjectUrl(null);
    setPendingFile(null);
    setOriginalImageUrl('');
    setShowDiscountOptions(false);
    setEditing(null);
    setError(null);
  };

  const openCreateModal = () => {
    const nextOrder =
      sortedPromotions.length > 0
        ? Math.max(...sortedPromotions.map((p) => p.display_order ?? 0)) + 1
        : 1;
    setError(null);
    setNotice(null);
    setPendingFile(null);
    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl);
      setPreviewObjectUrl(null);
    }
    setOriginalImageUrl('');
    setShowDiscountOptions(false);
    setEditing({
      title: '',
      title_fr: '',
      title_ar: '',
      title_en: '',
      subtitle_fr: '',
      subtitle_ar: '',
      subtitle_en: '',
      banner_image_url: '',
      discount_percentage: null,
      promotional_price: null,
      target_category_id: null,
      product_ids: [],
      start_date: null,
      end_date: null,
      is_active: true,
      display_order: nextOrder,
    });
  };

  const openEditModal = (promo: Promotion) => {
    setError(null);
    setNotice(null);
    setPendingFile(null);
    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl);
      setPreviewObjectUrl(null);
    }
    setOriginalImageUrl(promo.banner_image_url || '');
    setShowDiscountOptions(
      Boolean(
        promo.discount_percentage ||
          promo.promotional_price ||
          promo.target_category_id ||
          (promo.product_ids && promo.product_ids.length > 0)
      )
    );
    setEditing({
      ...promo,
      title: promo.title || promo.title_fr || '',
      start_date: promo.start_date ? promo.start_date.slice(0, 10) : null,
      end_date: promo.end_date ? promo.end_date.slice(0, 10) : null,
    });
  };

  const handleSelectImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !editing) return;

    const check = validateImageUploadFile(file);
    if (!check.valid) {
      setError(check.error || 'Fichier image non autorisé.');
      return;
    }

    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl);
    }
    const nextPreviewUrl = URL.createObjectURL(file);
    setError(null);
    setPendingFile(file);
    setPreviewObjectUrl(nextPreviewUrl);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;

    const hasImage = Boolean(pendingFile || (editing.banner_image_url || '').trim());
    if (!hasImage) {
      setError('Veuillez sélectionner une image promotionnelle depuis votre appareil.');
      return;
    }

    if (
      editing.start_date &&
      editing.end_date &&
      Date.parse(editing.end_date) < Date.parse(editing.start_date)
    ) {
      setError('La date de fin doit être postérieure ou égale à la date de début.');
      return;
    }

    if (
      editing.discount_percentage !== null &&
      editing.discount_percentage !== undefined &&
      (editing.discount_percentage < 0 || editing.discount_percentage > 90)
    ) {
      setError('La remise doit être comprise entre 0 % et 90 %.');
      return;
    }

    const hasDiscountValue =
      (editing.discount_percentage !== null &&
        editing.discount_percentage !== undefined &&
        editing.discount_percentage > 0) ||
      (editing.promotional_price !== null &&
        editing.promotional_price !== undefined &&
        editing.promotional_price > 0);
    const hasTargets =
      Boolean(editing.target_category_id) ||
      Boolean(editing.product_ids && editing.product_ids.length > 0);

    if (hasDiscountValue && !hasTargets) {
      setShowDiscountOptions(true);
      setError(
        'Veuillez sélectionner une catégorie ciblée ou au moins un produit pour appliquer cette remise sur les prix.'
      );
      return;
    }

    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      await upsertPromotion(editing, {
        imageFile: pendingFile,
        previousImageUrl: originalImageUrl,
      });
      await refreshCatalog();
      setNotice(
        editing.id
          ? 'Promotion mise à jour et publiée sur la boutique.'
          : 'Nouvelle image promotionnelle ajoutée à l’accueil.'
      );
      closeEditor();
    } catch (err) {
      setError(extractErrorMessage(err, 'Erreur lors de la sauvegarde.'));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (promo: Promotion) => {
    setBusyId(promo.id);
    setError(null);
    setNotice(null);
    try {
      await setPromotionActiveStatus(promo.id, !promo.is_active);
      await refreshCatalog();
    } catch (err) {
      setError(extractErrorMessage(err, 'Impossible de modifier le statut.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleMoveSlide = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= sortedPromotions.length) return;

    const reordered = [...sortedPromotions];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);

    const updates = reordered.map((item, idx) => ({
      id: item.id,
      display_order: idx + 1,
    }));

    setBusyId(moved.id);
    setError(null);
    setNotice(null);
    try {
      await updatePromotionOrders(updates);
      await refreshCatalog();
    } catch (err) {
      setError(extractErrorMessage(err, 'Impossible de réorganiser les bannières.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (promo: Promotion) => {
    setBusyId(promo.id);
    setError(null);
    setNotice(null);
    try {
      await deletePromotion(promo.id, promo.banner_image_url);
      await refreshCatalog();
      setConfirmDeleteId(null);
      setNotice('Promotion et fichier image supprimés.');
    } catch (err) {
      setError(extractErrorMessage(err, 'Erreur lors de la suppression.'));
    } finally {
      setBusyId(null);
    }
  };

  const modalPreviewSrc = previewObjectUrl || editing?.banner_image_url || '';

  const targetedProductsForPreview = useMemo(() => {
    if (!editing) return [];
    const selectedSet = new Set(editing.product_ids ?? []);
    return products.filter(
      (p) =>
        (editing.target_category_id && p.category_id === editing.target_category_id) ||
        selectedSet.has(p.id)
    );
  }, [editing, products]);

  const hasConfiguredDiscount = Boolean(
    editing &&
      ((editing.discount_percentage !== null &&
        editing.discount_percentage !== undefined &&
        editing.discount_percentage > 0) ||
        (editing.promotional_price !== null &&
          editing.promotional_price !== undefined &&
          editing.promotional_price > 0))
  );

  return (
    <div className="space-y-5">
      <div className="bg-[#FAF4E9] border border-[#B88A3D]/35 rounded-[10px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <h3 className="font-display text-lg font-bold text-[#331D12]">
            Bannières promotionnelles de l’accueil
          </h3>
          <p className="text-xs text-[#70452F]">
            Taille recommandée : <strong className="text-[#331D12]">1600 × 900 px (16:9)</strong> ·
            JPG, PNG ou WebP (max 5 Mo). Les bannières actives et remises liées s’appliquent
            immédiatement sur la boutique.
          </p>
        </div>
        <Button variant="primary" size="md" onClick={openCreateModal} className="shrink-0">
          <Plus className="w-4 h-4" />
          <span>Ajouter une bannière</span>
        </Button>
      </div>

      {error && !editing && (
        <div className="p-3 rounded-[8px] bg-[#FEF2F2] border border-[#E32636]/40 text-xs text-[#E32636]">
          {error}
        </div>
      )}

      {notice && !editing && (
        <div className="p-3 rounded-[8px] bg-[#15803D]/10 border border-[#15803D]/30 text-xs font-medium text-[#15803D]">
          {notice}
        </div>
      )}

      {sortedPromotions.length === 0 ? (
        <div className="bg-[#FAF4E9] border border-dashed border-[#B88A3D]/50 rounded-[10px] p-10 text-center space-y-3">
          <ImagePlus className="w-10 h-10 text-[#B88A3D] mx-auto" />
          <div className="space-y-1">
            <p className="font-display text-xl font-bold text-[#331D12]">
              Aucune bannière promotionnelle
            </p>
            <p className="text-xs text-[#70452F] max-w-md mx-auto">
              Ajoutez votre première image promotionnelle pour l’afficher en tête de la page
              d’accueil.
            </p>
          </div>
          <Button variant="primary" size="md" onClick={openCreateModal}>
            <Plus className="w-4 h-4" />
            <span>Ajouter une bannière</span>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {sortedPromotions.map((promo, index) => {
            const status = getPromotionScheduleStatus(promo);
            const badge = STATUS_BADGES[status];
            const internalLabel =
              promo.title || promo.title_fr || promo.title_en || promo.title_ar || `Slide #${index + 1}`;
            const startLabel = formatDateBadge(promo.start_date);
            const endLabel = formatDateBadge(promo.end_date);
            const isBusy = busyId === promo.id;

            return (
              <div
                key={promo.id}
                className="bg-[#FAF4E9] border border-[#B88A3D]/35 rounded-[10px] overflow-hidden flex flex-col shadow-xs"
              >
                {/* Visual Thumbnail */}
                <div className="relative aspect-[16/9] bg-[#EAE0CD] border-b border-[#B88A3D]/25 overflow-hidden">
                  <SafeImage
                    src={promo.banner_image_url}
                    alt={internalLabel}
                    fallbackLabel={internalLabel}
                    className="w-full h-full object-contain"
                  />
                  <span className="absolute top-2.5 start-2.5 px-2 py-0.5 rounded-[6px] bg-[#331D12]/80 text-[#FAF4E9] text-[11px] font-bold tabular-nums">
                    #{index + 1}
                  </span>
                  <span
                    className={`absolute top-2.5 end-2.5 px-2.5 py-0.5 rounded-[6px] border text-[11px] font-semibold backdrop-blur-xs bg-[#FAF4E9]/90 ${badge.className}`}
                  >
                    {badge.label}
                  </span>
                </div>

                {/* Card Controls & Metadata */}
                <div className="p-4 flex-1 flex flex-col justify-between gap-3.5">
                  <div className="space-y-1.5">
                    <h4 className="font-display text-lg font-bold text-[#331D12] line-clamp-1">
                      {internalLabel}
                    </h4>

                    {(promo.discount_percentage || promo.promotional_price) && (
                      <div className="inline-flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                        {promo.discount_percentage ? (
                          <span className="px-2 py-0.5 rounded-[5px] bg-[#E32636] text-white tabular-nums">
                            -{Math.round(promo.discount_percentage)}%
                          </span>
                        ) : null}
                        {promo.promotional_price ? (
                          <span className="px-2 py-0.5 rounded-[5px] bg-[#B88A3D]/15 text-[#70452F] tabular-nums">
                            {formatMad(promo.promotional_price, 'fr')} / kg
                          </span>
                        ) : null}
                        <span className="font-medium text-[#70452F]">
                          ·{' '}
                          {promo.target_category_id
                            ? categories.find((c) => c.id === promo.target_category_id)?.name_fr ||
                              'Catégorie'
                            : `${promo.product_ids?.length ?? 0} produit(s)`}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center gap-1.5 text-[11px] text-[#70452F] tabular-nums">
                      <Calendar className="w-3.5 h-3.5 text-[#B88A3D] shrink-0" />
                      {startLabel || endLabel ? (
                        <span>
                          {startLabel ? `Du ${startLabel}` : 'Dès maintenant'}
                          {endLabel ? ` au ${endLabel}` : ' · Sans date de fin'}
                        </span>
                      ) : (
                        <span>Toujours active (sans dates)</span>
                      )}
                    </div>
                  </div>

                  {/* Quick Order + Toggle + Edit/Delete */}
                  <div className="space-y-2.5 pt-2.5 border-t border-[#B88A3D]/20">
                    <div className="flex items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          disabled={index === 0 || isBusy}
                          onClick={() => handleMoveSlide(index, -1)}
                          aria-label="Monter la bannière"
                          title="Monter"
                          className="p-1.5 rounded-[6px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-[#70452F] hover:border-[#70452F] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={index === sortedPromotions.length - 1 || isBusy}
                          onClick={() => handleMoveSlide(index, 1)}
                          aria-label="Descendre la bannière"
                          title="Descendre"
                          className="p-1.5 rounded-[6px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-[#70452F] hover:border-[#70452F] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleToggleActive(promo)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[6px] border text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                          promo.is_active
                            ? 'border-[#15803D]/35 bg-[#15803D]/10 text-[#15803D] hover:bg-[#15803D]/15'
                            : 'border-[#B88A3D]/45 bg-[#F3E9D8] text-[#70452F] hover:border-[#70452F]'
                        }`}
                      >
                        {promo.is_active ? (
                          <>
                            <Eye className="w-3.5 h-3.5" />
                            <span>Active</span>
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-3.5 h-3.5" />
                            <span>Inactive</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div className="flex items-center justify-end gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => openEditModal(promo)}
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        <span>Modifier</span>
                      </Button>

                      {confirmDeleteId === promo.id ? (
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            variant="primary"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => handleDelete(promo)}
                          >
                            {isBusy ? 'Suppression...' : 'Confirmer'}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            Non
                          </Button>
                        </div>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteId(promo.id)}
                          className="text-[#E32636]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Supprimer</span>
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#331D12]/60 backdrop-blur-xs">
          <form
            onSubmit={handleSave}
            className="bg-[#FAF4E9] border border-[#B88A3D]/45 rounded-[10px] max-w-2xl w-full max-h-[92dvh] overflow-y-auto p-5 sm:p-6 space-y-5 shadow-xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#B88A3D]/25">
              <h3 className="font-display text-2xl font-bold text-[#70452F]">
                {editing.id ? 'Modifier la bannière promotionnelle' : 'Nouvelle bannière promotionnelle'}
              </h3>
              <button
                type="button"
                onClick={closeEditor}
                aria-label="Fermer"
                className="p-1.5 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-[#70452F] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {error && (
              <div className="p-3 rounded-[8px] bg-[#FEF2F2] border border-[#E32636]/40 text-xs text-[#E32636]">
                {error}
              </div>
            )}

            {/* Image Upload & Instant Local Preview Before Saving */}
            <div className="space-y-2.5">
              <label className="text-xs font-semibold text-[#331D12] block">
                Image promotionnelle <span className="text-[#E32636]">*</span>
              </label>

              <div className="rounded-[10px] border border-[#B88A3D]/45 bg-[#EAE0CD] overflow-hidden aspect-[16/9] flex items-center justify-center">
                {modalPreviewSrc ? (
                  <img
                    src={modalPreviewSrc}
                    alt="Aperçu de la bannière"
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div className="text-center p-6 space-y-2 text-[#70452F]">
                    <ImagePlus className="w-10 h-10 mx-auto text-[#B88A3D]" />
                    <p className="text-xs font-medium">
                      Aucune image sélectionnée. Formats acceptés : JPG, PNG, WebP (max 5 Mo).
                    </p>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 px-4 py-2 rounded-[8px] border border-[#B88A3D]/55 bg-[#F3E9D8] hover:bg-[#EAE0CD] text-xs font-semibold text-[#331D12] cursor-pointer transition-colors">
                  <Upload className="w-4 h-4 text-[#70452F]" />
                  <span>
                    {modalPreviewSrc ? 'Remplacer l’image' : 'Choisir une image sur cet appareil'}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleSelectImageFile}
                    className="hidden"
                  />
                </label>

                {pendingFile && (
                  <span className="text-[11px] text-[#70452F] tabular-nums">
                    Prêt à téléverser : {pendingFile.name} (
                    {(pendingFile.size / 1024).toFixed(0)} Ko)
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#70452F]/85">
                Format recommandé : <strong className="text-[#331D12]">1600 × 900 px</strong> (ratio{' '}
                <strong>16:9</strong> paysage · JPG, PNG ou WebP · max 5 Mo).
              </p>
            </div>

            {/* Internal Title + Display Order */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2 space-y-1">
                <label className="text-xs font-semibold text-[#331D12]">
                  Titre interne (optionnel — visible uniquement en admin)
                </label>
                <input
                  type="text"
                  maxLength={120}
                  placeholder="Ex : Offre Ramadan 2026, Coffret Aïd..."
                  value={editing.title || ''}
                  onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#331D12]">Ordre d’affichage</label>
                <input
                  type="number"
                  min={0}
                  max={9999}
                  value={editing.display_order ?? 1}
                  onChange={(e) => {
                    const num = Number(e.target.value);
                    setEditing({
                      ...editing,
                      display_order: Number.isFinite(num) ? Math.max(0, Math.round(num)) : 0,
                    });
                  }}
                  className="w-full px-3 py-2 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm tabular-nums"
                />
              </div>
            </div>

            {/* Optional Start & Expiration Dates */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-[#331D12]">
                    Date de début (optionnelle)
                  </label>
                  {editing.start_date && (
                    <button
                      type="button"
                      onClick={() => setEditing({ ...editing, start_date: null })}
                      className="text-[11px] font-semibold text-[#B88A3D] hover:underline cursor-pointer"
                    >
                      Effacer
                    </button>
                  )}
                </div>
                <input
                  type="date"
                  value={(editing.start_date || '').slice(0, 10)}
                  onChange={(e) =>
                    setEditing({ ...editing, start_date: e.target.value || null })
                  }
                  className="w-full px-3 py-2 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-[#331D12]">
                    Date d’expiration (optionnelle)
                  </label>
                  {editing.end_date && (
                    <button
                      type="button"
                      onClick={() => setEditing({ ...editing, end_date: null })}
                      className="text-[11px] font-semibold text-[#B88A3D] hover:underline cursor-pointer"
                    >
                      Effacer
                    </button>
                  )}
                </div>
                <input
                  type="date"
                  value={(editing.end_date || '').slice(0, 10)}
                  onChange={(e) =>
                    setEditing({ ...editing, end_date: e.target.value || null })
                  }
                  className="w-full px-3 py-2 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm"
                />
              </div>
            </div>

            {/* Active Checkbox */}
            <label className="flex items-center gap-2.5 text-xs font-semibold text-[#331D12] cursor-pointer">
              <input
                type="checkbox"
                checked={editing.is_active ?? true}
                onChange={(e) => setEditing({ ...editing, is_active: e.target.checked })}
              />
              <span>Promotion active (visible sur la page d’accueil)</span>
            </label>

            {/* Catalog Discount & Live Product Pricing Link */}
            <div className="border border-[#B88A3D]/35 rounded-[8px] bg-[#F3E9D8]/70 overflow-hidden">
              <button
                type="button"
                onClick={() => setShowDiscountOptions((prev) => !prev)}
                className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold text-[#70452F] cursor-pointer"
              >
                <span className="flex items-center gap-2 flex-wrap">
                  <span>Remise &amp; impact sur les prix produits (optionnel)</span>
                  {hasConfiguredDiscount && (
                    <span className="px-2 py-0.5 rounded-[5px] bg-[#E32636] text-white text-[10px] font-bold tabular-nums">
                      {editing.discount_percentage
                        ? `-${Math.round(editing.discount_percentage)}%`
                        : `${editing.promotional_price} DH/kg`}
                      {targetedProductsForPreview.length > 0
                        ? ` · ${targetedProductsForPreview.length} prod.`
                        : ''}
                    </span>
                  )}
                </span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform shrink-0 ${
                    showDiscountOptions ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {showDiscountOptions && (
                <div className="p-3.5 pt-2.5 space-y-3 border-t border-[#B88A3D]/20">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold">Remise (%)</label>
                      <input
                        type="number"
                        min={0}
                        max={90}
                        step="1"
                        placeholder="Ex : 15"
                        value={editing.discount_percentage ?? ''}
                        onChange={(e) => {
                          const raw = e.target.value;
                          const num = Number(raw);
                          setEditing({
                            ...editing,
                            discount_percentage:
                              raw && Number.isFinite(num) ? Math.min(90, Math.max(0, num)) : null,
                          });
                        }}
                        className="w-full px-3 py-2 rounded-[8px] border border-[#B88A3D]/40 bg-[#FAF4E9] text-sm tabular-nums"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold">Prix fixe promo / kg (DH)</label>
                      <input
                        type="number"
                        min={0}
                        max={50000}
                        step="1"
                        placeholder="Optionnel"
                        value={editing.promotional_price ?? ''}
                        onChange={(e) => {
                          const raw = e.target.value;
                          const num = Number(raw);
                          setEditing({
                            ...editing,
                            promotional_price:
                              raw && Number.isFinite(num) ? Math.max(0, num) : null,
                          });
                        }}
                        className="w-full px-3 py-2 rounded-[8px] border border-[#B88A3D]/40 bg-[#FAF4E9] text-sm tabular-nums"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold">Catégorie ciblée</label>
                      <select
                        value={editing.target_category_id || ''}
                        onChange={(e) =>
                          setEditing({ ...editing, target_category_id: e.target.value || null })
                        }
                        className="w-full px-3 py-2 rounded-[8px] border border-[#B88A3D]/40 bg-[#FAF4E9] text-sm"
                      >
                        <option value="">Aucune</option>
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name_fr}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-semibold">Produits associés</label>
                      <div className="inline-flex items-center gap-2 text-[11px] font-semibold">
                        <button
                          type="button"
                          onClick={() =>
                            setEditing({ ...editing, product_ids: products.map((p) => p.id) })
                          }
                          className="text-[#70452F] hover:text-[#B88A3D] underline cursor-pointer"
                        >
                          Tout sélectionner
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditing({ ...editing, product_ids: [] })}
                          className="text-[#70452F]/70 hover:text-[#E32636] underline cursor-pointer"
                        >
                          Effacer
                        </button>
                      </div>
                    </div>
                    <div className="max-h-32 overflow-y-auto p-3 rounded-[8px] border border-[#B88A3D]/35 bg-[#FAF4E9] grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      {products.map((p) => {
                        const fromCategory = editing.target_category_id === p.category_id;
                        const checked = (editing.product_ids?.includes(p.id) ?? false) || fromCategory;
                        return (
                          <label key={p.id} className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={fromCategory}
                              onChange={(e) => {
                                const current = editing.product_ids ?? [];
                                const next = e.target.checked
                                  ? [...current, p.id]
                                  : current.filter((id) => id !== p.id);
                                setEditing({ ...editing, product_ids: next });
                              }}
                            />
                            <span className="truncate">
                              {p.name_fr}
                              {fromCategory ? ' (catégorie)' : ''}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  {hasConfiguredDiscount && (
                    <div className="rounded-[8px] border border-[#B88A3D]/35 bg-[#FAF4E9] p-3 space-y-2">
                      {targetedProductsForPreview.length === 0 ? (
                        <p className="text-xs text-[#9A3412] font-medium">
                          Sélectionnez une catégorie ciblée ou au moins un produit ci-dessus pour
                          que cette remise mette à jour les prix du catalogue.
                        </p>
                      ) : (
                        <>
                          <p className="text-[11px] font-bold text-[#70452F]">
                            Aperçu des prix appliqués ({targetedProductsForPreview.length} produit
                            {targetedProductsForPreview.length > 1 ? 's' : ''}) :
                          </p>
                          <div className="max-h-28 overflow-y-auto divide-y divide-[#B88A3D]/15 text-xs">
                            {targetedProductsForPreview.map((p) => {
                              const baseKg = Number(p.price_per_kg) || 0;
                              let newKg = baseKg;
                              if (
                                editing.promotional_price &&
                                editing.promotional_price > 0 &&
                                editing.promotional_price < baseKg
                              ) {
                                newKg = Number(editing.promotional_price);
                              } else if (editing.discount_percentage && editing.discount_percentage > 0) {
                                newKg =
                                  Math.round(
                                    baseKg * (1 - editing.discount_percentage / 100) * 100
                                  ) / 100;
                              }
                              return (
                                <div
                                  key={p.id}
                                  className="py-1 flex items-center justify-between gap-2 tabular-nums"
                                >
                                  <span className="truncate text-[#331D12] font-medium">
                                    {p.name_fr}
                                  </span>
                                  <span className="shrink-0">
                                    <span className="text-[#70452F]/60 line-through me-1.5">
                                      {formatMad(baseKg, 'fr')}
                                    </span>
                                    <span className="text-[#E32636] font-bold">
                                      {formatMad(newKg, 'fr')} / kg
                                    </span>
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#B88A3D]/25">
              <Button variant="outline" size="sm" onClick={closeEditor} disabled={saving}>
                Annuler
              </Button>
              <Button type="submit" variant="primary" size="sm" disabled={saving}>
                {saving ? 'Enregistrement...' : 'Enregistrer'}
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
