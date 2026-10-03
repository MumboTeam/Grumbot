import { Metadata } from "next";
import { requireRoles } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Manage XP",
};

export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireRoles(["admin"]);
  return <>{children}</>;
}
