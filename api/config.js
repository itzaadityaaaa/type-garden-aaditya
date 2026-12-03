export default function handler(req, res) {
  const url = process.env.SUPABASE_URL || '';
  const publishableKey =
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    '';

  res.setHeader('Cache-Control', 'no-store');
  if (!url || !publishableKey) {
    return res.status(500).json({
      error: 'Missing SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY environment variables.'
    });
  }

  return res.status(200).json({ url, publishableKey });
}
