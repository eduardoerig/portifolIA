import { mkdir, writeFile } from "node:fs/promises";
import { isStoredKey, validateUpload } from "@/lib/uploads";
import { headObject, pathOf, uploadsDir } from "@/lib/storage";
import { isAllowedRequest } from "@/lib/painel";

// Recebe o arquivo do painel e grava em public/uploads. Confere de novo tudo o que o navegador diz:
// formato da chave, tipo x extensão e tamanho real do que chegou.
export async function PUT(req: Request, { params }: { params: Promise<{ key: string }> }) {
  if (!isAllowedRequest(req.headers.get("host"), req.headers.get("sec-fetch-site"))) return Response.json({ error: "Painel só abre no próprio computador" }, { status: 403 });
  const { key } = await params;
  if (!isStoredKey(key)) return Response.json({ error: "Arquivo inválido" }, { status: 400 });
  const type = req.headers.get("content-type") ?? "";
  const kind = key.endsWith(".pdf") ? "pdf" : "image";
  const body = new Uint8Array(await req.arrayBuffer());
  const check = validateUpload({ type, size: body.byteLength, name: key }, kind);
  if (!check.ok) return Response.json({ error: check.error }, { status: 400 });
  if (await headObject(key)) return Response.json({ error: "Arquivo já existe" }, { status: 409 });
  await mkdir(uploadsDir(), { recursive: true });
  await writeFile(pathOf(key), body, { flag: "wx" });
  return Response.json({ ok: true });
}
