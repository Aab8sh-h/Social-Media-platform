"use client";

import { useEffect, useState, useCallback } from "react";
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs";
import { Loader2 } from "lucide-react";
import PostCard from "./PostCard";

type User = {
  id: string;
  display_name: string;
  avatar_url: string | null;
};

type Post = {
  id: string;
  image_url: string;
  caption: string | null;
  created_at: string;
  author: User;
  like_count: number;
  comment_count: number;
};

interface PostsGridProps {
  initialPosts: Post[];
  initialHasMore: boolean;
}

const POSTS_PER_PAGE = 12;

export default function PostsGrid({
  initialPosts,
  initialHasMore,
}: PostsGridProps) {
  const supabase = createClientComponentClient();
  const [posts, setPosts] = useState<Post[]>(initialPosts);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [loadingMore, setLoadingMore] = useState(false);
  const fetchPosts = useCallback(
    async (pageNum: number) => {
      try {
        setLoadingMore(true);
        const { data: postsData, error: postsError } = await supabase
          .from("posts")
          .select("id, image_url, caption, created_at, author_id")
          .order("created_at", { ascending: false })
          .range(pageNum * POSTS_PER_PAGE, (pageNum + 1) * POSTS_PER_PAGE - 1);

        if (postsError) {
          throw postsError;
        }

        if (!postsData || postsData.length === 0) {
          setHasMore(false);
          return;
        }

        const authorIds = [...new Set(postsData.map((post) => post.author_id))];

        const { data: authorsData, error: authorsError } = await supabase
          .from("users")
          .select("id, display_name, avatar_url")
          .in("id", authorIds);

        if (authorsError) {
          throw authorsError;
        }

        const authorsMap = (authorsData || []).reduce((acc, author) => {
          acc[author.id] = author;
          return acc;
        }, {} as Record<string, User>);

        const postIds = postsData.map((post) => post.id);

        const [likesData, commentsData] = await Promise.all([
          supabase
            .from("likes")
            .select("post_id", { count: "exact" })
            .in("post_id", postIds),
          supabase
            .from("comments")
            .select("post_id", { count: "exact" })
            .in("post_id", postIds),
        ]);

        const likeCounts: Record<string, number> = {};
        const commentCounts: Record<string, number> = {};

        //Countlikes
        if (likesData.data) {
          likesData.data.forEach((like) => {
            likeCounts[like.post_id] = (likeCounts[like.post_id] || 0) + 1;
          });
        }

        //Countcomments
        if (commentsData.data) {
          commentsData.data.forEach((comment) => {
            commentCounts[comment.post_id] =
              (commentCounts[comment.post_id] || 0) + 1;
          });
        }

        const postsWithData: Post[] = postsData.map((post) => ({
          ...post,
          author: authorsMap[post.author_id] || {
            id: post.author_id,
            display_name: "Unknown User",
            avatar_url: null,
          },
          like_count: likeCounts[post.id] || 0,
          comment_count: commentCounts[post.id] || 0,
        }));

        setPosts((prev) => [...prev, ...postsWithData]);
        setHasMore(postsWithData.length === POSTS_PER_PAGE);
      } catch (err) {
        console.error("Error fetching more posts:", err);
      } finally {
        setLoadingMore(false);
      }
    },
    [supabase]
  );

  const loadMore = useCallback(() => {
    if (!loadingMore && hasMore) {
      const nextPage = page + 1;
      setPage(nextPage);
      fetchPosts(nextPage);
    }
  }, [page, loadingMore, hasMore, fetchPosts]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const target = entries[0];
        if (target.isIntersecting && hasMore && !loadingMore) {
          loadMore();
        }
      },
      { threshold: 0.1 }
    );

    const loadMoreElement = document.getElementById("load-more-trigger");
    if (loadMoreElement) {
      observer.observe(loadMoreElement);
    }

    return () => {
      if (loadMoreElement) {
        observer.unobserve(loadMoreElement);
      }
    };
  }, [loadMore, hasMore, loadingMore]);

  if (posts.length === 0) {
    return (
      <div className="bg-white rounded-xl sm:rounded-2xl shadow-lg border border-slate-200/50 p-8 sm:p-12 text-center">
        <div className="w-16 h-16 sm:w-20 sm:h-20 bg-slate-100 rounded-full mx-auto mb-4 sm:mb-6 flex items-center justify-center">
          <svg
            className="w-8 h-8 sm:w-10 sm:h-10 text-slate-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
        </div>
        <h3 className="text-lg sm:text-xl font-semibold text-slate-800 mb-2">
          No posts found
        </h3>
        <p className="text-slate-600 text-sm sm:text-base max-w-sm mx-auto">
          Be the first to share something amazing with the community!
        </p>
      </div>
    );
  }

  return (
    <>
      {/*Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
        {posts.map((post) => (
          <PostCard key={post.id} post={post} />
        ))}
      </div>

      {hasMore && (
        <div id="load-more-trigger" className="mt-8 flex justify-center">
          {loadingMore ? (
            <div className="flex items-center space-x-2 text-slate-600">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span className="text-sm">Loading more posts...</span>
            </div>
          ) : (
            <button
              onClick={loadMore}
              className="px-6 py-3 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-slate-700 font-medium transition-all duration-200 shadow-sm hover:shadow-md"
            >
              Load More Posts
            </button>
          )}
        </div>
      )}
    </>
  );
}
