"use client";

import { useEffect, useState, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { Heart, MessageCircle, Loader2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { supabase } from "../../lib/supabaseClient";

type User = { display_name: string; avatar_url: string | null };
type ActivityItem = {
  id: string;
  type: "like" | "comment";
  created_at: string;
  actor: User;
  post_id: string;
  post_image_url: string;
  content?: string;
};

const DEFAULT_AVATAR = "/default-avatar.png";

const ActivityItemComponent = ({ activity }: { activity: ActivityItem }) => (
  <div className="flex items-start gap-3 p-4 lg:p-6 hover:bg-gray-50 transition-colors duration-200">
    <div className="relative w-10 h-10 lg:w-12 lg:h-12 flex-shrink-0">
      <Image
        src={activity.actor.avatar_url || DEFAULT_AVATAR}
        alt={activity.actor.display_name}
        fill
        className="rounded-full object-cover"
      />
    </div>

    <div className="flex-1 min-w-0 flex justify-between gap-3">
      <div className="min-w-0">
        <p className="text-sm lg:text-base text-gray-900">
          <span className="font-semibold">{activity.actor.display_name}</span>{" "}
          {activity.type === "like" ? "liked your post" : "commented"}
          {activity.content && (
            <span className="block mt-1 text-gray-600 text-sm">
              "{activity.content}"
            </span>
          )}
        </p>
        <div className="flex items-center gap-2 mt-1 text-xs lg:text-sm text-gray-500">
          {activity.type === "like" ? (
            <Heart className="w-4 h-4 text-red-500 fill-red-500" />
          ) : (
            <MessageCircle className="w-4 h-4 text-gray-500" />
          )}
          {formatDistanceToNow(new Date(activity.created_at), {
            addSuffix: true,
          })}
        </div>
      </div>

      <Link
        href={`/post/${activity.post_id}`}
        className="flex-shrink-0 hover:opacity-80 transition-opacity"
      >
        <div className="relative w-12 h-12 lg:w-16 lg:h-16">
          <Image
            src={activity.post_image_url}
            alt="Post"
            fill
            className="rounded-lg object-cover border border-gray-200"
            sizes="64px"
          />
        </div>
      </Link>
    </div>
  </div>
);

const EmptyState = () => (
  <div className="text-center py-12 lg:py-16">
    <div className="w-16 h-16 lg:w-20 lg:h-20 bg-gray-100 rounded-full mx-auto mb-6 flex items-center justify-center">
      <Heart className="w-8 h-8 lg:w-10 lg:h-10 text-gray-400" />
    </div>
    <h3 className="text-lg lg:text-xl font-semibold text-gray-800 mb-2">
      No activity yet
    </h3>
    <p className="text-gray-600 text-sm lg:text-base max-w-sm mx-auto mb-6">
      When people interact with your posts, you'll see it here.
    </p>
    <Link
      href="/explore"
      className="px-6 py-3 rounded-full bg-purple-600 text-white text-sm lg:text-base font-medium hover:bg-purple-700 transition-colors duration-200"
    >
      Explore posts
    </Link>
  </div>
);

const LoadingState = () => (
  <div className="flex items-center justify-center py-12 lg:py-16">
    <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
  </div>
);

export default function ActivityPage() {
  const { user } = useAuth();
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchUserData = useCallback(async (id: string): Promise<User> => {
    const { data, error } = await supabase
      .from("users")
      .select("display_name, avatar_url")
      .eq("id", id)
      .single();
    return data || { display_name: "Unknown User", avatar_url: null };
  }, []);

  const fetchActivities = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);

    try {
      const { data: posts } = await supabase
        .from("posts")
        .select("id, image_url")
        .eq("author_id", user.id);

      if (!posts?.length) {
        setActivities([]);
        setLoading(false);
        return;
      }

      const ids = posts.map((p) => p.id);
      const postsMap = Object.fromEntries(
        posts.map((p) => [p.id, p.image_url])
      );

      const [likesRes, commentsRes] = await Promise.all([
        supabase
          .from("likes")
          .select("id, user_id, post_id, created_at")
          .in("post_id", ids)
          .neq("user_id", user.id),
        supabase
          .from("comments")
          .select("id, author_id, post_id, content, created_at")
          .in("post_id", ids)
          .neq("author_id", user.id),
      ]);

      const likes = likesRes.data?.map((l) => ({
        id: `like-${l.id}`,
        type: "like" as const,
        created_at: l.created_at,
        actor_id: l.user_id,
        post_id: l.post_id,
        post_image_url: postsMap[l.post_id],
      }));

      const comments = commentsRes.data?.map((c) => ({
        id: `comment-${c.id}`,
        type: "comment" as const,
        created_at: c.created_at,
        actor_id: c.author_id,
        post_id: c.post_id,
        post_image_url: postsMap[c.post_id],
        content: c.content,
      }));

      const all = [...(likes || []), ...(comments || [])].sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );

      const actors = Object.assign(
        {},
        ...(await Promise.all(
          [...new Set(all.map((a) => a.actor_id))].map((id) =>
            fetchUserData(id).then((actor) => ({ [id]: actor }))
          )
        ))
      );

      setActivities(
        all.map((a) => ({
          ...a,
          actor: actors[a.actor_id] || {
            display_name: "Unknown User",
            avatar_url: null,
          },
        }))
      );
    } catch {
      setError("Failed to load activity");
    } finally {
      setLoading(false);
    }
  }, [user, fetchUserData]);

  useEffect(() => {
    fetchActivities();
  }, [fetchActivities]);

  if (!user)
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-semibold text-gray-800 mb-2">
            Sign in required
          </h2>
          <p className="text-gray-600 mb-6">
            You need to be signed in to view your activity.
          </p>
          <Link
            href="/auth"
            className="bg-purple-600 text-white px-6 py-3 rounded-full hover:bg-purple-700 transition-colors duration-200"
          >
            Sign In
          </Link>
        </div>
      </div>
    );

  return (
    <div className="min-h-screen bg-gray-50 py-4 lg:py-8">
      <div className="max-w-4xl mx-auto px-4">
        <div className="mb-6 lg:mb-8">
          <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 mb-2">
            Activity
          </h1>
          <p className="text-gray-600 text-sm lg:text-base">
            See who’s been interacting with your posts
          </p>
        </div>

        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
            {error}
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
          {loading ? (
            <LoadingState />
          ) : activities.length === 0 ? (
            <EmptyState />
          ) : (
            <div className="divide-y divide-gray-100">
              <div className="p-4 lg:p-6 border-b border-gray-100 bg-gray-50">
                <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                  <Heart className="w-5 h-5 text-purple-600" />
                  Recent Activity
                  <span className="text-sm font-normal text-gray-500 bg-gray-200 px-2 py-1 rounded-full ml-2">
                    {activities.length}
                  </span>
                </h2>
              </div>
              {activities.map((a) => (
                <ActivityItemComponent key={a.id} activity={a} />
              ))}
              <div className="p-4 lg:p-6 text-center bg-gray-50 text-sm text-gray-500">
                Showing {activities.length} recent activities
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
