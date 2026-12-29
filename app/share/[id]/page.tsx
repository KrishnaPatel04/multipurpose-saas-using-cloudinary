"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { getCldImageUrl, getCldVideoUrl } from "next-cloudinary";
import dayjs from "dayjs";
import { filesize } from "filesize";

interface SharedVideo {
  title: string;
  description: string | null;
  publicId: string;
  originalSize: string;
  compressedSize: string;
  duration: number;
  createdAt: string;
}

interface SharedImage {
  fileName: string;
  publicId: string;
  bytes: number;
  width: number;
  height: number;
  createdAt: string;
}

type Shared =
  | { type: "video"; data: SharedVideo }
  | { type: "image"; data: SharedImage };

export default function SharePage() {
  const { id } = useParams<{ id: string }>();
  const [shared, setShared] = useState<Shared | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "missing">("loading");

  useEffect(() => {
    if (!id) return;
    fetch(`/api/shared/${id}`)
      .then(async (response) => {
        if (!response.ok) {
          setStatus("missing");
          return;
        }
        setShared(await response.json());
        setStatus("ready");
      })
      .catch(() => setStatus("missing"));
  }, [id]);

  const handleDownload = async (url: string, name: string) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch {
      alert("Download failed");
    }
  };

  if (status === "loading") {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <span className="loading loading-spinner loading-lg" />
      </div>
    );
  }

  if (status === "missing" || !shared) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-4 text-center">
        <h1 className="text-2xl font-bold">This link isn&apos;t available</h1>
        <p className="text-base-content/70">
          The file may have been removed, or sharing was turned off.
        </p>
        <Link href="/" className="btn btn-primary">
          Go to Cloudinary Showcase
        </Link>
      </div>
    );
  }

  const videoUrl =
    shared.type === "video"
      ? getCldVideoUrl({ src: shared.data.publicId, width: 1280 })
      : "";
  const imageUrl =
    shared.type === "image"
      ? getCldImageUrl({ src: shared.data.publicId, width: 1200 })
      : "";

  return (
    <div className="min-h-screen bg-base-200">
      <header className="navbar bg-base-100 px-4">
        <Link href="/" className="btn btn-ghost text-xl font-bold">
          Cloudinary Showcase
        </Link>
      </header>

      <main className="max-w-4xl mx-auto p-4 space-y-4">
        <div className="card bg-base-100 shadow-xl">
          <div className="card-body">
            {shared.type === "video" ? (
              <>
                <video src={videoUrl} controls className="w-full rounded-lg" />
                <h1 className="text-2xl font-bold">{shared.data.title}</h1>
                {shared.data.description && (
                  <p className="text-base-content/70">{shared.data.description}</p>
                )}
                <p className="text-sm text-base-content/60">
                  {filesize(Number(shared.data.compressedSize))} compressed from{" "}
                  {filesize(Number(shared.data.originalSize))} ·{" "}
                  {dayjs(shared.data.createdAt).format("D MMM YYYY")}
                </p>
                <div className="card-actions justify-end">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() =>
                      handleDownload(
                        videoUrl,
                        `${shared.data.title.replace(/\s+/g, "_")}.mp4`
                      )
                    }
                  >
                    Download
                  </button>
                </div>
              </>
            ) : (
              <>
                <img
                  src={imageUrl}
                  alt={shared.data.fileName}
                  className="w-full rounded-lg"
                />
                <h1 className="text-2xl font-bold">{shared.data.fileName}</h1>
                <p className="text-sm text-base-content/60">
                  {shared.data.width} × {shared.data.height} ·{" "}
                  {filesize(shared.data.bytes)} ·{" "}
                  {dayjs(shared.data.createdAt).format("D MMM YYYY")}
                </p>
                <div className="card-actions justify-end">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() =>
                      handleDownload(imageUrl, `${shared.data.fileName}`)
                    }
                  >
                    Download
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="text-center">
          <p className="text-base-content/70 mb-2">
            Resize images for every social platform and compress videos.
          </p>
          <Link href="/sign-up" className="btn btn-outline btn-primary">
            Try it free
          </Link>
        </div>
      </main>
    </div>
  );
}