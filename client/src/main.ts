import { MAX_JOGADORES, SERVIDORES } from '@bg/shared';

document.querySelector('#app')!.textContent =
  `Cliente novo em construção: ${SERVIDORES.length} servidores, ${MAX_JOGADORES} jogadores cada.`;
