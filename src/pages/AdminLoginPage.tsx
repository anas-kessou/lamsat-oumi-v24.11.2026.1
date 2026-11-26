import { AlertTriangle, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ReturnHomeLink } from '../components/ReturnHomeLink';
import { SafeImage } from '../components/SafeImage';
import { Button } from '../components/ui/Button';
import { ZelligeCorners, ZelligePatternBg } from '../components/ZelligeDecor';
import { useApp } from '../context/AppContext';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  completeAdminPasswordRecovery,
  getCurrentAdminSession,
  requestAdminPasswordReset,
  signInAdmin,
  subscribeToAdminAuthChanges,
  verifyAdminMfaTotp,
  type AdminSession,
} from '../services/authService';

interface AdminLoginPageProps {
  onAuthenticated?: (session: AdminSession) => void;
}

type AuthViewMode = 'login' | 'forgot' | 'recovery' | 'mfa';

export function AdminLoginPage({ onAuthenticated }: AdminLoginPageProps = {}) {
  const { settings } = useApp();
  const navigate = useNavigate();

  const [viewMode, setViewMode] = useState<AuthViewMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mfaFactorId, setMfaFactorId] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [recoveryPassword, setRecoveryPassword] = useState('');
  const [recoveryConfirm, setRecoveryConfirm] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    void getCurrentAdminSession().then((session) => {
      if (!session) return;
      if (onAuthenticated) {
        onAuthenticated(session);
      } else {
        navigate('/#lamsatoumiadmin-one', { replace: true });
      }
    });

    return subscribeToAdminAuthChanges((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setViewMode('recovery');
        setError(null);
        setNotice(null);
      }
    });
  }, [navigate, onAuthenticated]);

  const completeLogin = (session: AdminSession) => {
    if (onAuthenticated) {
      onAuthenticated(session);
    } else {
      navigate('/#lamsatoumiadmin-one', { replace: true });
    }
  };

  const handleSupabaseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      const session = await signInAdmin(email.trim(), password);
      if (session.mfaRequired && session.mfaFactorId) {
        setMfaFactorId(session.mfaFactorId);
        setViewMode('mfa');
        return;
      }
      completeLogin(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de connexion.');
    } finally {
      setLoading(false);
    }
  };

  const handleMfaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const session = await verifyAdminMfaTotp(mfaFactorId, mfaCode);
      completeLogin(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Code 2FA invalide.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      await requestAdminPasswordReset(email);
      setNotice(
        'Si un compte administrateur correspond à cet email, un lien de réinitialisation vient d’être envoyé.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la demande.');
    } finally {
      setLoading(false);
    }
  };

  const handleRecoverySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (recoveryPassword.length < 8 || recoveryPassword.length > 128) {
      setError('Le mot de passe doit contenir entre 8 et 128 caractères.');
      return;
    }
    if (recoveryPassword !== recoveryConfirm) {
      setError('La confirmation du mot de passe ne correspond pas.');
      return;
    }
    setLoading(true);
    try {
      await completeAdminPasswordRecovery(recoveryPassword);
      setRecoveryPassword('');
      setRecoveryConfirm('');
      setViewMode('login');
      setNotice('Mot de passe mis à jour. Vous pouvez maintenant vous connecter.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible de mettre à jour le mot de passe.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#F3E9D8] flex flex-col justify-center items-center p-4 overflow-hidden">
      <ZelligePatternBg variant="ivory" />
      <div className="relative z-10 w-full max-w-md space-y-6">
        <div className="text-center space-y-3">
          <ReturnHomeLink className="justify-center" />

          <div className="flex flex-col items-center gap-3">
            <SafeImage
              src={settings.logo_url}
              alt={settings.store_name}
              width={64}
              height={64}
              eager
              className="w-16 h-16 rounded-full object-cover border border-[#B88A3D]"
            />
            <h1 className="font-display text-3xl font-bold text-[#70452F]">
              Espace Administration
            </h1>
            <p className="text-xs text-[#70452F]/85">
              Accès sécurisé réservé à la gestion de {settings.store_name}
            </p>
          </div>
        </div>

        <div className="relative overflow-hidden bg-[#FAF4E9] border border-[#B88A3D]/45 rounded-[10px] p-6 sm:p-8 shadow-xs space-y-5">
          <ZelligeCorners variant="subtle" size="sm" />
          <div className="relative z-10">
            {!isSupabaseConfigured ? (
              <div role="alert" className="space-y-4">
                <div className="p-4 rounded-[8px] bg-[#FEF2F2] border border-[#E32636]/40 text-[#9E2A2B] space-y-2">
                  <div className="flex items-center gap-2 text-sm font-bold">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>Configuration Supabase requise</span>
                  </div>
                  <p className="text-xs leading-relaxed">
                    L’authentification administrateur est désactivée car les variables
                    d’environnement Supabase (<code className="font-mono">VITE_SUPABASE_URL</code> et{' '}
                    <code className="font-mono">VITE_SUPABASE_ANON_KEY</code>) ne sont pas
                    configurées sur cet environnement.
                  </p>
                </div>
                <p className="text-[11px] text-[#70452F]/85 leading-relaxed">
                  Configurez votre projet Supabase dans les variables de déploiement puis redéployez
                  l’application pour activer la connexion administrateur sécurisée.
                </p>
              </div>
            ) : viewMode === 'mfa' ? (
              <form onSubmit={handleMfaSubmit} className="space-y-4">
                {error && (
                  <div className="p-3 rounded-[8px] bg-[#FEF2F2] border border-[#E32636]/40 text-xs text-[#E32636]">
                    {error}
                  </div>
                )}
                <div className="space-y-1.5">
                  <label htmlFor="admin-mfa-code" className="block text-xs font-semibold text-[#331D12]">
                    Code d’authentification à 2 facteurs (6 chiffres)
                  </label>
                  <input
                    id="admin-mfa-code"
                    type="text"
                    inputMode="numeric"
                    required
                    maxLength={8}
                    autoComplete="one-time-code"
                    value={mfaCode}
                    onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, '').slice(0, 8))}
                    placeholder="123456"
                    className="w-full px-3.5 py-2.5 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm font-mono tracking-widest tabular-nums focus:outline-none focus:border-[#70452F]"
                  />
                </div>
                <Button type="submit" variant="primary" size="lg" fullWidth disabled={loading}>
                  <ShieldCheck className="w-4 h-4" />
                  <span>{loading ? 'Vérification...' : 'Valider le code 2FA'}</span>
                </Button>
                <button
                  type="button"
                  onClick={() => {
                    setViewMode('login');
                    setMfaCode('');
                    setError(null);
                  }}
                  className="w-full text-center text-xs font-medium text-[#70452F] hover:underline cursor-pointer"
                >
                  Retour à la connexion
                </button>
              </form>
            ) : viewMode === 'recovery' ? (
              <form onSubmit={handleRecoverySubmit} className="space-y-4">
                {error && (
                  <div className="p-3 rounded-[8px] bg-[#FEF2F2] border border-[#E32636]/40 text-xs text-[#E32636]">
                    {error}
                  </div>
                )}
                <div className="space-y-1.5">
                  <label
                    htmlFor="recovery-new-password"
                    className="block text-xs font-semibold text-[#331D12]"
                  >
                    Nouveau mot de passe
                  </label>
                  <input
                    id="recovery-new-password"
                    type="password"
                    required
                    minLength={8}
                    maxLength={128}
                    autoComplete="new-password"
                    value={recoveryPassword}
                    onChange={(e) => setRecoveryPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm focus:outline-none focus:border-[#70452F]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="recovery-confirm-password"
                    className="block text-xs font-semibold text-[#331D12]"
                  >
                    Confirmer le mot de passe
                  </label>
                  <input
                    id="recovery-confirm-password"
                    type="password"
                    required
                    minLength={8}
                    maxLength={128}
                    autoComplete="new-password"
                    value={recoveryConfirm}
                    onChange={(e) => setRecoveryConfirm(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm focus:outline-none focus:border-[#70452F]"
                  />
                </div>
                <Button type="submit" variant="primary" size="lg" fullWidth disabled={loading}>
                  <KeyRound className="w-4 h-4" />
                  <span>{loading ? 'Mise à jour...' : 'Enregistrer le mot de passe'}</span>
                </Button>
              </form>
            ) : viewMode === 'forgot' ? (
              <form onSubmit={handleForgotSubmit} className="space-y-4">
                {error && (
                  <div className="p-3 rounded-[8px] bg-[#FEF2F2] border border-[#E32636]/40 text-xs text-[#E32636]">
                    {error}
                  </div>
                )}
                {notice && (
                  <div className="p-3 rounded-[8px] bg-[#F0FDF4] border border-[#25D366]/50 text-xs text-[#166534]">
                    {notice}
                  </div>
                )}
                <div className="space-y-1.5">
                  <label htmlFor="reset-email" className="block text-xs font-semibold text-[#331D12]">
                    Email administrateur
                  </label>
                  <input
                    id="reset-email"
                    type="email"
                    required
                    maxLength={254}
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="email@exemple.ma"
                    className="w-full px-3.5 py-2.5 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm focus:outline-none focus:border-[#70452F]"
                  />
                </div>
                <Button type="submit" variant="primary" size="lg" fullWidth disabled={loading}>
                  <KeyRound className="w-4 h-4" />
                  <span>{loading ? 'Envoi...' : 'Envoyer le lien de réinitialisation'}</span>
                </Button>
                <button
                  type="button"
                  onClick={() => {
                    setViewMode('login');
                    setError(null);
                    setNotice(null);
                  }}
                  className="w-full text-center text-xs font-medium text-[#70452F] hover:underline cursor-pointer"
                >
                  Retour à la connexion
                </button>
              </form>
            ) : (
              <form onSubmit={handleSupabaseSubmit} className="space-y-4">
                {error && (
                  <div className="p-3 rounded-[8px] bg-[#FEF2F2] border border-[#E32636]/40 text-xs text-[#E32636]">
                    {error}
                  </div>
                )}
                {notice && (
                  <div className="p-3 rounded-[8px] bg-[#F0FDF4] border border-[#25D366]/50 text-xs text-[#166534]">
                    {notice}
                  </div>
                )}

                <div className="space-y-1.5">
                  <label htmlFor="admin-email" className="block text-xs font-semibold text-[#331D12]">
                    Email administrateur
                  </label>
                  <input
                    id="admin-email"
                    type="email"
                    required
                    maxLength={254}
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="email@exemple.ma"
                    className="w-full px-3.5 py-2.5 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm focus:outline-none focus:border-[#70452F]"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="admin-password"
                      className="block text-xs font-semibold text-[#331D12]"
                    >
                      Mot de passe
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setViewMode('forgot');
                        setError(null);
                        setNotice(null);
                      }}
                      className="text-[11px] font-semibold text-[#B88A3D] hover:text-[#70452F] hover:underline cursor-pointer"
                    >
                      Mot de passe oublié ?
                    </button>
                  </div>
                  <input
                    id="admin-password"
                    type="password"
                    required
                    maxLength={128}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-[8px] border border-[#B88A3D]/40 bg-[#F3E9D8] text-sm focus:outline-none focus:border-[#70452F]"
                  />
                </div>

                <Button type="submit" variant="primary" size="lg" fullWidth disabled={loading}>
                  <Lock className="w-4 h-4" />
                  <span>{loading ? 'Connexion...' : 'Se connecter'}</span>
                </Button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
