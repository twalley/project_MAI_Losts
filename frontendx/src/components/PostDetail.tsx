import type React from "react";
import type { ModalState } from "../types";
import { isApiMode } from "../config";

import {
  Bookmark,
  ChevronRight,
  Clock3,
  Flag,
  HandHeart,
  Mail,
  MapPin,
  MessageCircle,
  Search,
  ShieldCheck,
  Sparkles,
  Pencil,
  ExternalLink,
} from "lucide-react";

import { PostImage } from "./PostImage";

import {
  findMatches,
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
  user: User | null;
  posts: Post[];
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
  user,
  posts,
}: Props) {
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
          <span className="author-caption">
            {activePost.authorId === "seed"
              ? "Демонстрационный автор"
              : isApiMode
                ? "Участник сообщества МАИ"
                : "Участник · демоаккаунт"}
          </span>
          <button
            className="button secondary full"
            onClick={() => setModal({ kind: "planned", feature: "messages" })}
          >
            <MessageCircle size={17} />
            Чат на сайте <span className="planned-tag">Планируется</span>
          </button>
          <button
            className="button primary full"
            onClick={() =>
              requireAuth(() => {
                openDetail(activePost.id);
                setContactShown(true);
              })
            }
          >
            <Mail size={16} />
            {contactShown ? "Контакты открыты" : "Показать контакты"}
          </button>
          {contactShown && (
            <div className="contact-details">
              {activePost.authorId === "seed" ? (
                <p>Это пример объявления. Контакты автора вымышлены</p>
              ) : (
                <>
                  <a href={`mailto:${activePost.email}`}>
                    <Mail size={14} />
                    {activePost.email}
                  </a>
                  {activePost.phone && (
                    <a href={`tel:${activePost.phone.replace(/[^+\d]/g, "")}`}>
                      {activePost.phone}
                    </a>
                  )}
                  {activePost.telegram && (
                    <a
                      href={`https://t.me/${activePost.telegram}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      @{activePost.telegram}
                      <ExternalLink size={12} />
                    </a>
                  )}
                </>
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
        <button
          className="report-button"
          onClick={() =>
            requireAuth(() => {
              setModal({ kind: "planned", feature: "report" });
            })
          }
        >
          <Flag size={14} />
          Пожаловаться
        </button>
      </aside>
      {findMatches(activePost, posts).length > 0 && (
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
            {findMatches(activePost, posts).map((post) => (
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
