import { Edit2, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  deleteCategory,
  deleteProduct,
  deletePromotion,
  uploadAssetToStorage,
  upsertCategory,
  upsertProduct,
  upsertPromotion,
} from '../../services/catalogService';
import type { Category, Product, Promotion, SellingMode } from '../../types';
import {
  sanitizeSlug,
  validateImageUploadFile,
} from '../../utils/security';
import { SafeImage } from '../SafeImage';
import { Button } from '../ui/Button';

// =============================================================================
// 1. CATEGORIES TAB
// =============================================================================
export function AdminCategoriesTab() {
  const { categories, refreshCatalog } = useApp();
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Partial<Category> | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return categories
      .filter(
        (c) =>
          !q ||
          c.name_fr.toLowerCase().includes(q) ||
          c.name_ar.toLowerCase().includes(q) ||
          c.name_en.toLowerCase().includes(q)
      )
      .sort((a, b) => a.display_order - b.display_order);
  }, [categories, search]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !editing) return;
    const check = validateImageUploadFile(file);
    if (!check.valid) {
      setError(check.error || 'Fichier image non autorisé.');
      return;
    }
    setError(null);
    setUploading(true);
    try {
      const url = await uploadAssetToStorage('category-images', file);
      setEditing({ ...editing, image_url: url });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur upload image.');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError(null);
    try {
      const slug = sanitizeSlug(editing.slug || editing.name_fr || 'categorie', 'categorie');
      await upsertCategory({ ...editing, slug });
      await refreshCatalog();
      setEditing(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de sauvegarde.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
    try {
      await deleteCategory(id);
      await refreshCatalog();
      setConfirmDeleteId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la suppression.');
    }
  };

  return (
    <div className="space-y-5">
      {error && !editing && (
        <div className="p-3 rounded-[8px] bg-[#FEF2F2] border border-[#E32636]/40 text-xs text-[#E32636]">
          {error}
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-4 h-4 text-[#70452F]/70 absolute top-1/2 -translate-y-1/2 start-3" />
          <input
            type="search"
            maxLength={100}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher une catégorie..."
            className="w-full ps-9 pe-3 py-2 rounded-[8px] border border-[#B88A3D]/40 bg-[#FAF4E9] text-sm"
          />
        </div>
        <Button
          variant="primary"
          size="md"
          onClick={() =>
            setEditing({
              name_fr: '',
              name_ar: '',
              name_en: '',
              description_fr: '',
              description_ar: '',
              description_en: '',
              image_url: '',
              is_active: true,
              allow_in_assortment: true,
              display_order: categories.length + 1,
            })
          }
        >
          <Plus className="w-4 h-4" />
          <span>Nouvelle catégorie</span>
        </Button>
      </div>

      <div className="bg-[#FAF4E9] border border-[#B88A3D]/35 rounded-[10px] overflow-x-auto">
        <table className="w-full text-sm text-start">
          <thead className="bg-[#EAE0CD] border-b border-[#B88A3D]/30 text-xs font-semibold text-[#70452F]">
            <tr>
              <th className="py-3 px-4 text-start">Catégorie</th>
              <th className="py-3 px-4 text-start">Nom AR / EN</th>
              <th className="py-3 px-4 text-center">Ordre</th>
              <th className="py-3 px-4 text-center">Statut</th>
              <th className="py-3 px-4 text-end">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#B88A3D]/20">
            {filtered.map((cat) => (
              <tr key={cat.id} className="hover:bg-[#F3E9D8]">
                <td className="py-3 px-4">
                  <div className="flex items-center gap-3">
                    <SafeImage
                      src={cat.image_url}
                      alt={cat.name_fr}
                      className="w-10 h-10 rounded-[6px] object-cover shrink-0"
                    />
                    <span className="font-semibold text-[#331D12]">{cat.name_fr}</span>
                  </div>
                </td>
                <td className="py-3 px-4 text-xs text-[#70452F]">
                  <div>{cat.name_ar}</div>
                  <div>{cat.name_en}</div>
                </td>
                <td className="py-3 px-4 text-center tabular-nums">{cat.display_order}</td>
                <td className="py-3 px-4 text-center text-xs">
                  <span className={cat.is_active ? 'text-[#15803D] font-semibold' : 'text-[#70452F]/60'}>
                    {cat.is_active ? 'Active' : 'Masquée'}
                  </span>
                </td>
                <td className="py-3 px-4 text-end">
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditing(cat)}
                      className="p-1.5 rounded-[6px] border border-[#B88A3D]/40 bg-[#F3E9D8] hover:border-[#70452F] text-[#70452F] cursor-pointer"
                      aria-label="Modifier"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    {confirmDeleteId === cat.id ? (
                      <div className="inline-flex items-center gap-1">
                        <Button variant="primary" size="sm" onClick={() => handleDelete(cat.id)}>
                          Confirmer
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => setConfirmDeleteId(null)}>
                          Non
                        </Button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(cat.id)}
                        className="p-1.5 rounded-[6px] border border-[#B88A3D]/40 bg-[#F3E9D8] hover:border-[#E32636] text-[#E32636] cursor-pointer"
                        aria-label="Supprimer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#331D12]/55">
          <form
            onSubmit={handleSave}
            className="bg-[#FAF4E9] border border-[#B88A3D]/45 rounded-[10px] max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#B88A3D]/25">
              <h3 className="font-display text-2xl font-bold text-[#70452F]">
                {editing.id ? 'Modifier la catégorie' : 'Nouvelle catégorie'}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1.5 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-[#70452F] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {error && <p className="text-xs text-[#E32636]">{error}</p>}

            <div className="flex items-center gap-4">
              <SafeImage
                src={editing.image_url}
                alt="Aperçu"
                className="w-20 h-20 rounded-[8px] object-cover border border-[#B88A3D]/40"
              />
              <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[8px] border border-[#B88A3D]/45 bg-[#F3E9D8] text-xs font-semibold text-[#70452F] cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploading ? 'Upload...' : 'Télécharger une image'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Nom (FR)</label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={editing.name_fr || ''}
                  onChange={(e) => setEditing({ ...editing, name_fr: e.target.value })}
                  className="w-full px-3 py-2 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Nom (AR)</label>
                <input
                  type="text"
                  dir="rtl"
                  required
                  maxLength={120}
                  value={editing.name_ar || ''}
                  onChange={(e) => setEditing({ ...editing, name_ar: e.target.value })}
                  className="w-full px-3 py-2 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Nom (EN)</label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={editing.name_en || ''}
                  onChange={(e) => setEditing({ ...editing, name_en: e.target.value })}
                  className="w-full px-3 py-2 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Description (FR)</label>
                <textarea
                  rows={2}
                  maxLength={600}
                  value={editing.description_fr || ''}
                  onChange={(e) => setEditing({ ...editing, description_fr: e.target.value })}
                  className="w-full px-3 py-2 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Description (AR)</label>
                <textarea
                  rows={2}
                  dir="rtl"
                  maxLength={600}
                  value={editing.description_ar || ''}
                  onChange={(e) => setEditing({ ...editing, description_ar: e.target.value })}
                  className="w-full px-3 py-2 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Description (EN)</label>
                <textarea
                  rows={2}
                  maxLength={600}
                  value={editing.description_en || ''}
                  onChange={(e) => setEditing({ ...editing, description_en: e.target.value })}
                  className="w-full px-3 py-2 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Ordre d’affichage</label>
                <input
                  type="number"
                  min={0}
                  max={9999}
                  value={editing.display_order ?? 0}
                  onChange={(e) => {
                    const num = Number(e.target.value);
                    setEditing({ ...editing, display_order: Number.isFinite(num) ? Math.max(0, num) : 0 });
                  }}
                  className="w-full px-3 py-2 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm"
                />
              </div>
              <label className="flex items-center gap-2 text-xs font-medium pt-6">
                <input
                  type="checkbox"
                  checked={editing.is_active ?? true}
                  onChange={(e) => setEditing({ ...editing, is_active: e.target.checked })}
                />
                <span>Catégorie active</span>
              </label>
              <label className="flex items-center gap-2 text-xs font-medium pt-6">
                <input
                  type="checkbox"
                  checked={editing.allow_in_assortment ?? true}
                  onChange={(e) =>
                    setEditing({ ...editing, allow_in_assortment: e.target.checked })
                  }
                />
                <span>Inclure dans l’assortiment</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#B88A3D]/25">
              <Button variant="outline" size="sm" onClick={() => setEditing(null)}>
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

// =============================================================================
// 2. PRODUCTS TAB
// =============================================================================
export function AdminProductsTab() {
  const { products, categories, refreshCatalog } = useApp();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [editing, setEditing] = useState<Partial<Product> | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (catFilter !== 'all' && p.category_id !== catFilter) return false;
      if (!q) return true;
      return (
        p.name_fr.toLowerCase().includes(q) ||
        p.name_ar.toLowerCase().includes(q) ||
        p.name_en.toLowerCase().includes(q)
      );
    });
  }, [products, search, catFilter]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !editing) return;
    const check = validateImageUploadFile(file);
    if (!check.valid) {
      setError(check.error || 'Fichier image non autorisé.');
      return;
    }
    setError(null);
    setUploading(true);
    try {
      const url = await uploadAssetToStorage('product-images', file);
      setEditing({ ...editing, image_url: url });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur upload.');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if ((editing.price_per_kg ?? 0) < 0 || (editing.unit_price ?? 0) < 0) {
      setError('Les prix ne peuvent pas être négatifs.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const slug =
        editing.slug?.trim()
          ? sanitizeSlug(editing.slug, 'produit')
          : `${sanitizeSlug(editing.name_fr || 'produit', 'produit')}-${Date.now().toString().slice(-4)}`;
      await upsertProduct({ ...editing, slug });
      await refreshCatalog();
      setEditing(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de sauvegarde.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {error && !editing && (
        <div className="p-3 rounded-[8px] bg-[#FEF2F2] border border-[#E32636]/40 text-xs text-[#E32636]">
          {error}
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-4 h-4 text-[#70452F]/70 absolute top-1/2 -translate-y-1/2 start-3" />
            <input
              type="search"
              maxLength={100}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher un produit..."
              className="w-full ps-9 pe-3 py-2 rounded-[8px] border border-[#B88A3D]/40 bg-[#FAF4E9] text-sm"
            />
          </div>
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="px-3 py-2 rounded-[8px] border border-[#B88A3D]/40 bg-[#FAF4E9] text-sm"
          >
            <option value="all">Toutes catégories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name_fr}
              </option>
            ))}
          </select>
        </div>

        <Button
          variant="primary"
          size="md"
          onClick={() =>
            setEditing({
              category_id: categories[0]?.id || '',
              name_fr: '',
              name_ar: '',
              name_en: '',
              description_fr: '',
              description_ar: '',
              description_en: '',
              ingredients_fr: '',
              ingredients_ar: '',
              ingredients_en: '',
              calories_per_100g: null,
              nutrition_notes: '',
              image_url: '',
              selling_mode: 'both',
              price_per_kg: 180,
              unit_price: 90,
              unit_label_fr: 'Boîte 500g',
              unit_label_ar: 'علبة 500غ',
              unit_label_en: '500g Box',
              unit_weight_grams: 500,
              min_weight_grams: 250,
              weight_step_grams: 50,
              is_available: true,
              is_featured: false,
              is_popular: false,
              is_seasonal: false,
              allow_in_assortment: true,
            })
          }
        >
          <Plus className="w-4 h-4" />
          <span>Nouveau produit</span>
        </Button>
      </div>

      <div className="bg-[#FAF4E9] border border-[#B88A3D]/35 rounded-[10px] overflow-x-auto">
        <table className="w-full text-sm text-start">
          <thead className="bg-[#EAE0CD] border-b border-[#B88A3D]/30 text-xs font-semibold text-[#70452F]">
            <tr>
              <th className="py-3 px-4 text-start">Produit</th>
              <th className="py-3 px-4 text-start">Catégorie</th>
              <th className="py-3 px-4 text-end">Prix / kg</th>
              <th className="py-3 px-4 text-end">Boîte</th>
              <th className="py-3 px-4 text-center">Dispo</th>
              <th className="py-3 px-4 text-end">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#B88A3D]/20">
            {filtered.map((prod) => (
              <tr key={prod.id} className="hover:bg-[#F3E9D8]">
                <td className="py-3 px-4">
                  <div className="flex items-center gap-3">
                    <SafeImage
                      src={prod.image_url}
                      alt={prod.name_fr}
                      className="w-10 h-10 rounded-[6px] object-cover shrink-0"
                    />
                    <div>
                      <div className="font-semibold text-[#331D12]">{prod.name_fr}</div>
                      <div className="text-xs text-[#70452F]">{prod.name_ar}</div>
                    </div>
                  </div>
                </td>
                <td className="py-3 px-4 text-xs text-[#70452F]">
                  {categoryMap.get(prod.category_id)?.name_fr || '—'}
                </td>
                <td className="py-3 px-4 text-end tabular-nums font-medium">
                  {prod.price_per_kg} DH
                </td>
                <td className="py-3 px-4 text-end tabular-nums">{prod.unit_price} DH</td>
                <td className="py-3 px-4 text-center text-xs">
                  <span
                    className={
                      prod.is_available ? 'text-[#15803D] font-semibold' : 'text-[#70452F]/60'
                    }
                  >
                    {prod.is_available ? 'En stock' : 'Rupture'}
                  </span>
                </td>
                <td className="py-3 px-4 text-end">
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditing(prod)}
                      className="p-1.5 rounded-[6px] border border-[#B88A3D]/40 bg-[#F3E9D8] hover:border-[#70452F] text-[#70452F] cursor-pointer"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    {confirmDeleteId === prod.id ? (
                      <div className="inline-flex items-center gap-1">
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={async () => {
                            try {
                              setError(null);
                              await deleteProduct(prod.id);
                              await refreshCatalog();
                              setConfirmDeleteId(null);
                            } catch (err) {
                              setError(err instanceof Error ? err.message : 'Erreur lors de la suppression.');
                            }
                          }}
                        >
                          Confirmer
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => setConfirmDeleteId(null)}>
                          Non
                        </Button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(prod.id)}
                        className="p-1.5 rounded-[6px] border border-[#B88A3D]/40 bg-[#F3E9D8] hover:border-[#E32636] text-[#E32636] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#331D12]/55">
          <form
            onSubmit={handleSave}
            className="bg-[#FAF4E9] border border-[#B88A3D]/45 rounded-[10px] max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#B88A3D]/25">
              <h3 className="font-display text-2xl font-bold text-[#70452F]">
                {editing.id ? 'Modifier le produit' : 'Nouveau produit'}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1.5 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-[#70452F] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {error && <p className="text-xs text-[#E32636]">{error}</p>}

            <div className="flex items-center gap-4">
              <SafeImage
                src={editing.image_url}
                alt="Aperçu"
                className="w-20 h-20 rounded-[8px] object-cover border border-[#B88A3D]/40"
              />
              <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[8px] border border-[#B88A3D]/45 bg-[#F3E9D8] text-xs font-semibold text-[#70452F] cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploading ? 'Upload...' : 'Image du produit'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Catégorie</label>
                <select
                  required
                  value={editing.category_id || ''}
                  onChange={(e) => setEditing({ ...editing, category_id: e.target.value })}
                  className="w-full px-3 py-2 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name_fr}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Mode de vente</label>
                <select
                  value={editing.selling_mode || 'both'}
                  onChange={(e) =>
                    setEditing({ ...editing, selling_mode: e.target.value as SellingMode })
                  }
                  className="w-full px-3 py-2 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm"
                >
                  <option value="both">Au poids &amp; à la boîte</option>
                  <option value="weight">Au poids uniquement</option>
                  <option value="unit">À la boîte uniquement</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Nom (FR)</label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={editing.name_fr || ''}
                  onChange={(e) => setEditing({ ...editing, name_fr: e.target.value })}
                  className="w-full px-3 py-2 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Nom (AR)</label>
                <input
                  type="text"
                  dir="rtl"
                  required
                  maxLength={120}
                  value={editing.name_ar || ''}
                  onChange={(e) => setEditing({ ...editing, name_ar: e.target.value })}
                  className="w-full px-3 py-2 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Nom (EN)</label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={editing.name_en || ''}
                  onChange={(e) => setEditing({ ...editing, name_en: e.target.value })}
                  className="w-full px-3 py-2 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Description (FR)</label>
                <textarea
                  rows={2}
                  maxLength={800}
                  value={editing.description_fr || ''}
                  onChange={(e) => setEditing({ ...editing, description_fr: e.target.value })}
                  className="w-full px-3 py-2 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Description (AR)</label>
                <textarea
                  rows={2}
                  dir="rtl"
                  maxLength={800}
                  value={editing.description_ar || ''}
                  onChange={(e) => setEditing({ ...editing, description_ar: e.target.value })}
                  className="w-full px-3 py-2 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Description (EN)</label>
                <textarea
                  rows={2}
                  maxLength={800}
                  value={editing.description_en || ''}
                  onChange={(e) => setEditing({ ...editing, description_en: e.target.value })}
                  className="w-full px-3 py-2 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Prix / kg (DH)</label>
                <input
                  type="number"
                  min={0}
                  max={50000}
                  step="0.5"
                  required
                  value={editing.price_per_kg ?? 0}
                  onChange={(e) => {
                    const num = Number(e.target.value);
                    setEditing({ ...editing, price_per_kg: Number.isFinite(num) ? Math.max(0, num) : 0 });
                  }}
                  className="w-full px-3 py-2 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Prix unitaire (DH)</label>
                <input
                  type="number"
                  min={0}
                  max={50000}
                  step="0.5"
                  required
                  value={editing.unit_price ?? 0}
                  onChange={(e) => {
                    const num = Number(e.target.value);
                    setEditing({ ...editing, unit_price: Number.isFinite(num) ? Math.max(0, num) : 0 });
                  }}
                  className="w-full px-3 py-2 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Libellé boîte (FR)</label>
                <input
                  type="text"
                  maxLength={60}
                  value={editing.unit_label_fr || ''}
                  onChange={(e) => setEditing({ ...editing, unit_label_fr: e.target.value })}
                  className="w-full px-3 py-2 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Calories / 100g</label>
                <input
                  type="number"
                  min={0}
                  max={5000}
                  value={editing.calories_per_100g ?? ''}
                  onChange={(e) => {
                    const raw = e.target.value;
                    const num = Number(raw);
                    setEditing({
                      ...editing,
                      calories_per_100g: raw && Number.isFinite(num) ? Math.max(0, Math.round(num)) : null,
                    });
                  }}
                  className="w-full px-3 py-2 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Ingrédients (FR)</label>
                <input
                  type="text"
                  maxLength={300}
                  value={editing.ingredients_fr || ''}
                  onChange={(e) => setEditing({ ...editing, ingredients_fr: e.target.value })}
                  className="w-full px-3 py-2 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Notes nutritionnelles</label>
                <input
                  type="text"
                  maxLength={300}
                  value={editing.nutrition_notes || ''}
                  onChange={(e) => setEditing({ ...editing, nutrition_notes: e.target.value })}
                  className="w-full px-3 py-2 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-5 pt-2 text-xs font-medium">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={editing.is_available ?? true}
                  onChange={(e) => setEditing({ ...editing, is_available: e.target.checked })}
                />
                <span>Disponible</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={editing.is_featured ?? false}
                  onChange={(e) => setEditing({ ...editing, is_featured: e.target.checked })}
                />
                <span>En vedette</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={editing.is_popular ?? false}
                  onChange={(e) => setEditing({ ...editing, is_popular: e.target.checked })}
                />
                <span>Populaire</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={editing.is_seasonal ?? false}
                  onChange={(e) => setEditing({ ...editing, is_seasonal: e.target.checked })}
                />
                <span>Saisonnier</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={editing.allow_in_assortment ?? true}
                  onChange={(e) =>
                    setEditing({ ...editing, allow_in_assortment: e.target.checked })
                  }
                />
                <span>Assortiment sur mesure</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#B88A3D]/25">
              <Button variant="outline" size="sm" onClick={() => setEditing(null)}>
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

// =============================================================================
// 3. PROMOTIONS TAB
// =============================================================================
export function AdminPromotionsTab() {
  const { promotions, categories, products, refreshCatalog } = useApp();
  const [editing, setEditing] = useState<Partial<Promotion> | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !editing) return;
    const check = validateImageUploadFile(file);
    if (!check.valid) {
      setError(check.error || 'Fichier image non autorisé.');
      return;
    }
    setError(null);
    setUploading(true);
    try {
      const url = await uploadAssetToStorage('promotion-banners', file);
      setEditing({ ...editing, banner_image_url: url });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur upload.');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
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
    setSaving(true);
    setError(null);
    try {
      await upsertPromotion(editing);
      await refreshCatalog();
      setEditing(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de sauvegarde.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {error && !editing && (
        <div className="p-3 rounded-[8px] bg-[#FEF2F2] border border-[#E32636]/40 text-xs text-[#E32636]">
          {error}
        </div>
      )}
      <div className="flex justify-end">
        <Button
          variant="primary"
          size="md"
          onClick={() =>
            setEditing({
              title_fr: '',
              title_ar: '',
              title_en: '',
              subtitle_fr: '',
              subtitle_ar: '',
              subtitle_en: '',
              banner_image_url: '/src/assets/images/promo_assortment_box_1795446490428.jpg',
              discount_percentage: 10,
              promotional_price: null,
              target_category_id: null,
              product_ids: [],
              start_date: new Date().toISOString().slice(0, 10),
              end_date: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
              is_active: true,
            })
          }
        >
          <Plus className="w-4 h-4" />
          <span>Nouvelle promotion</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {promotions.map((promo) => (
          <div
            key={promo.id}
            className="bg-[#FAF4E9] border border-[#B88A3D]/35 rounded-[10px] overflow-hidden flex flex-col"
          >
            <div className="aspect-[16/7] bg-[#EAE0CD]">
              <SafeImage
                src={promo.banner_image_url}
                alt={promo.title_fr}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-5 flex-1 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between text-xs text-[#70452F] mb-1">
                  <span>{promo.is_active ? 'Active' : 'Inactive'}</span>
                  {promo.discount_percentage && (
                    <span className="font-bold text-[#E32636]">
                      -{promo.discount_percentage}%
                    </span>
                  )}
                </div>
                <h3 className="font-display text-xl font-bold text-[#331D12]">
                  {promo.title_fr}
                </h3>
                <p className="text-xs text-[#70452F] mt-1">{promo.subtitle_fr}</p>
                <p className="text-[11px] text-[#70452F]/75 mt-2 tabular-nums">
                  {new Date(promo.start_date).toLocaleDateString()} →{' '}
                  {new Date(promo.end_date).toLocaleDateString()}
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#B88A3D]/20">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setEditing({
                      ...promo,
                      start_date: promo.start_date.slice(0, 10),
                      end_date: promo.end_date.slice(0, 10),
                    })
                  }
                >
                  Modifier
                </Button>
                {confirmDeleteId === promo.id ? (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={async () => {
                      try {
                        setError(null);
                        await deletePromotion(promo.id);
                        await refreshCatalog();
                        setConfirmDeleteId(null);
                      } catch (err) {
                        setError(err instanceof Error ? err.message : 'Erreur lors de la suppression.');
                      }
                    }}
                  >
                    Confirmer suppression
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setConfirmDeleteId(promo.id)}
                    className="text-[#E32636]"
                  >
                    Supprimer
                  </Button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#331D12]/55">
          <form
            onSubmit={handleSave}
            className="bg-[#FAF4E9] border border-[#B88A3D]/45 rounded-[10px] max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#B88A3D]/25">
              <h3 className="font-display text-2xl font-bold text-[#70452F]">
                {editing.id ? 'Modifier la promotion' : 'Nouvelle promotion'}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1.5 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-[#70452F] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {error && <p className="text-xs text-[#E32636]">{error}</p>}

            <div className="flex items-center gap-4">
              <SafeImage
                src={editing.banner_image_url}
                alt="Bannière"
                className="w-32 h-16 rounded-[8px] object-cover border border-[#B88A3D]/40"
              />
              <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[8px] border border-[#B88A3D]/45 bg-[#F3E9D8] text-xs font-semibold text-[#70452F] cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploading ? 'Upload...' : 'Bannière promo'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Titre (FR)</label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={editing.title_fr || ''}
                  onChange={(e) => setEditing({ ...editing, title_fr: e.target.value })}
                  className="w-full px-3 py-2 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Titre (AR)</label>
                <input
                  type="text"
                  dir="rtl"
                  required
                  maxLength={120}
                  value={editing.title_ar || ''}
                  onChange={(e) => setEditing({ ...editing, title_ar: e.target.value })}
                  className="w-full px-3 py-2 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Titre (EN)</label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={editing.title_en || ''}
                  onChange={(e) => setEditing({ ...editing, title_en: e.target.value })}
                  className="w-full px-3 py-2 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Sous-titre (FR)</label>
                <input
                  type="text"
                  maxLength={240}
                  value={editing.subtitle_fr || ''}
                  onChange={(e) => setEditing({ ...editing, subtitle_fr: e.target.value })}
                  className="w-full px-3 py-2 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Remise (%)</label>
                <input
                  type="number"
                  min={0}
                  max={90}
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
                  className="w-full px-3 py-2 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Catégorie ciblée</label>
                <select
                  value={editing.target_category_id || ''}
                  onChange={(e) =>
                    setEditing({ ...editing, target_category_id: e.target.value || null })
                  }
                  className="w-full px-3 py-2 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm"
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

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Date de début</label>
                <input
                  type="date"
                  required
                  value={(editing.start_date || '').slice(0, 10)}
                  onChange={(e) => setEditing({ ...editing, start_date: e.target.value })}
                  className="w-full px-3 py-2 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Date de fin</label>
                <input
                  type="date"
                  required
                  value={(editing.end_date || '').slice(0, 10)}
                  onChange={(e) => setEditing({ ...editing, end_date: e.target.value })}
                  className="w-full px-3 py-2 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold">Produits associés</label>
              <div className="max-h-32 overflow-y-auto p-3 rounded-[8px] border border-[#B88A3D]/35 bg-[#F3E9D8] grid grid-cols-2 gap-2 text-xs">
                {products.map((p) => {
                  const checked = editing.product_ids?.includes(p.id) ?? false;
                  return (
                    <label key={p.id} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          const current = editing.product_ids ?? [];
                          const next = e.target.checked
                            ? [...current, p.id]
                            : current.filter((id) => id !== p.id);
                          setEditing({ ...editing, product_ids: next });
                        }}
                      />
                      <span className="truncate">{p.name_fr}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs font-medium">
              <input
                type="checkbox"
                checked={editing.is_active ?? true}
                onChange={(e) => setEditing({ ...editing, is_active: e.target.checked })}
              />
              <span>Promotion active</span>
            </label>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#B88A3D]/25">
              <Button variant="outline" size="sm" onClick={() => setEditing(null)}>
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
