// O painel não tem login: só existe quando alguém roda `npm run painel`, e só atende pedidos feitos no próprio
// computador. A checagem do Host barra outros aparelhos da rede e páginas que apontam um domínio para
// 127.0.0.1 (DNS rebinding): nos dois casos o Host não é localhost.
// No Codespaces, o navegador chega pelo endereço encaminhado do próprio codespace (porta privada: só o dono abre).
const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function codespaceHost(): RegExp | null {
  const { CODESPACE_NAME: name, GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN: domain } = process.env;
  return name && domain ? new RegExp(`^${escape(name)}-\\d+\\.${escape(domain)}$`) : null;
}

export const isLocalHost = (host: string | null | undefined) =>
  !!host && (LOCAL.test(host) || !!codespaceHost()?.test(host));

export async function requirePainel(): Promise<void> {
  if (process.env.PAINEL !== "1") throw new Error("Painel desligado");
  let host: string | null;
  try {
    host = (await (await import("next/headers")).headers()).get("host");
  } catch {
    return; // fora de um pedido (testes, scripts): não há Host para conferir
  }
  if (!isLocalHost(host)) throw new Error("Painel só abre no próprio computador");
}
