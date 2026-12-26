import { PageBand } from "../../page-band";
import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  // Only allow same-origin relative paths — never an absolute/protocol-relative URL.
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : "/admin";

  return (
    <>
      <PageBand back title="Admin access" />
      <main className="wrap py-10">
        <section className="panel mx-auto max-w-sm">
          <h2>Logo review queue</h2>
          <p className="mt-2 text-[var(--muted)]">Enter your four-digit PIN to manage logos.</p>
          <LoginForm next={safeNext} />
        </section>
      </main>
    </>
  );
}
