"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { useParams } from "next/navigation";
import Image from "next/image";
import { useAuth } from "@/context/AuthContext";
import { Heart, MessageCircle, Send, Loader2, X } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { supabase } from "../../../lib/supabaseClient";

type User = { display_name: string; avatar_url: string | null };
type Comment = {
  id: string;
  content: string;
  author: User;
  created_at: string;
};
type Post = {
  id: string;
  image_url: string;
  caption: string | null;
  created_at: string;
  author: User;
};

const DEFAULT_AVATAR = "/default-avatar.png";

const CommentsSection = ({
  post,
  comments,
  inModal = false,
}: {
  post: Post | null;
  comments: Comment[];
  inModal?: boolean;
}) => (
  <div className={inModal ? "" : "flex-1 overflow-y-auto max-h-96"}>
    <div className={`${inModal ? "p-4" : "p-6"} space-y-4`}>
      {post?.caption && (
        <div className="flex items-start gap-3">
          <Image
            src={post.author.avatar_url || DEFAULT_AVATAR}
            alt={post.author.display_name}
            width={32}
            height={32}
            className="rounded-full object-cover"
          />
          <p className="text-sm">
            <span className="font-medium text-gray-900">
              {post.author.display_name}
            </span>
            <span className="ml-2 text-gray-700">{post.caption}</span>
          </p>
        </div>
      )}

      {comments.map((c) => (
        <div key={c.id} className="flex items-start gap-3">
          <Image
            src={c.author.avatar_url || DEFAULT_AVATAR}
            alt={c.author.display_name}
            width={32}
            height={32}
            className="rounded-full object-cover"
          />
          <div>
            <p className="text-sm">
              <span className="font-medium text-gray-900">
                {c.author.display_name}
              </span>
              <span className="ml-2 text-gray-700">{c.content}</span>
            </p>
            <p className="text-xs text-gray-500 mt-1">
              {formatDistanceToNow(new Date(c.created_at), { addSuffix: true })}
            </p>
          </div>
        </div>
      ))}

      {comments.length === 0 && (
        <div className="text-center py-8">
          <MessageCircle className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">No comments yet. Be the first!</p>
        </div>
      )}
    </div>
  </div>
);

const CommentInput = ({
  user,
  currentUserData,
  commentText,
  setCommentText,
  handleAddComment,
  submitting,
  inModal = false,
}: any) => {
  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleAddComment();
    }
  };

  if (!user) {
    return (
      <div className="text-center py-4">
        <p className="text-gray-500 text-sm mb-3">
          Sign in to like and comment
        </p>
        <button className="bg-purple-600 text-white px-6 py-2 rounded-full hover:bg-purple-700">
          Sign In
        </button>
      </div>
    );
  }

  return (
    <div className={inModal ? "p-4 border-t bg-white" : ""}>
      <div className="flex items-center gap-3">
        <Image
          src={currentUserData?.avatar_url || DEFAULT_AVATAR}
          alt={currentUserData?.display_name || "You"}
          width={32}
          height={32}
          className="rounded-full object-cover"
        />
        <input
          type="text"
          placeholder="Add a comment..."
          className="flex-1 bg-gray-50 border border-gray-200 rounded-full px-4 py-2 text-sm focus:ring-2 focus:ring-purple-500"
          value={commentText}
          onChange={(e) => setCommentText(e.target.value)}
          onKeyDown={handleKeyPress}
          disabled={submitting}
          maxLength={500}
        />
        <button
          onClick={handleAddComment}
          disabled={!commentText.trim() || submitting}
          className="w-10 h-10 flex items-center justify-center bg-purple-600 text-white rounded-full hover:bg-purple-700 disabled:opacity-50"
        >
          {submitting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Send className="w-4 h-4" />
          )}
        </button>
      </div>
    </div>
  );
};

