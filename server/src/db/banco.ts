export type Linha = { mundo: string; ciclo: number; conta: string; nome: string; x: number; y: number; z: number; vida?: number; fome?: number; sede?: number; inventario?: unknown; atualizado?: string };

// Sem as variáveis, o servidor roda sem salvar (testes)
export function criarBanco(url = process.env.SUPABASE_URL, chave = process.env.SUPABASE_SECRET_KEY) {
  if (!url || !chave) return null;
  const cabecalhos: Record<string, string> = { apikey: chave, 'content-type': 'application/json' };
  if (chave.startsWith('eyJ')) cabecalhos.authorization = `Bearer ${chave}`;

  async function pedir(caminho: string, opcoes: { method?: string; body?: string; prefer?: string } = {}) {
    const r = await fetch(`${url}/rest/v1/${caminho}`, {
      method: opcoes.method, body: opcoes.body,
      headers: opcoes.prefer ? { ...cabecalhos, prefer: opcoes.prefer } : cabecalhos,
    });
    if (!r.ok) throw new Error(`banco: ${r.status} ${await r.text()}`);
    return r;
  }
  return {
    // devolve o id da conta se o token for válido
    async conta(token: unknown): Promise<string | null> {
      if (typeof token !== 'string' || !token) return null;
      const r = await fetch(`${url}/auth/v1/user`, { headers: { apikey: chave, authorization: `Bearer ${token}` } });
      return r.ok ? ((await r.json()) as { id: string }).id : null;
    },
    async carregar(mundo: string, ciclo: number, conta: string): Promise<Linha | null> {
      const q = new URLSearchParams({ mundo: `eq.${mundo}`, ciclo: `eq.${ciclo}`, conta: `eq.${conta}` });
      const linhas = (await (await pedir(`progresso?${q}`)).json()) as Linha[];
      return linhas[0] ?? null;
    },
    async salvar(linhas: Linha[]) {
      if (!linhas.length) return;
      const agora = new Date().toISOString();
      await pedir('progresso?on_conflict=mundo,ciclo,conta', {
        method: 'POST', prefer: 'resolution=merge-duplicates',
        body: JSON.stringify(linhas.map(l => ({ ...l, atualizado: agora }))),
      });
    },
    async pagina(inicio: number): Promise<Linha[]> {
      return (await (await pedir(`progresso?order=mundo,ciclo,conta&limit=1000&offset=${inicio}`)).json()) as Linha[];
    },
  };
}
