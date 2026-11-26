import { Check, KeyRound, Plus, Upload } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { DEFAULT_SETTINGS } from '../../data/seedCatalog';
import { updateAdminPassword } from '../../services/authService';
import {
  updateApplicationSettings,
  uploadAssetToStorage,
} from '../../services/catalogService';
import type { ApplicationSettings, Language } from '../../types';
import {
  isSafeImageSrc,
  isValidEmail,
  sanitizeSingleLine,
  validateImageUploadFile,
} from '../../utils/security';
import {
  isSafeExternalUrl,
  isValidWhatsappNumber,
  sanitizeWhatsappNumber,
} from '../../utils/whatsapp';
import { SafeImage } from '../SafeImage';
import { Button } from '../ui/Button';

function isValidAppVersion(value: string): boolean {
  const match = value.trim().match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})\.(\d+)$/);
  if (!match) return false;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const build = Number(match[4]);
  return day >= 1 && day <= 31 && month >= 1 && month <= 12 && build >= 0;
}

function getNextTodayVersion(currentVersion: string): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = String(now.getFullYear());
  const todayPrefix = `${dd}.${mm}.${yyyy}.`;

  const match = currentVersion.trim().match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})\.(\d+)$/);
  if (match) {
    const curD = String(Number(match[1])).padStart(2, '0');
    const curM = String(Number(match[2])).padStart(2, '0');
    const curY = match[3];
    if (`${curD}.${curM}.${curY}.` === todayPrefix) {
      return `${todayPrefix}${Number(match[4]) + 1}`;
    }
  }
  return `${todayPrefix}1`;
}

