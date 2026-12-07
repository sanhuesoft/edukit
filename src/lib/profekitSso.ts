import { createHash } from "node:crypto";
import { BASE_PATH } from "@/lib/basePath";

export const PROFEKIT_SSO_STATE_COOKIE = "profekit_sso_state";
export const PROFEKIT_SSO_STATE_MAX_AGE = 60 * 10; // 10 minutos
export const PROFEKIT_SESSION_COOKIE = "profekit_session";
export const PROFEKIT_IMPERSONATION_COOKIE = "profekit_impersonation";
export const EDUKIT_SSO_BACKOFF_COOKIE = "edukit_sso_sync_backoff";
export const EDUKIT_SSO_BACKOFF_MAX_AGE = 30; // 30 s tras error transitorio de red

export type ProfekitSessionCheckResult =
  | { ok: true; authenticated: false }
  | {
      ok: true;
      authenticated: true;
      user: {
        id: string;
        email: string;
        name: string;
        role: string;
        impersonating: boolean;
      };
    }
  | { ok: false };

/**
 * Calcula una huella SHA-256 de las cookies de sesión de ProfeKit.
 * Devuelve `null` cuando no hay cookie `profekit_session`.
 */
export function computeProfekitSessionSig(
  sessionToken?: string | null,
  impersonationToken?: string | null
): string | null {
  const token = sessionToken?.trim();
  if (!token) return null;
  const imp = impersonationToken?.trim() ?? "";
  return createHash("sha256").update(`${token}:${imp}`).digest("base64url");
}

/** Valida que `next` sea una ruta interna relativa segura (sin abrir redirects externos ni bucles). */
export function sanitizeNextPath(raw?: string | null, fallback = "/app"): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return fallback;
  if (trimmed.startsWith("/api/auth/profekit/sync")) return fallback;
  return trimmed;
}

export async function fetchProfekitSession(
  config: { ssoBaseUrl: string; clientId: string; clientSecret: string },
  sessionToken: string,
  impersonationToken?: string | null
): Promise<ProfekitSessionCheckResult> {
  if (!config.clientSecret) return { ok: false };
  try {
    const response = await fetch(`${config.ssoBaseUrl}/api/sso/session`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: config.clientId,
        client_secret: config.clientSecret,
        session_token: sessionToken,
        impersonation_token: impersonationToken || null,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
    if (!response.ok) return { ok: false };
    const data = (await response.json()) as {
      authenticated?: boolean;
      user?: { id?: string; email?: string; name?: string; role?: string; impersonating?: boolean };
    };
    if (!data.authenticated || !data.user?.id || !data.user?.email) {
      return { ok: true, authenticated: false };
    }
    return {
      ok: true,
      authenticated: true,
      user: {
        id: data.user.id,
        email: data.user.email.trim().toLowerCase(),
        name: data.user.name?.trim() || "",
        role: data.user.role || "TEACHER",
        impersonating: Boolean(data.user.impersonating),
      },
    };
  } catch {
    return { ok: false };
  }
}

function normalizeBaseUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim().replace(/\/$/, "");
  return trimmed.startsWith("http://") || trimmed.startsWith("https://")
    ? trimmed
    : `https://${trimmed}`;
}

function resolveRequestOrigin(request: Request): string {
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host = forwardedHost || request.headers.get("host")?.trim();

  if (host) {
    const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
    const isLocal = host.startsWith("localhost") || host.startsWith("127.0.0.1");
    const proto = forwardedProto || (isLocal ? "http" : "https");
    return `${proto}://${host}`;
  }

  return new URL(request.url).origin;
}

export function getProfekitBaseUrl(): string {
  return normalizeBaseUrl(process.env.PROFEKIT_SSO_URL || "https://www.profekit.cl");
}

export function getProfekitSsoConfig(request: Request) {
  const ssoBaseUrl = getProfekitBaseUrl();
  const clientId = process.env.PROFEKIT_CLIENT_ID?.trim() || "horarios_app";
  const clientSecret = process.env.PROFEKIT_CLIENT_SECRET?.trim() || "";

  const rawAppUrl = process.env.NEXT_PUBLIC_APP_URL?.trim()
    ? normalizeBaseUrl(process.env.NEXT_PUBLIC_APP_URL)
    : resolveRequestOrigin(request);
  const appOrigin = new URL(rawAppUrl).origin;

  const redirectUri =
    process.env.PROFEKIT_REDIRECT_URI?.trim() ||
    `${appOrigin}${BASE_PATH}/api/auth/callback/profekit`;

  return { ssoBaseUrl, clientId, clientSecret, appOrigin, redirectUri };
}

export function getProfekitSsoErrorMessage(errorCode: string | null | undefined): string | null {
  if (!errorCode) return null;

  switch (errorCode) {
    case "token_exchange_failed":
      return "No fue posible verificar tus credenciales con ProfeKit. Por favor intenta nuevamente.";
    case "invalid_state":
      return "La sesión de autorización caducó o no es válida. Por favor vuelve a intentarlo.";
    case "missing_code":
      return "La respuesta de autenticación de ProfeKit fue incompleta.";
    case "invalid_user_data":
      return "No pudimos obtener los datos de tu cuenta de ProfeKit. Intenta nuevamente.";
    case "sso_not_configured":
      return "El acceso con cuenta ProfeKit aún no está configurado en este entorno.";
    case "access_denied":
      return "Se canceló la autorización con ProfeKit.";
    case "no_account":
      return "Tu cuenta ProfeKit no está asociada a ninguna cuenta de ProfeKit Horarios. Pide acceso a tu establecimiento o escríbenos a contacto@profekit.cl.";
    case "addon_required":
      return "Tu cuenta ProfeKit no tiene acceso a ProfeKit Horarios. Pide acceso a tu establecimiento o escríbenos a contacto@profekit.cl.";
    case "onboarding_expired":
      return "El registro con tu cuenta ProfeKit caducó. Vuelve a ingresar con ProfeKit para continuar.";
    case "account_inactive":
      return "Tu cuenta de ProfeKit Horarios está inactiva.";
    case "school_inactive":
      return "El establecimiento asociado a tu cuenta no está activo.";
    case "profekit_logged_out":
      return "Tu sesión en ProfeKit se cerró. Vuelve a iniciar sesión para continuar.";
    default:
      return "Ocurrió un inconveniente durante el inicio de sesión con ProfeKit. Por favor reintenta.";
  }
}
