import { User as SupabaseUser } from '@supabase/supabase-js';
import { AppUser } from '../types/journal';
import { getSupabaseClient, getSupabaseCredentials } from './supabase';

const LEGACY_USERS_STORAGE_KEY = 'trading_journal_users_v1';
const ACTIVE_USER_STORAGE_KEY = 'trading_journal_active_user_v1';
const PROFILE_OVERRIDES_KEY = 'trading_journal_profile_overrides_v1';

export const OWNER_GOOGLE_EMAIL = 'saidalobilolov6@gmail.com';

export interface UserProfileOverride {
  name?: string;
  avatar?: string;
  avatar_url?: string;
  bio?: string;
  trading_style?: string;
  monthly_goal?: number;
}

export const getProfileOverridesMap = (): Record<string, UserProfileOverride> => {
  try {
    const raw = localStorage.getItem(PROFILE_OVERRIDES_KEY);
    return raw ? (JSON.parse(raw) as Record<string, UserProfileOverride>) : {};
  } catch {
    return {};
  }
};

export const getUserProfileOverride = (email?: string): UserProfileOverride => {
  if (!email) return {};
  const map = getProfileOverridesMap();
  return map[email.toLowerCase()] || {};
};

export const saveUserProfileOverride = async (
  currentUser: AppUser,
  updates: UserProfileOverride,
  supabaseUrl?: string,
  supabaseAnonKey?: string
): Promise<AppUser> => {
  const emailKey = (currentUser.email || currentUser.username || '').toLowerCase();
  if (emailKey) {
    try {
      const map = getProfileOverridesMap();
      map[emailKey] = { ...(map[emailKey] || {}), ...updates };
      localStorage.setItem(PROFILE_OVERRIDES_KEY, JSON.stringify(map));
    } catch (e) {
      console.error('Profil ma’lumotlarini saqlashda xatolik:', e);
    }
  }

  const nextName = updates.name?.trim() || currentUser.name;
  const initials = nextName
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0].toUpperCase())
    .slice(0, 2)
    .join('');

  const updatedUser: AppUser = {
    ...currentUser,
    name: nextName,
    avatar: updates.avatar !== undefined ? updates.avatar : initials || currentUser.avatar,
    avatar_url: updates.avatar_url !== undefined ? updates.avatar_url : currentUser.avatar_url,
    bio: updates.bio !== undefined ? updates.bio : currentUser.bio,
    trading_style: updates.trading_style !== undefined ? updates.trading_style : currentUser.trading_style,
    monthly_goal: updates.monthly_goal !== undefined ? updates.monthly_goal : currentUser.monthly_goal,
  };

  setActiveUserSession(updatedUser);

  // Sync lightweight profile fields to Supabase user_metadata (avoid huge base64 strings in JWT metadata)
  const client = getSupabaseClient(supabaseUrl, supabaseAnonKey);
  if (client) {
    try {
      const metaAvatar =
        updatedUser.avatar_url && !updatedUser.avatar_url.startsWith('data:')
          ? updatedUser.avatar_url
          : undefined;
      await client.auth.updateUser({
        data: {
          custom_name: updatedUser.name,
          custom_avatar: updatedUser.avatar,
          ...(metaAvatar !== undefined ? { custom_avatar_url: metaAvatar } : {}),
          bio: updatedUser.bio || '',
          trading_style: updatedUser.trading_style || '',
          monthly_goal: updatedUser.monthly_goal || 0,
        },
      });
    } catch {
      // Non-blocking fallback
    }
  }

  return updatedUser;
};

export const getActiveUser = (): AppUser | null => {
  try {
    localStorage.removeItem(LEGACY_USERS_STORAGE_KEY);

    const raw =
      sessionStorage.getItem(ACTIVE_USER_STORAGE_KEY) ||
      localStorage.getItem(ACTIVE_USER_STORAGE_KEY);
    if (!raw) return null;

    const user = JSON.parse(raw) as AppUser;
    if (user.auth_provider !== 'google' || !user.email) {
      sessionStorage.removeItem(ACTIVE_USER_STORAGE_KEY);
      localStorage.removeItem(ACTIVE_USER_STORAGE_KEY);
      return null;
    }

    const override = getUserProfileOverride(user.email);
    return {
      ...user,
      ...(override.name ? { name: override.name } : {}),
      ...(override.avatar !== undefined ? { avatar: override.avatar } : {}),
      ...(override.avatar_url !== undefined ? { avatar_url: override.avatar_url } : {}),
      ...(override.bio !== undefined ? { bio: override.bio } : {}),
      ...(override.trading_style !== undefined ? { trading_style: override.trading_style } : {}),
      ...(override.monthly_goal !== undefined ? { monthly_goal: override.monthly_goal } : {}),
    };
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
  const meta = sbUser.user_metadata || {};
  const googleName =
    (meta.full_name as string) ||
    (meta.name as string) ||
    email.split('@')[0] ||
    'Google Trader';
  const googleAvatarUrl =
    (meta.avatar_url as string) ||
    (meta.picture as string) ||
    undefined;

  const isPrimaryAdmin = email === OWNER_GOOGLE_EMAIL;
  const username = isPrimaryAdmin ? 'said' : email || sbUser.id;
  const override = getUserProfileOverride(email);

  const resolvedName =
    override.name ||
    (meta.custom_name as string) ||
    (isPrimaryAdmin ? "Saida'lo (Said)" : googleName);

  const resolvedAvatarUrl =
    override.avatar_url !== undefined
      ? override.avatar_url
      : (meta.custom_avatar_url as string) || googleAvatarUrl;

  const initials = resolvedName
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0].toUpperCase())
    .slice(0, 2)
    .join('');

  return {
    id: isPrimaryAdmin ? 'said' : sbUser.id,
    username,
    name: resolvedName,
    password: '',
    role: isPrimaryAdmin ? 'admin' : 'trader',
    avatar: override.avatar || (meta.custom_avatar as string) || initials || 'G',
    avatar_url: resolvedAvatarUrl,
    google_avatar_url: googleAvatarUrl,
    bio: override.bio !== undefined ? override.bio : (meta.bio as string) || '',
    trading_style:
      override.trading_style !== undefined
        ? override.trading_style
        : (meta.trading_style as string) || 'ICT Smart Money',
    monthly_goal:
      override.monthly_goal !== undefined
        ? override.monthly_goal
        : Number(meta.monthly_goal) || 0,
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
        // Proceed to standard OAuth flow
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
