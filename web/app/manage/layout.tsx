import { requireRoles } from "@/lib/auth";

export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireRoles(["admin"]);

  return <>{children}</>;
}
