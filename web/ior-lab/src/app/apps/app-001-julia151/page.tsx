import { appMetadata, getApp, refsLine } from "@/lib/catalog";
import Julia151App from "./Julia151App";

export const metadata = appMetadata("APP-001");

export default function Page() {
  const app = getApp("APP-001");
  return <Julia151App app={app} refs={refsLine(app)} />;
}
