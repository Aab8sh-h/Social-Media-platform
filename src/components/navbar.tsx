"use client";
import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabaseClient";
import {
  Menu,
  X,
  Plus,
  Home,
  Compass,
  Bell,
  User,
  Settings,
  LogOut,
  ChevronDown,
} from "lucide-react";

const DEFAULT_AVATAR = "/default-avatar.png";

export default function Navbar() {
  const { user, signInWithGoogle, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [hasNewActivity, setHasNewActivity] = useState(false);
  const [lastCheckedActivity, setLastCheckedActivity] = useState<string | null>(
    null
  );

  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, []);

  useEffect(() => {
    const fetchUserProfile = async () => {
      if (!user) {
        setAvatarUrl(null);
        setDisplayName(null);
        return;
      }

      try {
        const { data, error } = await supabase
          .from("users")
          .select("avatar_url, display_name")
          .eq("id", user.id)
          .single();

        if (error) {
          console.error("Error fetching user profile:", error);
          return;
        }

        if (data) {
          setAvatarUrl(data.avatar_url);
          setDisplayName(data.display_name);
        }
      } catch (error) {
        console.error("Error fetching user profile:", error);
      }
    };

    fetchUserProfile();
  }, [user]);

  useEffect(() => {
    const checkNewActivity = async () => {
      if (!user) {
        setHasNewActivity(false);
        return;
      }

      try {
        const { data: userPosts, error: postsError } = await supabase
          .from("posts")
          .select("id")
          .eq("author_id", user.id);

        if (postsError || !userPosts || userPosts.length === 0) {
          setHasNewActivity(false);
          return;
        }

        const postIds = userPosts.map((p) => p.id);

        const storedLastChecked = localStorage.getItem(
          `lastActivityCheck_${user.id}`
        );
        const lastCheckedTime = storedLastChecked || new Date(0).toISOString();

        const { data: newLikes, error: likesError } = await supabase
          .from("likes")
          .select("created_at")
          .in("post_id", postIds)
          .neq("user_id", user.id)
          .gt("created_at", lastCheckedTime)
          .limit(1);

        const { data: newComments, error: commentsError } = await supabase
          .from("comments")
          .select("created_at")
          .in("post_id", postIds)
          .neq("author_id", user.id)
          .gt("created_at", lastCheckedTime)
          .limit(1);

        if (likesError || commentsError) {
          console.error(
            "Error checking for new activity:",
            likesError || commentsError
          );
          return;
        }
        const hasNew =
          (newLikes && newLikes.length > 0) ||
          (newComments && newComments.length > 0);
        setHasNewActivity(hasNew);
      } catch (error) {
        console.error("Error checking for new activity:", error);
      }
    };

    if (user) {
      checkNewActivity();
      const postSubscription = supabase
        .channel("activity-notifications")
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "likes",
          },
          (payload) => {
            if (payload.new.user_id !== user.id) {
              checkNewActivity();
            }
          }
        )
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "comments",
          },
          (payload) => {
            if (payload.new.author_id !== user.id) {
              checkNewActivity();
            }
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(postSubscription);
      };
    }
  }, [user]);

  const markActivityAsSeen = () => {
    if (user && hasNewActivity) {
      const currentTime = new Date().toISOString();
      localStorage.setItem(`lastActivityCheck_${user.id}`, currentTime);
      setHasNewActivity(false);
    }
  };

  const userName =
    displayName ||
    (user?.user_metadata as any)?.full_name ||
    user?.email ||
    "User";

  const ActivityLink = ({
    mobile = false,
    onClick,
  }: {
    mobile?: boolean;
    onClick?: () => void;
  }) => (
    <Link
      href="/activity"
      className={`relative flex items-center gap-2 px-3 py-2 text-gray-700 hover:text-purple-600 hover:bg-gray-50 rounded-lg transition-all duration-200 ${
        mobile ? "gap-3" : ""
      }`}
      onClick={() => {
        markActivityAsSeen();
        onClick?.();
      }}
    >
      <div className="relative">
        <Bell className="w-5 h-5" />
        {hasNewActivity && (
          <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full border-2 border-white"></div>
        )}
      </div>
      <span className={`font-medium ${mobile ? "" : "hidden lg:inline"}`}>
        Activity
      </span>
    </Link>
  );

  return (
    <nav className="sticky top-0 z-50 w-full bg-white border-b border-gray-200 shadow-sm">
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <Link
            href="/"
            className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-purple-800 bg-clip-text text-transparent hover:from-purple-700 hover:to-purple-900 transition-all duration-200"
          >
            SocialApp
          </Link>

          <div className="hidden md:flex items-center gap-4">
            {/* Navigation Links */}
            <div className="flex items-center gap-1">
              <Link
                href="/"
                className="flex items-center gap-2 px-3 py-2 text-gray-700 hover:text-purple-600 hover:bg-gray-50 rounded-lg transition-all duration-200"
              >
                <Home className="w-5 h-5" />
                <span className="hidden lg:inline font-medium">Explore</span>
              </Link>

              {user && (
                <>
                  <Link
                    href="/create-post"
                    className="flex items-center gap-2 px-3 py-2 text-gray-700 hover:text-purple-600 hover:bg-gray-50 rounded-lg transition-all duration-200"
                  >
                    <Plus className="w-5 h-5" />
                    <span className="hidden lg:inline font-medium">Create</span>
                  </Link>

                  <ActivityLink />
                </>
              )}
            </div>

            {user ? (
              <div className="relative" ref={dropdownRef}>
                <button
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  className="flex items-center gap-2 px-3 py-2 hover:bg-gray-50 rounded-lg transition-all duration-200"
                >
                  <div className="relative w-8 h-8">
                    <Image
                      src={
                        avatarUrl ||
                        (user.user_metadata as any)?.avatar_url ||
                        DEFAULT_AVATAR
                      }
                      alt="Profile"
                      fill
                      className="rounded-full object-cover border border-gray-200"
                    />
                  </div>
                  <span className="hidden xl:inline font-medium text-gray-700 max-w-24 truncate">
                    {userName}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-gray-500 transition-transform duration-200 ${
                      dropdownOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {/* Dropdown */}
                {dropdownOpen && (
                  <div className="absolute top-full right-0 mt-2 w-56 bg-white rounded-xl border border-gray-200 shadow-lg overflow-hidden">
                    <div className="py-2">
                      <div className="px-4 py-2 border-b border-gray-100">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {userName}
                        </p>
                        <p className="text-xs text-gray-500 truncate">
                          {user.email}
                        </p>
                      </div>

                      <Link
                        href={`/profile/${user.id}`}
                        className="flex items-center gap-3 px-4 py-2 text-gray-700 hover:bg-gray-50 transition-colors duration-200"
                        onClick={() => setDropdownOpen(false)}
                      >
                        <User className="w-4 h-4" />
                        Profile
                      </Link>

                      <Link
                        href="/settings"
                        className="flex items-center gap-3 px-4 py-2 text-gray-700 hover:bg-gray-50 transition-colors duration-200"
                        onClick={() => setDropdownOpen(false)}
                      >
                        <Settings className="w-4 h-4" />
                        Edit Profile
                      </Link>

                      <button
                        onClick={() => {
                          signOut();
                          setDropdownOpen(false);
                        }}
                        className="w-full flex items-center gap-3 px-4 py-2 text-red-600 hover:bg-red-50 transition-colors duration-200"
                      >
                        <LogOut className="w-4 h-4" />
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <button
                onClick={signInWithGoogle}
                className="px-6 py-2 bg-purple-600 text-white rounded-full font-medium hover:bg-purple-700 transition-all duration-200 shadow-sm"
              >
                Sign In
              </button>
            )}
          </div>

          {/* Mobile Menu*/}
          <button
            className="md:hidden p-2 rounded-lg hover:bg-gray-50 transition-colors duration-200"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle menu"
          >
            {mobileOpen ? (
              <X className="w-6 h-6 text-gray-700" />
            ) : (
              <Menu className="w-6 h-6 text-gray-700" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden bg-white border-t border-gray-200 shadow-lg">
          <div className="px-4 py-4 space-y-2">
            {user && (
              <div className="flex items-center gap-3 px-3 py-3 bg-gray-50 rounded-lg mb-3">
                <div className="relative w-10 h-10">
                  <Image
                    src={
                      avatarUrl ||
                      (user.user_metadata as any)?.avatar_url ||
                      DEFAULT_AVATAR
                    }
                    alt="Profile"
                    fill
                    className="rounded-full object-cover border border-gray-200"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {userName}
                  </p>
                  <p className="text-xs text-gray-500 truncate">{user.email}</p>
                </div>
              </div>
            )}

            <Link
              href="/"
              className="flex items-center gap-3 px-3 py-2 text-gray-700 hover:text-purple-600 hover:bg-gray-50 rounded-lg transition-all duration-200"
              onClick={() => setMobileOpen(false)}
            >
              <Compass className="w-5 h-5" />
              Explore
            </Link>

            {user && (
              <>
                <Link
                  href="/create-post"
                  className="flex items-center gap-3 px-3 py-2 text-gray-700 hover:text-purple-600 hover:bg-gray-50 rounded-lg transition-all duration-200"
                  onClick={() => setMobileOpen(false)}
                >
                  <Plus className="w-5 h-5" />
                  Create Post
                </Link>

                <ActivityLink
                  mobile={true}
                  onClick={() => setMobileOpen(false)}
                />

                <div className="border-t border-gray-200 pt-2 mt-2">
                  <Link
                    href={`/profile/${user.id}`}
                    className="flex items-center gap-3 px-3 py-2 text-gray-700 hover:text-purple-600 hover:bg-gray-50 rounded-lg transition-all duration-200"
                    onClick={() => setMobileOpen(false)}
                  >
                    <User className="w-5 h-5" />
                    Profile
                  </Link>

                  <Link
                    href="/settings"
                    className="flex items-center gap-3 px-3 py-2 text-gray-700 hover:text-purple-600 hover:bg-gray-50 rounded-lg transition-all duration-200"
                    onClick={() => setMobileOpen(false)}
                  >
                    <Settings className="w-5 h-5" />
                    Settings
                  </Link>

                  <button
                    onClick={() => {
                      signOut();
                      setMobileOpen(false);
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-all duration-200"
                  >
                    <LogOut className="w-5 h-5" />
                    Sign Out
                  </button>
                </div>
              </>
            )}
            {!user && (
              <div className="pt-2 mt-2 border-t border-gray-200">
                <button
                  onClick={() => {
                    signInWithGoogle();
                    setMobileOpen(false);
                  }}
                  className="w-full px-4 py-2 bg-purple-600 text-white rounded-full font-medium hover:bg-purple-700 transition-all duration-200"
                >
                  Sign In
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
