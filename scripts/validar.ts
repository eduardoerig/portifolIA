// `npm run validar`: confere o conteudo/conteudo.json com as mesmas regras do painel.
// Útil para quem edita o arquivo à mão ou com uma IA (ver AGENTS.md). Sai com erro se algo precisa de ajuste.
import { readContent } from "../src/lib/db";
import { importWarnings } from "../src/lib/importers/warnings";
import type { ImportResult } from "../src/lib/importers/types";

async function main() {
  let content;
  try {
    content = await readContent();
  } catch (e) {
    console.error(`✗ ${(e as Error).message}`);
    process.exit(1);
  }
  // As seções do conteúdo têm os mesmos campos que a importação confere (o resto é ignorado).
  const problems = importWarnings(content as unknown as ImportResult);
  if (problems.length) {
    console.error("✗ Ajuste antes de publicar:");
    for (const p of problems) console.error(`  - ${p}`);
    process.exit(1);
  }
  console.log("✓ conteudo.json: tudo certo.");
}

void main();
