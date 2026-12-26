"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpRight, ArrowsDownUp, CaretDown, Copy, List, MagnifyingGlass,
  SealCheck, SquaresFour, X,
} from "@phosphor-icons/react";
import { kindOf, type AssetKind } from "@fin/shared";
import type { CatalogAsset } from "../lib/manifest";
import { Action } from "./action";
import { assetName, assetPath, assetSubtitle, chainLabel, copyPng, imagePath } from "./asset-tools";
import { LogoImg } from "./logo-img";
import { PageBand } from "./page-band";

const PAGE_SIZE = 60;
const categories = [
  ["all", "All"], ["token", "Tokens"], ["protocol", "Protocols"],
  ["network", "Networks"], ["wallet", "Wallets"],
] as const;

// A cross-section of the library before the alphabetical catalog. Match
// canonical IDs, so a duplicate ticker never displaces a featured asset.
const featured = new Map([
  "bitcoin:native",
  "ethereum:native",
  "solana:native",
  "wallet:metamask",
  "ethereum:0x1f9840a85d5af5bf1d1762f925bdaddc4201f984", // UNI
  "network:arbitrum",
  "smartchain:native",
  "ethereum:0x7fc66500c84a76ad7e9c93437bfc5ac33e2ddae9", // AAVE
  "wallet:phantom",
  "ethereum:0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48", // USDC
  "dogecoin:native",
  "solana:JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN", // JUP
  "network:op-mainnet",
  "wallet:trust-wallet",
  "ethereum:0xdac17f958d2ee523a2206206994597c13d831ec7", // USDT
  "ethereum:0x95ad61b0a150d79219dcf64e1e6cc01f0b64c4ce", // SHIB
  "ethereum:0x514910771af9ca656af840dff83e8264ecf986ca", // LINK
  "ethereum:0x152649ea73beab28c5b49b26eb48f7ead6d4c898", // CAKE
  "network:sui",
  "wallet:zerion",
  "protocol:morpho-blue",
  "wallet:exodus",
  "protocol:curve-dex",
  "ethereum:0x6b175474e89094c44da98b954eedeac495271d0f", // DAI
  "wallet:ledger-live",
  "network:monad",
  "protocol:pendle",
  "ethereum:0x6982508145454ce325ddbe47a25d4ec3d2311933", // PEPE
  "protocol:lido",
  "network:mantle",
  "wallet:binance-defi-wallet",
  "network:base",
  "protocol:aave-v3",
  "protocol:rocket-pool",
  "protocol:uniswap-v4",
  "protocol:maple",
  "protocol:sparklend",
  "protocol:kamino-lend",
  "protocol:sky-lending",
].map((id, index) => [id, index]));

type Filters = {
  q: string;
  kind: "all" | AssetKind;
  chain: string;
  sort: string;
  view: string;
};

const defaults: Filters = { q: "", kind: "all", chain: "all", sort: "featured", view: "grid" };

