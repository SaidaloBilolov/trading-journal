import { User as SupabaseUser } from '@supabase/supabase-js';
import { AppUser } from '../types/journal';
import { getSupabaseClient, getSupabaseCredentials } from './supabase';

const LEGACY_USERS_STORAGE_KEY = 'trading_journal_users_v1';
const ACTIVE_USER_STORAGE_KEY = 'trading_journal_active_user_v1';

export const OWNER_GOOGLE_EMAIL = 'saidalobilolov6@gmail.com';

export const getActiveUser = (): AppUser | null => {
  try {
    // Clear legacy password-based users store
    localStorage.removeItem(LEGACY_USERS_STORAGE_KEY);

    const raw =
      sessionStorage.getItem(ACTIVE_USER_STORAGE_KEY) ||
      localStorage.getItem(ACTIVE_USER_STORAGE_KEY);
    if (!raw) return null;

    const user = JSON.parse(raw) as AppUser;
    // Only allow Google OAuth authenticated sessions
    if (user.auth_provider !== 'google' || !user.email) {
      sessionStorage.removeItem(ACTIVE_USER_STORAGE_KEY);
      localStorage.removeItem(ACTIVE_USER_STORAGE_KEY);
      return null;
    }

    return user;
  } catch {
    return null;
  }
};

export const setActiveUserSession = (user: AppUser | null): void => {
  try {
    if (user) {
      sessionStorage.setItem(ACTIVE_USER_STORAGE_KEY, JSON.stringify(user));
      localStorage.setItem(ACTIVE_USER_STORAGE_KEY, JSON.stringify(user));
    } else {
      sessionStorage.removeItem(ACTIVE_USER_STORAGE_KEY);
      localStorage.removeItem(ACTIVE_USER_STORAGE_KEY);
    }
  } catch (e) {
    console.error('Sessiyani saqlashda xatolik:', e);
  }
};

export const mapSupabaseUserToAppUser = (sbUser: SupabaseUser): AppUser => {
  const email = (sbUser.email || '').toLowerCase();
  const fullName =
    (sbUser.user_metadata?.full_name as string) ||
    (sbUser.user_metadata?.name as string) ||
    email.split('@')[0] ||
    'Google Trader';
  const avatarUrl =
    (sbUser.user_metadata?.avatar_url as string) ||
    (sbUser.user_metadata?.picture as string) ||
    undefined;

  const initials = fullName
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0].toUpperCase())
    .slice(0, 2)
    .join('');

  const isPrimaryAdmin = email === OWNER_GOOGLE_EMAIL;
  // Owner Google email maps to 'said' so all existing accounts and trades belong to saidalobilolov6@gmail.com
  const username = isPrimaryAdmin ? 'said' : email || sbUser.id;

  return {
    id: isPrimaryAdmin ? 'said' : sbUser.id,
    username,
    name: isPrimaryAdmin ? "Saida'lo (Said)" : fullName,
    password: '',
    role: isPrimaryAdmin ? 'admin' : 'trader',
    avatar: initials || 'G',
    avatar_url: avatarUrl,
    email: sbUser.email || undefined,
    auth_provider: 'google',
    default_account_id: isPrimaryAdmin ? 'acc-tradify' : undefined,
    created_at: sbUser.created_at,
  };
};

export const signInWithGoogle = async (
  supabaseUrl?: string,
  supabaseAnonKey?: string
): Promise<{ success: boolean; message?: string }> => {
  const client = getSupabaseClient(supabaseUrl, supabaseAnonKey);
  if (!client) {
    return {
      success: false,
      message: 'Supabase ulanmagan. Avval Supabase sozlamalarini tekshiring.',
    };
  }

  try {
    const { url, key } = getSupabaseCredentials(supabaseUrl, supabaseAnonKey);
    if (url && key) {
      try {
        const res = await fetch(`${url.replace(/\/+$/, '')}/auth/v1/settings`, {
          headers: { apikey: key },
        });
        if (res.ok) {
          const authSettings = (await res.json()) as { external?: { google?: boolean } };
          if (authSettings?.external && authSettings.external.google === false) {
            return {
              success: false,
              message:
                'Supabase Dashboard’da Google Provider hali yoqilmagan: Authentication → Providers → Google ni Enable qilib Client ID va Client Secret ni saqlang.',
            };
          }
        }
      } catch {
        // Proceed to standard OAuth flow if preflight check is blocked
      }
    }

    const redirectTo = `${window.location.origin}${window.location.pathname}`;
    const { error } = await client.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo,
        queryParams: {
          access_type: 'offline',
          prompt: 'select_account',
        },
      },
    });

    if (error) {
      return {
        success: false,
        message: error.message.includes('provider is not enabled')
          ? 'Supabase Dashboard’da Google Provider hali yoqilmagan (Authentication → Providers → Google).'
          : `Google bilan kirishda xatolik: ${error.message}`,
      };
    }

    return { success: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Noma’lum xatolik';
    return { success: false, message: `Google bilan kirishda xatolik: ${msg}` };
  }
};

export const logoutUser = async (
  supabaseUrl?: string,
  supabaseAnonKey?: string
): Promise<void> => {
  setActiveUserSession(null);
  const client = getSupabaseClient(supabaseUrl, supabaseAnonKey);
  if (client) {
    try {
      await client.auth.signOut();
    } catch {
      // safe fallback
    }
  }
};
