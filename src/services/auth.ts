import { User as SupabaseUser } from '@supabase/supabase-js';
import { AppUser } from '../types/journal';
import { getSupabaseClient, getSupabaseCredentials } from './supabase';

const USERS_STORAGE_KEY = 'trading_journal_users_v1';
const ACTIVE_USER_STORAGE_KEY = 'trading_journal_active_user_v1';

export const DEFAULT_USERS: AppUser[] = [
  {
    id: 'said',
    username: 'said',
    name: "Saida'lo (Said)",
    password: 'said2006Bb#',
    role: 'admin',
    avatar: 'SB',
    default_account_id: 'acc-tradify',
    created_at: new Date().toISOString(),
  },
  {
    id: 'shaxzod',
    username: 'shaxzod',
    name: 'Shaxzod',
    password: 'shaxzod2026',
    role: 'trader',
    avatar: 'SH',
    default_account_id: 'acc-shaxzod-prop',
    created_at: new Date().toISOString(),
  },
];

export const getStoredUsers = (): AppUser[] => {
  try {
    const raw = localStorage.getItem(USERS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(DEFAULT_USERS));
      return DEFAULT_USERS;
    }
    const parsed: AppUser[] = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(DEFAULT_USERS));
      return DEFAULT_USERS;
    }

    // Saida'lo uchun maxfiy parolni yangilash
    let updated = false;
    parsed.forEach((u) => {
      if (u.username === 'said' && u.password !== 'said2006Bb#') {
        u.password = 'said2006Bb#';
        updated = true;
      }
    });
    if (updated) {
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(parsed));
    }

    return parsed;
  } catch (e) {
    console.error('Foydalanuvchilarni o‘qishda xatolik:', e);
    return DEFAULT_USERS;
  }
};

export const saveUsers = (users: AppUser[]): void => {
  try {
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
  } catch (e) {
    console.error('Foydalanuvchilarni saqlashda xatolik:', e);
  }
};

export const getActiveUser = (): AppUser | null => {
  try {
    const raw = sessionStorage.getItem(ACTIVE_USER_STORAGE_KEY) || localStorage.getItem(ACTIVE_USER_STORAGE_KEY);
    if (!raw) return null;
    const user = JSON.parse(raw) as AppUser;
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

export const loginUser = (
  usernameInput: string,
  passwordInput: string
): { success: boolean; user?: AppUser; message?: string } => {
  const cleanUsername = usernameInput.trim().toLowerCase();
  const cleanPassword = passwordInput.trim();

  if (!cleanUsername) {
    return { success: false, message: 'Iltimos, loginni kiriting' };
  }

  const users = getStoredUsers();
  const matchedUser = users.find(
    (u) => u.username.toLowerCase() === cleanUsername || u.id.toLowerCase() === cleanUsername
  );

  if (!matchedUser) {
    return { success: false, message: `"${usernameInput}" nomli foydalanuvchi topilmadi` };
  }

  // Faqat shu foydalanuvchining o'z shaxsiy maxfiy paroli tekshiriladi.
  // Saida'lo (Said) uchun faqat: 'said2006Bb#'
  // Shaxzod uchun: 'shaxzod2026'
  let isValid = false;
  if (cleanUsername === 'said') {
    isValid = cleanPassword === 'said2006Bb#';
  } else if (cleanUsername === 'shaxzod') {
    isValid = cleanPassword === 'shaxzod2026' || cleanPassword === matchedUser.password;
  } else {
    isValid = cleanPassword === matchedUser.password;
  }

  if (!isValid) {
    return { success: false, message: 'Parol noto‘g‘ri kiritildi' };
  }

  setActiveUserSession(matchedUser);
  return { success: true, user: matchedUser };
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

  const isPrimaryAdmin = email === 'saidalobilolov6@gmail.com';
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
    // Check if Google provider is enabled on Supabase before redirecting to avoid raw JSON 400 screen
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

export const registerNewUser = (
  name: string,
  username: string,
  password: string
): { success: boolean; user?: AppUser; message?: string } => {
  const cleanName = name.trim();
  const cleanUsername = username.trim().toLowerCase();
  const cleanPassword = password.trim();

  if (!cleanName || !cleanUsername || !cleanPassword) {
    return { success: false, message: 'Barcha maydonlarni to‘ldiring' };
  }

  const users = getStoredUsers();
  if (users.some((u) => u.username.toLowerCase() === cleanUsername)) {
    return { success: false, message: 'Bunday loginli foydalanuvchi allaqachon mavjud' };
  }

  const initials = cleanName
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0].toUpperCase())
    .slice(0, 2)
    .join('');

  const newUser: AppUser = {
    id: cleanUsername,
    username: cleanUsername,
    name: cleanName,
    password: cleanPassword,
    role: 'trader',
    avatar: initials || 'TR',
    default_account_id: `acc-${cleanUsername}-prop`,
    created_at: new Date().toISOString(),
  };

  const updatedUsers = [...users, newUser];
  saveUsers(updatedUsers);
  setActiveUserSession(newUser);
  return { success: true, user: newUser };
};

export const updatePassword = (userId: string, newPass: string): boolean => {
  if (!newPass || newPass.trim().length < 3) return false;
  const users = getStoredUsers();
  const idx = users.findIndex((u) => u.id === userId || u.username === userId);
  if (idx === -1) return false;

  users[idx].password = newPass.trim();
  saveUsers(users);

  const active = getActiveUser();
  if (active && (active.id === userId || active.username === userId)) {
    active.password = newPass.trim();
    setActiveUserSession(active);
  }
  return true;
};
