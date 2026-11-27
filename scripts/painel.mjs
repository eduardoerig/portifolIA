// `npm run painel`: abre o site com o painel em http://localhost:3000/admin.
// Só aqui o painel existe (PAINEL=1); o build público não leva nada dele.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";

const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
// Só 127.0.0.1: o painel não tem senha, então outros aparelhos da rede não podem alcançá-lo.
const child = spawn(process.execPath, [next, "dev", "-H", "127.0.0.1", ...process.argv.slice(2)], {
  stdio: "inherit",
  env: { ...process.env, PAINEL: "1" },
});
child.on("exit", (code) => process.exit(code ?? 0));
