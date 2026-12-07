import "server-only";

import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  sanitizeUser,
  toOrganizationDto,
  type AuthContextDto,
  type OrganizationDocument,
  type UserDocument,
} from "../core/types";
import {
  insertOrganization,
  linkPendingMemberships,
  listOrganizationsForUser,
} from "../dal/organization-repository";
import {
  deleteSessionByTokenHash,
  findValidSessionByTokenHash,
  insertSession,
  updateSessionActiveOrg,
} from "../dal/session-repository";
import {
  findUserByEmail,
  findUserById,
  insertUser,
} from "../dal/user-repository";
import {
  generateSessionToken,
  hashPassword,
  hashSessionToken,
  verifyPassword,
} from "./password";

export const SESSION_COOKIE_NAME = "overcast_session";
export const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export class AuthError extends Error {
  public readonly status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "AuthError";
    this.status = status;
  }
}

export interface ServerAuthContext extends AuthContextDto {
  tokenHash: string;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  const normalized = normalizeEmail(email);
  return normalized.length <= 254 && EMAIL_REGEX.test(normalized);
}

export function buildOrgSlug(name: string): string {
  const ascii = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return ascii || "organization";
}

export function buildSessionCookieOptions(maxAgeSeconds = SESSION_TTL_SECONDS) {
  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: maxAgeSeconds,
  };
}

export async function signUpUser(input: {
  name: string;
  email: string;
  password: string;
  organizationName: string;
}): Promise<{ rawToken: string; auth: AuthContextDto }> {
  const name = input.name.trim();
  const email = normalizeEmail(input.email);
  const password = input.password;
  const organizationName = input.organizationName.trim();

  if (name.length < 2 || name.length > 80) {
    throw new AuthError("Ad və soyad 2-80 simvol aralığında olmalıdır.", 400);
  }
  if (!isValidEmail(email)) {
    throw new AuthError("Düzgün e-poçt ünvanı daxil edin.", 400);
  }
  if (password.length < 8 || password.length > 128) {
    throw new AuthError("Şifrə ən azı 8 simvoldan ibarət olmalıdır.", 400);
  }
  if (organizationName.length < 2 || organizationName.length > 80) {
    throw new AuthError("Təşkilat adı 2-80 simvol aralığında olmalıdır.", 400);
  }

  const existing = await findUserByEmail(email);
  if (existing) {
    throw new AuthError(
      "Bu e-poçt ünvanı ilə artıq hesab mövcuddur.",
      409
    );
  }

  const now = new Date();
  const user: UserDocument = {
    id: crypto.randomUUID(),
    email,
    name,
    passwordHash: await hashPassword(password),
    createdAt: now,
  };

  try {
    await insertUser(user);
  } catch (err: unknown) {
    if (
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      (err as { code?: number }).code === 11000
    ) {
      throw new AuthError(
        "Bu e-poçt ünvanı ilə artıq hesab mövcuddur.",
        409
      );
    }
    throw err;
  }

  const ownOrg: OrganizationDocument = {
    id: crypto.randomUUID(),
    name: organizationName,
    slug: buildOrgSlug(organizationName),
    ownerId: user.id,
    members: [
      {
        email,
        userId: user.id,
        role: "owner",
        addedByUserId: user.id,
        addedAt: now,
      },
    ],
    createdAt: now,
  };
  await insertOrganization(ownOrg);

  // Link any organizations that invited this email address prior to signup.
  await linkPendingMemberships(email, user.id);

  const orgDocs = await listOrganizationsForUser(user.id, email);
  const activeOrganizationId = ownOrg.id;

  const rawToken = generateSessionToken();
  await insertSession({
    id: crypto.randomUUID(),
    tokenHash: hashSessionToken(rawToken),
    userId: user.id,
    activeOrganizationId,
    createdAt: now,
    expiresAt: new Date(now.getTime() + SESSION_TTL_SECONDS * 1000),
  });

  return {
    rawToken,
    auth: {
      user: sanitizeUser(user),
      organizations: orgDocs.map((org) =>
        toOrganizationDto(org, user.id, email)
      ),
      activeOrganizationId,
    },
  };
}

export async function loginUser(input: {
  email: string;
  password: string;
}): Promise<{ rawToken: string; auth: AuthContextDto }> {
  const email = normalizeEmail(input.email);
  const password = input.password;

  if (!isValidEmail(email) || !password) {
    throw new AuthError("E-poçt və ya şifrə yanlışdır.", 401);
  }

  const user = await findUserByEmail(email);
  if (!user) {
    throw new AuthError("E-poçt və ya şifrə yanlışdır.", 401);
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    throw new AuthError("E-poçt və ya şifrə yanlışdır.", 401);
  }

  await linkPendingMemberships(email, user.id);
  const orgDocs = await listOrganizationsForUser(user.id, email);
  const activeOrganizationId = orgDocs[0]?.id ?? null;

  const now = new Date();
  const rawToken = generateSessionToken();
  await insertSession({
    id: crypto.randomUUID(),
    tokenHash: hashSessionToken(rawToken),
    userId: user.id,
    activeOrganizationId,
    createdAt: now,
    expiresAt: new Date(now.getTime() + SESSION_TTL_SECONDS * 1000),
  });

  return {
    rawToken,
    auth: {
      user: sanitizeUser(user),
      organizations: orgDocs.map((org) =>
        toOrganizationDto(org, user.id, email)
      ),
      activeOrganizationId,
    },
  };
}

export async function getAuthContext(): Promise<ServerAuthContext | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;

  const tokenHash = hashSessionToken(rawToken);
  const session = await findValidSessionByTokenHash(tokenHash);
  if (!session) return null;

  const user = await findUserById(session.userId);
  if (!user) return null;

  await linkPendingMemberships(user.email, user.id);
  const orgDocs = await listOrganizationsForUser(user.id, user.email);
  const organizations = orgDocs.map((org) =>
    toOrganizationDto(org, user.id, user.email)
  );

  const hasValidActive =
    session.activeOrganizationId !== null &&
    organizations.some((org) => org.id === session.activeOrganizationId);
  const activeOrganizationId = hasValidActive
    ? session.activeOrganizationId
    : organizations[0]?.id ?? null;

  if (activeOrganizationId !== session.activeOrganizationId) {
    await updateSessionActiveOrg(tokenHash, activeOrganizationId);
  }

  return {
    tokenHash,
    user: sanitizeUser(user),
    organizations,
    activeOrganizationId,
  };
}

export async function requireAuthContext(): Promise<ServerAuthContext> {
  const auth = await getAuthContext();
  if (!auth) {
    redirect("/login");
  }
  return auth;
}

export async function logoutCurrentSession(): Promise<void> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (rawToken) {
    await deleteSessionByTokenHash(hashSessionToken(rawToken));
  }
}
