import type { Metadata } from "next";
import { GeistPixelSquare } from "geist/font/pixel/square";
import "@fontsource-variable/instrument-sans";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
import "./globals.css";
import { DevAnnotation } from "./dev-annotation";

export const metadata: Metadata = {
  title: "Logobase • Web3 logo library",
  description:
    "Find and copy logos for tokens, protocols, networks and wallets. Preview PNG sizes, download a logo or copy its CDN link.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={GeistPixelSquare.variable}>
      <body>
        {children}
        {process.env.NODE_ENV !== "production" && <DevAnnotation />}
      </body>
    </html>
  );
}
