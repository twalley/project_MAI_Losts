import type React from "react";
import type { Page, ModalState } from "../types";

import {
  ArrowRight,
  Bookmark,
  Clock3,
  HandHeart,
  MapPin,
  Package,
  Search,
  Pencil,
} from "lucide-react";

import { PostImage } from "./PostImage";
import { categoryIcons } from "../category-icons";

import {
  formatDate,
  withoutTrailingPeriods,
  statusLabels,
  type Post,
  type Status,
} from "../data";

type Props = {
  post: Post;
  openDetail: (id: string) => void;
  saved: string[];
  toggleSaved: (id: string) => void;
  page: Page;
  setModal: React.Dispatch<React.SetStateAction<ModalState>>;
  changeStatus: (post: Post, status: Status) => void;
};

export function PostCard({
  post,
  openDetail,
  saved,
  toggleSaved,
  page,
  setModal,
  changeStatus,
}: Props) {
  const Icon = categoryIcons[post.category] || Package;
  return (
    <article key={post.id} className="post-card" data-category={post.category}>
      <div className="card-image">
        <button
          className="image-open"
          onClick={() => openDetail(post.id)}
          aria-label={`Открыть: ${post.title}`}
        >
          <PostImage post={post} />
        </button>
        <span className={`type-badge ${post.type}`}>
          {post.type === "found" ? (
            <HandHeart size={13} />
          ) : (
            <Search size={13} />
          )}
          {post.type === "found" ? "Нашёл" : "Потерял"}
        </span>
        <button
          className={`save-button ${saved.includes(post.id) ? "is-saved" : ""}`}
          aria-label={
            saved.includes(post.id)
              ? `Убрать из избранного: ${post.title}`
              : `В избранное: ${post.title}`
          }
          aria-pressed={saved.includes(post.id)}
          onClick={() => toggleSaved(post.id)}
        >
          <Bookmark
            size={17}
            fill={saved.includes(post.id) ? "currentColor" : "none"}
          />
        </button>
        {post.images.length > 1 && (
          <span className="photo-count">1 / {post.images.length}</span>
        )}
      </div>
      <div className="card-body">
        <button
          className="mobile-card-save"
          aria-label={
            saved.includes(post.id)
              ? `Убрать из избранного: ${post.title}`
              : `В избранное: ${post.title}`
          }
          aria-pressed={saved.includes(post.id)}
          onClick={() => toggleSaved(post.id)}
        >
          <Bookmark
            size={18}
            fill={saved.includes(post.id) ? "currentColor" : "none"}
          />
        </button>
        <div className="card-category">
          <Icon size={13} />
          <span className="card-category-name">{post.category}</span>
          <span className={`card-type-label ${post.type}`}>
            {post.type === "found" ? "Нашёл" : "Потерял"}
          </span>
          {post.status !== "active" && (
            <span className="closed-label">{statusLabels[post.status]}</span>
          )}
        </div>
        <button className="card-title" onClick={() => openDetail(post.id)}>
          {post.title}
        </button>
        <p className="card-description">
          {withoutTrailingPeriods(post.description)}
        </p>
        <div className="card-location">
          <MapPin size={14} />
          <span className="card-location-full">
            {post.building}
            {post.floor
              ? post.floor !== "0"
                ? ` · ${post.floor} этаж`
                : " · территория"
              : ""}
          </span>
          <span className="card-location-compact" title={post.building}>
            {post.building.split(" (")[0]}
            {post.floor
              ? post.floor !== "0"
                ? ` · ${post.floor} этаж`
                : " · территория"
              : ""}
          </span>
        </div>
        <div className="card-bottom">
          <span>
            <Clock3 size={13} />
            {formatDate(post.date)}, {post.time}
          </span>
          <button
            onClick={() => openDetail(post.id)}
            aria-label={`Подробнее: ${post.title}`}
          >
            <ArrowRight size={17} />
          </button>
        </div>
        {page === "mine" && (
          <div className="card-owner">
            <button onClick={() => setModal({ kind: "create", edit: post.id })}>
              <Pencil size={13} />
              Изменить
            </button>
            <select
              aria-label={`Статус: ${post.title}`}
              value={post.status}
              onChange={(e) => changeStatus(post, e.target.value as Status)}
            >
              {Object.entries(statusLabels).map(([value, label]) => (
                <option value={value} key={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
    </article>
  );
}
