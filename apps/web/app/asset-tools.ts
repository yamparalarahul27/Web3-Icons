import { CHAINS, kindOf, type LogoSize } from "@fin/shared";
import type { CatalogAsset } from "../lib/manifest";

export function chainLabel(chain: string) {
  return CHAINS[chain]?.label ?? chain;
}

type AssetLabel = Pick<CatalogAsset, "chain" | "symbol" | "name" | "address">;

/** The catalog stores wallet, network and protocol names in the symbol field. */
export function assetName(asset: AssetLabel) {
  return kindOf(asset.chain) === "token" ? asset.name : asset.symbol;
}

export function assetSubtitle(asset: AssetLabel) {
  if (kindOf(asset.chain) !== "token") return chainLabel(asset.chain);
  if (asset.address === "native") return asset.symbol;
  return `${asset.symbol} · ${chainLabel(asset.chain)}`;
}

export function assetPath({ chain, address }: AssetLabel) {
  return `/asset/${chain}/${encodeURIComponent(address)}`;
}

/** Use the same-origin proxy for CDN bytes, but preserve local overrides. */
export function imagePath(asset: CatalogAsset, size: LogoSize) {
  const src = asset.logo[`png${size}`];
  if (src.startsWith("/")) return src;
  const params = new URLSearchParams({ chain: asset.chain, address: asset.address, size: String(size) });
  return `/api/image?${params}`;
}

async function png(src: string) {
  const response = await fetch(src);
  if (!response.ok) throw new Error("Image unavailable");
  return response.blob();
}

export function copyPng(src: string) {
  // Start the clipboard write inside the click for Safari's transient activation.
  return navigator.clipboard.write([new ClipboardItem({ "image/png": png(src) })]);
}

export async function downloadPng(src: string, filename: string) {
  const url = URL.createObjectURL(await png(src));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
