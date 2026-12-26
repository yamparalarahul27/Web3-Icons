import { loadQueue } from "@/lib/manifest";
import { PageBand } from "../page-band";
import { UploadQueue } from "./upload-queue";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const queue = await loadQueue();
  return (
    <>
      <PageBand
        back
        title="Logo review queue"
        subtitle="Review missing and low-resolution logos first. Uploaded replacements survive future imports."
      >
        <p>
          {queue.count.toLocaleString("en-US")} assets
          {queue.generatedAt && ` · Imported ${new Date(queue.generatedAt).toLocaleDateString("en-US")}`}
        </p>
      </PageBand>
      <main className="wrap pt-5 pb-12">
        {queue.count === 0 ? (
          <p className="panel">
            No assets found. Run <code>pnpm ingest</code> from the repository root and reload this page.
          </p>
        ) : <UploadQueue initialAssets={queue.assets} />}
      </main>
    </>
  );
}
