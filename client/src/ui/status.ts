import type { Jogadores } from '@bg/shared';

// Só mostra o que o servidor manda. Fica escondido quando se joga sem servidor.
export function criarStatus(colher: () => void, renascer: () => void) {
  const criar = <K extends keyof HTMLElementTagNameMap>(tag: K, css: string, pai: HTMLElement = document.body) => {
    const e = document.createElement(tag);
    e.style.cssText = css;
    pai.append(e);
    return e;
  };
  const painel = criar('div', 'position:fixed;left:50%;transform:translateX(-50%);bottom:12px;width:200px;display:none;gap:4px;pointer-events:none;color:#fff;font-size:12px');
  const barra = (icone: string, cor: string) => {
    const fundo = criar('div', 'position:relative;height:18px;background:#0008;border-radius:4px;overflow:hidden', painel);
    const cheio = criar('div', `height:100%;background:${cor}`, fundo);
    const texto = criar('span', 'position:absolute;left:6px;top:2px;text-shadow:0 1px 2px #000', fundo);
    return (n: number) => { cheio.style.width = `${n}%`; texto.textContent = `${icone} ${Math.ceil(n)}`; };
  };
  const vida = barra('❤', '#c0392b'), fome = barra('🍖', '#c7772e'), sede = barra('💧', '#2e86c7');
  const aviso = criar('div', 'position:fixed;top:25%;left:0;right:0;text-align:center;color:#fff;text-shadow:0 1px 3px #000;pointer-events:none');

  const botao = criar('button', 'bottom:180px;display:none');
  botao.textContent = 'Colher';
  botao.onpointerdown = e => { e.preventDefault(); colher(); };
  addEventListener('keydown', e => { if (e.code === 'KeyE' && !e.repeat && botao.style.display !== 'none') colher(); });

  const fim = criar('div', 'position:fixed;inset:0;z-index:4;display:none;place-content:center;justify-items:center;gap:16px;background:#400b;color:#fff;font-size:28px');
  criar('div', '', fim).textContent = 'Você morreu';
  const voltar = criar('button', 'position:static;width:auto;height:auto;border-radius:8px;padding:14px 28px;font-size:18px;background:#2a6', fim);
  voltar.textContent = 'Renascer';
  voltar.onclick = renascer;

  let relogio = 0;
  return {
    mostrar(eu: Jogadores[string]) {
      if (!eu.s) return;
      painel.style.display = 'grid';
      vida(eu.s.vida);
      fome(eu.s.fome);
      sede(eu.s.sede);
      if (eu.morto && fim.style.display === 'none') document.exitPointerLock();
      fim.style.display = eu.morto ? 'grid' : 'none';
      if (eu.bebendo && eu.s.sede < 100) this.avisar('Bebendo água');
    },
    podeColher(sim: boolean) { botao.style.display = sim ? 'block' : 'none'; },
    avisar(texto: string) {
      aviso.textContent = texto;
      clearTimeout(relogio);
      relogio = window.setTimeout(() => { aviso.textContent = ''; }, 2000);
    },
  };
}
