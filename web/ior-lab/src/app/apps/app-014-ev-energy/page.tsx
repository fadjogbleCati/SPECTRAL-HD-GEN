import { PlannedApp } from "@/components/PlannedApp";
import { appMetadata } from "@/lib/catalog";

export const metadata = appMetadata("APP-014");

export default function Page() {
  return <PlannedApp id="APP-014" />;
}
