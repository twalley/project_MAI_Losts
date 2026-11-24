import { useEffect, useRef, useState } from "react";
import {
  api,
  type PostPage,
  type PostScope,
  type PostStats,
} from "../api/client";
import type { Filters } from "../data";

const emptyStats: PostStats = { total: 0, activeTotal: 0, categories: {} };
const emptyPage: PostPage = { items: [], total: 0, page: 0, pageSize: 6 };

export function usePostFeed(
  filters: Filters,
  sort: string,
  scope: PostScope,
  viewer: string | undefined,
  enabled: boolean,
  refresh: number,
) {
  const [result, setResult] = useState<PostPage>(emptyPage);
  const [stats, setStats] = useState<PostStats>(emptyStats);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const generation = useRef(0);
  const controller = useRef<AbortController | null>(null);
  const busy = useRef(false);
  const key = JSON.stringify({ filters, sort, scope, viewer });

  useEffect(() => {
    const sequence = ++generation.current;
    const current = new AbortController();
    controller.current = current;
    setResult(emptyPage);
    setStats(emptyStats);
    setError("");
    busy.current = enabled;
    setLoading(enabled);
    if (!enabled) return () => current.abort();
    // Debounce typing and cancel the previous query when filters change.
    const timer = window.setTimeout(async () => {
      try {
        const [page, counts] = await Promise.all([
          api.getPosts({ filters, sort, scope }, current.signal),
          api.postStats(scope, current.signal),
        ]);
        if (sequence !== generation.current || current.signal.aborted) return;
        setResult(page);
        setStats(counts);
      } catch (error) {
        if (!current.signal.aborted && sequence === generation.current)
          setError(
            error instanceof Error
              ? error.message
              : "Не удалось загрузить объявления",
          );
      } finally {
        if (sequence === generation.current && !current.signal.aborted) {
          busy.current = false;
          setLoading(false);
        }
      }
    }, 200);
    return () => {
      window.clearTimeout(timer);
      current.abort();
    };
  }, [key, enabled, refresh]);

  async function loadMore() {
    if (busy.current || result.page * result.pageSize >= result.total) return;
    const sequence = generation.current;
    busy.current = true;
    setLoading(true);
    setError("");
    try {
      const page = await api.getPosts(
        { filters, sort, scope, page: result.page + 1 },
        controller.current?.signal,
      );
      if (sequence !== generation.current) return;
      setResult((previous) => ({
        ...page,
        items: [
          ...previous.items,
          ...page.items.filter(
            (item) =>
              !previous.items.some((existing) => existing.id === item.id),
          ),
        ],
      }));
    } catch (error) {
      if (
        sequence === generation.current &&
        !controller.current?.signal.aborted
      )
        setError(
          error instanceof Error
            ? error.message
            : "Не удалось загрузить следующую страницу",
        );
    } finally {
      if (sequence === generation.current) {
        busy.current = false;
        setLoading(false);
      }
    }
  }
  return {
    ...result,
    stats,
    loading,
    error,
    loadMore,
    hasMore: result.page * result.pageSize < result.total,
  };
}
