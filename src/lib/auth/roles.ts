// Rollar va ularni tekshirish (brauzerda ham, serverda ham ishlatiladi — tashqi kutubxonasiz).
// custom-auth namunasidagi kabi: USER, PREMIUM, MANAGER, ADMIN.

export const ROLES = ["USER", "PREMIUM", "MANAGER", "ADMIN"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  USER: "Foydalanuvchi",
  PREMIUM: "Premium",
  MANAGER: "Menejer",
  ADMIN: "Administrator",
};

/** Bazadagi "USER,ADMIN" matnini rollar massiviga aylantiradi */
export function parseRights(value: string | null | undefined): Role[] {
  const list = (value ?? "")
    .split(",")
    .map((r) => r.trim().toUpperCase())
    .filter((r): r is Role => (ROLES as readonly string[]).includes(r));
  return list.includes("USER") ? list : ["USER", ...list];
}

export function serializeRights(rights: readonly Role[]): string {
  const set = new Set<Role>(["USER", ...rights]);
  return ROLES.filter((r) => set.has(r)).join(",");
}

/** Foydalanuvchida berilgan rollardan kamida bittasi bormi. ADMIN hamma narsaga ruxsatga ega. */
export function hasAnyRole(rights: readonly Role[], required: readonly Role[]): boolean {
  if (required.length === 0) return true;
  if (rights.includes("ADMIN")) return true;
  return required.some((r) => rights.includes(r));
}

/** Kunlik limitsiz imtihon topshira oladimi */
export function isUnlimited(rights: readonly Role[]): boolean {
  return hasAnyRole(rights, ["PREMIUM", "MANAGER"]);
}

export interface AuthUser {
  id: string;
  email: string;
  name: string | null;
  rights: Role[];
}

export interface PublicUser extends AuthUser {
  createdAt: string;
  isAdmin: boolean;
  isManager: boolean;
  isPremium: boolean;
}

export function toPublicUser(u: { id: string; email: string; name: string | null; rights: string; createdAt: Date }): PublicUser {
  const rights = parseRights(u.rights);
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    rights,
    createdAt: u.createdAt.toISOString(),
    isAdmin: rights.includes("ADMIN"),
    isManager: hasAnyRole(rights, ["MANAGER"]),
    isPremium: hasAnyRole(rights, ["PREMIUM"]),
  };
}
