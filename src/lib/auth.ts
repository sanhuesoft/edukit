import crypto from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import type { UserRole } from "@prisma/client";
import {
  computeProfekitSessionSig,
  EDUKIT_SSO_BACKOFF_COOKIE,
  PROFEKIT_IMPERSONATION_COOKIE,
  PROFEKIT_SESSION_COOKIE,
} from "@/lib/profekitSso";

export const SESSION_COOKIE_NAME = "edukit_session";
export const ACTIVE_SCHOOL_COOKIE_NAME = "edukit_active_school";

export interface SessionUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  schoolId: string | null;
  schoolName: string | null;
}

function getSecret(): string {
  return (
    process.env.SESSION_SECRET ||
    "edukit-local-dev-secret-change-in-production-32chars"
  );
}

export interface SessionSsoMeta {
  sso: boolean;
  pkId?: string | null;
  pkEmail?: string | null;
  pkSig?: string | null;
}

export interface TokenPayload {
  uid: string;
  exp: number;
  sso?: boolean;
  pkId?: string | null;
  pkEmail?: string | null;
  pkSig?: string | null;
}

export function signSessionToken(
  userId: string,
  ttlSeconds = 60 * 60 * 24 * 7,
  ssoMeta?: SessionSsoMeta
): string {
  const payload: TokenPayload = {
    uid: userId,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
    ...(ssoMeta
      ? {
          sso: ssoMeta.sso,
          ...(ssoMeta.pkId ? { pkId: ssoMeta.pkId } : {}),
          ...(ssoMeta.pkEmail ? { pkEmail: ssoMeta.pkEmail.toLowerCase() } : {}),
          ...(ssoMeta.pkSig ? { pkSig: ssoMeta.pkSig } : {}),
        }
      : {}),
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string): TokenPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", getSecret())
    .update(encoded)
    .digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as TokenPayload;
    if (!payload.uid || payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export interface CurrentSession {
  user: SessionUser;
  payload: TokenPayload;
}

export async function getCurrentSession(): Promise<CurrentSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  const payload = verifySessionToken(token);
  if (!payload) return null;

  const user = await prisma.user.findUnique({
    where: { id: payload.uid },
    include: { school: { select: { id: true, name: true, isActive: true } } },
  });

  if (!user || !user.isActive) return null;
  if (user.role === "SCHOOL_ADMIN" && (!user.schoolId || !user.school?.isActive)) {
    return null;
  }

  return {
    payload,
    user: {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      schoolId: user.schoolId,
      schoolName: user.school?.name ?? null,
    },
  };
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const session = await getCurrentSession();
  return session?.user ?? null;
}

/**
 * Comprueba en SSR si la sesión SSO de Horarios coincide con las cookies activas de ProfeKit.
 * Cuando `pkSig` coincide no realiza llamadas HTTP. Si detecta cambio de cookie, ausencia de
 * `profekit_session` o un parámetro `sso_account` distinto, delega al Route Handler `/api/auth/profekit/sync`.
 */
export async function assertProfekitSessionSynced(
  session: CurrentSession,
  nextPath: string,
  expectedAccountId?: string | null
) {
  const cookieStore = await cookies();
  if (cookieStore.get(EDUKIT_SSO_BACKOFF_COOKIE)?.value) return;

  const expected = expectedAccountId?.trim() || null;
  if (expected && (!session.payload.pkId || expected !== session.payload.pkId)) {
    redirect(
      `/api/auth/profekit/sync?next=${encodeURIComponent(nextPath)}&expected=${encodeURIComponent(expected)}`
    );
  }

  // Sesión explícitamente local (creada con correo y contraseña): respetar intacta.
  if (session.payload.sso === false) return;

  const currentSig = computeProfekitSessionSig(
    cookieStore.get(PROFEKIT_SESSION_COOKIE)?.value,
    cookieStore.get(PROFEKIT_IMPERSONATION_COOKIE)?.value
  );

  // Sesión previa al despliegue (`sso === undefined`): solo verificar si existe cookie de ProfeKit.
  if (session.payload.sso === undefined) {
    if (!currentSig) return;
    redirect(`/api/auth/profekit/sync?next=${encodeURIComponent(nextPath)}`);
  }

  // Sesión SSO: si `pkSig` coincide, todo está sincronizado (0 llamadas de red).
  if (currentSig && session.payload.pkSig && currentSig === session.payload.pkSig) {
    return;
  }

  redirect(`/api/auth/profekit/sync?next=${encodeURIComponent(nextPath)}`);
}

export async function resolveActiveSchoolId(
  user: SessionUser,
  requestedSchoolId?: string | null
): Promise<string | null> {
  if (user.role === "SCHOOL_ADMIN") {
    return user.schoolId;
  }
  if (requestedSchoolId) {
    return requestedSchoolId;
  }
  const cookieStore = await cookies();
  const cookieSchoolId = cookieStore.get(ACTIVE_SCHOOL_COOKIE_NAME)?.value;
  if (cookieSchoolId) {
    const exists = await prisma.school.findUnique({
      where: { id: cookieSchoolId },
      select: { id: true },
    });
    if (exists) return exists.id;
  }
  const firstSchool = await prisma.school.findFirst({
    where: { isActive: true },
    orderBy: { createdAt: "asc" },
    select: { id: true },
  });
  return firstSchool?.id ?? null;
}
