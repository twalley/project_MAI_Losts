import type React from "react";
import { useEffect, useState } from "react";
import { api } from "../api/client";
import type { ModalState } from "../types";

import {
  Bookmark,
  ChevronRight,
  Clock3,
  Flag,
  HandHeart,
  Mail,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Pencil,
  ExternalLink,
  MessageCircle,
  Trash2,
} from "lucide-react";

import { PostImage } from "./PostImage";

import {
  formatDate,
  withoutTrailingPeriods,
  statusLabels,
  type Post,
  type User,
} from "../data";

type Props = {
  activePost: Post;
  activePhoto: number;
  saved: string[];
  toggleSaved: (id: string) => void;
  setActivePhoto: React.Dispatch<React.SetStateAction<number>>;
  setModal: React.Dispatch<React.SetStateAction<ModalState>>;
  requireAuth: (action: () => void) => void;
  openDetail: (id: string) => void;
  setContactShown: React.Dispatch<React.SetStateAction<boolean>>;
  contactShown: boolean;
  revealContacts: boolean;
  user: User | null;
  onChat: () => void;
};

export function PostDetail({
  activePost,
  activePhoto,
  saved,
  toggleSaved,
  setActivePhoto,
  setModal,
  requireAuth,
  openDetail,
  setContactShown,
  contactShown,
  revealContacts,
  user,
  onChat,
}: Props) {
  const [matches, setMatches] = useState<Post[]>([]);
  useEffect(() => {
    const controller = new AbortController();
    api
      .matches(activePost.id, controller.signal)
      .then(setMatches)
      .catch(() => {});
    return () => controller.abort();
  }, [activePost.id]);
  const [contact, setContact] = useState<{
    email: string;
    phone: string | null;
    telegram: string | null;
  } | null>(null);
  const [contactError, setContactError] = useState("");
  const [contactLoading, setContactLoading] = useState(false);
  async function loadContacts() {
    setContactLoading(true);
    setContactError("");
    try {
      setContact(await api.contacts(activePost.id));
      setContactShown(true);
    } catch (error) {
      setContactError(
        error instanceof Error ? error.message : "Не удалось получить контакты",
      );
    } finally {
      setContactLoading(false);
    }
  }
  useEffect(() => {
    if (revealContacts) void loadContacts();
  }, [revealContacts]);
  return (
    <div className="detail">
      <div className="detail-main">
        <div className="detail-photo">
          <PostImage post={activePost} index={activePhoto} />
          <span className={`type-badge ${activePost.type}`}>
            {activePost.type === "found" ? (
              <HandHeart size={14} />
            ) : (
              <Search size={14} />
            )}
            {activePost.type === "found" ? "Нашёл" : "Потерял"}
          </span>
          <button
            className={`save-button ${saved.includes(activePost.id) ? "is-saved" : ""}`}
            aria-label="Сохранить объявление"
            aria-pressed={saved.includes(activePost.id)}
            onClick={() => toggleSaved(activePost.id)}
          >
            <Bookmark
              size={20}
              fill={saved.includes(activePost.id) ? "currentColor" : "none"}
            />
          </button>
        </div>
        {activePost.images.length > 1 && (
          <div className="photo-thumbs">
            {activePost.images.map((src, i) => (
              <button
                className={i === activePhoto ? "active" : ""}
                key={i}
                onClick={() => setActivePhoto(i)}
                aria-label={`Посмотреть фото ${i + 1}`}
              >
                <img src={src} alt={`Фото ${i + 1}`} />
              </button>
            ))}
          </div>
        )}
        <div className="detail-meta">
          <span>{activePost.category}</span>
          <span className={`status-pill ${activePost.status}`}>
            {statusLabels[activePost.status]}
          </span>
        </div>
        <h2>{activePost.title}</h2>
        <p className="detail-description">
          {withoutTrailingPeriods(activePost.description)}
        </p>
        <div className="detail-facts">
          <div>
            <MapPin size={18} />
            <span>
              <small>Место</small>
              {activePost.building},{" "}
              {activePost.floor
                ? activePost.floor === "0"
                  ? "территория"
                  : `${activePost.floor} этаж`
                : "Этаж не указан"}
              {activePost.room && ` · ${activePost.room}`}
            </span>
          </div>
          <div>
            <Clock3 size={18} />
            <span>
              <small>Дата и время</small>
              {new Date(`${activePost.date}T12:00:00`).toLocaleDateString(
                "ru-RU",
                {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                },
              )}
              , около {activePost.time}
            </span>
          </div>
        </div>
      </div>
      <aside className="detail-aside">
        <div className="author-card">
          <span className="author-avatar">{activePost.author.charAt(0)}</span>
          <h3>{activePost.author}</h3>
          <span className="author-caption">Участник сообщества МАИ</span>
          <button className="button secondary full" onClick={onChat}>
            <MessageCircle size={17} />
            {activePost.authorId === user?.id
              ? "Открыть сообщения"
              : "Написать автору"}
          </button>
          <button
            className="button primary full"
            disabled={contactLoading}
            onClick={() =>
              requireAuth(() => {
                if (revealContacts) void loadContacts();
                else
                  setModal({
                    kind: "detail",
                    id: activePost.id,
                    revealContacts: true,
                  });
              })
            }
          >
            <Mail size={16} />
            {contactLoading
              ? "Загружаем…"
              : contactShown
                ? "Контакты открыты"
                : "Показать контакты"}
          </button>
          {contactError && (
            <p role="alert" className="form-error">
              {contactError}
            </p>
          )}
          {contactShown && contact && (
            <div className="contact-details">
              <a href={`mailto:${contact.email}`}>
                <Mail size={14} />
                {contact.email}
              </a>
              {contact.phone && (
                <a href={`tel:${contact.phone.replace(/[^+\d]/g, "")}`}>
                  {contact.phone}
                </a>
              )}
              {contact.telegram && (
                <a
                  href={`https://t.me/${contact.telegram}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  @{contact.telegram}
                  <ExternalLink size={12} />
                </a>
              )}
            </div>
          )}
        </div>
        {activePost.type === "found" && activePost.storageLocation && (
          <div className="storage-location">
            <MapPin size={18} />
            <div>
              <strong>Где сейчас находится вещь</strong>
              <p>{withoutTrailingPeriods(activePost.storageLocation)}</p>
            </div>
          </div>
        )}
        <div className="notice vertical">
          <ShieldCheck size={23} />
          <strong>Проверьте особую примету</strong>
          <span>
            Не передавайте вещи и деньги, пока не убедитесь в принадлежности.
            Встречайтесь на территории МАИ
          </span>
        </div>
        {activePost.authorId === user?.id && (
          <button
            className="button secondary full"
            onClick={() => setModal({ kind: "create", edit: activePost.id })}
          >
            <Pencil size={16} />
            Редактировать
          </button>
        )}
        {activePost.authorId === user?.id && (
          <button
            className="text-button danger"
            onClick={() => setModal({ kind: "delete", id: activePost.id })}
          >
            <Trash2 size={16} />
            Удалить объявление
          </button>
        )}
        <button
          className="report-button"
          onClick={() =>
            requireAuth(() => {
              setModal({ kind: "report", id: activePost.id });
            })
          }
        >
          <Flag size={14} />
          Пожаловаться
        </button>
      </aside>
      {matches.length > 0 && (
        <div className="match-section">
          <h3>
            <Sparkles size={18} />
            Возможно, это совпадение
          </h3>
          <p>
            Подобрали объявления по категории, названию, месту и дате.
            Совпадение нужно проверить
          </p>
          <div className="match-list">
            {matches.map((post) => (
              <button key={post.id} onClick={() => openDetail(post.id)}>
                <PostImage post={post} compact />
                <span>
                  <strong>{post.title}</strong>
                  <small>
                    {post.building} · {formatDate(post.date)}
                  </small>
                </span>
                <ChevronRight size={18} />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
