import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import "katex/dist/katex.min.css";
import "@ior/ui-kit/ui-kit.css";
import "./globals.css";
import { StatusBar } from "@/components/StatusBar";
import { SwRegister } from "@/components/SwRegister";

export const metadata: Metadata = {
  title: { default: "IOR-LAB · HD-GEN interactive scientific suite", template: "%s · IOR-LAB" },
  description:
    "Twenty-one interactive scientific applications of the IOR-GROUP HD-GEN research initiative: higher-dimensional generative geometry for materials, manufacturing, biomedicine and energy.",
  applicationName: "IOR-LAB",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icons/icon.svg" },
};

export const viewport: Viewport = { themeColor: "#0a1122", colorScheme: "dark" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <header className="site-header">
          <Link href="/" className="brand">
            <span className="brand-mark" aria-hidden>
              ◈
            </span>
            <span>
              IOR-LAB <small>HD-GEN interactive scientific suite</small>
            </span>
          </Link>
          <nav aria-label="Site">
            <Link href="/">Dashboard</Link>
            <Link href="/apps/app-001-julia151">Julia-151</Link>
          </nav>
        </header>
        <main id="main">{children}</main>
        <footer className="site-footer">
          <StatusBar />
          <p>
            IOR-GROUP · HD-GEN Research Initiative · framework v2.0. Models are parametric approximations labelled with evidence levels
            E1–E4; resemblance is never evidence of origin. Research use only. No personal data is collected.
          </p>
        </footer>
        <SwRegister />
      </body>
    </html>
  );
}
