"use client";

import { useRouter } from "next/navigation";
import { MagnifyingGlass, X } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { assetName, assetPath, assetSubtitle } from "./asset-tools";
import { LogoImg } from "./logo-img";

interface Hit {
  id: string;
  chain: string;
  address: string;
  symbol: string;
  name: string;
  logo: { png64: string } | null;
}

/** Jump to another asset without losing the current preview during search. */
export function QuickSearch() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [message, setMessage] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const q = query.trim();
    if (!q || !open) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/v1/search?q=${encodeURIComponent(q)}&limit=8`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error();
        const data = (await res.json()) as { assets: Hit[] };
        const matches = data.assets.filter((h) => h.logo);
        setHits(matches);
        setMessage(matches.length ? "" : "No matching logos");
      } catch {
        if (!controller.signal.aborted) setMessage("Search unavailable. Try again.");
      }
    }, 180);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, open]);

  function change(text: string) {
    setQuery(text);
    setActive(0);
    setHits([]);
    setMessage("Searching…");
    setOpen(!!text.trim());
  }

  function go(hit: Hit) {
    change("");
    router.push(assetPath(hit));
  }

  return (
    <div
      className="quick-search search"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <MagnifyingGlass aria-hidden size={19} weight="bold" />
      <input
        ref={inputRef}
        type="search"
        autoComplete="off"
        role="combobox"
        aria-label="Search logos"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls="logo-matches"
        aria-activedescendant={open && hits[active] ? `match-${active}` : undefined}
        placeholder="Find another logo"
        value={query}
        onChange={(e) => change(e.target.value)}
        onFocus={() => setOpen(!!query.trim())}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            setOpen(false);
          }
          const match = hits[active];
          if (e.key === "Enter" && open && match) go(match);
          if (hits.length && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
            e.preventDefault();
            setOpen(true);
            const index = (active + (e.key === "ArrowDown" ? 1 : -1) + hits.length) % hits.length;
            setActive(index);
            document.getElementById(`match-${index}`)?.scrollIntoView({ block: "nearest" });
          }
        }}
      />
      {query && (
        <button aria-label="Clear search" onClick={() => {
          change("");
          inputRef.current?.focus();
        }}>
          <X size={16} weight="bold" aria-hidden />
        </button>
      )}
      <div hidden={!open} className="matches">
        <p role="status">{message}</p>
        <ul role="listbox" aria-label="Search results" id="logo-matches">
          {hits.map((hit, i) => (
            <li
              key={hit.id}
              id={`match-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => go(hit)}
            >
              <LogoImg src={hit.logo?.png64} symbol={hit.symbol} size={28} />
              <span className="truncate">{assetName(hit)}</span>
              <small>{assetSubtitle(hit)}</small>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
