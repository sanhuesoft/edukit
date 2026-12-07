import { redirect } from "next/navigation";
import { assertProfekitSessionSynced, getCurrentSession } from "@/lib/auth";
import { HorariosLanding } from "@/components/landing/HorariosLanding";

export const dynamic = "force-dynamic";

type HomePageProps = {
  searchParams: Promise<{ sso_account?: string | string[] }>;
};

export default async function HomePage({ searchParams }: HomePageProps) {
  const session = await getCurrentSession();
  if (session) {
    const params = await searchParams;
    const expectedAccount = Array.isArray(params.sso_account)
      ? params.sso_account[0]
      : params.sso_account;
    await assertProfekitSessionSynced(session, "/app", expectedAccount);
    redirect("/app");
  }

  return <HorariosLanding />;
}
