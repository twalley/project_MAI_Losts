import { ArrowUpRight, ArrowDownLeft, KeyRound, Send } from "lucide-react";
import { PostImage } from "./PostImage";
import { categoryIcons } from "../category-icons";
import { formatDate, type Post } from "../data";

export function CampusBoard({
  posts,
  onOpen,
}: {
  posts: Post[];
  onOpen: (id: string) => void;
}) {
  const active = posts.filter((post) => post.status === "active");
  const chosen: Post[] = [];
  for (const category of ["Электроника", "Ключи", "Сумки"]) {
    const post = active.find(
      (item) => item.category === category && !chosen.includes(item),
    );
    if (post) chosen.push(post);
  }
  for (const post of active) {
    if (chosen.length >= 3) break;
    if (!chosen.includes(post)) chosen.push(post);
  }
  const NoteIcon = categoryIcons[chosen[1]?.category || "Ключи"];
  return (
    <aside className="campus-board" aria-label="Объявления с кампуса">
      <div className="board-grid" aria-hidden="true" />
      <span className="board-caption">
        с доски объявлений <ArrowDownLeft size={27} strokeWidth={1.3} />
      </span>
      <svg
        className="board-doodle"
        viewBox="0 0 520 480"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M44 343c-45-82 5-151 118-180 132-35 282-11 306 58 22 64-25 113-91 122"
          stroke="#8b9cad"
          strokeWidth="1.5"
          strokeDasharray="5 7"
        />
        <path
          d="m459 65 4 13 14 3-14 4-4 14-3-14-14-4 14-3 3-13ZM69 105l3 9 10 2-10 3-3 9-2-9-10-3 10-2 2-9Z"
          stroke="#3154c6"
          strokeWidth="1.5"
        />
        <path
          d="M420 400c-9 18-24 24-38 20m5-6-7 6 8 6"
          stroke="#d27855"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
      {chosen.map((post, index) => (
        <button
          className={`board-note note-${index + 1}`}
          key={post.id}
          onClick={() => onOpen(post.id)}
          aria-label={`Посмотреть объявление: ${post.title}`}
        >
          {index === 0 ? (
            <>
              <span className="paper-clip" aria-hidden="true" />
              <span className="board-photo">
                <PostImage post={post} />
              </span>
              <span className="board-note-meta">
                <span className={`board-type ${post.type}`}>
                  {post.type === "found" ? "Нашёл" : "Потерял"}
                </span>
                <span>{formatDate(post.date)}</span>
              </span>
              <strong>{post.title}</strong>
              <span className="board-place">
                {post.building.split(" (")[0]} · {post.floor} этаж
              </span>
              <ArrowUpRight className="board-card-arrow" size={20} />
            </>
          ) : index === 1 ? (
            <>
              <span className="paper-tape" aria-hidden="true" />
              <span className="board-mini-label">
                {post.type === "found" ? "Чья-то находка" : "Кто-нибудь видел?"}
              </span>
              <NoteIcon
                className="board-key"
                size={45}
                strokeWidth={1.3}
                aria-hidden="true"
              />
              <strong>{post.title}</strong>
              <span className="board-place">
                {post.building.split(" (")[0]}
              </span>
              <ArrowUpRight className="board-card-arrow" size={19} />
            </>
          ) : (
            <>
              <span className="board-mini-label">
                {post.type === "lost" ? "Потерялось" : "Нашлось"}
              </span>
              <strong>{post.title}</strong>
              <span className="board-place">
                {post.building.split(" (")[0]} ·{" "}
                {formatDate(post.date).toLowerCase()}
              </span>
              <span className="board-reply">
                Это ваше? <ArrowUpRight size={16} />
              </span>
            </>
          )}
        </button>
      ))}
      {!chosen.length && (
        <div className="board-blank">
          <KeyRound size={45} />
          <strong>Здесь могла быть ваша находка</strong>
          <span>Объявления появятся на этой доске</span>
        </div>
      )}
      <span className="board-stamp" aria-hidden="true">
        МАИ
        <br />
        <span>помогаем своим</span>
      </span>
      <span className="board-plane" aria-hidden="true">
        <Send size={30} strokeWidth={1.2} />
      </span>
      <span className="board-footnote" aria-hidden="true">
        у каждой вещи — своя история
      </span>
    </aside>
  );
}
