import ContentTools from "@/components/admin/ContentTools";
import ProfileEditor from "@/components/admin/ProfileEditor";
import ProgressCard from "@/components/admin/ProgressCard";
import StorageCleanup from "@/components/admin/StorageCleanup";
import { db } from "@/lib/db";
import { progressSteps } from "./actions";

export default async function ProfilePage() {
  // Sem consultar o GitHub aqui, para a tela abrir na hora: a lista completa chega logo depois, do navegador.
  const [profile, steps] = await Promise.all([db.profile.findUniqueOrThrow({ where: { id: 1 } }), progressSteps(false)]);
  return (
    <>
      <ProgressCard initial={steps} />
      <h1 id="perfil" className="scroll-mt-4 text-xl font-semibold">Perfil</h1>
      <ProfileEditor row={profile} />
      <ContentTools />
      <StorageCleanup />
    </>
  );
}
