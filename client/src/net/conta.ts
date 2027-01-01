// Conta anônima do Supabase, guardada neste navegador. Usa só a chave pública.
export async function obterToken(): Promise<string> {
  const cfg = (window as unknown as { SUPABASE?: { url: string; chave: string } }).SUPABASE;
  if (!cfg) return '';
  const pedir = (caminho: string, corpo: object) => fetch(`${cfg.url}/auth/v1/${caminho}`, {
    method: 'POST', headers: { apikey: cfg.chave, 'content-type': 'application/json' }, body: JSON.stringify(corpo),
  });
  const salvo = localStorage.getItem('conta-refresh');
  let r = salvo ? await pedir('token?grant_type=refresh_token', { refresh_token: salvo }) : await pedir('signup', { data: {} });
  // token salvo inválido: só então cria conta nova (erro temporário não apaga a conta)
  if (salvo && (r.status === 400 || r.status === 401)) r = await pedir('signup', { data: {} });
  if (!r.ok) throw new Error('conta');
  const s = (await r.json()) as { access_token: string; refresh_token: string };
  localStorage.setItem('conta-refresh', s.refresh_token);
  return s.access_token;
}
