"use client";

import React, { useState, useEffect, useCallback } from "react";
import { getCldVideoUrl, getCldImageUrl } from "next-cloudinary";
import { Download, Clock, FileDown, FileUp } from "lucide-react";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import { filesize } from "filesize";
import type { Video } from "@/app/generated/prisma/client";
import ShareButton from "@/components/ShareButton";

dayjs.extend(relativeTime);

interface VideoCardProps {
  video: Video;
  onDownload: (url: string, title: string) => void;
}

const VideoCard: React.FC<VideoCardProps> = ({ video, onDownload }) => {
  const [isHovered, setIsHovered] = useState(false);
  const [previewError, setPreviewError] = useState(false);

  const getThumbnailUrl = useCallback((publicId: string) => {
    return getCldImageUrl({
      src: publicId,
      width: 400,
      height: 225,
      crop: "fill",
      format: "jpg",
      quality: "auto",
      assetType: "video",
    });
  }, []);

  const getFullVideoUrl = useCallback((publicId: string) => {
    return getCldVideoUrl({
      src: publicId,
      width: 1920,
      height: 1080,
    });
  }, []);

  const getPreviewVideoUrl = useCallback((publicId: string) => {
    return getCldVideoUrl({
      src: publicId,
      width: 400,
      height: 225,
      rawTransformations: ["e_preview:duration_15:max_seg_9:min_seg_dur_1"],
    });
  }, []);

  const formatSize = useCallback((size: number) => {
    return filesize(size);
  }, []);

  const formatDuration = useCallback((seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.round(seconds % 60);
    return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;
  }, []);

  const originalBytes = Number(video.originalSize);
  const compressedBytes = Number(video.compressedSize);
  const compressionPercentage =
    originalBytes > 0
      ? Math.round((1 - compressedBytes / originalBytes) * 100)
      : 0;

  useEffect(() => {
    setPreviewError(false);
  }, [isHovered]);

  const handlePreviewError = () => {
    setPreviewError(true);
  };

  return (
    <div
      className="card bg-base-100 shadow-xl hover:shadow-2xl transition-all duration-300 overflow-hidden"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <figure className="aspect-video relative overflow-hidden">
        {isHovered ? (
          previewError ? (
            <div className="w-full h-full flex items-center justify-center bg-base-200 text-error text-sm">
              Preview not available
            </div>
          ) : (
            <video
              src={getPreviewVideoUrl(video.publicId)}
              autoPlay
              muted
              loop
              onError={handlePreviewError}
              className="w-full h-full object-cover"
            />
          )
        ) : (
          <img
            src={getThumbnailUrl(video.publicId)}
            alt={video.title}
            className="w-full h-full object-cover"
          />
        )}

        <div className="absolute bottom-2 right-2 bg-base-100/80 px-2 py-1 rounded-lg text-xs flex items-center gap-1">
          <Clock className="w-3.5 h-3.5" />
          <span>{formatDuration(video.duration)}</span>
        </div>
      </figure>

      <div className="card-body p-4">
        <h2 className="card-title text-lg font-bold line-clamp-1">
          {video.title}
        </h2>
        <p className="text-sm text-base-content/70 line-clamp-2">
          {video.description}
        </p>
        <p className="text-xs text-base-content/60 mt-1">
          Uploaded {dayjs(video.createdAt).fromNow()}
        </p>

        <div className="grid grid-cols-2 gap-4 mt-3 text-xs">
          <div className="flex items-center gap-2">
            <FileUp className="w-4 h-4 text-primary shrink-0" />
            <div>
              <div className="font-semibold">Original</div>
              <div>{formatSize(originalBytes)}</div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <FileDown className="w-4 h-4 text-secondary shrink-0" />
            <div>
              <div className="font-semibold">Compressed</div>
              <div>{formatSize(compressedBytes)}</div>
            </div>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-base-300 space-y-3">
          <div className="text-sm font-semibold">
            Compression:{" "}
            <span className="text-accent">{compressionPercentage}%</span>
          </div>

          <div className="flex gap-2">
            <div className="flex-1 [&>button]:w-full">
              <ShareButton
                type="video"
                id={video.id}
                initialShareId={video.shareId}
              />
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm flex-1"
              onClick={() =>
                onDownload(getFullVideoUrl(video.publicId), video.title)
              }
            >
              <Download className="w-4 h-4" />
              Download
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VideoCard;