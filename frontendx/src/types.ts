import type { PlannedKind } from "./components/PlannedFeature";

export type Page = "feed" | "saved" | "mine";
export type ModalState =
  | { kind: "login" | "rules" | "safety" | "profile" }
  | { kind: "planned"; feature: PlannedKind }
  | { kind: "detail"; id: string }
  | { kind: "create"; edit?: string }
  | null;
