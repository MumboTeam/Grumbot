import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import type { MemberInfo } from "../../backend/src/api/routes/members";
import type { Permission } from "../../backend/src/utils/permissions";

const API_URL = process.env.API_URL || "http://localhost:8000";

/**
 * Server-side blocking based on roles.
 * Throws 404 immediately if the user doesn't have any of the required roles.
 *
 * @example
 * // Inside a server component:
 * await requireRoles(["admin", "moderator"]);
 */
export async function requireRoles(roles: Permission[]) {
  const cookieStore = await cookies();

  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");

  try {
    const res = await fetch(`${API_URL}/api/members/me`, {
      headers: {
        Cookie: cookieHeader,
      },
      cache: "no-store",
    });

    if (!res.ok) {
      notFound();
    }

    const user: MemberInfo = await res.json();

    if (!user || !user.permissions) {
      notFound();
    }

    const hasRole = roles.some((role) => user.permissions?.includes(role));

    if (!hasRole) {
      notFound();
    }

    return user;
  } catch {
    notFound();
  }
}
