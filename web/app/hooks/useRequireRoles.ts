import { notFound } from "next/navigation";
import useUser from "./useUser";

/**
 * Client-side hook to protect a page based on roles.
 * Returns a 404 immediately after loading if the user doesn't have any of the required roles.
 * 
 * @example
 * const { user, isLoading } = useRequireRoles(["admin", "moderator"]);
 * if (isLoading) return <Loading />;
 */
export default function useRequireRoles(roles: string[]) {
  const { user, isLoading } = useUser();

  if (!isLoading) {
    if (!user || !user.permissions) {
      notFound();
    }

    const hasRole = roles.some((role) => user.permissions?.includes(role));

    if (!hasRole) {
      notFound();
    }
  }

  return { user, isLoading };
}
