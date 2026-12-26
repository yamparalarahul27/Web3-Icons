"use client";

import Link from "next/link";
import { LogoImg } from "../logo-img";
import { MagnifyingGlass } from "@phosphor-icons/react";
import { useMemo, useState } from "react";
import { CHAINS, resolveLogo, type Asset, type LogoQuality, type LogoSet } from "@fin/shared";

type VariantTarget = "default" | "rounded" | "semi-rounded";
const VARIANT_OPTIONS: { value: VariantTarget; label: string }[] = [
  { value: "default", label: "Default logo" },
  { value: "rounded", label: "Rounded variant" },
  { value: "semi-rounded", label: "Semi-rounded variant" },
];

const QUALITY_LABEL: Record<LogoQuality, string> = {
  missing: "Missing",
  needs_review: "Needs review",
  ok: "OK",
  curated: "Curated",
};

const QUALITY_STYLE: Record<LogoQuality, string> = {
  missing: "bg-[#fcebec] text-[var(--neg)]",
  needs_review: "bg-[#fcf2df] text-[#8e600b]",
  ok: "bg-[var(--bg)] text-[var(--muted)]",
  curated: "bg-[#e4f5ec] text-[var(--pos)]",
};

type Filter = "all" | LogoQuality;
const FILTERS: Filter[] = ["all", "missing", "needs_review", "ok", "curated"];

export function UploadQueue({ initialAssets }: { initialAssets: Asset[] }) {
  const [assets, setAssets] = useState(initialAssets);
  const [filter, setFilter] = useState<Filter>("all");

  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(60);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: assets.length };
    for (const a of assets) c[a.quality] = (c[a.quality] ?? 0) + 1;
    return c;
  }, [assets]);

  const term = query.toLowerCase().trim();
  const visible = assets.filter((a) =>
    (filter === "all" || a.quality === filter) &&
    (!term || [a.name, a.symbol, a.address, a.chain].some((v) => v.toLowerCase().includes(term)))
  );

  function onUploaded(id: string, logo: LogoSet) {
    setAssets((prev) =>
      prev.map((a) =>
        a.id === id ? { ...a, logo: { ...a.logo, override: logo }, quality: "curated" } : a,
      ),
    );
  }

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div className="segments flex-wrap !rounded-2xl" role="group" aria-label="Logo quality">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => { setFilter(f); setLimit(60); }}
              aria-pressed={filter === f}
            >
              {f === "all" ? "All" : QUALITY_LABEL[f]}
              <span className="num">{counts[f] ?? 0}</span>
            </button>
          ))}
        </div>
        <label className="search focus-within:!outline-[var(--brand)]">
          <MagnifyingGlass size={17} aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setLimit(60); }}
            placeholder="Search by name, symbol, contract or chain"
            aria-label="Find an asset to review"
          />
        </label>
      </div>

      {visible.length === 0 ? (
        <p className="panel">No assets match those filters.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.slice(0, limit).map((asset) => (
            <AssetCard key={asset.id} asset={asset} onUploaded={onUploaded} />
          ))}
        </ul>
      )}
      {visible.length > limit && (
        <button className="button load-more" onClick={() => setLimit(limit + 60)}>Show more</button>
      )}
    </div>
  );
}

function AssetCard({
  asset,
  onUploaded,
}: {
  asset: Asset;
  onUploaded: (id: string, logo: LogoSet) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  // Which slot the upload targets: the default logo, or a shape variant.
  const [target, setTarget] = useState<VariantTarget>("default");
  const [note, setNote] = useState<string | null>(null);
  // Cache-buster so a freshly written override image replaces the old one.
  const [version, setVersion] = useState(0);

  const logo = resolveLogo(asset);
  const previewSrc = logo ? `${logo.png128}${version ? `?v=${version}` : ""}` : null;
  const chainLabel = CHAINS[asset.chain]?.label ?? asset.chain;
  const href = `/asset/${asset.chain}/${encodeURIComponent(asset.address)}`;

  async function upload(file: File) {
    setBusy(true);
    setError(null);
    setNote(null);
    try {
      const body = new FormData();
      body.set("chain", asset.chain);
      body.set("address", asset.address);
      body.set("file", file);
      if (target !== "default") body.set("variant", target);

      const res = await fetch("/api/admin/upload", { method: "POST", body });
      const data = (await res.json()) as { logo?: LogoSet; variant?: string; error?: string };
      if (!res.ok) throw new Error(data.error ?? `Upload failed (${res.status})`);

      if (target === "default") {
        if (!data.logo) throw new Error("No logo returned.");
        onUploaded(asset.id, data.logo);
        setVersion((v) => v + 1);
      } else {
        setNote(`${target} variant updated ✓`);
        setTimeout(() => setNote(null), 1800);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="panel flex flex-col gap-3">
      {/* Header links to the public asset page (sizes, variants, fallback, …). */}
      <Link
        href={href}
        prefetch={false}
        className="group -m-1 flex items-start gap-3 rounded-lg p-1 transition-colors hover:bg-[var(--hover)]"
      >
        <div className="flex size-14 shrink-0 items-center justify-center rounded-lg bg-[var(--hover)]">
          <LogoImg key={previewSrc} src={previewSrc} symbol={asset.symbol} size={44} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="truncate font-medium group-hover:text-[var(--brand)]">{asset.symbol}</span>
            <span
              className={`rounded-full px-2 py-0.5 shrink-0 text-xs font-medium ${QUALITY_STYLE[asset.quality]}`}
            >
              {QUALITY_LABEL[asset.quality]}
            </span>
            <span className="ml-auto shrink-0 text-xs text-[var(--brand)]">
              View ↗
            </span>
          </div>
          <p className="truncate text-sm text-[var(--muted)]">{asset.name}</p>
          <p className="mt-0.5 truncate text-xs text-[var(--muted)]">
            {chainLabel}
            {logo ? ` · src ${logo.sourceWidth}×${logo.sourceHeight}` : ""}
          </p>
        </div>
      </Link>

      <select
        className="h-10 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 text-sm"
        value={target}
        aria-label={`Upload target for ${asset.symbol}`}
        disabled={busy}
        onChange={(e) => setTarget(e.target.value as VariantTarget)}
      >
        {VARIANT_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>

      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const f = e.dataTransfer.files?.[0];
          if (f) void upload(f);
        }}
        className={`focus-within:outline-2 focus-within:outline-[var(--brand)] flex cursor-pointer items-center justify-center rounded-lg border border-dashed px-3 py-3 text-center text-xs transition ${
          dragging
            ? "border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand)]"
            : "border-[var(--muted)] text-[var(--muted)] hover:border-[var(--brand)] hover:bg-[var(--hover)]"
        } ${busy ? "pointer-events-none opacity-60" : ""}`}
      >
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp,image/svg+xml"
          className="sr-only"
          disabled={busy}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void upload(f);
            e.target.value = "";
          }}
        />
        {busy
          ? "Uploading…"
          : target === "default"
            ? "Drop a logo or click to upload an override"
            : `Drop a ${target} variant image`}
      </label>

      {note && <p className="text-xs text-[var(--pos)]">{note}</p>}
      {error && <p role="alert" className="text-xs text-[var(--neg)]">{error}</p>}
    </li>
  );
}
