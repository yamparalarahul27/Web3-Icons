import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "@phosphor-icons/react/ssr";
import { AgentCta } from "./agent-cta";

export function PageBand({
  title, subtitle, children, back = false,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  children?: ReactNode;
  back?: boolean;
}) {
  return (
    <header className="page-band">
      <nav aria-label="Main" className="top-bar">
        <Link href="/" className="wordmark">
          <svg width="26" height="26" viewBox="4 4 24 24" fill="currentColor" aria-hidden>
            <path d="M16 4 28 11 16 18 4 11Z"/>
            <path d="m4 16 2.5-1.5L16 20l9.5-5.5L28 16l-12 7Z" opacity=".82"/>
            <path d="m4 21 2.5-1.5L16 25l9.5-5.5L28 21l-12 7Z" opacity=".62"/>
          </svg>
          Logobase
        </Link>
        <AgentCta />
      </nav>
      <div className="wrap heading">
        <div className="min-w-0">
          {back && (
            <Link href="/" className="back-link">
              <ArrowLeft aria-hidden size={15} /> All logos
            </Link>
          )}
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {children}
      </div>
    </header>
  );
}
