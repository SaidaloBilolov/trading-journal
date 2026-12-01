import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { DEFAULT_SETTINGS } from '../constants/initialData';

// Default from environment variables or DEFAULT_SETTINGS fallback
const envUrl = import.meta.env.VITE_SUPABASE_URL || DEFAULT_SETTINGS.supabase_url || '';
const envAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || DEFAULT_SETTINGS.supabase_anon_key || '';

let cachedClient: SupabaseClient | null = null;
let currentConfig = {
  url: envUrl,
  anonKey: envAnonKey,
};

export const getSupabaseCredentials = (
  customUrl?: string,
  customKey?: string
): { url: string; key: string } => {
  const url = (customUrl !== undefined ? customUrl : currentConfig.url) || envUrl;
  const key = (customKey !== undefined ? customKey : currentConfig.anonKey) || envAnonKey;
  return { url, key };
};

export const getSupabaseClient = (customUrl?: string, customKey?: string): SupabaseClient | null => {
  const { url, key } = getSupabaseCredentials(customUrl, customKey);

  if (!url || !key) {
    return null;
  }

  // If already instantiated with same credentials, return cached
  if (cachedClient && currentConfig.url === url && currentConfig.anonKey === key) {
    return cachedClient;
  }

  try {
    cachedClient = createClient(url, key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
    currentConfig = { url, anonKey: key };
    return cachedClient;
  } catch (error) {
    console.error('Supabase klientini yaratishda xatolik:', error);
    return null;
  }
};

export const testSupabaseConnection = async (url: string, key: string): Promise<{ success: boolean; message: string }> => {
  if (!url || !key) {
    return { success: false, message: 'URL yoki Anon Key kiritilmagan' };
  }

  try {
    const tempClient = createClient(url, key);
    // Test query on sdelkalar table
    const { error } = await tempClient.from('sdelkalar').select('id').limit(1);
    
    if (error) {
      if (error.code === 'PGRST116' || error.message.includes('relation "sdelkalar" does not exist')) {
        return {
          success: false,
          message: 'Supabase ga ulandi, lekin "sdelkalar" jadvali topilmadi. SQL skriptni bajaring!',
        };
      }
      return { success: false, message: `Xatolik: ${error.message}` };
    }

    return { success: true, message: 'Supabase bazasiga muvaffaqiyatli ulandi!' };
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : String(err);
    return { success: false, message: `Ulanish xatosi: ${errMsg}` };
  }
};
