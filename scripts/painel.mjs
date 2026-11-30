// `npm run painel`: abre o site com o painel em http://localhost:3000/admin.
// Só aqui o painel existe (PAINEL=1); o build público não leva nada dele.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";

const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
const args = process.argv.slice(2);
// Turbopack: o painel abre as telas bem mais rápido que o compilador padrão do modo de desenvolvimento.
// Só 127.0.0.1: o painel não tem senha, então outros aparelhos da rede não podem alcançá-lo.
const child = spawn(process.execPath, [next, "dev", "--turbopack", "-H", "127.0.0.1", ...args], {
  stdio: "inherit",
  env: { ...process.env, PAINEL: "1" },
});
child.on("exit", (code) => process.exit(code ?? 0));

// No modo de desenvolvimento cada tela é compilada na primeira visita (segundos, e mais num Codespace).
// Visitamos uma de cada tipo em segundo plano assim que o servidor responde, para a primeira abertura já
// encontrar tudo pronto. São só leituras: nada é gravado.
const flag = args.findIndex((a) => a === "-p" || a === "--port");
const port = (flag >= 0 && args[flag + 1]) || process.env.PORT || "3000";
const ROUTES = ["/", "/admin/", "/admin/projetos/", "/admin/aparencia/", "/admin/importar/"];
async function warm() {
  for (let i = 0; i < 120; i++) {
    try {
      await fetch(`http://127.0.0.1:${port}${ROUTES[0]}`);
      break;
    } catch {
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  // same-origin: sem isso o "/" redireciona para o painel (next.config.ts) e o site nunca seria aquecido.
  const headers = { "sec-fetch-site": "same-origin" };
  await fetch(`http://127.0.0.1:${port}/`, { headers }).catch(() => undefined);
  for (const route of ROUTES.slice(1)) await fetch(`http://127.0.0.1:${port}${route}`, { headers }).catch(() => undefined);
}

// Aviso bem visível no terminal: onde abrir o painel e que esta janela precisa ficar aberta.
function readyBox(env = process.env, p = port) {
  const cs = env.CODESPACE_NAME && env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN;
  const url = cs ? `https://${env.CODESPACE_NAME}-${p}.${env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN}/admin` : `http://localhost:${p}/admin`;
  const lines = [
    "✔ Painel pronto. Abra:",
    url,
    cs ? "(se a aba não abriu: aba PORTAS, aqui embaixo → endereço da porta " + p + ")" : "",
    "Deixe este terminal aberto: é ele que mantém o painel ligado.",
    "Se fechar, abra um terminal e digite: npm run painel",
  ].filter(Boolean);
  const w = Math.max(...lines.map((l) => l.length));
  const bar = "─".repeat(w + 2);
  return ["", `┌${bar}┐`, ...lines.map((l) => `│ ${l.padEnd(w)} │`), `└${bar}┘`, ""].join("\n");
}

void warm().then(() => console.log(readyBox()));
