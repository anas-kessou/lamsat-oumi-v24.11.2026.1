import {
  ClipboardList,
  ExternalLink,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Package,
  Settings,
  Tag,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AdminCategoriesTab,
  AdminProductsTab,
  AdminPromotionsTab,
} from '../components/admin/AdminCatalogTabs';
import { AdminSettingsTab } from '../components/admin/AdminSettingsTab';
import { ReturnHomeLink } from '../components/ReturnHomeLink';
import { SafeImage } from '../components/SafeImage';
import { ZelligeCorner, ZelligePatternBg } from '../components/ZelligeDecor';
import { useApp } from '../context/AppContext';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  getCurrentAdminSession,
  signOutAdmin,
  subscribeToAdminAuthChanges,
  type AdminSession,
} from '../services/authService';
import { fetchAdminOrders, updateAdminOrderStatus } from '../services/orderService';
import type { AdminOrderRecord, OrderStatus } from '../types';
import { isPromotionCurrentlyValid } from '../utils/assortmentMath';

type AdminTab = 'overview' | 'categories' | 'products' | 'promotions' | 'orders' | 'settings';

const STATUS_OPTIONS: { value: OrderStatus; label: string }[] = [
  { value: 'draft', label: 'Brouillon' },
  { value: 'whatsapp_handoff', label: 'Envoyée sur WhatsApp' },
  { value: 'confirmed', label: 'Confirmée manuellement' },
  { value: 'preparing', label: 'En préparation' },
  { value: 'ready', label: 'Prête' },
  { value: 'delivered', label: 'Livrée' },
  { value: 'cancelled', label: 'Annulée' },
];

interface AdminDashboardPageProps {
  onLoggedOut?: () => void;
}

