import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Manage XP",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
