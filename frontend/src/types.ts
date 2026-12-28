export type Page = "feed" | "saved" | "mine";
export type ModalState =
  | {
      kind:
        "login" | "rules" | "safety" | "profile" | "moderation" | "searches";
    }
  | { kind: "terms"; required?: boolean }
  | { kind: "messages"; conversationId?: number }
  | { kind: "planned"; feature: "notifications" }
  | { kind: "report"; id: string }
  | { kind: "delete"; id: string }
  | { kind: "detail"; id: string; revealContacts?: boolean }
  | { kind: "create"; edit?: string }
  | null;
