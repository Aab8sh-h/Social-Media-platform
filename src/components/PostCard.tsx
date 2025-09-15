import Image from "next/image";
import Link from "next/link";
import { Heart, MessageCircle } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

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

interface PostCardProps {
  post: Post;
}

const DEFAULT_AVATAR = "/default-avatar.png";

export default function PostCard({ post }: PostCardProps) {
  return (
    <div className="group bg-white rounded-xl sm:rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 border border-slate-200/50 overflow-hidden backdrop-blur-sm">
      {/*Post Image*/}
      <Link href={`/post/${post.id}`}>
        <div className="relative aspect-square overflow-hidden">
          <Image
            src={post.image_url}
            alt={post.caption || "Post"}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-500"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          />

          {/*Hover*/}
          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
            <div className="flex items-center space-x-6 text-white">
              <div className="flex items-center space-x-2">
                <Heart className="w-6 h-6" />
                <span className="text-lg font-semibold">{post.like_count}</span>
              </div>
              <div className="flex items-center space-x-2">
                <MessageCircle className="w-6 h-6" />
                <span className="text-lg font-semibold">
                  {post.comment_count}
                </span>
              </div>
            </div>
          </div>
        </div>
      </Link>

      {/*Info*/}
      <div className="p-4 sm:p-5">
        <Link
          href={`/profile/${post.author.id}`}
          className="flex items-center space-x-3 mb-3 group/author hover:bg-slate-50 -mx-1 px-1 py-1 rounded-lg transition-colors duration-200"
        >
          <div className="relative w-8 h-8 sm:w-10 sm:h-10 flex-shrink-0">
            <div className="absolute inset-0 bg-gradient-to-br from-purple-500 to-blue-600 rounded-full p-0.5">
              <div className="w-full h-full bg-white rounded-full p-0.5">
                <Image
                  src={post.author.avatar_url || DEFAULT_AVATAR}
                  alt={post.author.display_name}
                  fill
                  className="rounded-full object-cover"
                />
              </div>
            </div>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm sm:text-base font-semibold text-slate-800 truncate group-hover/author:text-purple-600 transition-colors">
              {post.author.display_name}
            </p>
            <p className="text-xs text-slate-500">
              {formatDistanceToNow(new Date(post.created_at), {
                addSuffix: true,
              })}
            </p>
          </div>
        </Link>

  
        {post.caption && (
          <Link href={`/post/${post.id}`}>
            <p className="text-sm sm:text-base text-slate-700 line-clamp-2 mb-3 hover:text-slate-900 transition-colors cursor-pointer">
              {post.caption}
            </p>
          </Link>
        )}

 
        <div className="flex items-center justify-between text-slate-500">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-1">
              <Heart className="w-4 h-4" />
              <span className="text-sm font-medium">{post.like_count}</span>
            </div>
            <div className="flex items-center space-x-1">
              <MessageCircle className="w-4 h-4" />
              <span className="text-sm font-medium">{post.comment_count}</span>
            </div>
          </div>

          <Link
            href={`/post/${post.id}`}
            className="text-xs text-purple-600 hover:text-purple-700 font-medium px-2 py-1 rounded-md hover:bg-purple-50 transition-all duration-200"
          >
            View Post
          </Link>
        </div>
      </div>
    </div>
  );
}
