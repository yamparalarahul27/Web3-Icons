import { loadCatalog } from "../lib/manifest";
import { Explorer } from "./explorer";

export const dynamic = "force-dynamic";

export default async function Home() {
  return <Explorer assets={await loadCatalog()} />;
}
