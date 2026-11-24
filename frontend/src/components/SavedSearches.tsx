import { useEffect, useState } from "react";
import { Bookmark, Search, Trash2 } from "lucide-react";
import { api, type SavedSearch } from "../api/client";
import type { Filters } from "../data";

export function SavedSearches({
  filters,
  onApply,
}: {
  filters: Filters;
  onApply: (filters: Filters) => void;
}) {
  const [items, setItems] = useState<SavedSearch[]>([]);
  const [title, setTitle] = useState(
    filters.query || filters.category || "Мой поиск",
  );
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    let current = true;
    api
      .searches()
      .then((values) => {
        if (current) setItems(values);
      })
      .catch((error) => {
        if (current) setError(error.message);
      });
    return () => {
      current = false;
    };
  }, []);
  return (
    <div className="saved-searches">
      <p className="muted">
        Сохраните текущие фильтры, чтобы вернуться к поиску позже. Уведомления о
        совпадениях планируются
      </p>
      <form
        className="feature-form"
        onSubmit={async (event) => {
          event.preventDefault();
          setLoading(true);
          setError("");
          try {
            const item = await api.saveSearch(title.trim(), filters);
            setItems((previous) => [item, ...previous]);
          } catch (error) {
            setError(
              error instanceof Error
                ? error.message
                : "Не удалось сохранить поиск",
            );
          } finally {
            setLoading(false);
          }
        }}
      >
        <label>
          Название поиска
          <input
            name="search-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            required
            maxLength={100}
          />
        </label>
        <div className="search-summary">
          {[
            filters.query,
            filters.category,
            filters.building,
            filters.floor ? `${filters.floor} этаж` : "",
            filters.period ? `За ${filters.period} дн` : "",
          ]
            .filter(Boolean)
            .join(" · ") || "Все объявления кампуса"}
        </div>
        <button
          className="button primary"
          type="submit"
          disabled={loading || !title.trim()}
        >
          <Bookmark size={17} />
          Сохранить текущий поиск
        </button>
      </form>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <ul className="saved-search-list">
        {items.map((item) => (
          <li key={item.id}>
            <div>
              <strong>{item.title}</strong>
              <small>
                {[
                  item.filters.query,
                  item.filters.category,
                  item.filters.building,
                ]
                  .filter(Boolean)
                  .join(" · ") || "Весь кампус"}
              </small>
            </div>
            <button
              className="button secondary"
              onClick={() => onApply(item.filters)}
            >
              <Search size={15} />
              Открыть
            </button>
            <button
              className="icon-button"
              aria-label={`Удалить поиск: ${item.title}`}
              onClick={async () => {
                try {
                  await api.deleteSearch(item.id);
                  setItems((previous) =>
                    previous.filter((search) => search.id !== item.id),
                  );
                } catch (error) {
                  setError(
                    error instanceof Error
                      ? error.message
                      : "Не удалось удалить поиск",
                  );
                }
              }}
            >
              <Trash2 size={17} />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
