import type React from "react";
import type { User } from "../data";
import type { Page, ModalState } from "../types";

import { ShieldCheck } from "lucide-react";

import { BrandMark, BrandName } from "./Brand";

type Props = {
  go: (next: Page) => void;
  user: User | null;
  setModal: React.Dispatch<React.SetStateAction<ModalState>>;
};

export function Footer({ go, setModal, user }: Props) {
  return (
    <footer className="compact-footer">
      <div className="container footer-row">
        <button className="brand footer-brand" onClick={() => go("feed")}>
          <BrandMark />
          <BrandName />
        </button>
        <nav className="footer-links" aria-label="Навигация внизу страницы">
          <button onClick={() => setModal({ kind: "rules" })}>
            Как это работает
          </button>
          <button onClick={() => setModal({ kind: "safety" })}>
            Безопасность
          </button>
          <button onClick={() => setModal({ kind: "terms" })}>
            Соглашение
          </button>
          {user?.role === "admin" && (
            <button onClick={() => setModal({ kind: "moderation" })}>
              <ShieldCheck size={13} />
              Модерация
            </button>
          )}
        </nav>
        <span className="footer-copyright">
          © {new Date().getFullYear()} Потеряшки МАИ
        </span>
      </div>
    </footer>
  );
}
