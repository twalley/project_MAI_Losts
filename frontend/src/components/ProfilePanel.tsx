import type React from "react";
import type { Page, ModalState } from "../types";

import { ChevronRight, GraduationCap, LogOut, Send } from "lucide-react";

import { PaperSymbol } from "./PaperSymbol";

import { type Post, type User } from "../data";

type Props = {
  user: User;
  myPosts: Post[];
  saved: string[];
  closeModal: () => void;
  go: (next: Page) => void;
  setModal: React.Dispatch<React.SetStateAction<ModalState>>;
  onLogout: () => Promise<void>;
};

export function ProfilePanel({
  user,
  myPosts,
  saved,
  closeModal,
  go,
  setModal,
  onLogout,
}: Props) {
  return (
    <div className="profile-content">
      <div className="profile-cover">
        <span className="profile-cover-label">Ваш уголок в кампусе</span>
        <span className="profile-cover-plane" aria-hidden="true">
          <Send size={54} strokeWidth={1} />
        </span>
      </div>
      <span className="profile-avatar">{user.name.charAt(0)}</span>
      <h3>{user.name}</h3>
      <p className="muted">{user.email}</p>
      <span className="status-pill">
        <GraduationCap size={12} />
        Участник сообщества МАИ
      </span>
      <div className="profile-stats">
        <div>
          <strong>{myPosts.length}</strong>
          <span>моих объявлений</span>
        </div>
        <div>
          <strong>{saved.length}</strong>
          <span>в избранном</span>
        </div>
      </div>
      <div className="profile-menu">
        <button
          onClick={() => {
            closeModal();
            go("mine");
          }}
        >
          <PaperSymbol kind="notes" />
          Мои объявления<span>{myPosts.length}</span>
          <ChevronRight size={16} />
        </button>
        <button
          onClick={() => {
            closeModal();
            go("saved");
          }}
        >
          <PaperSymbol kind="bookmark" />
          Избранное<span>{saved.length}</span>
          <ChevronRight size={16} />
        </button>
        <button onClick={() => setModal({ kind: "messages" })}>
          <PaperSymbol kind="chat" />
          Сообщения
          <ChevronRight size={16} />
        </button>
        <button onClick={() => setModal({ kind: "searches" })}>
          <PaperSymbol kind="search" />
          Сохранённые поиски
          <ChevronRight size={16} />
        </button>
        <button
          onClick={() =>
            setModal({ kind: "planned", feature: "notifications" })
          }
        >
          <PaperSymbol kind="bell" />
          Уведомления <span className="planned-tag">Планируется</span>
          <ChevronRight size={16} />
        </button>
        {user.role === "admin" && (
          <button onClick={() => setModal({ kind: "moderation" })}>
            <PaperSymbol kind="shield" />
            Модерация
            <ChevronRight size={16} />
          </button>
        )}
      </div>
      <button className="button secondary full" onClick={() => void onLogout()}>
        <LogOut size={17} />
        Выйти
      </button>
    </div>
  );
}
