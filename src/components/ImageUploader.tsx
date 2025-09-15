"use client";

import { useState } from "react";
import Image from "next/image";
import { Camera, Upload, Loader2, X, ImagePlus } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";

interface ImageUploaderProps {
  imageUrl: string | null;
  setImageUrl: (url: string | null) => void;
  setError: (error: string) => void;
  userId: string;
}

export default function ImageUploader({
  imageUrl,
  setImageUrl,
  setError,
  userId,
}: ImageUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(e.type === "dragenter" || e.type === "dragover");
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const files = e.dataTransfer.files;
    if (files?.[0]) {
      handleImageUpload({ target: { files } } as any);
    }
  };

  const handleImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement> | any
  ) => {
    try {
      setUploading(true);
      setError("");

      const file = e.target.files?.[0];
      if (!file) return;

      if (!file.type.startsWith("image/")) {
        setError("Please select an image file");
        return;
      }

      if (file.size > 10 * 1024 * 1024) {
        setError("Image size should be less than 10MB");
        return;
      }

      const filePath = `${userId}/${Date.now()}-${file.name}`;
      const { error: uploadError } = await supabase.storage
        .from("post-images")
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const {
        data: { publicUrl },
      } = supabase.storage.from("post-images").getPublicUrl(filePath);

      setImageUrl(publicUrl);
    } catch (error) {
      console.error("Error uploading image:", error);
      setError("Failed to upload image. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
        <Camera className="w-5 h-5" />
        Upload Image
      </h2>

      {imageUrl ? (
        <div className="relative group">
          <div className="relative w-full aspect-square max-w-md mx-auto rounded-2xl overflow-hidden shadow-md">
            <Image
              src={imageUrl}
              alt="Post preview"
              fill
              className="object-cover"
              priority
            />
          </div>

          <button
            type="button"
            onClick={() => setImageUrl(null)}
            className="absolute top-3 right-3 p-2 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors duration-200 opacity-0 group-hover:opacity-100"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="mt-4 text-center">
            <label className="inline-flex items-center gap-2 px-4 py-2 bg-gray-50 text-gray-700 rounded-full font-medium hover:bg-gray-100 border border-gray-200 cursor-pointer transition-all duration-200">
              <Camera className="w-4 h-4" />
              Change Image
              <input
                type="file"
                hidden
                onChange={handleImageUpload}
                accept="image/*"
                disabled={uploading}
              />
            </label>
          </div>
        </div>
      ) : (
        <div
          className={`relative w-full h-64 border-2 border-dashed rounded-2xl cursor-pointer transition-all duration-200 ${
            dragActive
              ? "border-purple-400 bg-purple-50"
              : "border-gray-300 bg-gray-50 hover:bg-gray-100"
          }`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
        >
          <label className="absolute inset-0 flex flex-col items-center justify-center cursor-pointer">
            {uploading ? (
              <div className="text-center">
                <Loader2 className="w-12 h-12 animate-spin text-purple-600 mx-auto mb-3" />
                <p className="text-gray-600 font-medium">Uploading...</p>
              </div>
            ) : (
              <div className="text-center">
                <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <ImagePlus className="w-8 h-8 text-purple-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  Choose an image to upload
                </h3>
                <p className="text-gray-600 mb-4">
                  Drag and drop or click to browse
                </p>
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-full font-medium hover:bg-purple-700 transition-colors duration-200">
                  <Upload className="w-4 h-4" />
                  Select Image
                </div>
              </div>
            )}
            <input
              type="file"
              hidden
              onChange={handleImageUpload}
              accept="image/*"
              disabled={uploading}
            />
          </label>
        </div>
      )}

      <p className="text-xs text-gray-500 text-center mt-2">
        Supported: JPG, PNG, GIF (max 10MB)
      </p>
    </div>
  );
}
