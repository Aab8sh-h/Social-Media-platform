import { createServerComponentClient } from "@supabase/auth-helpers-nextjs";
import { cookies } from "next/headers";
import PostsGrid from "../components/PostsGrid";
import ErrorBanner from "../components/ErrorBanner";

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

const POSTS_PER_PAGE = 12;

async function getInitialPosts() {
  const supabase = createServerComponentClient({ cookies });

  // fetch posts
  const { data: postsData, error: postsError } = await supabase
    .from("posts")
    .select("id, image_url, caption, created_at, author_id")
    .order("created_at", { ascending: false })
    .range(0, POSTS_PER_PAGE - 1);

  if (postsError || !postsData) {
    return { posts: [], hasMore: false, error: "Couldn’t load posts." };
  }

  // fetch authors
  const authorIds = postsData.map((p) => p.author_id);
  const { data: authorsData } = await supabase
    .from("users")
    .select("id, display_name, avatar_url")
    .in("id", authorIds);

  const authorsMap: Record<string, User> = {};
  authorsData?.forEach((a) => (authorsMap[a.id] = a));

  // fetch like + comment counts
  const postIds = postsData.map((p) => p.id);

  const [{ data: likes }, { data: comments }] = await Promise.all([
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
  likes?.forEach(
    (l) => (likeCounts[l.post_id] = (likeCounts[l.post_id] || 0) + 1)
  );

  const commentCounts: Record<string, number> = {};
  comments?.forEach(
    (c) => (commentCounts[c.post_id] = (commentCounts[c.post_id] || 0) + 1)
  );

  const posts: Post[] = postsData.map((post) => ({
    ...post,
    author: authorsMap[post.author_id] || {
      id: post.author_id,
      display_name: "Unknown",
      avatar_url: null,
    },
    like_count: likeCounts[post.id] || 0,
    comment_count: commentCounts[post.id] || 0,
  }));

  return {
    posts,
    hasMore: posts.length === POSTS_PER_PAGE,
    error: null,
  };
}

export default async function ExplorePage() {
  const { posts, hasMore, error } = await getInitialPosts();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100">
      <div className="max-w-6xl mx-auto px-3 sm:px-4 lg:px-8 py-4 sm:py-8 lg:py-12">
        <div className="mb-6 sm:mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold flex items-center space-x-2 text-slate-800">
                <svg
                  className="w-6 h-6 sm:w-8 sm:h-8 text-purple-600"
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
                <span>Explore</span>
              </h1>
              <p className="text-slate-600 text-sm sm:text-base mt-1">
                Discover posts from the community
              </p>
            </div>
          </div>

          {error && <ErrorBanner initialError={error} />}
        </div>

        <PostsGrid initialPosts={posts} initialHasMore={hasMore} />
      </div>
    </div>
  );
}
