"use client";

import { useState } from "react";
import { Check, Copy, DownloadSimple, SealCheck } from "@phosphor-icons/react";
import { kindOf, type LogoSize } from "@fin/shared";
import type { CatalogAsset } from "../../../../lib/manifest";
import { Action } from "../../../action";
import {
  assetName, assetSubtitle, chainLabel, copyPng, downloadPng, imagePath,
} from "../../../asset-tools";
import { LogoImg } from "../../../logo-img";
import { PageBand } from "../../../page-band";
import { QuickSearch } from "../../../quick-search";

const APP_ORIGIN = "https://icons.hirahul.xyz";
const sizes = [32, 64, 128, 256] as const;
const backgrounds = ["Transparent", "Light", "Dark"] as const;
const variants = [
  ["original", "Original"],
  ["rounded", "Round"],
  ["semi-rounded", "Squircle"],
  ["badged", "Badge"],
] as const;
type Variant = typeof variants[number][0];

export function AssetDetail({ asset }: { asset: CatalogAsset }) {
  const [size, setSize] = useState<LogoSize>(128);
  const [background, setBackground] = useState<typeof backgrounds[number]>("Transparent");
  const [shape, setShape] = useState<Variant>("original");
  const name = assetName(asset);
  const chain = chainLabel(asset.chain);
  const token = kindOf(asset.chain) === "token";
  const native = asset.address === "native";
  const showBadge = token && !native;

  function variantPath(mode: Variant) {
    const params = new URLSearchParams({ shape: mode === "badged" ? "rounded" : mode });
    if (mode === "badged") params.set("badge", `${asset.chain}:native`);
    params.set("size", String(size));
    return `/api/icon/${asset.chain}/${encodeURIComponent(asset.address)}?${params}`;
  }

  const base = asset.logo[`png${size}`];
  const source = shape === "original" ? base : variantPath(shape);
  const transfer = shape === "original" ? imagePath(asset, size) : source;
  const url = new URL(source, APP_ORIGIN).href;
  const html = `<img src="${url.replaceAll("&", "&amp;")}" width="${size}" height="${size}" alt="${name.replaceAll("&", "&amp;").replaceAll('"', "&quot;")}" />`;
  const filename = `${asset.symbol}-${shape}-${size}.png`;

  return (
    <>
      <PageBand
        back
        title={<>{name}{asset.verified && <SealCheck className="title-check" size={21} aria-label="Verified" weight="fill" />}</>}
        subtitle={assetSubtitle(asset)}
      >
        <QuickSearch />
      </PageBand>
      <main className="wrap asset-layout">
        <section className="panel preview">
          <div className="panel-heading">
            <h2>Preview</h2>
            <div role="group" aria-label="Preview background" className="swatches">
              {backgrounds.map((item) => (
                <button
                  key={item}
                  type="button"
                  title={item}
                  aria-label={`${item} background`}
                  aria-pressed={item === background}
                  onClick={() => setBackground(item)}
                >
                  <span data-bg={item}>
                    {item === background && <Check size={14} weight="bold" aria-hidden />}
                  </span>
                </button>
              ))}
            </div>
          </div>
          <div className="preview-frame" data-bg={background}>
            <LogoImg key={source} src={source} symbol={asset.symbol} alt={`${name}, ${size}px ${shape}`} size={size} />
          </div>
          <div className="options">
            <span>Shape</span>
            <div className="segments" role="group" aria-label="Shape">
              {variants.map(([key, label]) => (key !== "badged" || showBadge) && (
                <button key={key} aria-pressed={shape === key} onClick={() => setShape(key)}>{label}</button>
              ))}
            </div>
          </div>
          {shape === "badged" && (
            <p className="note">The corner badge shows the native {chain} logo. Change <code>badge=chain:address</code> in the link to use another asset.</p>
          )}
          <div className="options">
            <span>Size</span>
            <div className="segments" role="group" aria-label="Size">
              {sizes.map((px) => (
                <button key={px} aria-pressed={size === px} onClick={() => setSize(px)}>
                  {px}px
                </button>
              ))}
            </div>
          </div>
          <div className="file-actions" key={transfer}>
            <Action label="Copy PNG" run={() => copyPng(transfer)}>
              <Copy size={17} aria-hidden /> Copy PNG
            </Action>
            <Action
              className="button primary"
              label="Download PNG"
              success="Downloaded"
              run={() => downloadPng(transfer, filename)}
            >
              <DownloadSimple size={17} aria-hidden /> Download PNG
            </Action>
          </div>
        </section>
        <div className="details">
          <section className="panel">
            <h2>Use this logo</h2>
            <div className="links" key={url}>
              <CopyRow label={shape === "original" ? "CDN URL" : "Variant URL"} value={url} />
              <CopyRow label="HTML" value={html} />
              {asset.logo.svg && <CopyRow label="Original SVG" value={new URL(asset.logo.svg, APP_ORIGIN).href} />}
            </div>
            <p className="note">These links use the selected shape and size. The preview background stays here.</p>
          </section>
          <section className="panel">
            <h2>Asset details</h2>
            <dl className="facts">
              <div><dt>Name</dt><dd>{name}</dd></div>
              <div><dt>{token ? "Chain" : "Type"}</dt><dd>{chain}</dd></div>
              {token && <div><dt>Symbol</dt><dd>{asset.symbol}</dd></div>}
              {!token && asset.name !== chain && <div><dt>{asset.chain === "network" ? "Symbol" : "Category"}</dt><dd>{asset.name}</dd></div>}
              <div>
                <dt>{token ? "Contract" : "Identifier"}</dt>
                <dd>
                  {native ? "Native coin" : (
                    <Action
                      label={token ? "Copy contract" : "Copy identifier"}
                      className="identifier"
                      run={() => navigator.clipboard.writeText(asset.address)}
                    >
                      <code>{asset.address}</code><Copy size={16} aria-hidden />
                    </Action>
                  )}
                </dd>
              </div>
              <div><dt>Verified</dt><dd>{asset.verified ? "Yes" : "No"}</dd></div>
            </dl>
          </section>
          <div className="fallback">
            <LogoImg src={null} symbol={asset.symbol} alt={`${name} fallback`} size={40} />
            <p>Logobase displays this fallback if the image can’t load.</p>
          </div>
        </div>
      </main>
    </>
  );
}

function CopyRow({ label, value }: { label: string; value: string }) {
  return (
    <Action className="copy-row" label={`Copy ${label}`} run={() => navigator.clipboard.writeText(value)}>
      <span className="min-w-0">
        <span>{label}</span>
        <code className="block truncate">{value}</code>
      </span>
      <Copy size={17} aria-hidden />
    </Action>
  );
}
