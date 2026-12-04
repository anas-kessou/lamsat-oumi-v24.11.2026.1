import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { isValidEmail } from '../utils/security';

const LOGIN_RATE_LIMIT_KEY = 'lamsat_admin_login_rl_v1';

const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 30_000;
const MIN_PASSWORD_LEN = 8;
const MAX_PASSWORD_LEN = 128;

export interface AdminSession {
  userId: string;
  email: string;
  mfaRequired?: boolean;
  mfaFactorId?: string;
}

interface RateLimitState {
  failures: number;
  lockedUntil: number;
}

function readRateLimit(): RateLimitState {
  try {
    const raw = sessionStorage.getItem(LOGIN_RATE_LIMIT_KEY);
    if (!raw) return { failures: 0, lockedUntil: 0 };
    const parsed = JSON.parse(raw) as Partial<RateLimitState>;
    return {
      failures: typeof parsed.failures === 'number' && parsed.failures >= 0 ? parsed.failures : 0,
      lockedUntil:
        typeof parsed.lockedUntil === 'number' && parsed.lockedUntil >= 0 ? parsed.lockedUntil : 0,
    };
  } catch {
    return { failures: 0, lockedUntil: 0 };
  }
}

function assertNotRateLimited(): void {
  const state = readRateLimit();
  const remainingMs = state.lockedUntil - Date.now();
  if (remainingMs > 0) {
    const seconds = Math.max(1, Math.ceil(remainingMs / 1000));
    throw new Error(
      `Trop de tentatives échouées. Veuillez réessayer dans ${seconds} seconde${seconds > 1 ? 's' : ''}.`
    );
  }
}

function recordLoginFailure(): void {
  try {
    const state = readRateLimit();
    const now = Date.now();
    const failures =
      state.lockedUntil > now ? state.failures : (state.lockedUntil > 0 ? 0 : state.failures) + 1;
    const lockedUntil = failures >= MAX_LOGIN_ATTEMPTS ? now + LOCKOUT_DURATION_MS : 0;
    sessionStorage.setItem(
      LOGIN_RATE_LIMIT_KEY,
      JSON.stringify({ failures: lockedUntil ? 0 : failures, lockedUntil })
    );
  } catch {
    // ignore storage failures
  }
}

function resetLoginRateLimit(): void {
  try {
    sessionStorage.removeItem(LOGIN_RATE_LIMIT_KEY);
  } catch {
    // ignore storage failures
  }
}

/**
 * Verifies trusted admin authorization via BOTH:
 * 1) Server-controlled app_metadata.role === 'admin' (fails closed if missing or non-admin)
 * 2) Database-backed active public.admin_users row with role === 'admin'
 * Never trusts client-editable user_metadata.
 */
async function verifyTrustedSupabaseAdmin(user: {
  id: string;
  email?: string;
  app_metadata?: Record<string, unknown>;
}): Promise<{ id: string; email: string } | null> {
  if (!supabase) return null;

  if (user.app_metadata?.role !== 'admin') {
    return null;
  }

  const { data: adminRow, error: adminErr } = await supabase
    .from('admin_users')
    .select('id, email, role, is_active')
    .eq('id', user.id)
    .eq('is_active', true)
    .eq('role', 'admin')
    .maybeSingle();

  if (adminErr || !adminRow) return null;
  return {
    id: adminRow.id,
    email: user.email || adminRow.email,
  };
}

async function resolveMfaRequirement(): Promise<{ mfaRequired: boolean; mfaFactorId?: string }> {
  if (!supabase) return { mfaRequired: false };
  try {
    const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aalData && aalData.nextLevel === 'aal2' && aalData.currentLevel !== 'aal2') {
      const { data: factors } = await supabase.auth.mfa.listFactors();
      const verifiedTotp = factors?.totp?.find((f) => f.status === 'verified');
      if (verifiedTotp) {
        return { mfaRequired: true, mfaFactorId: verifiedTotp.id };
      }
    }
  } catch {
    // MFA optional unless enrolled on the admin account
  }
  return { mfaRequired: false };
}

export async function getCurrentAdminSession(): Promise<AdminSession | null> {
  if (!isSupabaseConfigured || !supabase) {
    return null;
  }

  const { data: sessionData, error } = await supabase.auth.getSession();
  if (error || !sessionData.session) return null;

  const expiresAtSec = sessionData.session.expires_at;
  if (typeof expiresAtSec === 'number' && expiresAtSec * 1000 <= Date.now()) {
    await supabase.auth.signOut();
    return null;
  }

  // Validate live user status with Supabase Auth server so revoked users fail closed
  const { data: userData, error: userErr } = await supabase.auth.getUser();
  if (userErr || !userData.user) {
    await supabase.auth.signOut();
    return null;
  }

  const trusted = await verifyTrustedSupabaseAdmin(userData.user);
  if (!trusted) {
    await supabase.auth.signOut();
    return null;
  }

  const mfa = await resolveMfaRequirement();
  if (mfa.mfaRequired) {
    return null;
  }

  return {
    userId: trusted.id,
    email: trusted.email,
  };
}