export function AdminDashboardPage({ onLoggedOut }: AdminDashboardPageProps = {}) {
  const { settings, categories, products, promotions } = useApp();
  const navigate = useNavigate();

  const [session, setSession] = useState<AdminSession | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [orders, setOrders] = useState<AdminOrderRecord[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [orderError, setOrderError] = useState('');

  const loadOrders = useCallback(async () => {
    setLoadingOrders(true);
    setOrderError('');
    try {
      const list = await fetchAdminOrders();
      setOrders(list);
    } catch {
      setOrderError('Impossible de charger les commandes pour le moment.');
    } finally {
      setLoadingOrders(false);
    }
  }, []);

  useEffect(() => {
    void getCurrentAdminSession().then((s) => {
      if (!s) {
        if (onLoggedOut) {
          onLoggedOut();
        } else {
          navigate('/#lamsatoumiadmin-one', { replace: true });
        }
        return;
      }
      setSession(s);
      setCheckingAuth(false);
      void loadOrders();
    });

    return subscribeToAdminAuthChanges((event) => {
      if (event === 'SIGNED_OUT') {
        setSession(null);
        if (onLoggedOut) {
          onLoggedOut();
        } else {
          navigate('/#lamsatoumiadmin-one', { replace: true });
        }
      }
    });
  }, [navigate, loadOrders, onLoggedOut]);

  const activePromosCount = useMemo(
    () => promotions.filter((p) => isPromotionCurrentlyValid(p)).length,
    [promotions]
  );

  const statusCounts = useMemo(() => {
    const counts: Record<OrderStatus, number> = {
      draft: 0,
      whatsapp_handoff: 0,
      confirmed: 0,
      preparing: 0,
      ready: 0,
      delivered: 0,
      cancelled: 0,
    };
    for (const ord of orders) {
      counts[ord.status] = (counts[ord.status] ?? 0) + 1;
    }
    return counts;
  }, [orders]);

  const filteredOrders = useMemo(
    () => (statusFilter === 'all' ? orders : orders.filter((ord) => ord.status === statusFilter)),
    [orders, statusFilter]
  );

  const handleLogout = async () => {
    await signOutAdmin();
    if (onLoggedOut) {
      onLoggedOut();
    } else {
      navigate('/#lamsatoumiadmin-one', { replace: true });
    }
  };

  if (checkingAuth || !session || !isSupabaseConfigured) {
    return (
      <div className="min-h-screen bg-[#F3E9D8] flex items-center justify-center text-sm text-[#70452F]">
        Vérification de la session administrateur...
      </div>
    );
  }

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Vue d’ensemble', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'categories', label: 'Catégories', icon: <FolderTree className="w-4 h-4" /> },
    { id: 'products', label: 'Produits', icon: <Package className="w-4 h-4" /> },
    { id: 'promotions', label: 'Promotions', icon: <Tag className="w-4 h-4" /> },
    { id: 'orders', label: 'Commandes', icon: <ClipboardList className="w-4 h-4" /> },
    { id: 'settings', label: 'Paramètres', icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#F3E9D8] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="relative overflow-hidden w-full lg:w-64 bg-[#563321] text-[#F3E9D8] border-b lg:border-b-0 lg:border-e border-[#B88A3D]/45 flex flex-col shrink-0">
        <ZelligePatternBg variant="dark" />
        <ZelligeCorner position="bottom-left" variant="dark" size="md" />
        <div className="relative z-10 p-5 border-b border-[#70452F] flex items-center gap-3">
          <SafeImage
            src={settings.logo_url}
            alt={settings.store_name}
            className="w-10 h-10 rounded-full object-cover border border-[#B88A3D]"
          />
          <div className="min-w-0">
            <h1 className="font-display text-lg font-bold truncate text-[#FAF4E9]">
              {settings.store_name || 'Lamsat Oumi'}
            </h1>
            <p
              className="text-[11px] text-[#E5D5BE] truncate"
              title={settings.contact_email || session.email}
            >
              {settings.contact_email || session.email}
            </p>
          </div>
        </div>

        <nav className="relative z-10 flex lg:flex-col overflow-x-auto lg:overflow-x-visible p-3 gap-1 flex-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-[8px] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === item.id
                  ? 'bg-[#B88A3D] text-white'
                  : 'text-[#E5D5BE] hover:bg-[#70452F] hover:text-white'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="relative z-10 p-4 border-t border-[#70452F] flex lg:flex-col gap-2">
          <Link
            to="/"
            className="flex items-center justify-center gap-2 px-3 py-2 rounded-[8px] border border-[#B88A3D]/55 text-xs font-semibold text-[#FAF4E9] hover:bg-[#70452F]"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Voir la boutique</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center justify-center gap-2 px-3 py-2 rounded-[8px] text-xs font-medium text-[#E5D5BE] hover:text-white hover:bg-[#70452F] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Déconnexion</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 relative">
        <header className="relative overflow-hidden bg-[#FAF4E9] border-b border-[#B88A3D]/35 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <ZelligeCorner position="top-right" variant="subtle" size="sm" />
          <div className="relative z-10 space-y-1">
            <ReturnHomeLink />
            <h2 className="font-display text-2xl font-bold text-[#70452F]">
              {navItems.find((i) => i.id === activeTab)?.label}
            </h2>
          </div>
          <div className="relative z-10 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#70452F] tabular-nums">
            <span>
              WhatsApp actif : <strong className="text-[#331D12]">{settings.whatsapp_number}</strong>
            </span>
            <span aria-hidden="true" className="text-[#B88A3D]">·</span>
            <span className="font-mono font-semibold text-[#70452F]">
              v{settings.app_version}
            </span>
          </div>
        </header>

        <main className="p-6 flex-1 overflow-y-auto">
          {activeTab === 'overview' && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-[#FAF4E9] border border-[#B88A3D]/35 rounded-[10px] p-5">
                  <p className="text-xs text-[#70452F]">Produits au catalogue</p>
                  <p className="font-display text-3xl font-bold text-[#331D12] mt-1 tabular-nums">
                    {products.length}
                  </p>
                </div>
                <div className="bg-[#FAF4E9] border border-[#B88A3D]/35 rounded-[10px] p-5">
                  <p className="text-xs text-[#70452F]">Catégories</p>
                  <p className="font-display text-3xl font-bold text-[#331D12] mt-1 tabular-nums">
                    {categories.length}
                  </p>
                </div>
                <div className="bg-[#FAF4E9] border border-[#B88A3D]/35 rounded-[10px] p-5">
                  <p className="text-xs text-[#70452F]">Promotions actives</p>
                  <p className="font-display text-3xl font-bold text-[#331D12] mt-1 tabular-nums">
                    {activePromosCount}
                  </p>
                </div>
                <div className="bg-[#FAF4E9] border border-[#B88A3D]/35 rounded-[10px] p-5">
                  <p className="text-xs text-[#70452F]">Commandes WhatsApp enregistrées</p>
                  <p className="font-display text-3xl font-bold text-[#331D12] mt-1 tabular-nums">
                    {orders.length}
                  </p>
                </div>
              </div>

              <div className="bg-[#FAF4E9] border border-[#B88A3D]/35 rounded-[10px] p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-xl font-bold text-[#70452F]">
                    Activité récente des commandes
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('orders')}
                    className="text-xs font-semibold text-[#B88A3D] hover:text-[#70452F] hover:underline cursor-pointer"
                  >
                    Gérer les commandes
                  </button>
                </div>

                {orders.length === 0 ? (
                  <p className="text-xs text-[#70452F]">
                    Aucune commande WhatsApp initiée pour le moment.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-start">
                      <thead className="border-b border-[#B88A3D]/30 text-[#70452F]">
                        <tr>
                          <th className="py-2.5 text-start">Référence</th>
                          <th className="py-2.5 text-start">Date</th>
                          <th className="py-2.5 text-end">Total</th>
                          <th className="py-2.5 text-end">Statut</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#B88A3D]/20">
                        {orders.slice(0, 6).map((ord) => (
                          <tr key={ord.id}>
                            <td className="py-2.5 font-semibold tabular-nums">
                              {ord.order_reference}
                            </td>
                            <td className="py-2.5 text-[#70452F]">
                              {new Date(ord.created_at).toLocaleString()}
                            </td>
                            <td className="py-2.5 text-end tabular-nums font-semibold">
                              {ord.total_amount_mad} DH
                            </td>
                            <td className="py-2.5 text-end">
                              {STATUS_OPTIONS.find((s) => s.value === ord.status)?.label ||
                                ord.status}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'categories' && <AdminCategoriesTab />}
          {activeTab === 'products' && <AdminProductsTab />}
          {activeTab === 'promotions' && <AdminPromotionsTab />}
          {activeTab === 'settings' && <AdminSettingsTab />}

          {activeTab === 'orders' && (
            <div className="space-y-4">
              <div className="p-4 rounded-[10px] bg-[#FAF4E9] border border-[#B88A3D]/35 text-xs text-[#70452F]">
                Les commandes apparaissent ici avec le statut « Envoyée sur WhatsApp » dès que le
                client ouvre WhatsApp. Seul l’administrateur peut confirmer manuellement une commande
                après échange avec le client.
              </div>

              {orderError && (
                <div className="p-3 rounded-[8px] bg-[#9E2A2B]/10 border border-[#9E2A2B]/30 text-xs font-medium text-[#9E2A2B]">
                  {orderError}
                </div>
              )}

              {!loadingOrders && orders.length > 0 && (
                <div
                  role="group"
                  aria-label="Filtrer les commandes par statut"
                  className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#E7DAC3] border border-[#B88A3D]/30 rounded-[8px] w-fit max-w-full"
                >
                  <button
                    type="button"
                    onClick={() => setStatusFilter('all')}
                    aria-pressed={statusFilter === 'all'}
                    className={`px-3 py-1.5 rounded-[6px] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                      statusFilter === 'all'
                        ? 'bg-[#70452F] text-[#FAF4E9]'
                        : 'text-[#70452F] hover:bg-[#FAF4E9]/60'
                    }`}
                  >
                    Toutes ({orders.length})
                  </button>
                  {STATUS_OPTIONS.map((opt) => {
                    const count = statusCounts[opt.value] ?? 0;
                    const isActive = statusFilter === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setStatusFilter(opt.value)}
                        aria-pressed={isActive}
                        className={`px-3 py-1.5 rounded-[6px] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                          isActive
                            ? 'bg-[#70452F] text-[#FAF4E9]'
                            : 'text-[#70452F] hover:bg-[#FAF4E9]/60'
                        }`}
                      >
                        {opt.label} ({count})
                      </button>
                    );
                  })}
                </div>
              )}

              {loadingOrders ? (
                <div className="space-y-4" aria-busy="true" aria-label="Chargement des commandes">
                  {[1, 2, 3].map((n) => (
                    <div
                      key={n}
                      className="bg-[#FAF4E9] border border-[#B88A3D]/30 rounded-[10px] p-5 space-y-3 animate-pulse"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="space-y-2">
                          <div className="h-3.5 w-44 rounded bg-[#E7DAC3]" />
                          <div className="h-7 w-28 rounded bg-[#E7DAC3]" />
                        </div>
                        <div className="h-8 w-44 rounded-[8px] bg-[#E7DAC3]" />
                      </div>
                      <div className="h-4 w-40 rounded bg-[#E7DAC3]/80" />
                    </div>
                  ))}
                </div>
              ) : orders.length === 0 ? (
                <div className="bg-[#FAF4E9] border border-[#B88A3D]/35 rounded-[10px] p-10 text-center text-sm text-[#70452F]">
                  Aucune commande enregistrée pour le moment.
                </div>
              ) : filteredOrders.length === 0 ? (
                <div className="bg-[#FAF4E9] border border-[#B88A3D]/35 rounded-[10px] p-10 text-center space-y-3">
                  <p className="text-sm text-[#70452F]">
                    Aucune commande avec le statut «{' '}
                    {STATUS_OPTIONS.find((opt) => opt.value === statusFilter)?.label || statusFilter}{' '}
                    ».
                  </p>
                  <button
                    type="button"
                    onClick={() => setStatusFilter('all')}
                    className="inline-flex items-center px-4 py-2 rounded-[8px] bg-[#70452F] text-[#FAF4E9] text-xs font-semibold hover:bg-[#563321] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Afficher toutes les commandes
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredOrders.map((ord) => (
                    <div
                      key={ord.id}
                      className="bg-[#FAF4E9] border border-[#B88A3D]/35 rounded-[10px] p-5 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2 text-xs text-[#70452F]">
                            <span className="font-bold text-[#331D12] tabular-nums">
                              {ord.order_reference}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{new Date(ord.created_at).toLocaleString()}</span>
                            <span aria-hidden="true">·</span>
                            <span className="uppercase">{ord.language}</span>
                          </div>
                          <p className="font-display text-2xl font-bold text-[#331D12] tabular-nums mt-1">
                            {ord.total_amount_mad} DH
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <label className="text-xs font-medium text-[#70452F]">Statut :</label>
                          <select
                            value={ord.status}
                            onChange={async (e) => {
                              const nextStatus = e.target.value as OrderStatus;
                              setOrderError('');
                              try {
                                await updateAdminOrderStatus(ord.id, nextStatus);
                                await loadOrders();
                              } catch {
                                setOrderError('Échec de la mise à jour du statut de la commande.');
                              }
                            }}
                            className="px-3 py-1.5 rounded-[8px] border border-[#B88A3D]/45 bg-[#F3E9D8] text-xs font-semibold text-[#331D12]"
                          >
                            {STATUS_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {ord.customer_notes && (
                        <p className="text-xs text-[#70452F]">
                          <strong>Notes client :</strong> {ord.customer_notes}
                        </p>
                      )}

                      <details className="text-xs">
                        <summary className="cursor-pointer font-semibold text-[#70452F]">
                          Voir le récapitulatif WhatsApp
                        </summary>
                        <pre className="mt-2 p-3 rounded-[8px] bg-[#F3E9D8] border border-[#B88A3D]/30 whitespace-pre-wrap font-sans text-[#331D12]">
                          {ord.whatsapp_message_snapshot}
                        </pre>
                      </details>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