export function AdminSettingsTab() {
  const { settings, refreshCatalog } = useApp();
  const [form, setForm] = useState<ApplicationSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSavedNotice, setPasswordSavedNotice] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const check = validateImageUploadFile(file);
    if (!check.valid) {
      setError(check.error || 'Fichier image non autorisé.');
      return;
    }
    setUploadingLogo(true);
    setError(null);
    try {
      const url = await uploadAssetToStorage('brand-assets', file);
      setForm((prev) => ({ ...prev, logo_url: url }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors du téléchargement du logo.');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedNotice(false);

    const cleanStoreName = sanitizeSingleLine(form.store_name, 100);
    if (!cleanStoreName) {
      setError('Le nom de la boutique est obligatoire.');
      return;
    }

    const cleanEmail = form.contact_email.trim();
    if (cleanEmail && !isValidEmail(cleanEmail)) {
      setError('L’adresse email de contact est invalide.');
      return;
    }

    if (form.logo_url.trim() && !isSafeImageSrc(form.logo_url)) {
      setError('L’URL du logo doit utiliser un format sécurisé (https:// ou chemin local).');
      return;
    }

    const cleanWhatsapp = sanitizeWhatsappNumber(form.whatsapp_number);
    if (!isValidWhatsappNumber(cleanWhatsapp)) {
      setError(
        'Le numéro WhatsApp doit contenir entre 8 et 15 chiffres au format international (ex : 212612345678).'
      );
      return;
    }

    const socialFields = [
      { label: 'Instagram', value: form.instagram_url },
      { label: 'TikTok', value: form.tiktok_url },
      { label: 'Facebook', value: form.facebook_url },
    ];
    for (const s of socialFields) {
      if (s.value.trim() && !isSafeExternalUrl(s.value)) {
        setError(`L’URL ${s.label} doit commencer par https:// ou http://.`);
        return;
      }
    }

    const cleanVersion = (form.app_version || DEFAULT_SETTINGS.app_version).trim();
    if (!isValidAppVersion(cleanVersion)) {
      setError(
        'Le format de la version doit être jour.mois.année.build (ex : 24.11.2026.1).'
      );
      return;
    }

    setSaving(true);
    try {
      await updateApplicationSettings({
        ...form,
        store_name: cleanStoreName,
        contact_email: cleanEmail,
        app_version: cleanVersion,
        whatsapp_number: cleanWhatsapp,
        instagram_url: form.instagram_url.trim(),
        tiktok_url: form.tiktok_url.trim(),
        facebook_url: form.facebook_url.trim(),
      });
      await refreshCatalog();
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde.');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSavedNotice(false);

    if (newPassword.length < 8 || newPassword.length > 128) {
      setPasswordError('Le nouveau mot de passe doit contenir entre 8 et 128 caractères.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('La confirmation du mot de passe ne correspond pas.');
      return;
    }

    setPasswordSaving(true);
    try {
      await updateAdminPassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordSavedNotice(true);
      setTimeout(() => setPasswordSavedNotice(false), 3500);
    } catch (err) {
      setPasswordError(
        err instanceof Error ? err.message : 'Erreur lors de la mise à jour du mot de passe.'
      );
    } finally {
      setPasswordSaving(false);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="p-4 rounded-[8px] bg-[#FEF2F2] border border-[#E32636]/40 text-sm text-[#E32636]">
          {error}
        </div>
      )}

      {savedNotice && (
        <div className="p-4 rounded-[8px] bg-[#F0FDF4] border border-[#25D366]/50 text-sm text-[#166534] flex items-center gap-2">
          <Check className="w-4 h-4" />
          <span>Paramètres enregistrés et appliqués en direct sur la boutique.</span>
        </div>
      )}

      <section className="bg-[#FAF4E9] border border-[#B88A3D]/35 rounded-[10px] p-6 space-y-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#70452F]">
            Configuration WhatsApp &amp; Commandes
          </h2>
          <p className="text-xs text-[#70452F]/85 mt-1">
            Toutes les commandes de la boutique sont envoyées vers ce numéro sans redéploiement.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#331D12]">
              Numéro WhatsApp Business (format international sans +)
            </label>
            <input
              type="text"
              required
              maxLength={15}
              value={form.whatsapp_number}
              onChange={(e) =>
                setForm({ ...form, whatsapp_number: sanitizeWhatsappNumber(e.target.value) })
              }
              placeholder="212612345678"
              className="w-full px-3.5 py-2.5 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm font-mono tabular-nums focus:outline-none focus:border-[#70452F]"
            />
            <p className="text-[11px] text-[#70452F]">
              Lien généré : https://wa.me/{sanitizeWhatsappNumber(form.whatsapp_number) || '...'}
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#331D12]">
              Poids minimum d’assortiment (kg)
            </label>
            <select
              value={form.min_assortment_kg}
              onChange={(e) => setForm({ ...form, min_assortment_kg: Number(e.target.value) })}
              className="w-full px-3.5 py-2.5 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm focus:outline-none focus:border-[#70452F]"
            >
              {[1, 1.5, 2, 2.5, 3].map((w) => (
                <option key={w} value={w}>
                  {w} kg
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#331D12]">
              Langue par défaut des messages
            </label>
            <select
              value={form.default_order_language}
              onChange={(e) =>
                setForm({ ...form, default_order_language: e.target.value as Language })
              }
              className="w-full px-3.5 py-2.5 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm focus:outline-none focus:border-[#70452F]"
            >
              <option value="fr">Français</option>
              <option value="ar">العربية</option>
              <option value="en">English</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#331D12]">
              Message d’accueil WhatsApp (FR)
            </label>
            <input
              type="text"
              maxLength={160}
              value={form.whatsapp_greeting_fr}
              onChange={(e) => setForm({ ...form, whatsapp_greeting_fr: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm focus:outline-none focus:border-[#70452F]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#331D12]">
              Message d’accueil WhatsApp (AR)
            </label>
            <input
              type="text"
              dir="rtl"
              maxLength={160}
              value={form.whatsapp_greeting_ar}
              onChange={(e) => setForm({ ...form, whatsapp_greeting_ar: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm focus:outline-none focus:border-[#70452F]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#331D12]">
              Message d’accueil WhatsApp (EN)
            </label>
            <input
              type="text"
              maxLength={160}
              value={form.whatsapp_greeting_en}
              onChange={(e) => setForm({ ...form, whatsapp_greeting_en: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm focus:outline-none focus:border-[#70452F]"
            />
          </div>
        </div>
      </section>

      <section className="bg-[#FAF4E9] border border-[#B88A3D]/35 rounded-[10px] p-6 space-y-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#70452F]">Réseaux Sociaux</h2>
          <p className="text-xs text-[#70452F]/85 mt-1">
            Laissez un champ vide pour masquer automatiquement son icône sur la boutique.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#331D12]">Instagram URL</label>
            <input
              type="url"
              maxLength={300}
              value={form.instagram_url}
              onChange={(e) => setForm({ ...form, instagram_url: e.target.value })}
              placeholder="https://instagram.com/lamsatoumi"
              className="w-full px-3.5 py-2.5 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm focus:outline-none focus:border-[#70452F]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#331D12]">TikTok URL</label>
            <input
              type="url"
              maxLength={300}
              value={form.tiktok_url}
              onChange={(e) => setForm({ ...form, tiktok_url: e.target.value })}
              placeholder="https://tiktok.com/@lamsatoumi"
              className="w-full px-3.5 py-2.5 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm focus:outline-none focus:border-[#70452F]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#331D12]">Facebook URL</label>
            <input
              type="url"
              maxLength={300}
              value={form.facebook_url}
              onChange={(e) => setForm({ ...form, facebook_url: e.target.value })}
              placeholder="https://facebook.com/lamsatoumi"
              className="w-full px-3.5 py-2.5 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm focus:outline-none focus:border-[#70452F]"
            />
          </div>
        </div>
      </section>

      <section className="bg-[#FAF4E9] border border-[#B88A3D]/35 rounded-[10px] p-6 space-y-5">
        <h2 className="font-display text-2xl font-bold text-[#70452F]">
          Identité &amp; Informations de la Maison
        </h2>

        <div className="flex flex-wrap items-center gap-5 pb-4 border-b border-[#B88A3D]/25">
          <SafeImage
            src={form.logo_url}
            alt={form.store_name}
            className="w-20 h-20 rounded-full object-cover border border-[#B88A3D]"
          />
          <div className="space-y-2">
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-[8px] border border-[#B88A3D]/50 bg-[#F3E9D8] hover:border-[#70452F] text-xs font-semibold text-[#70452F] cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>{uploadingLogo ? 'Téléchargement...' : 'Changer le logo'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleLogoUpload}
                className="hidden"
              />
            </label>
            <p className="text-[11px] text-[#70452F]/80">
              Logo original préservé par défaut. Formats acceptés : JPG, PNG, WebP (max 5 Mo).
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#331D12]">Nom de la boutique</label>
            <input
              type="text"
              required
              maxLength={100}
              value={form.store_name}
              onChange={(e) => setForm({ ...form, store_name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#331D12]">Email de contact</label>
            <input
              type="email"
              maxLength={254}
              value={form.contact_email}
              onChange={(e) => setForm({ ...form, contact_email: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor="app-version-input"
              className="block text-xs font-semibold text-[#331D12]"
            >
              Version de l’application (jour.mois.année.build)
            </label>
            <div className="flex items-center gap-2">
              <input
                id="app-version-input"
                type="text"
                required
                maxLength={24}
                value={form.app_version || ''}
                onChange={(e) => setForm({ ...form, app_version: e.target.value })}
                placeholder="24.11.2026.1"
                className="w-full px-3.5 py-2.5 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm font-mono tabular-nums focus:outline-none focus:border-[#70452F]"
              />
              <button
                type="button"
                onClick={() =>
                  setForm((prev) => ({
                    ...prev,
                    app_version: getNextTodayVersion(prev.app_version || DEFAULT_SETTINGS.app_version),
                  }))
                }
                title="Mettre à jour à la date du jour et incrémenter le build"
                className="h-[42px] px-3 rounded-[8px] border border-[#B88A3D]/55 bg-[#F3E9D8] hover:bg-[#EFE4D1] hover:border-[#70452F] text-xs font-semibold text-[#70452F] whitespace-nowrap shrink-0 inline-flex items-center gap-1 cursor-pointer transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Build</span>
              </button>
            </div>
            <p className="text-[11px] text-[#70452F]/80">
              Format : JJ.MM.AAAA.N (ex : 24.11.2026.1)
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#331D12]">Adresse (FR)</label>
            <input
              type="text"
              value={form.contact_address_fr}
              onChange={(e) => setForm({ ...form, contact_address_fr: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#331D12]">Adresse (AR)</label>
            <input
              type="text"
              dir="rtl"
              value={form.contact_address_ar}
              onChange={(e) => setForm({ ...form, contact_address_ar: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#331D12]">Adresse (EN)</label>
            <input
              type="text"
              value={form.contact_address_en}
              onChange={(e) => setForm({ ...form, contact_address_en: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#331D12]">Description (FR)</label>
            <textarea
              rows={3}
              value={form.business_description_fr}
              onChange={(e) => setForm({ ...form, business_description_fr: e.target.value })}
              className="w-full px-3.5 py-2 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#331D12]">Description (AR)</label>
            <textarea
              rows={3}
              dir="rtl"
              value={form.business_description_ar}
              onChange={(e) => setForm({ ...form, business_description_ar: e.target.value })}
              className="w-full px-3.5 py-2 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#331D12]">Description (EN)</label>
            <textarea
              rows={3}
              value={form.business_description_en}
              onChange={(e) => setForm({ ...form, business_description_en: e.target.value })}
              className="w-full px-3.5 py-2 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#331D12]">Info livraison (FR)</label>
            <input
              type="text"
              value={form.delivery_info_fr}
              onChange={(e) => setForm({ ...form, delivery_info_fr: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#331D12]">Info livraison (AR)</label>
            <input
              type="text"
              dir="rtl"
              value={form.delivery_info_ar}
              onChange={(e) => setForm({ ...form, delivery_info_ar: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#331D12]">Info livraison (EN)</label>
            <input
              type="text"
              value={form.delivery_info_en}
              onChange={(e) => setForm({ ...form, delivery_info_en: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm"
            />
          </div>
        </div>
      </section>

      <div className="flex justify-end">
        <Button type="submit" variant="primary" size="lg" disabled={saving}>
          {saving ? 'Enregistrement...' : 'Enregistrer les paramètres'}
        </Button>
      </div>
    </form>

      {/* Sécurité & Mot de passe Administrateur */}
      <form
        onSubmit={handlePasswordSubmit}
        className="bg-[#FAF4E9] border border-[#B88A3D]/35 rounded-[10px] p-6 space-y-5"
      >
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-[8px] bg-[#70452F] text-[#FAF4E9] flex items-center justify-center shrink-0">
            <KeyRound className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-display text-2xl font-bold text-[#70452F]">
              Mot de passe Administrateur
            </h2>
            <p className="text-xs text-[#70452F]/85 mt-0.5">
              Modifiez votre mot de passe d’accès au panneau d’administration.
            </p>
          </div>
        </div>

        {passwordError && (
          <div className="p-3.5 rounded-[8px] bg-[#FEF2F2] border border-[#E32636]/40 text-xs text-[#E32636]">
            {passwordError}
          </div>
        )}

        {passwordSavedNotice && (
          <div className="p-3.5 rounded-[8px] bg-[#F0FDF4] border border-[#25D366]/50 text-xs text-[#166534] flex items-center gap-2">
            <Check className="w-4 h-4" />
            <span>Mot de passe administrateur mis à jour avec succès.</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label
              htmlFor="current-admin-password"
              className="block text-xs font-semibold text-[#331D12]"
            >
              Mot de passe actuel
            </label>
            <input
              id="current-admin-password"
              type="password"
              required
              maxLength={128}
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm focus:outline-none focus:border-[#70452F]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="new-admin-password"
              className="block text-xs font-semibold text-[#331D12]"
            >
              Nouveau mot de passe
            </label>
            <input
              id="new-admin-password"
              type="password"
              required
              minLength={8}
              maxLength={128}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm focus:outline-none focus:border-[#70452F]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="confirm-admin-password"
              className="block text-xs font-semibold text-[#331D12]"
            >
              Confirmer le nouveau mot de passe
            </label>
            <input
              id="confirm-admin-password"
              type="password"
              required
              minLength={8}
              maxLength={128}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm focus:outline-none focus:border-[#70452F]"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <Button type="submit" variant="brown" size="md" disabled={passwordSaving}>
            {passwordSaving ? 'Mise à jour...' : 'Mettre à jour le mot de passe'}
          </Button>
        </div>
      </form>
    </div>
  );
}
