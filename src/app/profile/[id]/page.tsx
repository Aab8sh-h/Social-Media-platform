"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs";
import Image from "next/image";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";

type Profile = {
  id: string;
  display_name: string;
  avatar_url: string | null;
  bio: string | null;
};

type Post = {
  id: string;
  image_url: string;
  caption: string | null;
};

export default function ProfilePage() {
  const { id } = useParams();
  const supabase = createClientComponentClient();
  const { user } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true);

      const { data: userProfile } = await supabase
        .from("users")
        .select("id, display_name, avatar_url, bio")
        .eq("id", id)
        .single();
      setProfile(userProfile);

      const { data: userPosts } = await supabase
        .from("posts")
        .select("id, image_url, caption")
        .eq("author_id", id)
        .order("created_at", { ascending: false });
      setPosts(userPosts || []);

      setLoading(false);
    };

    if (id) fetchProfile();
  }, [id, supabase]);

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="w-8 h-8 border-2 border-gray-300 border-t-blue-500 rounded-full animate-spin"></div>
          <p className="text-gray-600 text-sm">Loading...</p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-4">
        <div className="text-center">
          <div className="w-16 h-16 bg-gray-100 rounded-full mx-auto mb-4 flex items-center justify-center">
            <svg
              className="w-8 h-8 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
              />
            </svg>
          </div>
          <h2 className="text-lg font-semibold text-gray-900 mb-2">
            User not found
          </h2>
          <p className="text-gray-500 text-sm">This account doesn't exist.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100">
      <div className="max-w-6xl mx-auto px-3 sm:px-4 lg:px-8 py-4 sm:py-8 lg:py-12">
        {/* Profile Header */}
        <div className="bg-white rounded-2xl sm:rounded-3xl shadow-xl border border-slate-200/50 p-4 sm:p-6 lg:p-10 mb-6 sm:mb-8 backdrop-blur-sm">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 sm:gap-6 lg:gap-10">
            <div className="relative flex-shrink-0">
              <div className="relative w-24 h-24 sm:w-32 sm:h-32 lg:w-44 lg:h-44">
                <Image
                  src={profile.avatar_url || "/default-avatar.png"}
                  alt={profile.display_name}
                  width={200}
                  height={200}
                  className="w-full h-full rounded-full object-cover shadow-lg"
                  priority
                />
              </div>
            </div>

            <div className="flex-1 text-center sm:text-left space-y-3 sm:space-y-4 lg:space-y-6 w-full">
              <div>
                <h1 className="text-2xl sm:text-3xl lg:text-5xl font-bold bg-gradient-to-r from-slate-800 to-slate-600 bg-clip-text text-transparent mb-2">
                  {profile.display_name}
                </h1>
                <div className="flex items-center justify-center sm:justify-start flex-wrap gap-3 sm:gap-4 text-xs sm:text-sm text-slate-500">
                  <span>
                    {posts.length} {posts.length === 1 ? "post" : "posts"}
                  </span>
                </div>
              </div>

              <div className="max-w-md mx-auto sm:mx-0">
                <p className="text-sm sm:text-base text-slate-700 leading-relaxed bg-slate-50/80 backdrop-blur-sm px-3 sm:px-4 py-2 sm:py-3 rounded-lg sm:rounded-xl border border-slate-200/50">
                  {profile.bio || "✨ No bio -"}
                </p>
              </div>

              {user?.id === profile.id && (
                <div className="pt-1 sm:pt-2">
                  <Link
                    href="/settings"
                    className="inline-flex items-center space-x-2 px-4 sm:px-6 py-2 sm:py-3 rounded-lg sm:rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 text-white text-sm sm:text-base font-semibold hover:from-blue-700 hover:to-blue-800 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 group"
                  >
                    <svg
                      className="w-4 h-4 group-hover:rotate-12 transition-transform"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                      />
                    </svg>
                    <span>Edit Profile</span>
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Posts Section */}
        <div className="space-y-4 sm:space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-slate-800 flex items-center space-x-2">
              <svg
                className="w-5 h-5 sm:w-6 sm:h-6 text-blue-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
              <span>Gallery</span>
            </h2>
            {posts.length > 0 && (
              <div className="text-xs sm:text-sm text-slate-500 bg-slate-100 px-2 sm:px-3 py-1 rounded-full">
                {posts.length} {posts.length === 1 ? "photo" : "photos"}
              </div>
            )}
          </div>

          {posts.length === 0 ? (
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
                    d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
              </div>
              <h3 className="text-lg sm:text-xl font-semibold text-slate-800 mb-2">
                No posts yet
              </h3>
              <p className="text-slate-600 text-sm sm:text-base max-w-sm mx-auto mb-4 sm:mb-6">
                {user?.id === profile.id
                  ? "Share your first moment to get started!"
                  : "This user hasn't shared any posts yet."}
              </p>
              {user?.id === profile.id && (
                <Link
                  href="/create"
                  className="inline-flex items-center space-x-2 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors"
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 4v16m8-8H4"
                    />
                  </svg>
                  <span>Create Post</span>
                </Link>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-4 lg:gap-6">
              {posts.map((post) => (
                <Link key={post.id} href={`/post/${post.id}`}>
                  <div className="group relative aspect-square overflow-hidden rounded-lg sm:rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 bg-white border border-slate-200/50">
                    <Image
                      src={post.image_url}
                      alt={post.caption || "Post"}
                      fill
                      className="object-cover group-hover:scale-110 transition-transform duration-500"
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                      <div className="absolute bottom-2 sm:bottom-3 left-2 sm:left-3 right-2 sm:right-3">
                        {post.caption && (
                          <p className="text-white text-xs sm:text-sm font-medium line-clamp-2">
                            {post.caption}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="absolute top-2 sm:top-3 right-2 sm:right-3 w-6 h-6 sm:w-8 sm:h-8 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                      <svg
                        className="w-3 h-3 sm:w-4 sm:h-4 text-white"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                        />
                      </svg>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
