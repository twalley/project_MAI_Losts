import { useState } from "react";

import { type Post } from "../data";
import { categoryIcons } from "../category-icons";

export function PostImage({
  post,
  index = 0,
  compact = false,
}: {
  post: Post;
  index?: number;
  compact?: boolean;
}) {
  const source = post.images[index] || post.images[0];
  const [failedSource, setFailedSource] = useState<string>();
  const Icon = categoryIcons[post.category];
  if (source && failedSource !== source) {
    return (
      <img
        src={source}
        alt={post.title}
        loading="lazy"
        onError={() => setFailedSource(source)}
      />
    );
  }
  return (
    <span
      className={`category-placeholder ${compact ? "compact" : ""}`}
      role="img"
      aria-label={`Без фотографии · ${post.category}`}
    >
      <span className="placeholder-symbol">
        <Icon size={36} strokeWidth={1.4} aria-hidden="true" />
      </span>
      {!compact && <span className="placeholder-caption">{post.category}</span>}
    </span>
  );
}
