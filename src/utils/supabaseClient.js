// Carregamento seguro: usa variáveis globais definidas em index.html via window.__SUPABASE__
// Assim, chaves não ficam hardcoded no bundle e podem ser injetadas pelo deploy.

let client = null;

export function getSupabase() {
  if (client) return client;
  const cfg = window.__SUPABASE__ || {};
  const { createClient } = window.supabase || {};
  if (!createClient || !cfg.url || !cfg.anonKey) {
    return null;
  }
  client = createClient(cfg.url, cfg.anonKey, {
    auth: { persistSession: true },
    global: { headers: {} }
  });
  return client;
}





