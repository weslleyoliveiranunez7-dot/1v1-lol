export type Servidor = { id: string; ciclo: number; sala: string | null; jogadores: number; max: number };

export function mostrarServidores(url: string, entrar: (s: Servidor, nome: string) => Promise<void>) {
  const painel = document.createElement('div');
  painel.style.cssText = 'position:fixed;inset:0;z-index:5;background:#123;color:#fff;overflow:auto;padding:24px;display:grid;gap:10px;align-content:start';
  const campo = document.createElement('input');
  campo.placeholder = 'Seu nome';
  campo.maxLength = 16;
  try { campo.value = localStorage.getItem('nome') ?? ''; } catch { /* sem armazenamento */ }
  const aviso = document.createElement('p');
  const lista = document.createElement('div');
  lista.style.cssText = 'display:grid;gap:8px';
  painel.append(campo, lista, aviso);
  document.body.append(painel);
  let ocupado = false;

  async function atualizar() {
    if (!painel.isConnected) return;
    try {
      const inicio = performance.now();
      const r = await fetch(`${url.replace(/\/$/, '')}/servidores`);
      if (!r.ok) throw new Error();
      const servidores: Servidor[] = await r.json();
      const ping = Math.round(performance.now() - inicio);
      lista.replaceChildren(...servidores.map(s => {
        const b = document.createElement('button');
        b.style.cssText = 'position:static;width:100%;height:auto;border-radius:8px;padding:16px;font-size:16px;background:#2a6;color:#fff';
        b.textContent = `${s.id} · ${s.jogadores}/${s.max} · ${ping} ms`;
        b.disabled = !s.sala || s.jogadores >= s.max;
        b.onclick = async () => {
          if (ocupado) return;
          ocupado = true;
          aviso.textContent = 'Entrando…';
          try { localStorage.setItem('nome', campo.value); } catch { /* sem armazenamento */ }
          try { await entrar(s, campo.value); painel.remove(); }
          catch { aviso.textContent = 'Não foi possível entrar.'; }
          ocupado = false;
        };
        return b;
      }));
    } catch {
      aviso.textContent = 'Servidor fora do ar ou porta privada.';
    }
    setTimeout(atualizar, 3000);
  }
  void atualizar();
}
