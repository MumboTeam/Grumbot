import { Metadata } from "next";
import { requireRoles } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Statistics",
};

export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireRoles(["moderator", "spooncraft", "events"]);

  return <>{children}</>;
}
