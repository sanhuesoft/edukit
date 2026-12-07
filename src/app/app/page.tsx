import { redirect } from "next/navigation";
import { assertProfekitSessionSynced, getCurrentSession } from "@/lib/auth";
import { HorariosWorkspace } from "@/components/horarios/HorariosWorkspace";
import { ProfekitSessionGuard } from "@/components/auth/ProfekitSessionGuard";

export const dynamic = "force-dynamic";

export default async function HorariosPage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/login");
  }
  await assertProfekitSessionSynced(session, "/app");

  return (
    <div className="h-screen w-screen overflow-hidden bg-background">
      <ProfekitSessionGuard />
      <HorariosWorkspace user={session.user} />
    </div>
  );
}
