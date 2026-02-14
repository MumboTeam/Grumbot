import { spooncraftDocs } from "fumadocs-mdx:collections/server";
import { loader } from "fumadocs-core/source";

export const spooncraftSource = loader({
  baseUrl: "/spooncraft/docs",
  source: spooncraftDocs.toFumadocsSource(),
});