export function Explorer({ assets }: { assets: CatalogAsset[] }) {
  const params = useSearchParams();
  const [filters, setFilters] = useState<Filters>(() => ({
    q: params.get("q") ?? "",
    kind: categories.find(([key]) => key === params.get("kind"))?.[0] ?? "all",
    chain: params.get("kind") === "token" && assets.some((asset) =>
      kindOf(asset.chain) === "token" && asset.chain === params.get("chain")
    ) ? params.get("chain")! : "all",
    sort: params.get("sort") === "name" ? "name" : "featured",
    view: params.get("view") === "list" ? "list" : "grid",
  }));
  const { q, kind, chain, sort, view } = filters;
  const [visible, setVisible] = useState(PAGE_SIZE);
  const searchRef = useRef<HTMLInputElement>(null);
  const sentinelRef = useRef<HTMLButtonElement>(null);

  function update(changes: Partial<Filters>) {
    const next = { ...filters, ...changes };
    setFilters(next);
    setVisible(PAGE_SIZE);
    // Keep filters shareable and restore them when returning from a detail page.
    const url = new URL(location.href);
    for (const key of Object.keys(next) as (keyof Filters)[]) {
      if (next[key] === defaults[key]) url.searchParams.delete(key);
      else url.searchParams.set(key, next[key]);
    }
    window.history.replaceState(null, "", url);
    window.scrollTo(0, 0);
  }

  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey || e.target === searchRef.current) return;
      e.preventDefault();
      searchRef.current?.focus();
    }
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, []);

  const { counts, chains } = useMemo(() => {
    const counts = { all: assets.length, token: 0, protocol: 0, network: 0, wallet: 0 };
    const tokens = new Map<string, number>();
    for (const asset of assets) {
      const category = kindOf(asset.chain);
      counts[category]++;
      if (category === "token") tokens.set(asset.chain, (tokens.get(asset.chain) ?? 0) + 1);
    }
    return { counts, chains: [...tokens].sort((a, b) => b[1] - a[1]) };
  }, [assets]);

  const results = useMemo(() => {
    const query = q.trim().toLowerCase();
    const matches = assets.filter((a) => {
      if (kind !== "all" && kindOf(a.chain) !== kind) return false;
      if (chain !== "all" && a.chain !== chain) return false;
      return !query || [a.symbol, a.name, a.address, a.chain, chainLabel(a.chain)]
        .some((text) => text.toLowerCase().includes(query));
    });
    const rank = (a: CatalogAsset) => {
      const exact = query && [a.symbol, a.name, a.address].some((text) => text.toLowerCase() === query);
      return (exact ? 0 : featured.size + 1) + (featured.get(a.id) ?? featured.size);
    };
    return sort === "name"
      ? matches.sort((a, b) => assetName(a).localeCompare(assetName(b), "en"))
      : matches.sort((a, b) => rank(a) - rank(b));
  }, [assets, q, kind, chain, sort]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) setVisible((v) => v + PAGE_SIZE);
    }, { rootMargin: "500px" });
    observer.observe(el);
    return () => observer.disconnect();
  }, [results.length, visible]);

  const countLabel = `${results.length.toLocaleString("en-US")} ${results.length === 1 ? "logo" : "logos"}`;
  const hasSearch = !!q.trim() || chain !== "all";

  return (
    <div className="library">
      <PageBand
        title="Web3 logo library"
        subtitle="Select a logo to copy it, or its name for sizes and links."
      >
        <div className="search">
          <MagnifyingGlass aria-hidden size={19} weight="bold" />
          <input
            ref={searchRef}
            type="search"
            aria-label="Search logos"
            aria-keyshortcuts="/"
            value={q}
            placeholder="Search by name, ticker or address"
            onChange={(e) => update({ q: e.target.value })}
          />
          {q ? (
            <button aria-label="Clear search" onClick={() => {
              update({ q: "" });
              searchRef.current?.focus();
            }}><X size={16} weight="bold" aria-hidden /></button>
          ) : <kbd aria-hidden>/</kbd>}
        </div>
      </PageBand>

      <main className="wrap library-main">
        <div className="filter-row">
          <div className="segments categories" role="group" aria-label="Category">
            {categories.map(([key, label]) => (
              <button
                key={key}
                aria-pressed={kind === key}
                onClick={() => update({ kind: key, chain: "all" })}
              >
                {label} <span className="num">{counts[key].toLocaleString("en-US")}</span>
              </button>
            ))}
          </div>
          <div className="display-options">
            {kind !== "token" && !hasSearch && <span className="mobile-count">{countLabel}</span>}
            {kind === "token" && (
              <label className="select">
                <select
                  aria-label="Filter by chain"
                  value={chain}
                  onChange={(e) => update({ chain: e.target.value })}
                >
                  <option value="all">All chains</option>
                  {chains.map(([key, count]) => (
                    <option key={key} value={key}>{chainLabel(key)}{key !== chain && ` (${count})`}</option>
                  ))}
                </select>
                <CaretDown size={13} aria-hidden />
              </label>
            )}
            <label className="select sort">
              <ArrowsDownUp size={15} aria-hidden />
              <select aria-label="Sort logos" value={sort} onChange={(e) => update({ sort: e.target.value })}>
                <option value="featured">Featured</option>
                <option value="name">Name A–Z</option>
              </select>
              <CaretDown size={13} aria-hidden />
            </label>
            <div className="segments view-switch" role="group" aria-label="Layout">
              <button title="Grid view" aria-label="Grid view" aria-pressed={view === "grid"} onClick={() => update({ view: "grid" })}>
                <SquaresFour aria-hidden size={19} weight={view === "grid" ? "fill" : "regular"} />
              </button>
              <button title="List view" aria-label="List view" aria-pressed={view === "list"} onClick={() => update({ view: "list" })}>
                <List aria-hidden size={19} weight="bold" />
              </button>
            </div>
          </div>
        </div>

        <div className={hasSearch && results.length ? "result-count" : "sr-only"} role="status">
          {countLabel}
        </div>
        {!results.length ? (
          <section className="empty panel">
            <MagnifyingGlass aria-hidden size={30} />
            <h2>{assets.length ? "No logos match those filters" : "No logos available"}</h2>
            {assets.length > 0 && <button className="button" onClick={() => update(defaults)}>Clear all filters</button>}
          </section>
        ) : (
          <ul className={view === "list" ? "logo-list" : "logo-grid"}>
            {results.slice(0, visible).map((asset) => (
              <AssetCard key={asset.id} asset={asset} />
            ))}
          </ul>
        )}
        {visible < results.length && (
          <button className="button load-more" ref={sentinelRef} onClick={() => setVisible(visible + PAGE_SIZE)}>
            Load more logos
          </button>
        )}
      </main>
    </div>
  );
}

function AssetCard({ asset }: { asset: CatalogAsset }) {
  const name = assetName(asset);
  return (
    <li className="logo-entry">
      <Action
        className="copy-logo"
        label={`Copy ${asset.symbol} icon`}
        run={() => copyPng(imagePath(asset, 256))}
      >
        <LogoImg src={asset.logo.png128} symbol={asset.symbol} size={56} />
        <span className="copy-hint"><Copy aria-hidden size={16} /> <span>Copy PNG</span></span>
      </Action>
      <Link href={assetPath(asset)} prefetch={false} className="entry-link" title={`View ${name} details`}>
        <span className="logo-title">
          <span className="truncate">{name}</span>
          {asset.verified && <SealCheck size={15} weight="fill" className="verified" aria-label="Verified" />}
        </span>
        <span className="logo-subtitle">{assetSubtitle(asset)}</span>
        <ArrowUpRight className="details-arrow" size={16} aria-hidden />
      </Link>
    </li>
  );
}
