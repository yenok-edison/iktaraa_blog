import React, { useState } from "react";
import type { BlogPost } from "../data/blogs.ts";
import { Calendar, Clock, Heart, ArrowRight, Bookmark, MessageSquare } from "lucide-react";

interface BlogCardProps {
  post: BlogPost;
  onSelect: (post: BlogPost) => void;
  onLikeToggle?: (postId: string, newLikedState: boolean) => void;
  onBookmarkToggle?: (postId: string) => void;
  isBookmarked?: boolean;
  isLiked?: boolean;
}

export const BlogCard: React.FC<BlogCardProps> = ({
  post,
  onSelect,
  onLikeToggle,
  onBookmarkToggle,
  isBookmarked = false,
  isLiked = false,
}) => {
  const [likesCount, setLikesCount] = useState(post.likes);
  const [liked, setLiked] = useState(isLiked);

  const handleLikeClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    const nextState = !liked;
    setLiked(nextState);
    setLikesCount((prev) => (nextState ? prev + 1 : prev - 1));
    if (onLikeToggle) {
      onLikeToggle(post.id, nextState);
    }
  };

  const handleBookmarkClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onBookmarkToggle) {
      onBookmarkToggle(post.id);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelect(post);
    }
  };

  return (
    <article
      role="link"
      tabIndex={0}
      onClick={() => onSelect(post)}
      onKeyDown={handleKeyDown}
      className="group flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-colors duration-200 hover:border-[#22203e]/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#23a2b3] focus-visible:ring-offset-2"
    >
      {/* Image */}
      <div className="relative aspect-[16/10] shrink-0 overflow-hidden bg-slate-100">
        <img
          src={post.image}
          alt={post.imageAlt}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />

        {/* Category */}
        <span className="absolute left-4 top-4 rounded-full bg-[#22203e] px-3 py-1 text-xs font-semibold tracking-wide text-white">
          {post.category}
        </span>

        {/* Bookmark */}
        <button
          type="button"
          onClick={handleBookmarkClick}
          aria-label={isBookmarked ? "Remove bookmark" : "Bookmark article"}
          aria-pressed={isBookmarked}
          className={`absolute right-4 top-4 rounded-full border p-2 transition-colors cursor-pointer ${
            isBookmarked
              ? "border-[#e34060] bg-[#e34060] text-white"
              : "border-white/70 bg-white/95 text-[#22203e] hover:border-[#e34060] hover:text-[#e34060]"
          }`}
        >
          <Bookmark
            className="h-4 w-4"
            fill={isBookmarked ? "currentColor" : "none"}
          />
        </button>

        {post.isHighlight && (
          <span className="absolute bottom-4 left-4 rounded-full bg-[#e34060] px-2.5 py-0.5 text-xs font-bold text-white">
            Featured
          </span>
        )}
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col gap-3 p-5 sm:p-6">
        {/* Meta */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-medium text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-slate-400" />
            {post.date}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-slate-400" />
            {post.readTime}
          </span>
        </div>

        {/* Title */}
        <h3 className="line-clamp-2 text-lg font-bold leading-snug tracking-tight text-[#22203e] transition-colors group-hover:text-[#e34060] sm:text-xl">
          {post.title}
        </h3>

        {/* Excerpt */}
        <p className="line-clamp-3 text-sm leading-relaxed text-slate-600">
          {post.shortDescription}
        </p>

        {/* Tags */}
        <div className="mt-auto flex flex-wrap gap-x-3 gap-y-1 pt-1">
          {post.tags.slice(0, 3).map((tag) => (
            <span key={tag} className="text-xs font-semibold text-[#23a2b3]">
              #{tag}
            </span>
          ))}
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-5 py-3.5 sm:px-6">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleLikeClick}
            aria-pressed={liked}
            aria-label={liked ? "Unlike article" : "Like article"}
            className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              liked
                ? "border-[#e34060]/30 bg-[#e34060]/10 text-[#e34060]"
                : "border-slate-200 text-slate-600 hover:border-[#e34060]/40 hover:text-[#e34060]"
            }`}
          >
            <Heart
              className="h-4 w-4"
              fill={liked ? "currentColor" : "none"}
            />
            <span className="tabular-nums">{likesCount}</span>
          </button>

          <span
            className="flex items-center gap-1.5 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
            title="Comments"
          >
            <MessageSquare className="h-4 w-4 text-[#23a2b3]" />
            <span className="tabular-nums">{post.commentsCount ?? 0}</span>
          </span>
        </div>

        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#22203e] transition-colors group-hover:text-[#e34060]">
          Read story
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>
    </article>
  );
};