import type { NextConfig } from "next";

// Dois modos:
// - `npm run painel` (PAINEL=1): servidor local com o painel em /admin (arquivos *.painel.tsx).
// - `npm run build`: site estático em out/, sem nada do painel, pronto para o GitHub Pages.
export function nextConfigFor(env: Record<string, string | undefined>): NextConfig {
  const painel = env.PAINEL === "1";
  // No Codespaces o painel abre por <codespace>-<porta>.app.github.dev: as ações do painel precisam aceitar esse endereço.
  const codespace = env.CODESPACE_NAME && env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN;
  const forwarded = codespace ? [`${env.CODESPACE_NAME}-${env.PORT || 3000}.${env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN}`] : null;
  return {
    ...(painel && forwarded ? { experimental: { serverActions: { allowedOrigins: forwarded } } } : {}),
    ...(painel ? {} : { output: "export" as const }),
    pageExtensions: painel ? ["painel.tsx", "painel.ts", "tsx", "ts"] : ["tsx", "ts"],
    // Subcaminho do site (ex.: /portifolIA), definido pelo workflow de publicação.
    basePath: env.NEXT_PUBLIC_BASE_PATH || undefined,
    // /en/index.html em vez de en.html: o GitHub Pages confunde en.html com a pasta en/ (currículo, cartão).
    trailingSlash: true,
    // Site estático: sem servidor para redimensionar. O painel já reduz as fotos grandes antes de enviar.
    images: { unoptimized: true },
    // O gerador de PDF fica fora do bundle e é lido do node_modules.
    serverExternalPackages: ["@react-pdf/renderer"],
  };
}

export default nextConfigFor(process.env);
