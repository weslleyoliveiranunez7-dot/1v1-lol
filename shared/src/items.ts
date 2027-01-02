// Catálogo de itens. Cliente usa para mostrar; só o servidor altera inventários.
export const ITENS = {
  pedra_mao: { nome: 'Pedra de mão', icone: '🪨', pilha: 1, comestivel: false },
  frutas: { nome: 'Frutas', icone: '🍒', pilha: 20, comestivel: true },
  madeira: { nome: 'Madeira', icone: '🪵', pilha: 200, comestivel: false },
  pedra: { nome: 'Pedra', icone: '🧱', pilha: 200, comestivel: false },
  minerio_metal: { nome: 'Minério de metal', icone: '🔩', pilha: 100, comestivel: false },
} as const;
export type ItemId = keyof typeof ITENS;
export type Slot = { item: ItemId; qtd: number } | null;
export const TAMANHO = 24;
export const BARRA = 6; // os primeiros espaços são a barra rápida
