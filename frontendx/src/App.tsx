import { PostCard } from "./components/PostCard";
import { Header } from "./components/Header";
import { Hero } from "./components/Hero";
import { FeedToolbar } from "./components/FeedToolbar";
import { FeedFilters } from "./components/FeedFilters";
import { HowSection } from "./components/HowSection";
import { Footer } from "./components/Footer";
import { PostDetail } from "./components/PostDetail";
import { ProfilePanel } from "./components/ProfilePanel";
import type { Page, ModalState } from "./types";
import { apiBaseUrl, isApiMode } from "./config";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Bell,
  Check,
  ChevronDown,
  ChevronLeft,
  GraduationCap,
  Plus,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { EmptyState } from "./components/EmptyState";
import { Modal } from "./components/Modal";
import { PostForm } from "./components/PostForm";

import { LoginFlow } from "./components/LoginFlow";
import { isMaiEmail } from "./auth";
import { HowItWorks } from "./components/HowItWorks";
import { SafetyRules } from "./components/SafetyRules";

import { PlannedFeature, plannedFeatures } from "./components/PlannedFeature";
import { comparePublished } from "./api/contract";
import { createApiClient } from "./api/client";

import {
  emptyFilters,
  filterPosts,
  findMatches,
  initialPosts,
  migratePosts,
  withoutTrailingPeriods,
  type Filters,
  type Post,
  type Status,
  type User,
} from "./data";
import { useStored } from "./storage";

const plural = (n: number) =>
  n % 10 === 1 && n % 100 !== 11
    ? "объявление"
    : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)
      ? "объявления"
      : "объявлений";

function modalTitle(modal: NonNullable<ModalState>): string {
  switch (modal.kind) {
    case "login":
      return "С возвращением в МАИ";
    case "rules":
      return "Как это работает";
    case "safety":
      return "Безопасность";
    case "profile":
      return "Личный кабинет";
    case "detail":
      return "Объявление";
    case "create":
      return modal.edit
        ? "Редактировать объявление"
        : "Давайте поможем вещи найтись";
    case "planned":
      return plannedFeatures[modal.feature].title;
  }
}

