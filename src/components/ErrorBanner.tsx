"use client";

import { useEffect, useState } from "react";

interface ErrorBannerProps {
  initialError: string;
}

export default function ErrorBanner({ initialError }: ErrorBannerProps) {
  const [error, setError] = useState<string | null>(initialError);

  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => setError(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [error]);

  if (!error) return null;

  return (
    <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-xl">
      <p className="text-red-800 text-sm">{error}</p>
    </div>
  );
}
