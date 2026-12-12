import type { UserRole } from "@/models/User";

export function wouldRemoveLastActiveAdmin(
  current: { role: UserRole; isActive?: boolean },
  changes: { role?: UserRole; isActive?: boolean },
  activeAdminCount: number,
) {
  const remainsAdmin = (changes.role ?? current.role) === "admin";
  const remainsActive = (changes.isActive ?? current.isActive) !== false;
  return current.role === "admin" && current.isActive !== false
    && (!remainsAdmin || !remainsActive) && activeAdminCount <= 1;
}