export default function App() {
  const [localPosts, setPosts] = useStored<Post[]>(
    "posts-v1",
    initialPosts,
    migratePosts,
  );
  const [localUser, setUser] = useStored<User | null>("user", null, (value) =>
    value && isMaiEmail(value.email) ? value : null,
  );
  const [remotePosts, setRemotePosts] = useState<Post[]>([]);
  const [apiLoading, setApiLoading] = useState(false);
  const [apiError, setApiError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const posts = isApiMode ? remotePosts : localPosts;
  const user = isApiMode ? null : localUser;
  const [saved, setSaved] = useStored<string[]>("saved", []);

  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState<Page>("feed");
  const [modal, setModal] = useState<ModalState>(null);

  const [toast, setToast] = useState("");
  const [sort, setSort] = useState("new");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [filterOpen, setFilterOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [visible, setVisible] = useState(6);
  const [contactShown, setContactShown] = useState(false);
  const [activePhoto, setActivePhoto] = useState(0);

  const pendingAction = useRef<(() => void) | null>(null);
  const feedRef = useRef<HTMLElement>(null);
  const activePost =
    modal?.kind === "detail"
      ? posts.find((post) => post.id === modal.id)
      : undefined;

  useEffect(() => {
    if (!isApiMode) return;
    const controller = new AbortController();
    setApiLoading(true);
    setApiError("");
    async function load() {
      try {
        const values = await createApiClient(apiBaseUrl).getPosts(
          controller.signal,
        );
        if (!controller.signal.aborted) setRemotePosts(values);
      } catch (error) {
        if (!controller.signal.aborted)
          setApiError(
            error instanceof Error
              ? error.message
              : "Не удалось загрузить объявления",
          );
      } finally {
        if (!controller.signal.aborted) setApiLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [refresh]);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 4500);
    return () => clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    const handler = () =>
      setToast(
        "Не удалось сохранить данные: хранилище браузера заполнено или недоступно. Удалите лишние фото",
      );
    window.addEventListener("storage-error", handler);
    return () => window.removeEventListener("storage-error", handler);
  }, []);
  useEffect(() => {
    setVisible(6);
  }, [filters, page, sort]);
  function notify(message: string) {
    setToast(message);
  }
  function requireAuth(action: () => void) {
    if (user) action();
    else {
      pendingAction.current = action;
      setModal({ kind: "login" });
    }
  }
  function closeModal() {
    setModal(null);
    pendingAction.current = null;
  }
  function openDetail(id: string) {
    setActivePhoto(0);
    setContactShown(false);
    setModal({ kind: "detail", id });
  }
  function go(next: Page) {
    setPage(next);
    setNavOpen(false);
    setFilters(emptyFilters);
    setQuery("");
    if (next !== "feed")
      window.setTimeout(
        () =>
          feedRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          }),
        30,
      );
  }
  function setFilter(key: keyof Filters, value: string | boolean) {
    setFilters((previous) => ({ ...previous, [key]: value }));
  }

  function changeStatus(post: Post, status: Status) {
    if (isApiMode) {
      notify("Для изменения объявления нужен вход в аккаунт");
      return;
    }
    setPosts((previous) =>
      previous.map((item) =>
        item.id === post.id ? { ...item, status } : item,
      ),
    );

    notify("Статус объявления обновлён");
  }
  function toggleSaved(id: string) {
    setSaved((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id],
    );
  }
  function savePost(post: Post) {
    if (isApiMode)
      throw new Error(
        "Публикация станет доступна после подключения входа по коду",
      );
    const exists = posts.some((item) => item.id === post.id);
    setPosts((previous) =>
      exists
        ? previous.map((item) => (item.id === post.id ? post : item))
        : [post, ...previous],
    );

    setModal(null);
    setPage("mine");
    setFilters({ ...emptyFilters, activeOnly: false });
    const matches = findMatches(post, posts).length;
    notify(
      `${exists ? "Изменения сохранены" : "Объявление опубликовано"}${matches ? `. Есть похожие объявления: ${matches}` : ". Спасибо, что помогаете своим!"}`,
    );
  }
  function completeLogin(account: User) {
    setUser(account);
    setModal(null);
    notify("Вы вошли в демонстрационный аккаунт");
    const action = pendingAction.current;
    pendingAction.current = null;
    if (action) window.setTimeout(action, 0);
  }
  const results = useMemo(() => {
    let source = posts;
    if (page === "saved")
      source = source.filter((post) => saved.includes(post.id));
    if (page === "mine")
      source = source.filter((post) => post.authorId === user?.id);
    const filtered = filterPosts(source, filters);
    if (filtered.some((post) => !post.createdAt))
      return sort === "old" ? filtered.reverse() : filtered;
    return filtered.sort((a, b) => comparePublished(a, b, sort === "old"));
  }, [posts, filters, page, saved, user, sort]);
  const filterCount = [
    filters.category,
    filters.building,
    filters.floor,
    filters.period,
  ].filter(Boolean).length;
  const myPosts = posts.filter((post) => post.authorId === user?.id);

  return (
    <>
      <div className="university-bar">
        <div className="container">
          <span>
            <GraduationCap size={14} />
            Студенческий сервис Московского авиационного института
          </span>
          <button onClick={() => setModal({ kind: "safety" })}>
            <ShieldCheck size={13} />
            Помогаем друг другу безопасно
            <ArrowRight size={13} />
          </button>
        </div>
      </div>
      <Header
        go={go}
        navOpen={navOpen}
        page={page}
        requireAuth={requireAuth}
        setNavOpen={setNavOpen}
        setModal={setModal}
        saved={saved}
        user={user}
      />

      <main>
        {page === "feed" && (
          <Hero
            setFilter={setFilter}
            query={query}
            feedRef={feedRef}
            setQuery={setQuery}
            filters={filters}
            requireAuth={requireAuth}
            setModal={setModal}
            posts={posts}
            openDetail={openDetail}
          />
        )}

        <section
          className={`feed-section container ${page !== "feed" ? "inner-page" : ""}`}
          data-page={page}
          ref={feedRef}
        >
          {isApiMode && apiLoading && (
            <p className="api-feedback" role="status">
              Загружаем объявления…
            </p>
          )}
          {isApiMode && apiError && (
            <div className="api-feedback error" role="alert">
              <p>{apiError}</p>
              <button
                className="button secondary"
                onClick={() => setRefresh((value) => value + 1)}
              >
                Повторить
              </button>
            </div>
          )}
          {page === "saved" && (
            <p className="local-saved-note">
              Избранное сохраняется на этом устройстве
            </p>
          )}
          <div className="section-title">
            <div>
              {page !== "feed" && (
                <span className="section-kicker">ЛИЧНОЕ ПРОСТРАНСТВО</span>
              )}
              <h2>
                {page === "saved"
                  ? "Избранное"
                  : page === "mine"
                    ? "Мои объявления"
                    : "Объявления"}
                <span>{results.length}</span>
              </h2>
              {page === "mine" && (
                <p className="section-description">
                  Здесь ваши находки и поиски — обновляйте детали и отмечайте,
                  когда вещь найдётся
                </p>
              )}
              {page === "saved" && (
                <p className="section-description">
                  Объявления, которые вы сохранили, чтобы вернуться к ним позже
                </p>
              )}
            </div>
            {page === "feed" ? (
              <button
                className="text-button"
                onClick={() =>
                  setModal({ kind: "planned", feature: "subscribe" })
                }
              >
                <Bell size={16} />
                Подписаться на поиск
                <span className="planned-tag">Планируется</span>
              </button>
            ) : (
              <div className="section-heading-actions">
                {page === "mine" && myPosts.length > 0 && (
                  <button
                    className="button primary"
                    onClick={() =>
                      requireAuth(() => setModal({ kind: "create" }))
                    }
                  >
                    <Plus size={16} />
                    Подать объявление
                  </button>
                )}
                <button className="text-button" onClick={() => go("feed")}>
                  <ChevronLeft size={16} />
                  Ко всем объявлениям
                </button>
              </div>
            )}
          </div>
          {
            <>
              <FeedToolbar
                filters={filters}
                setFilter={setFilter}
                posts={posts}
                sort={sort}
                setSort={setSort}
                view={view}
                setView={setView}
              />
              <div className="feed-layout">
                <FeedFilters
                  filterOpen={filterOpen}
                  setFilterOpen={setFilterOpen}
                  filterCount={filterCount}
                  filters={filters}
                  setFilter={setFilter}
                  posts={posts}
                  sort={sort}
                  setSort={setSort}
                  setFilters={setFilters}
                  setQuery={setQuery}
                  setModal={setModal}
                />
                <div className="results-area">
                  {page !== "feed" && (
                    <form
                      className="inner-search"
                      onSubmit={(e) => e.preventDefault()}
                    >
                      <Search size={18} />
                      <input
                        aria-label="Поиск в объявлениях"
                        placeholder="Найти объявление…"
                        value={filters.query}
                        onChange={(e) => setFilter("query", e.target.value)}
                      />
                    </form>
                  )}
                  {(filters.query || filterCount > 0) && (
                    <div className="active-filters">
                      <span>Найдено: {results.length}</span>
                      {filters.query && (
                        <button
                          onClick={() => {
                            setFilter("query", "");
                            setQuery("");
                          }}
                        >
                          «{filters.query}»<X size={12} />
                        </button>
                      )}
                      {(
                        ["category", "building", "floor", "period"] as const
                      ).map(
                        (key) =>
                          filters[key] && (
                            <button
                              key={key}
                              onClick={() => setFilter(key, "")}
                            >
                              {key === "floor"
                                ? `${filters[key]} этаж`
                                : key === "period"
                                  ? `${filters[key]} дн.`
                                  : filters[key]}
                              <X size={12} />
                            </button>
                          ),
                      )}
                    </div>
                  )}
                  {results.length ? (
                    <>
                      <div
                        className={`post-grid ${view === "list" ? "list-view" : ""}`}
                      >
                        {results.slice(0, visible).map((post) => (
                          <PostCard
                            key={post.id}
                            post={post}
                            openDetail={openDetail}
                            saved={saved}
                            toggleSaved={toggleSaved}
                            page={page}
                            setModal={setModal}
                            changeStatus={changeStatus}
                          />
                        ))}
                      </div>
                      {visible < results.length && (
                        <button
                          className="load-more button white"
                          onClick={() => setVisible((previous) => previous + 6)}
                        >
                          Показать ещё {Math.min(6, results.length - visible)}
                          <ChevronDown size={16} />
                        </button>
                      )}
                      <p className="results-caption">
                        Показано {Math.min(visible, results.length)} из{" "}
                        {results.length} {plural(results.length)}
                      </p>
                    </>
                  ) : (
                    <EmptyState
                      title={
                        page === "saved" && saved.length === 0
                          ? "Сохраните то, что важно"
                          : page === "mine" && !myPosts.length
                            ? "Здесь будут ваши объявления"
                            : "Пока ничего не нашлось"
                      }
                      text={
                        page === "saved" && saved.length === 0
                          ? "Нажмите на закладку в карточке — объявление останется под рукой"
                          : page === "mine" && !myPosts.length
                            ? "Расскажите о потерянной вещи или помогите кому-то вернуть свою"
                            : "Попробуйте другой запрос или уберите часть фильтров. Можно оставить объявление — так вас тоже смогут найти"
                      }
                      action={
                        page === "mine"
                          ? "Подать объявление"
                          : "Ко всем объявлениям"
                      }
                      onAction={() =>
                        page === "mine"
                          ? requireAuth(() => setModal({ kind: "create" }))
                          : go("feed")
                      }
                    />
                  )}
                  <div className="search-subscribe">
                    <span className="subscribe-icon">
                      <Bell size={23} />
                    </span>
                    <div>
                      <h3>Не нашлось сейчас — найдётся позже</h3>
                      <p>
                        Сохраните поиск, чтобы следить за похожими объявлениями
                      </p>
                    </div>
                    <button
                      className="button white"
                      onClick={() =>
                        setModal({ kind: "planned", feature: "subscribe" })
                      }
                    >
                      Следить за поиском
                      <ArrowRight size={15} />
                    </button>
                  </div>
                </div>
              </div>
            </>
          }
        </section>
        {page === "feed" && <HowSection />}
      </main>
      <Footer go={go} setModal={setModal} />
      {modal && (
        <Modal
          key={modal.kind}
          title={modalTitle(modal)}
          onClose={closeModal}
          variant={modal.kind}
          wide={["login", "create", "detail"].includes(modal.kind)}
        >
          {modal.kind === "planned" && (
            <PlannedFeature kind={modal.feature} onClose={closeModal} />
          )}
          {modal.kind === "login" && <LoginFlow onComplete={completeLogin} />}
          {modal.kind === "create" && user && (
            <PostForm
              user={user}
              existing={posts.find(
                (post) => post.id === modal.edit && post.authorId === user.id,
              )}
              onSave={savePost}
            />
          )}
          {modal.kind === "detail" && activePost && (
            <PostDetail
              activePost={activePost}
              activePhoto={activePhoto}
              saved={saved}
              toggleSaved={toggleSaved}
              setActivePhoto={setActivePhoto}
              setModal={setModal}
              requireAuth={requireAuth}
              openDetail={openDetail}
              setContactShown={setContactShown}
              contactShown={contactShown}
              user={user}
              posts={posts}
            />
          )}
          {modal.kind === "detail" && !activePost && (
            <EmptyState
              title="Объявление больше не доступно"
              text="Возможно, его удалил автор или модератор"
            />
          )}
          {modal.kind === "rules" && <HowItWorks onClose={closeModal} />}
          {modal.kind === "safety" && <SafetyRules onClose={closeModal} />}

          {modal.kind === "profile" && user && (
            <ProfilePanel
              user={user}
              myPosts={myPosts}
              saved={saved}
              closeModal={closeModal}
              go={go}
              setModal={setModal}
              setUser={setUser}
              notify={notify}
            />
          )}
        </Modal>
      )}
      {toast && (
        <div className="toast" role="status">
          <span>
            <Check size={18} />
          </span>
          <p>{withoutTrailingPeriods(toast)}</p>
          <button aria-label="Закрыть уведомление" onClick={() => setToast("")}>
            <X size={17} />
          </button>
        </div>
      )}
    </>
  );
}
