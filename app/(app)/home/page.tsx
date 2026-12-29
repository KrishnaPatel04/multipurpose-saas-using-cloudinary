"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { Video, ImageAsset } from "@/app/generated/prisma/client";
import VideoCard from "@/components/videoCard";
import ImageCard from "@/components/ImageCard";

type Tab = "all" | "video" | "image";

type Item =
  | { type: "video"; time: number; data: Video }
  | { type: "image"; time: number; data: ImageAsset };

export default function HomePage() {
  const [videos, setVideos] = useState<Video[]>([]);
  const [images, setImages] = useState<ImageAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [signedOut, setSignedOut] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("all");

  const fetchMedia = useCallback(async () => {
    try {
      const [videoRes, imageRes] = await Promise.all([
        fetch("/api/videos"),
        fetch("/api/images"),
      ]);

      if (videoRes.status === 401 || imageRes.status === 401) {
        setSignedOut(true);
        return;
      }
      if (!videoRes.ok || !imageRes.ok) throw new Error("Failed to fetch");

      setVideos(await videoRes.json());
      setImages(await imageRes.json());
    } catch (err) {
      console.error(err);
      setError("Failed to load your files");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMedia();
  }, [fetchMedia]);

  const handleDownload = useCallback(async (url: string, title: string) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = `${title.replace(/\s+/g, "_")}.mp4`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch (err) {
      console.error(err);
      alert("Download failed");
    }
  }, []);

  const items = useMemo<Item[]>(() => {
    const all: Item[] = [
      ...videos.map((v): Item => ({
        type: "video",
        time: new Date(v.createdAt).getTime(),
        data: v,
      })),
      ...images.map((i): Item => ({
        type: "image",
        time: new Date(i.createdAt).getTime(),
        data: i,
      })),
    ];
    return all
      .filter((item) => tab === "all" || item.type === tab)
      .sort((a, b) => b.time - a.time);
  }, [videos, images, tab]);

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[50vh]">
        <span className="loading loading-spinner loading-lg" />
      </div>
    );
  }

  if (signedOut) {
    return (
      <div className="text-center py-16 space-y-4">
        <h1 className="text-2xl font-bold">Your files live here</h1>
        <p className="text-base-content/70">
          Sign in to see the images and videos you&apos;ve processed.
        </p>
        <Link href="/sign-in" className="btn btn-primary">
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4">
      <h1 className="text-2xl font-bold mb-4">Your files</h1>

      <div role="tablist" className="tabs tabs-boxed w-fit mb-6">
        {(
          [
            ["all", `All (${videos.length + images.length})`],
            ["video", `Videos (${videos.length})`],
            ["image", `Images (${images.length})`],
          ] as [Tab, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            role="tab"
            className={`tab ${tab === key ? "tab-active" : ""}`}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {error && <div className="alert alert-error mb-4">{error}</div>}

      {items.length === 0 && !error ? (
        <div className="text-center text-base-content/70 py-12 space-y-3">
          <p className="text-lg">Nothing here yet.</p>
          <div className="flex justify-center gap-2">
            <Link href="/social-share" className="btn btn-outline btn-sm">
              Resize an image
            </Link>
            <Link href="/video-upload" className="btn btn-primary btn-sm">
              Upload a video
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {items.map((item) =>
            item.type === "video" ? (
              <VideoCard
                key={`v-${item.data.id}`}
                video={item.data}
                onDownload={handleDownload}
              />
            ) : (
              <ImageCard key={`i-${item.data.id}`} image={item.data} />
            )
          )}
        </div>
      )}
    </div>
  );
}