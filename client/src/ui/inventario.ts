import { BARRA, ITENS, type Slot } from '@bg/shared';

type Acao = 'mover' | 'usar' | 'descartar';

// Só mostra o inventário que o servidor manda e pede ações. Escondido sem servidor.
export function criarInventario(agir: (tipo: Acao, dado: object) => void) {
  let inv: Slot[] = [], sel = -1, dividir = false, confirmar = false, aberto = false;
  const criar = <K extends keyof HTMLElementTagNameMap>(tag: K, css: string, pai: HTMLElement) => {
    const e = document.createElement(tag);
    e.style.cssText = css;
    pai.append(e);
    return e;
  };
  const estiloBotao = 'position:static;width:auto;height:auto;border-radius:6px;padding:8px 12px;background:#000a;color:#fff';
  const base = criar('div', 'position:fixed;left:50%;transform:translateX(-50%);bottom:82px;display:none;z-index:3;justify-items:center;gap:6px;color:#fff', document.body);
  const grade = criar('div', 'display:none;grid-template-columns:repeat(6,44px);gap:4px;padding:8px;background:#000c;border-radius:8px', base);
  const acoes = criar('div', 'display:flex;gap:6px', base);
  const barra = criar('div', 'display:grid;grid-template-columns:repeat(6,44px);gap:4px', base);

  const botao = (texto: string, acao: () => void) => {
    const b = criar('button', estiloBotao, acoes);
    b.textContent = texto;
    b.onclick = acao;
    return b;
  };
  const usar = botao('Comer', () => agir('usar', { slot: sel }));
  const metade = botao('Dividir', () => { dividir = !dividir; desenhar(); });
  const fora = botao('Descartar', () => {
    if (!confirmar) { confirmar = true; desenhar(); return; }
    agir('descartar', { slot: sel });
    sel = -1;
    confirmar = false;
  });
  const abrir = botao('Mochila', () => alternar());

  function tocar(i: number) {
    confirmar = false;
    // com a mochila aberta, o segundo toque move; fechada, só seleciona
    if (aberto && sel >= 0 && sel !== i && inv[sel]) {
      agir('mover', { de: sel, para: i, metade: dividir });
      sel = -1;
      dividir = false;
    } else sel = sel === i ? -1 : i;
    desenhar();
  }
  const espacos: HTMLButtonElement[] = [];
  for (let i = 0; i < 24; i++) {
    const b = criar('button', 'position:static;width:44px;height:44px;padding:0;border-radius:6px;background:#0008;color:#fff;font-size:18px', i < BARRA ? barra : grade);
    b.onclick = () => tocar(i);
    espacos.push(b);
  }
  function desenhar() {
    espacos.forEach((b, i) => {
      const s = inv[i];
      b.textContent = s ? `${ITENS[s.item].icone}${s.qtd > 1 ? s.qtd : ''}` : '';
      b.title = s ? ITENS[s.item].nome : '';
      b.style.border = i === sel ? '2px solid #ffd21c' : '2px solid #fff3';
    });
    const s = inv[sel];
    usar.style.display = s && ITENS[s.item].comestivel ? '' : 'none';
    metade.style.display = aberto && s && s.qtd > 1 ? '' : 'none';
    metade.style.background = dividir ? '#b8860b' : '#000a';
    fora.style.display = aberto && s && s.item !== 'pedra_mao' ? '' : 'none';
    fora.textContent = confirmar ? 'Toque de novo para descartar' : 'Descartar';
    abrir.textContent = aberto ? 'Fechar' : 'Mochila';
    grade.style.display = aberto ? 'grid' : 'none';
  }
  function alternar(estado = !aberto) {
    aberto = estado;
    sel = -1;
    dividir = confirmar = false;
    if (aberto) document.exitPointerLock();
    desenhar();
  }
  addEventListener('keydown', e => {
    if (e.repeat || base.style.display === 'none' || e.target instanceof HTMLInputElement) return;
    if (e.code === 'KeyI' || e.code === 'Tab') { e.preventDefault(); alternar(); return; }
    const n = Number(e.code.replace('Digit', '')) - 1;
    if (e.code.startsWith('Digit') && n >= 0 && n < BARRA) { sel = n; confirmar = false; desenhar(); }
    const s = inv[sel];
    if (e.code === 'KeyF' && s && ITENS[s.item].comestivel) agir('usar', { slot: sel });
  });

  return {
    mostrar(novo: Slot[]) {
      inv = novo;
      base.style.display = 'grid';
      confirmar = false;
      desenhar();
    },
    fechar() { if (aberto) alternar(false); },
  };
}
