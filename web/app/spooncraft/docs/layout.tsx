import { spooncraftSource } from "@/lib/source";
import { DocsLayout } from "fumadocs-ui/layouts/docs";
import { baseOptions } from "@/lib/layout.shared";

export default function Layout({ children }: LayoutProps<"/spooncraft/docs">) {
  return (
    <DocsLayout
      sidebar={{ collapsible: false }}
      tree={spooncraftSource.getPageTree()}
      {...baseOptions()}
    >
      {children}
    </DocsLayout>
  );
}
