"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabaseClient";
import Image from "next/image";
import {
  Loader2,
  Camera,
  User,
  FileText,
  ArrowLeft,
  Check,
} from "lucide-react";
import Link from "next/link";

const DEFAULT_AVATAR = "/default-avatar.png";

export default function EditProfilePage() {
  const { user } = useAuth();
  const router = useRouter();

  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!user) return;

    const fetchProfile = async () => {
      setLoading(true);
      setError(null);

      try {
        const { data, error: fetchError } = await supabase
          .from("users")
          .select("display_name, bio, avatar_url")
          .eq("id", user.id)
          .single();

        if (fetchError) {
          console.error("Error fetching profile:", fetchError);
          setError("Failed to load profile data");
          return;
        }

        if (data) {
          setDisplayName(data.display_name || "");
          setBio(data.bio || "");
          setAvatarUrl(data.avatar_url || null);
        }
      } catch (err) {
        console.error("Error fetching profile:", err);
        setError("Failed to load profile data");
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [user]);

  useEffect(() => {
    if (error || success) {
      const timer = setTimeout(() => {
        setError(null);
        setSuccess(false);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [error, success]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    try {
      setUploading(true);
      setError(null);

      const file = e.target.files?.[0];
      if (!file || !user) return;

      if (!file.type.startsWith("image/")) {
        setError("Please select an image file");
        return;
      }

      const filePath = `${user.id}/${Date.now()}-${file.name}`;

      const { error: uploadError } = await supabase.storage
        .from("profile-pictures")
        .upload(filePath, file, { upsert: true });

      if (uploadError) throw uploadError;

      const {
        data: { publicUrl },
      } = supabase.storage.from("profile-pictures").getPublicUrl(filePath);

      setAvatarUrl(publicUrl);
    } catch (error) {
      console.error("Error uploading avatar:", error);
      setError("Failed to upload image. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || saving) return;

    setSaving(true);
    setError(null);

    try {
      const { error: updateError } = await supabase
        .from("users")
        .update({
          display_name: displayName.trim(),
          bio: bio.trim() || null,
          avatar_url: avatarUrl,
        })
        .eq("id", user.id);

      if (updateError) {
        throw updateError;
      }

      setSuccess(true);

      setTimeout(() => {
        router.push(`/profile/${user.id}`);
      }, 1500);
    } catch (error) {
      console.error("Error saving profile:", error);
      setError("Failed to save changes. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen px-4">
        <div className="text-center">
          <h2 className="text-xl sm:text-2xl font-semibold text-gray-800 mb-2">
            Authentication Required
          </h2>
          <p className="text-gray-600 mb-4 text-sm sm:text-base">
            Please sign in to edit your profile.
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

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex flex-col items-center space-y-4">
          <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
          <p className="text-gray-600">Loading profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-4 sm:py-6 lg:py-1 relative ">
      <div className="px-4 sm:px-6 lg:px-8 mb-4 sm:mb-6 lg:mb-8 lg:absolute lg:top-8 lg:left-8 lg:max-w-xs">
        <Link
          href={`/profile/${user.id}`}
          className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors duration-200 mb-2 sm:mb-3 lg:mb-4 text-sm sm:text-base"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Profile
        </Link>
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
          Edit Profile
        </h1>
      </div>

      <div className="max-w-sm sm:max-w-lg lg:max-w-2xl mx-auto px-4 sm:px-6 lg:mt-6">
        {error && (
          <div className="mb-4 sm:mb-6 p-3 sm:p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-800 text-sm">{error}</p>
          </div>
        )}

        {success && (
          <div className="mb-4 sm:mb-6 p-3 sm:p-4 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-green-600" />
              <p className="text-green-800 text-sm">
                Profile updated successfully! Redirecting...
              </p>
            </div>
          </div>
        )}

        <div className="bg-white rounded-xl sm:rounded-2xl shadow-lg overflow-hidden">
          <div className="p-4 sm:p-6 lg:p-8">
            <form onSubmit={handleSave} className="space-y-6 sm:space-y-8">
              <div className="flex flex-col items-center space-y-4">
                <h2 className="text-base sm:text-lg font-semibold text-gray-900 flex items-center gap-2">
                  <Camera className="w-4 sm:w-5 h-4 sm:h-5" />
                  Profile Picture
                </h2>

                <div className="relative group">
                  <div className="relative w-24 h-24 sm:w-32 sm:h-32 lg:w-40 lg:h-40">
                    <Image
                      src={avatarUrl || DEFAULT_AVATAR}
                      alt="Profile avatar"
                      fill
                      className="rounded-full object-cover border-4 border-gray-100 group-hover:border-purple-200 transition-colors duration-200"
                      priority
                    />
                    {uploading && (
                      <div className="absolute inset-0 bg-black bg-opacity-50 rounded-full flex items-center justify-center">
                        <Loader2 className="w-6 sm:w-8 h-6 sm:h-8 animate-spin text-white" />
                      </div>
                    )}
                  </div>
                </div>

                <label className="cursor-pointer inline-flex items-center gap-2 px-4 sm:px-6 py-2 bg-gray-50 text-gray-700 rounded-full font-medium hover:bg-gray-100 border border-gray-200 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base">
                  <Camera className="w-4 h-4" />
                  {uploading ? "Uploading..." : "Change Photo"}
                  <input
                    type="file"
                    hidden
                    onChange={handleAvatarUpload}
                    accept="image/*"
                    disabled={uploading}
                  />
                </label>
                <p className="text-xs text-gray-500 text-center">
                  Supported: JPG, PNG, GIF (max 5MB)
                </p>
              </div>

              {/* Form Fields */}
              <div className="space-y-4 sm:space-y-6">
                <div>
                  <label className="flex items-center gap-2 text-sm font-medium text-gray-900 mb-2">
                    <User className="w-4 h-4" />
                    Display Name
                  </label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 sm:px-4 py-2.5 sm:py-3 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200 text-gray-900 text-sm sm:text-base"
                    placeholder="Enter your display name"
                    required
                    maxLength={50}
                    disabled={saving}
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    {displayName.length}/50 characters
                  </p>
                </div>

                {/* Bio */}
                <div>
                  <label className="flex items-center gap-2 text-sm font-medium text-gray-900 mb-2">
                    <FileText className="w-4 h-4" />
                    Bio
                  </label>
                  <textarea
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    rows={3}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 sm:px-4 py-2.5 sm:py-3 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200 text-gray-900 resize-none text-sm sm:text-base"
                    placeholder="Tell us a bit about yourself..."
                    maxLength={200}
                    disabled={saving}
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    {bio.length}/200 characters
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-3 pt-4 sm:pt-6">
                <Link
                  href={`/profile/${user.id}`}
                  className="w-full px-4 sm:px-6 py-2.5 sm:py-3 bg-gray-50 text-gray-700 rounded-full font-medium hover:bg-gray-100 transition-all duration-200 text-center border border-gray-200 text-sm sm:text-base"
                >
                  Cancel
                </Link>
                <button
                  type="submit"
                  disabled={saving || uploading || !displayName.trim()}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 sm:px-6 py-2.5 sm:py-3 bg-purple-600 text-white rounded-full font-medium hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 text-sm sm:text-base"
                >
                  {saving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      Save Changes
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
