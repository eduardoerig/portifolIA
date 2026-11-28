import { Fraunces, Geist, Geist_Mono, IBM_Plex_Sans, Source_Sans_3, Space_Grotesk, Unbounded } from "next/font/google";
import { getTheme } from "@/lib/db";
import { THEME_SCRIPT } from "@/lib/theme";
import { themeCss } from "@/lib/themes";
import "./globals.css";

// Partes comuns aos layouts raiz, (pt)/layout.tsx, (en)/layout.tsx e o do painel.
// São layouts raiz separados porque cada idioma precisa do seu próprio <html lang>.

// Fontes dos três pares de Aparência (lib/themes). Só o par padrão é pré-carregado; as outras (preload: false)
// o navegador só baixa se o tema escolhido usar.
const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const unbounded = Unbounded({ variable: "--font-unbounded", subsets: ["latin"], weight: ["600", "700"] });
const sourceSans = Source_Sans_3({ variable: "--font-source-sans", subsets: ["latin"], preload: false });
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], preload: false });
const plex = IBM_Plex_Sans({ variable: "--font-plex", subsets: ["latin"], weight: ["400", "500", "600", "700"], preload: false });
const spaceGrotesk = Space_Grotesk({ variable: "--font-space-grotesk", subsets: ["latin"], preload: false });

const fontVars = [geistSans, geistMono, unbounded, sourceSans, fraunces, plex, spaceGrotesk].map((f) => f.variable).join(" ");

export default async function RootShell({ lang, children }: { lang: string; children: React.ReactNode }) {
  // Cor e fontes escolhidas no painel (Aparência), lidas do conteudo.json.
  const theme = await getTheme();
  return (
    // suppressHydrationWarning: o THEME_SCRIPT muda data-theme antes do React carregar.
    // As variáveis das fontes ficam no <html> porque o @theme as usa a partir do :root.
    <html lang={lang} suppressHydrationWarning className={fontVars}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        {/* Só valores da lista fixa de lib/themes: nada digitado chega aqui. */}
        <style dangerouslySetInnerHTML={{ __html: themeCss(theme) }} />
      </head>
      <body className="antialiased">{children}</body>
    </html>
  );
}
