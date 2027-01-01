// node server/scripts/backup.ts            -> cria backups/progresso-DATA.json
// node server/scripts/backup.ts ARQUIVO    -> restaura o arquivo
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { criarBanco, type Linha } from '../src/db/banco.ts';

const banco = criarBanco();
if (!banco) throw new Error('Faltam SUPABASE_URL e SUPABASE_SECRET_KEY');
const arquivo = process.argv[2];
if (arquivo) {
  const linhas = JSON.parse(readFileSync(arquivo, 'utf8')) as Linha[];
  await banco.salvar(linhas);
  console.log(`${linhas.length} registros restaurados`);
} else {
  const tudo: Linha[] = [];
  for (let parte: Linha[] = []; (parte = await banco.pagina(tudo.length)).length;) tudo.push(...parte);
  mkdirSync('backups', { recursive: true });
  const nome = `backups/progresso-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
  writeFileSync(nome, JSON.stringify(tudo));
  console.log(`${tudo.length} registros em ${nome}`);
}