export async function signInAdmin(email: string, password: string): Promise<AdminSession> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Configuration Supabase manquante. Authentification impossible.');
  }

  assertNotRateLimited();

  const cleanEmail = email.trim();
  if (!isValidEmail(cleanEmail)) {
    throw new Error('Adresse email invalide.');
  }
  if (!password || password.length > MAX_PASSWORD_LEN) {
    throw new Error('Mot de passe invalide.');
  }

  const { data, error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
  if (error || !data.user) {
    recordLoginFailure();
    throw new Error('Identifiants invalides ou session expirée.');
  }

  const trusted = await verifyTrustedSupabaseAdmin(data.user);
  if (!trusted) {
    await supabase.auth.signOut();
    recordLoginFailure();
    throw new Error('Accès refusé : ce compte ne dispose pas des droits administrateur.');
  }

  const mfa = await resolveMfaRequirement();
  resetLoginRateLimit();

  return {
    userId: trusted.id,
    email: trusted.email,
    mfaRequired: mfa.mfaRequired,
    mfaFactorId: mfa.mfaFactorId,
  };
}

export async function verifyAdminMfaTotp(factorId: string, code: string): Promise<AdminSession> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Configuration Supabase manquante.');
  }

  assertNotRateLimited();

  const cleanCode = code.replace(/\D/g, '').slice(0, 8);
  if (cleanCode.length < 6) {
    throw new Error('Veuillez saisir un code d’authentification à 6 chiffres.');
  }

  const { data: challengeData, error: challengeErr } = await supabase.auth.mfa.challenge({
    factorId,
  });
  if (challengeErr || !challengeData) {
    recordLoginFailure();
    throw new Error('Impossible d’initier la vérification 2FA.');
  }

  const { error: verifyErr } = await supabase.auth.mfa.verify({
    factorId,
    challengeId: challengeData.id,
    code: cleanCode,
  });
  if (verifyErr) {
    recordLoginFailure();
    throw new Error('Code 2FA invalide ou expiré.');
  }

  resetLoginRateLimit();

  const session = await getCurrentAdminSession();
  if (!session) {
    throw new Error('Session administrateur introuvable après vérification 2FA.');
  }
  return session;
}

export async function requestAdminPasswordReset(email: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('La réinitialisation par email nécessite une configuration Supabase.');
  }

  const cleanEmail = email.trim();
  if (!isValidEmail(cleanEmail)) {
    throw new Error('Adresse email invalide.');
  }

  const redirectTo = `${window.location.origin}/#lamsatoumiadmin-one`;
  const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, { redirectTo });
  if (error) {
    throw new Error('Impossible d’envoyer l’email de réinitialisation.');
  }
}

export async function completeAdminPasswordRecovery(newPassword: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase n’est pas configuré.');
  }
  if (newPassword.length < MIN_PASSWORD_LEN || newPassword.length > MAX_PASSWORD_LEN) {
    throw new Error(
      `Le nouveau mot de passe doit contenir entre ${MIN_PASSWORD_LEN} et ${MAX_PASSWORD_LEN} caractères.`
    );
  }
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) {
    throw new Error('Impossible de mettre à jour le mot de passe.');
  }
}

export function subscribeToAdminAuthChanges(
  onEvent: (event: 'SIGNED_OUT' | 'PASSWORD_RECOVERY' | 'SIGNED_IN') => void
): () => void {
  if (!isSupabaseConfigured || !supabase) {
    return () => {};
  }
  const { data } = supabase.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_OUT') {
      onEvent('SIGNED_OUT');
    } else if (event === 'PASSWORD_RECOVERY') {
      onEvent('PASSWORD_RECOVERY');
    } else if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
      onEvent('SIGNED_IN');
    }
  });
  return () => {
    data.subscription.unsubscribe();
  };
}

export async function updateAdminPassword(
  currentPassword: string,
  newPassword: string
): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase doit être configuré pour modifier le mot de passe administrateur.');
  }
  if (newPassword.length < MIN_PASSWORD_LEN || newPassword.length > MAX_PASSWORD_LEN) {
    throw new Error(
      `Le nouveau mot de passe doit contenir entre ${MIN_PASSWORD_LEN} et ${MAX_PASSWORD_LEN} caractères.`
    );
  }

  const { data: userData, error: userErr } = await supabase.auth.getUser();
  if (userErr || !userData.user?.email) {
    throw new Error('Session administrateur introuvable.');
  }

  const trusted = await verifyTrustedSupabaseAdmin(userData.user);
  if (!trusted) {
    await supabase.auth.signOut();
    throw new Error('Session administrateur non autorisée.');
  }

  const { error: reauthErr } = await supabase.auth.signInWithPassword({
    email: userData.user.email,
    password: currentPassword,
  });
  if (reauthErr) {
    throw new Error('Le mot de passe actuel est incorrect.');
  }

  const { error: updateErr } = await supabase.auth.updateUser({
    password: newPassword,
  });
  if (updateErr) {
    throw new Error('Impossible de mettre à jour le mot de passe.');
  }
}

export async function signOutAdmin(): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await supabase.auth.signOut();
  }
}
