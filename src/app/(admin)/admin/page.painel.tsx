import ContentTools from "@/components/admin/ContentTools";
import ProfileEditor from "@/components/admin/ProfileEditor";
import ProgressCard from "@/components/admin/ProgressCard";
import StorageCleanup from "@/components/admin/StorageCleanup";
import { db } from "@/lib/db";
import { currentProgress } from "@/lib/progressState";

export default async function ProfilePage() {
  // Sem consultar o GitHub aqui, para a tela abrir na hora: a lista completa chega logo depois, do navegador.
  const [profile, steps] = await Promise.all([db.profile.findUniqueOrThrow({ where: { id: 1 } }), currentProgress(false)]);
  return (
    <>
      <ProgressCard initial={steps} />
      <h1 id="perfil" className="scroll-mt-4 text-xl font-semibold">Perfil</h1>
      <p className="max-w-prose text-sm text-[var(--muted)]">
        Quem você é, em poucas linhas: aparece no topo do site e do currículo em PDF. Os campos com * são obrigatórios; os outros
        ajudam quem recruta a entender o que você procura e como falar com você. Tudo salva sozinho.
      </p>
      <ProfileEditor row={profile} />
      <ContentTools />
      <StorageCleanup />
    </>
  );
}
