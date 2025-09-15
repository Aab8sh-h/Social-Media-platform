"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabaseClient";
import Link from "next/link";
import { ArrowLeft, Check, Loader2 } from "lucide-react";
import ImageUploader from "../../components/ImageUploader";
import CaptionInput from "../../components/CaptionInput";
import useErrorHandler from "../../components/Error";

export default function CreatePostPage() {
  const { user } = useAuth();
  const router = useRouter();
  const { error, setError, clearError } = useErrorHandler();

  const [caption, setCaption] = useState("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen px-4">
        <div className="text-center">
          <h2 className="text-xl sm:text-2xl font-semibold text-gray-800 mb-2">
            Authentication Required
          </h2>
          <p className="text-gray-600 mb-4 text-sm sm:text-base">
            Please sign in to create a post.
          </p>
          <Link
            href="/auth"
            className="inline-flex items-center gap-2 px-4 sm:px-6 py-2 bg-purple-600 text-white rounded-full font-medium hover:bg-purple-700 transition-all duration-200 text-sm sm:text-base"
          >
            Sign In
          </Link>
        </div>
      </div>
    );
  }

  const handleSavePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageUrl || saving) return;

    try {
      setSaving(true);
      clearError();

      const { error: insertError } = await supabase.from("posts").insert([
        {
          author_id: user.id,
          image_url: imageUrl,
          caption: caption.trim() || null,
        },
      ]);

      if (insertError) throw insertError;
      router.push(`/profile/${user.id}`);
    } catch (error) {
      console.error("Error creating post:", error);
      setError("Failed to create post. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-4 sm:py-6 lg:py-8 relative">
            <div className="px-4 sm:px-6 lg:px-8 mb-4 sm:mb-6 lg:mb-8 lg:absolute lg:top-8 lg:left-8 lg:max-w-xs">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors duration-200 mb-2 sm:mb-3 lg:mb-4 text-sm sm:text-base"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Feed
        </Link>
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
          Create New Post
        </h1>
        <p className="text-gray-600 mt-1 text-sm sm:text-base">
          Share a moment with your followers
        </p>
      </div>
      <div className="max-w-sm sm:max-w-lg lg:max-w-2xl mx-auto px-4 sm:px-6 lg:mt-6">
        {error && (
          <div className="mb-4 sm:mb-6 p-3 sm:p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-800 text-sm">{error}</p>
          </div>
        )}

        <div className="bg-white rounded-xl sm:rounded-2xl shadow-lg overflow-hidden">
          <div className="p-4 sm:p-6 lg:p-8">
            <form onSubmit={handleSavePost} className="space-y-6 sm:space-y-8">
              <ImageUploader
                imageUrl={imageUrl}
                setImageUrl={setImageUrl}
                setError={setError}
                userId={user.id}
              />

              <CaptionInput
                caption={caption}
                setCaption={setCaption}
                disabled={saving}
              />

              <div className="flex flex-col gap-3 pt-4 sm:pt-6 border-t border-gray-100">
                <Link
                  href="/"
                  className="w-full px-4 sm:px-6 py-2.5 sm:py-3 bg-gray-50 text-gray-700 rounded-full font-medium hover:bg-gray-100 transition-all duration-200 text-center border border-gray-200 text-sm sm:text-base"
                >
                  Cancel
                </Link>
                <button
                  type="submit"
                  disabled={saving || !imageUrl}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 sm:px-6 py-2.5 sm:py-3 bg-purple-600 text-white rounded-full font-medium hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 text-sm sm:text-base"
                >
                  {saving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Publishing...
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      Publish Post
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
