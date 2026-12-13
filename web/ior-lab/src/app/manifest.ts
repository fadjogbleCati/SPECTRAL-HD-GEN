import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "IOR-LAB · HD-GEN interactive scientific suite",
    short_name: "IOR-LAB",
    description: "Interactive higher-dimensional geometry apps of the IOR-GROUP HD-GEN initiative. Works offline.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#0a1122",
    theme_color: "#0a1122",
    icons: [{ src: "/icons/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
