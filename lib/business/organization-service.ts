import "server-only";

import crypto from "node:crypto";
import {
  toOrganizationDto,
  type OrganizationDocument,
  type OrganizationDto,
  type UserDto,
} from "../core/types";
import {
  addOrganizationMember,
  findOrganizationById,
  insertOrganization,
  removeOrganizationMember,
} from "../dal/organization-repository";
import { updateSessionActiveOrg } from "../dal/session-repository";
import { findUserByEmail } from "../dal/user-repository";
import {
  AuthError,
  buildOrgSlug,
  isValidEmail,
  normalizeEmail,
} from "./auth-service";

export async function createOrganizationForUser(
  user: UserDto,
  nameInput: string,
  tokenHash?: string
): Promise<OrganizationDto> {
  const name = nameInput.trim();
  if (name.length < 2 || name.length > 80) {
    throw new AuthError("Təşkilat adı 2-80 simvol aralığında olmalıdır.", 400);
  }

  const now = new Date();
  const org: OrganizationDocument = {
    id: crypto.randomUUID(),
    name,
    slug: buildOrgSlug(name),
    ownerId: user.id,
    members: [
      {
        email: normalizeEmail(user.email),
        userId: user.id,
        role: "owner",
        addedByUserId: user.id,
        addedAt: now,
      },
    ],
    createdAt: now,
  };

  await insertOrganization(org);
  if (tokenHash) {
    await updateSessionActiveOrg(tokenHash, org.id);
  }

  return toOrganizationDto(org, user.id, user.email);
}

export async function addMemberToOrganization(
  orgId: string,
  actor: UserDto,
  memberEmailInput: string
): Promise<OrganizationDto> {
  const memberEmail = normalizeEmail(memberEmailInput);
  if (!isValidEmail(memberEmail)) {
    throw new AuthError("Düzgün e-poçt ünvanı daxil edin.", 400);
  }

  const org = await findOrganizationById(orgId);
  if (!org) {
    throw new AuthError("Təşkilat tapılmadı.", 404);
  }
  if (org.ownerId !== actor.id) {
    throw new AuthError(
      "Yalnız təşkilat sahibi yeni istifadəçi əlavə edə bilər.",
      403
    );
  }

  if (org.members.some((m) => normalizeEmail(m.email) === memberEmail)) {
    throw new AuthError(
      "Bu e-poçt ünvanı artıq təşkilat üzvüdür.",
      409
    );
  }

  const existingUser = await findUserByEmail(memberEmail);
  const updated = await addOrganizationMember(orgId, {
    email: memberEmail,
    userId: existingUser ? existingUser.id : null,
    role: "member",
    addedByUserId: actor.id,
    addedAt: new Date(),
  });

  if (!updated) {
    throw new AuthError("İstifadəçi əlavə edilə bilmədi.", 409);
  }

  return toOrganizationDto(updated, actor.id, actor.email);
}

export async function removeMemberFromOrganization(
  orgId: string,
  actor: UserDto,
  memberEmailInput: string
): Promise<OrganizationDto> {
  const memberEmail = normalizeEmail(memberEmailInput);
  if (!isValidEmail(memberEmail)) {
    throw new AuthError("Düzgün e-poçt ünvanı daxil edin.", 400);
  }

  const org = await findOrganizationById(orgId);
  if (!org) {
    throw new AuthError("Təşkilat tapılmadı.", 404);
  }
  if (org.ownerId !== actor.id) {
    throw new AuthError(
      "Yalnız təşkilat sahibi üzvləri silə bilər.",
      403
    );
  }
  if (normalizeEmail(actor.email) === memberEmail) {
    throw new AuthError("Təşkilat sahibi özünü silə bilməz.", 400);
  }

  const updated = await removeOrganizationMember(orgId, memberEmail);
  if (!updated) {
    throw new AuthError("Təşkilat yenilənə bilmədi.", 404);
  }

  return toOrganizationDto(updated, actor.id, actor.email);
}

export async function setActiveOrganization(
  tokenHash: string,
  organizations: readonly OrganizationDto[],
  organizationId: string
): Promise<OrganizationDto> {
  const target = organizations.find((org) => org.id === organizationId);
  if (!target) {
    throw new AuthError("Seçilmiş təşkilata giriş icazəniz yoxdur.", 403);
  }

  await updateSessionActiveOrg(tokenHash, target.id);
  return target;
}
