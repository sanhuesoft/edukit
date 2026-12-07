import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  getCurrentSession,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from "@/lib/auth";
import { BASE_PATH, withBasePath } from "@/lib/basePath";
import {
  computeProfekitSessionSig,
  EDUKIT_SSO_BACKOFF_COOKIE,
  EDUKIT_SSO_BACKOFF_MAX_AGE,
  fetchProfekitSession,
  getProfekitSsoConfig,
  PROFEKIT_IMPERSONATION_COOKIE,
  PROFEKIT_SESSION_COOKIE,
  sanitizeNextPath,
} from "@/lib/profekitSso";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const checkOnly = requestUrl.searchParams.get("check") === "1";
  const expected = requestUrl.searchParams.get("expected")?.trim() || null;
  const { ssoBaseUrl, clientId, clientSecret, appOrigin } = getProfekitSsoConfig(request);

  const session = await getCurrentSession();
  const nextPath = sanitizeNextPath(
    requestUrl.searchParams.get("next"),
    session ? "/app" : "/login"
  );

  const redirectTo = (path: string) =>
    NextResponse.redirect(new URL(withBasePath(path), appOrigin));

  const clearAndRedirect = (path: string) => {
    const response = redirectTo(path);
    response.cookies.delete({ name: SESSION_COOKIE_NAME, path: BASE_PATH });
    response.cookies.delete({ name: EDUKIT_SSO_BACKOFF_COOKIE, path: BASE_PATH });
    return response;
  };

  const jsonStatus = (status: "ok" | "mismatch" | "logged_out" | "local" | "unauthenticated") =>
    NextResponse.json({ status }, { headers: { "Cache-Control": "no-store" } });

  if (!session) {
    return checkOnly ? jsonStatus("unauthenticated") : redirectTo("/login");
  }

  const { user, payload } = session;

  // Si llegó explícitamente desde ProfeKit con `sso_account` de otra cuenta,
  // cerrar la sesión actual y lanzar SSO aunque la sesión local fuera con correo/contraseña.
  if (expected && (!payload.pkId || expected !== payload.pkId)) {
    if (checkOnly) return jsonStatus("mismatch");
    return clearAndRedirect("/api/auth/profekit");
  }

  // Sesión local explícita: respetar intacta.
  if (payload.sso === false) {
    return checkOnly ? jsonStatus("local") : redirectTo(nextPath);
  }

  const cookieStore = await cookies();
  const profekitSessionToken = cookieStore.get(PROFEKIT_SESSION_COOKIE)?.value;
  const profekitImpersonationToken = cookieStore.get(PROFEKIT_IMPERSONATION_COOKIE)?.value;
  const currentSig = computeProfekitSessionSig(profekitSessionToken, profekitImpersonationToken);

  // Sesión previa al despliegue sin marca `sso` y sin cookie de ProfeKit: no expulsar posibles cuentas locales.
  if (payload.sso === undefined && (!profekitSessionToken || !currentSig)) {
    return checkOnly ? jsonStatus("local") : redirectTo(nextPath);
  }

  // Sesión SSO y sin cookie de ProfeKit → Single Logout.
  if (!profekitSessionToken || !currentSig) {
    if (checkOnly) return jsonStatus("logged_out");
    return clearAndRedirect("/login?error=profekit_logged_out");
  }

  // Huella idéntica → 0 llamadas HTTP a ProfeKit.
  if (payload.pkSig && currentSig === payload.pkSig) {
    return checkOnly ? jsonStatus("ok") : redirectTo(nextPath);
  }

  // Validar con ProfeKit quién está autenticado actualmente.
  const remote = await fetchProfekitSession(
    { ssoBaseUrl, clientId, clientSecret },
    profekitSessionToken,
    profekitImpersonationToken
  );

  if (!remote.ok) {
    if (checkOnly) return jsonStatus("ok");
    const response = redirectTo(nextPath);
    response.cookies.set(EDUKIT_SSO_BACKOFF_COOKIE, "1", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: BASE_PATH,
      maxAge: EDUKIT_SSO_BACKOFF_MAX_AGE,
    });
    return response;
  }

  if (!remote.authenticated) {
    if (payload.sso === undefined) {
      return checkOnly ? jsonStatus("local") : redirectTo(nextPath);
    }
    if (checkOnly) return jsonStatus("logged_out");
    return clearAndRedirect("/login?error=profekit_logged_out");
  }

  const sameAccount =
    (payload.pkId && remote.user.id === payload.pkId) ||
    remote.user.email === user.email.trim().toLowerCase();

  if (sameAccount) {
    const response = checkOnly ? jsonStatus("ok") : redirectTo(nextPath);
    response.cookies.set(
      SESSION_COOKIE_NAME,
      signSessionToken(user.id, undefined, {
        sso: true,
        pkId: remote.user.id,
        pkEmail: remote.user.email,
        pkSig: currentSig,
      }),
      {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: BASE_PATH,
        maxAge: 60 * 60 * 24 * 7,
      }
    );
    response.cookies.delete({ name: EDUKIT_SSO_BACKOFF_COOKIE, path: BASE_PATH });
    return response;
  }

  // Otra cuenta activa en ProfeKit → cerrar sesión local y redirigir al flujo SSO.
  if (checkOnly) return jsonStatus("mismatch");
  return clearAndRedirect("/api/auth/profekit");
}
