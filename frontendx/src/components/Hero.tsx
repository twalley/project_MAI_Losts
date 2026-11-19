import type React from "react";
import type { ModalState } from "../types";

import {
  ArrowUpRight,
  ArrowRight,
  MapPin,
  Plus,
  Search,
  X,
} from "lucide-react";

import { categoryIcons } from "../category-icons";
import { CampusBoard } from "./CampusBoard";

import { buildings, categories, type Filters, type Post } from "../data";

type Props = {
  setFilter: (key: keyof Filters, value: string | boolean) => void;
  query: string;
  feedRef: React.RefObject<HTMLElement | null>;
  setQuery: React.Dispatch<React.SetStateAction<string>>;
  filters: Filters;
  requireAuth: (action: () => void) => void;
  setModal: React.Dispatch<React.SetStateAction<ModalState>>;
  posts: Post[];
  openDetail: (id: string) => void;
};

export function Hero({
  setFilter,
  query,
  feedRef,
  setQuery,
  filters,
  requireAuth,
  setModal,
  posts,
  openDetail,
}: Props) {
  return (
    <section className="hero">
      <div className="container hero-inner">
        <div className="hero-copy">
          <h1>
            <span className="hero-serif">бюро находок</span>
            <br />
            <span>сообщества МАИ</span>
          </h1>
          <p>
            <span className="hero-question">
              Забыли наушники после пары? Нашли чужой пропуск?
              <br className="desktop-break" />
            </span>
            Поможем вещам вернуться к владельцам
          </p>
          <div className="hero-search-wrap">
            <form
              className="hero-search"
              onSubmit={(e) => {
                e.preventDefault();
                setFilter("query", query);
                feedRef.current?.scrollIntoView({ behavior: "smooth" });
              }}
            >
              <div className="search-query">
                <Search size={22} />
                <input
                  aria-label="Поиск по названию и описанию"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setFilter("query", e.target.value);
                  }}
                  placeholder="Что потерялось? Наушники, ключи, студенческий…"
                />
                <button
                  className="search-clear"
                  type="button"
                  aria-label="Очистить поиск"
                  onClick={() => {
                    setQuery("");
                    setFilter("query", "");
                  }}
                  hidden={!query}
                >
                  <X size={18} />
                </button>
              </div>
              <label className="search-location">
                <MapPin size={17} />
                <span className="location-caption">Где искать</span>
                <select
                  aria-label="Место поиска"
                  value={filters.building}
                  onChange={(e) => setFilter("building", e.target.value)}
                >
                  <option value="">Весь кампус МАИ</option>
                  {buildings.map((building) => (
                    <option key={building}>{building}</option>
                  ))}
                </select>
              </label>
              <button className="button primary" type="submit">
                Найти
                <ArrowRight size={17} />
              </button>
            </form>
          </div>
          <div className="hero-actions">
            <button
              className="button primary"
              onClick={() => {
                setFilter("type", "found");
                feedRef.current?.scrollIntoView({ behavior: "smooth" });
              }}
            >
              <Search size={17} />Я потерял вещь
            </button>
            <button
              className="button white"
              onClick={() => requireAuth(() => setModal({ kind: "create" }))}
            >
              <Plus size={17} />Я нашёл вещь
            </button>
          </div>
        </div>
        <CampusBoard posts={posts} onOpen={openDetail} />
      </div>

      <div className="hero-categories-wrap">
        <div className="container hero-categories">
          <span className="category-strip-caption">Что ищем?</span>
          {categories.map((category) => {
            const Icon = categoryIcons[category];
            return (
              <button
                key={category}
                className={filters.category === category ? "selected" : ""}
                data-category={category}
                aria-pressed={filters.category === category}
                onClick={() => {
                  setFilter(
                    "category",
                    filters.category === category ? "" : category,
                  );
                  feedRef.current?.scrollIntoView({ behavior: "smooth" });
                }}
              >
                <Icon size={18} strokeWidth={1.5} />
                {category}
                <ArrowUpRight size={13} />
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
