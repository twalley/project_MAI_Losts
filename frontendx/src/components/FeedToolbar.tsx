import type React from "react";
import { ArrowDown, HandHeart, LayoutGrid, List, Search } from "lucide-react";

import { type Filters, type Post } from "../data";

type Props = {
  filters: Filters;
  setFilter: (key: keyof Filters, value: string | boolean) => void;
  posts: Post[];
  sort: string;
  setSort: React.Dispatch<React.SetStateAction<string>>;
  view: "grid" | "list";
  setView: React.Dispatch<React.SetStateAction<"grid" | "list">>;
};

export function FeedToolbar({
  filters,
  setFilter,
  posts,
  sort,
  setSort,
  view,
  setView,
}: Props) {
  return (
    <div className="feed-toolbar">
      <div className="tabs" role="group" aria-label="Тип объявления">
        {[
          ["all", "Все объявления"],
          ["found", "Нашли"],
          ["lost", "Потеряли"],
        ].map(([key, label]) => (
          <button
            key={key}
            className={filters.type === key ? "active" : ""}
            aria-pressed={filters.type === key}
            onClick={() => setFilter("type", key)}
          >
            {key === "found" ? (
              <HandHeart size={16} />
            ) : key === "lost" ? (
              <Search size={15} />
            ) : null}
            {label}
            {key === "all" && (
              <span>{posts.filter((p) => p.status === "active").length}</span>
            )}
          </button>
        ))}
      </div>
      <div className="sort-and-view">
        <label className="sort-label">
          <ArrowDown size={14} />
          <select
            aria-label="Сортировка"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="new">Сначала новые</option>
            <option value="old">Сначала старые</option>
          </select>
        </label>
        <div className="view-toggle">
          <button
            className={view === "grid" ? "active" : ""}
            onClick={() => setView("grid")}
            aria-label="Показать сеткой"
            aria-pressed={view === "grid"}
          >
            <LayoutGrid size={16} />
          </button>
          <button
            className={view === "list" ? "active" : ""}
            onClick={() => setView("list")}
            aria-label="Показать списком"
            aria-pressed={view === "list"}
          >
            <List size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
