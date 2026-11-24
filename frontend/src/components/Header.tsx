import type React from "react";
import type { Page, ModalState } from "../types";

import {
  Bell,
  Bookmark,
  Menu,
  Plus,
  UserRound,
  X,
  MessageCircle,
} from "lucide-react";

import { BrandMark, BrandName } from "./Brand";

import { type User } from "../data";

type Props = {
  go: (next: Page) => void;
  navOpen: boolean;
  page: Page;
  requireAuth: (action: () => void) => void;
  setNavOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setModal: React.Dispatch<React.SetStateAction<ModalState>>;
  saved: string[];
  user: User | null;
};

export function Header({
  go,
  navOpen,
  page,
  requireAuth,
  setNavOpen,
  setModal,
  saved,
  user,
}: Props) {
  return (
    <header className="site-header">
      <div className="container header-inner">
        <button
          className="brand"
          onClick={() => go("feed")}
          aria-label="Потеряшки МАИ — на главную"
        >
          <BrandMark />
          <BrandName />
        </button>
        <nav
          className={navOpen ? "main-nav is-open" : "main-nav"}
          aria-label="Основная навигация"
        >
          <button
            className={page === "feed" ? "active" : ""}
            onClick={() => go("feed")}
          >
            Все объявления
          </button>
          <button
            className={page === "mine" ? "active" : ""}
            onClick={() => go("mine")}
          >
            Мои объявления
          </button>
          <button
            onClick={() => {
              setNavOpen(false);
              setModal({ kind: "rules" });
            }}
          >
            Как это работает
          </button>
          <button
            className="mobile-compose-link"
            onClick={() => {
              setNavOpen(false);
              requireAuth(() => setModal({ kind: "create" }));
            }}
          >
            <Plus size={17} />
            Подать объявление
          </button>
        </nav>
        <div className="header-actions">
          <button
            className={`icon-button saved-nav ${page === "saved" ? "active" : ""}`}
            onClick={() => go("saved")}
            aria-label="Избранное"
          >
            <Bookmark size={20} />
            {saved.length > 0 && <i>{saved.length}</i>}
          </button>
          <button
            className="icon-button notifications-button"
            onClick={() =>
              setModal({ kind: "planned", feature: "notifications" })
            }
            aria-label="Уведомления"
          >
            <Bell size={20} />
          </button>
          {user && (
            <button
              className="icon-button"
              aria-label="Сообщения"
              onClick={() => requireAuth(() => setModal({ kind: "messages" }))}
            >
              <MessageCircle size={20} />
            </button>
          )}
          <span className="header-separator" />
          <button
            className="login-button"
            aria-label={user ? "Личный кабинет" : "Войти"}
            onClick={() => {
              setModal({ kind: user ? "profile" : "login" });
            }}
          >
            <UserRound size={19} />
            <span>{user ? user.name.split(" ")[0] : "Войти"}</span>
          </button>
          <button
            className="button primary header-create"
            onClick={() => requireAuth(() => setModal({ kind: "create" }))}
          >
            <Plus size={17} />
            Подать объявление
          </button>
          <button
            className="icon-button mobile-menu"
            aria-label="Открыть меню"
            aria-expanded={navOpen}
            onClick={() => setNavOpen(!navOpen)}
          >
            {navOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>
    </header>
  );
}
