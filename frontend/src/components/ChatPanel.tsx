import { useEffect, useRef, useState } from "react";
import { Check, Send, ShieldCheck } from "lucide-react";
import { api, type Conversation, type Message } from "../api/client";
import type { User } from "../data";
import { PostImage } from "./PostImage";
import { EmptyState } from "./EmptyState";

export function ChatPanel({
  user,
  initialId,
  onOpenPost,
}: {
  user: User;
  initialId?: number;
  onOpenPost: (id: string) => void;
}) {
  const [threads, setThreads] = useState<Conversation[]>([]);
  const [active, setActive] = useState<number | null>(initialId ?? null);
  const activeRef = useRef(active);
  activeRef.current = active;
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [older, setOlder] = useState(false);
  const [moreThreads, setMoreThreads] = useState(false);
  const [threadPage, setThreadPage] = useState(0);
  const threadPageRef = useRef(threadPage);
  threadPageRef.current = threadPage;
  const end = useRef<HTMLDivElement>(null);
  const historyComplete = useRef(false);
  const current = threads.find((thread) => thread.conversationId === active);
  useEffect(() => {
    let alive = true;
    let busy = false;
    async function refresh() {
      if (busy || document.hidden) return;
      busy = true;
      try {
        const result = await api.conversations();
        if (!alive) return;
        setThreads((previous) => [
          ...result.items,
          ...previous.filter(
            (thread) =>
              !result.items.some(
                (item) => item.conversationId === thread.conversationId,
              ),
          ),
        ]);
        if (threadPageRef.current === 0) setMoreThreads(result.hasMore);
        setError("");
        if (activeRef.current === null && result.items.length)
          setActive(result.items[0].conversationId);
      } catch (error) {
        if (alive)
          setError(
            error instanceof Error
              ? error.message
              : "Не удалось загрузить диалоги",
          );
      } finally {
        busy = false;
      }
    }
    void refresh();
    const timer = window.setInterval(() => void refresh(), 5000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, []);
  useEffect(() => {
    if (active === null) return;
    let alive = true;
    let busy = false;
    setMessages([]);
    setDraft("");
    setOlder(false);
    historyComplete.current = false;
    async function refresh() {
      if (busy || document.hidden) return;
      busy = true;
      try {
        const result = await api.messages(active!);
        if (!alive) return;
        setMessages((previous) => {
          const existing = new Map(
            previous.map((message) => [message.messageId, message]),
          );
          result.items.forEach((message) =>
            existing.set(message.messageId, message),
          );
          return [...existing.values()].sort(
            (a, b) => a.messageId - b.messageId,
          );
        });
        setOlder(result.hasMore && !historyComplete.current);
        setError("");
      } catch (error) {
        if (alive)
          setError(
            error instanceof Error
              ? error.message
              : "Не удалось загрузить сообщения",
          );
      } finally {
        busy = false;
      }
    }
    void refresh();
    const timer = window.setInterval(() => void refresh(), 3000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [active]);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [messages.at(-1)?.messageId]);
  async function loadOlder() {
    if (active === null || !messages.length) return;
    const target = active;
    try {
      const result = await api.messages(target, messages[0].messageId);
      if (activeRef.current !== target) return;
      setMessages((previous) => [...result.items, ...previous]);
      historyComplete.current = !result.hasMore;
      setOlder(result.hasMore);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Не удалось загрузить историю",
      );
    }
  }
  return (
    <div className="chat-layout">
      {error && (
        <p role="alert" className="form-error span-two">
          {error}
        </p>
      )}
      <aside className="chat-list" aria-label="Мои диалоги">
        {threads.length ? (
          threads.map((thread) => (
            <button
              key={thread.conversationId}
              className={active === thread.conversationId ? "active" : ""}
              onClick={() => setActive(thread.conversationId)}
            >
              <PostImage post={thread.post} compact />
              <span>
                <strong>{thread.partnerName}</strong>
                <small>{thread.post.title}</small>
                <small>{thread.lastMessage || "Начните разговор"}</small>
              </span>
            </button>
          ))
        ) : (
          <p className="muted">
            Выберите объявление и нажмите «Написать автору»
          </p>
        )}
        {moreThreads && (
          <button
            onClick={async () => {
              try {
                const next = threadPage + 1;
                const result = await api.conversations(next);
                setThreads((previous) => [
                  ...previous,
                  ...result.items.filter(
                    (thread) =>
                      !previous.some(
                        (item) => item.conversationId === thread.conversationId,
                      ),
                  ),
                ]);
                setThreadPage(next);
                setMoreThreads(result.hasMore);
              } catch (error) {
                setError(
                  error instanceof Error ? error.message : "Ошибка загрузки",
                );
              }
            }}
          >
            Ещё диалоги
          </button>
        )}
      </aside>
      <div className="chat-conversation">
        {active !== null ? (
          <>
            <div className="chat-heading">
              <strong>
                {current?.partnerName || "Переписка по объявлению"}
              </strong>
              {current && (
                <button onClick={() => onOpenPost(current.post.id)}>
                  {current.post.title}
                </button>
              )}
            </div>
            <div
              className="chat-messages"
              role="log"
              aria-label="История сообщений"
            >
              {older && (
                <button
                  className="text-button"
                  onClick={() => void loadOlder()}
                >
                  Загрузить предыдущие сообщения
                </button>
              )}
              {!messages.length && (
                <div className="chat-welcome">
                  <ShieldCheck size={23} />
                  <p>
                    Уточните особые приметы вещи. Не отправляйте коды, пароли и
                    банковские данные
                  </p>
                </div>
              )}
              {messages.map((message) => (
                <div
                  key={message.messageId}
                  className={`chat-bubble ${String(message.senderId) === user.id ? "outgoing" : "incoming"}`}
                >
                  <p>{message.text}</p>
                  <small>
                    {new Date(message.createdAt).toLocaleDateString("ru-RU", {
                      day: "numeric",
                      month: "short",
                    })}{" "}
                    ·{" "}
                    {new Date(message.createdAt).toLocaleTimeString("ru-RU", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                    {String(message.senderId) === user.id && (
                      <Check size={12} aria-label="Сохранено на сервере" />
                    )}
                  </small>
                </div>
              ))}
              <div ref={end} />
            </div>
            {current?.post.isDeleted ? (
              <p className="muted">
                Объявление удалено — история доступна для чтения
              </p>
            ) : (
              <form
                className="chat-compose"
                onSubmit={async (event) => {
                  event.preventDefault();
                  if (!draft.trim() || sending) return;
                  setSending(true);
                  const target = active;
                  try {
                    const message = await api.sendMessage(target, draft.trim());
                    if (activeRef.current === target) {
                      setMessages((previous) =>
                        [
                          ...previous.filter(
                            (item) => item.messageId !== message.messageId,
                          ),
                          message,
                        ].sort((a, b) => a.messageId - b.messageId),
                      );
                      setDraft("");
                    }
                    setError("");
                    setThreads((previous) =>
                      previous.map((thread) =>
                        thread.conversationId === target
                          ? { ...thread, lastMessage: message.text }
                          : thread,
                      ),
                    );
                  } catch (error) {
                    setError(
                      error instanceof Error
                        ? error.message
                        : "Сообщение не отправлено",
                    );
                  } finally {
                    setSending(false);
                  }
                }}
              >
                <input
                  aria-label="Текст сообщения"
                  maxLength={2000}
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder="Напишите сообщение…"
                  disabled={sending}
                />
                <button
                  className="button primary"
                  type="submit"
                  aria-label="Отправить сообщение"
                  disabled={sending || !draft.trim()}
                >
                  <Send size={18} />
                </button>
              </form>
            )}
          </>
        ) : (
          <EmptyState
            title="Начните разговор"
            text="Выберите диалог слева или откройте объявление"
          />
        )}
      </div>
    </div>
  );
}
