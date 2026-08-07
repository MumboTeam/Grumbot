import { Metadata } from "next";
import { requireRoles } from "@/lib/auth";

export const metadata: Metadata = {
  title: "URL Shortener",
};

export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireRoles(["admin", "moderator", "spooncraft", "events"]);
  return <>{children}</>;
}