export default function PostDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();

  const [post, setPost] = useState<Post | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [commentText, setCommentText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [showCommentsModal, setShowCommentsModal] = useState(false);

  const currentUserData = useMemo(() => {
    if (!user) return null;
    return {
      display_name: (user.user_metadata as any)?.full_name || user.email,
      avatar_url: (user.user_metadata as any)?.avatar_url || null,
    };
  }, [user]);

  const fetchUserData = useCallback(async (userId: string): Promise<User> => {
    const { data } = await supabase
      .from("users")
      .select("display_name, avatar_url")
      .eq("id", userId)
      .single();
    return data || { display_name: "Unknown User", avatar_url: null };
  }, []);

  const fetchPostData = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);

    const { data: postData } = await supabase
      .from("posts")
      .select("id, image_url, caption, created_at, author_id")
      .eq("id", id)
      .single();
    if (!postData) {
      setError("Post not found");
      setLoading(false);
      return;
    }

    const author = await fetchUserData(postData.author_id);
    setPost({ ...postData, author });

    const { data: commentsData } = await supabase
      .from("comments")
      .select("id, content, author_id, created_at")
      .eq("post_id", id)
      .order("created_at", { ascending: true });
    if (commentsData) {
      const authors = await Promise.all(
        [...new Set(commentsData.map((c) => c.author_id))].map((a) =>
          fetchUserData(a).then((d) => ({ [a]: d }))
        )
      );
      const authorsMap = Object.assign({}, ...authors);
      setComments(
        commentsData.map((c) => ({ ...c, author: authorsMap[c.author_id] }))
      );
    }

    const [likesCountResult, userLikeResult] = await Promise.all([
      supabase
        .from("likes")
        .select("*", { count: "exact", head: true })
        .eq("post_id", id),
      user
        ? supabase
            .from("likes")
            .select("id")
            .eq("post_id", id)
            .eq("user_id", user.id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

    setLikeCount(likesCountResult.count || 0);
    setLiked(!!userLikeResult.data);
    setLoading(false);
  }, [id, user, fetchUserData]);

  const handleAddComment = useCallback(async () => {
    if (!user || !commentText.trim() || !post || submitting) return;

    const temp: Comment = {
      id: `temp-${Date.now()}`,
      content: commentText,
      author: currentUserData!,
      created_at: new Date().toISOString(),
    };
    setComments((p) => [...p, temp]);
    setCommentText("");
    setSubmitting(true);

    const { data, error } = await supabase
      .from("comments")
      .insert({ post_id: post.id, author_id: user.id, content: temp.content })
      .select()
      .single();
    if (!error && data) {
      setComments((p) =>
        p.map((c) =>
          c.id === temp.id ? { ...data, author: currentUserData! } : c
        )
      );
    } else {
      setComments((p) => p.filter((c) => c.id !== temp.id));
      setCommentText(temp.content);
      setError("Failed to add comment");
    }
    setSubmitting(false);
  }, [user, commentText, post, currentUserData, submitting]);

  const handleToggleLike = useCallback(async () => {
    if (!user || !post) return;

    const wasLiked = liked;
    setLiked(!wasLiked);
    setLikeCount((c) => (wasLiked ? c - 1 : c + 1));

    if (wasLiked)
      await supabase
        .from("likes")
        .delete()
        .eq("post_id", post.id)
        .eq("user_id", user.id);
    else
      await supabase
        .from("likes")
        .insert({ post_id: post.id, user_id: user.id });
  }, [user, post, liked]);

  useEffect(() => {
    fetchPostData();
  }, [fetchPostData]);
  useEffect(() => {
    if (error) {
      const t = setTimeout(() => setError(null), 5000);
      return () => clearTimeout(t);
    }
  }, [error]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
      </div>
    );
  }

  if (!post) {
    return (
      <div className="flex items-center justify-center min-h-screen text-center">
        <h2 className="text-2xl font-semibold text-gray-800 mb-2">
          Post not found
        </h2>
        <p className="text-gray-600">
          The post you're looking for doesn't exist.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="min-h-screen bg-gray-50 py-4 lg:py-8">
        <div className="max-w-6xl mx-auto px-4">
          {error && (
            <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm">
              {error}
            </div>
          )}

          <div className="bg-white rounded-2xl shadow-lg flex flex-col lg:flex-row">
            <div className="relative lg:w-3/5 aspect-square">
              <Image
                src={post.image_url}
                alt={post.caption || "Post image"}
                fill
                className="object-cover"
                priority
                sizes="(max-width: 1024px) 100vw, 60vw"
              />
            </div>

            <div className="lg:w-2/5 flex flex-col">
              <div className="flex items-center gap-3 p-4 lg:p-6 border-b">
                <Image
                  src={post.author.avatar_url || DEFAULT_AVATAR}
                  alt={post.author.display_name}
                  width={48}
                  height={48}
                  className="rounded-full object-cover"
                />
                <div>
                  <h3 className="font-semibold">{post.author.display_name}</h3>
                  <p className="text-xs text-gray-500">
                    {formatDistanceToNow(new Date(post.created_at), {
                      addSuffix: true,
                    })}
                  </p>
                </div>
              </div>

              <div className="hidden lg:block">
                <CommentsSection post={post} comments={comments} />
              </div>

              <div className="border-t p-4 lg:p-6 lg:mt-auto">
                <div className="flex items-center justify-between mb-4">
                  <button
                    onClick={handleToggleLike}
                    disabled={!user}
                    className={`flex items-center gap-3 px-4 py-2 rounded-full transition-all ${
                      liked
                        ? "text-red-500 bg-red-50"
                        : "text-gray-700 bg-gray-50"
                    }`}
                  >
                    <Heart
                      className={`w-5 h-5 ${liked ? "fill-red-500" : ""}`}
                    />
                    <span>
                      {likeCount} {likeCount === 1 ? "like" : "likes"}
                    </span>
                  </button>
                  <button
                    onClick={() => setShowCommentsModal(true)}
                    className="lg:hidden flex items-center gap-3 px-4 py-2 rounded-full bg-gray-50"
                  >
                    <MessageCircle className="w-5 h-5 text-gray-600" />
                    <span>
                      {comments.length}{" "}
                      {comments.length === 1 ? "comment" : "comments"}
                    </span>
                  </button>
                </div>

                <div className="hidden lg:block">
                  <CommentInput
                    {...{
                      user,
                      currentUserData,
                      commentText,
                      setCommentText,
                      handleAddComment,
                      submitting,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {showCommentsModal && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="fixed inset-x-0 bottom-0 bg-white rounded-t-2xl max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between p-4 border-b">
              <h3 className="text-lg font-semibold">
                Comments ({comments.length})
              </h3>
              <button
                onClick={() => setShowCommentsModal(false)}
                className="p-2 hover:bg-gray-100 rounded-full"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <CommentsSection post={post} comments={comments} inModal />
            </div>
            <CommentInput
              {...{
                user,
                currentUserData,
                commentText,
                setCommentText,
                handleAddComment,
                submitting,
                inModal: true,
              }}
            />
          </div>
        </div>
      )}
    </>
  );
}
