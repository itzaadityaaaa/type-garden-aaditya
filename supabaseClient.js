// Reusable Supabase client for static browser pages (Type Garden)
// Requires @supabase/supabase-js v2 loaded via CDN before this script.

let _clientPromise = null;

export async function getSupabase() {
  if (_clientPromise) return _clientPromise;

  _clientPromise = (async () => {
    let cfg = window.__SUPABASE_CONFIG__ || null;

    if (!cfg) {
      const res = await fetch('/api/config', { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url || !data.publishableKey) {
        throw new Error(
          data.error ||
            'Supabase is not configured. Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY in Vercel.'
        );
      }
      cfg = data;
    }

    if (!window.supabase || !window.supabase.createClient) {
      throw new Error('Supabase JS SDK failed to load.');
    }

    return window.supabase.createClient(cfg.url, cfg.publishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    });
  })().catch(err => {
    _clientPromise = null;
    throw err;
  });

  return _clientPromise;
}

export async function getCurrentSession() {
  const supabase = await getSupabase();
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session;
}

export async function getOwnProfile(userId) {
  const supabase = await getSupabase();
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, email, avatar_url, updated_at, created_at')
    .eq('id', userId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function ensureOwnProfile(user) {
  if (!user) return null;
  const existing = await getOwnProfile(user.id);
  if (existing) return existing;

  const supabase = await getSupabase();
  const fullName =
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    user.email?.split('@')[0] ||
    'Gardener';

  const { data, error } = await supabase
    .from('profiles')
    .upsert(
      {
        id: user.id,
        full_name: fullName,
        email: user.email,
        avatar_url: user.user_metadata?.avatar_url || null,
        updated_at: new Date().toISOString()
      },
      { onConflict: 'id' }
    )
    .select('id, full_name, email, avatar_url, updated_at, created_at')
    .single();

  if (error) throw error;
  return data;
}
