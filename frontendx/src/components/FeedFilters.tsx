import type React from "react";
import type { ModalState } from "../types";

import {
  ArrowRight,
  ChevronDown,
  Clock3,
  LayoutGrid,
  MapPin,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from "lucide-react";

import { categoryIcons } from "../category-icons";

import {
  buildings,
  categories,
  emptyFilters,
  type Filters,
  type Post,
} from "../data";

type Props = {
  filterOpen: boolean;
  setFilterOpen: React.Dispatch<React.SetStateAction<boolean>>;
  filterCount: number;
  filters: Filters;
  setFilter: (key: keyof Filters, value: string | boolean) => void;
  posts: Post[];
  sort: string;
  setSort: React.Dispatch<React.SetStateAction<string>>;
  setFilters: React.Dispatch<React.SetStateAction<Filters>>;
  setQuery: React.Dispatch<React.SetStateAction<string>>;
  setModal: React.Dispatch<React.SetStateAction<ModalState>>;
};

export function FeedFilters({
  filterOpen,
  setFilterOpen,
  filterCount,
  filters,
  setFilter,
  posts,
  sort,
  setSort,
  setFilters,
  setQuery,
  setModal,
}: Props) {
  return (
    <aside className={`filter-sidebar ${filterOpen ? "filters-open" : ""}`}>
      <button
        className="filter-heading"
        onClick={() => setFilterOpen(!filterOpen)}
        aria-expanded={filterOpen}
      >
        <span>
          <SlidersHorizontal size={17} />
          Фильтры{filterCount > 0 && <i>{filterCount}</i>}
        </span>
        <ChevronDown className="mobile-chevron" size={17} />
      </button>
      <div className="filter-content">
        <div className="filter-group">
          <h3>Категория</h3>
          <button
            className={`category-filter ${!filters.category ? "active" : ""}`}
            onClick={() => setFilter("category", "")}
          >
            <LayoutGrid size={17} />
            <span>Все категории</span>
            <small>{posts.filter((p) => p.status === "active").length}</small>
          </button>
          {categories.map((category) => {
            const Icon = categoryIcons[category];
            return (
              <button
                key={category}
                className={`category-filter ${filters.category === category ? "active" : ""}`}
                onClick={() => setFilter("category", category)}
              >
                <Icon size={17} />
                <span>{category}</span>
                <small>
                  {
                    posts.filter(
                      (p) => p.category === category && p.status === "active",
                    ).length
                  }
                </small>
              </button>
            );
          })}
        </div>
        <div className="filter-group">
          <h3>
            <MapPin size={14} />
            Место
          </h3>
          <label className="sr-only" htmlFor="filter-building">
            Корпус
          </label>
          <select
            id="filter-building"
            value={filters.building}
            onChange={(e) => setFilter("building", e.target.value)}
          >
            <option value="">Любой корпус</option>
            {buildings.map((building) => (
              <option key={building}>{building}</option>
            ))}
          </select>
          <label className="sr-only" htmlFor="filter-floor">
            Этаж
          </label>
          <select
            id="filter-floor"
            value={filters.floor}
            onChange={(e) => setFilter("floor", e.target.value)}
          >
            <option value="">Любой этаж</option>
            <option value="0">Территория / улица</option>
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i} value={String(i + 1)}>
                {i + 1} этаж
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <h3>
            <Clock3 size={14} />
            Когда
          </h3>
          <label className="sr-only" htmlFor="filter-period">
            Период
          </label>
          <select
            id="filter-period"
            value={filters.period}
            onChange={(e) => setFilter("period", e.target.value)}
          >
            <option value="">За всё время</option>
            <option value="1">Сегодня</option>
            <option value="7">За последнюю неделю</option>
            <option value="30">За последний месяц</option>
          </select>
        </div>
        <div className="filter-group mobile-sort">
          <h3>Порядок объявлений</h3>
          <label className="sr-only" htmlFor="mobile-sort">
            Сортировка объявлений
          </label>
          <select
            id="mobile-sort"
            value={sort}
            onChange={(event) => setSort(event.target.value)}
          >
            <option value="new">Сначала новые</option>
            <option value="old">Сначала старые</option>
          </select>
        </div>
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={filters.activeOnly}
            onChange={(e) => setFilter("activeOnly", e.target.checked)}
          />
          <span>Только активные</span>
        </label>
        <button
          className="reset-button"
          onClick={() => {
            setFilters(emptyFilters);
            setQuery("");
          }}
        >
          Сбросить фильтры
          <X size={13} />
        </button>
      </div>
      <div className="sidebar-tip">
        <div className="tip-icon">
          <ShieldCheck size={23} />
        </div>
        <h3>Забота — в деталях</h3>
        <p>
          Убедитесь, что вещь отдаёте её владельцу. Попросите назвать особую
          примету
        </p>
        <button onClick={() => setModal({ kind: "safety" })}>
          Правила безопасности
          <ArrowRight size={14} />
        </button>
      </div>
    </aside>
  );
}
