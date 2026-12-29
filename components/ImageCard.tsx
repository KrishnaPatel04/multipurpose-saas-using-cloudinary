"use client";

import React from "react";
import Link from "next/link";
import { CldImage } from "next-cloudinary";
import { ImageIcon, FileUp, Maximize } from "lucide-react";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import { filesize } from "filesize";
import type { ImageAsset } from "@/app/generated/prisma/client";
import ShareButton from "@/components/ShareButton";
dayjs.extend(relativeTime);

export default function ImageCard({ image }: { image: ImageAsset }) {
  return (
    <div className="card bg-base-100 shadow-xl hover:shadow-2xl transition-all duration-300">
      <figure className="aspect-video relative overflow-hidden">
        <CldImage
          src={image.publicId}
          width={400}
          height={225}
          crop="fill"
          gravity="auto"
          alt={image.fileName}
          className="w-full h-full object-cover"
        />
        <div className="absolute top-2 left-2 bg-base-100/80 px-2 py-1 rounded-lg text-xs flex items-center gap-1">
          <ImageIcon className="w-3.5 h-3.5" />
          Image
        </div>
      </figure>

      <div className="card-body p-4">
        <h2 className="card-title text-lg font-bold line-clamp-1">
          {image.fileName}
        </h2>
        <p className="text-xs text-base-content/60">
          Uploaded {dayjs(image.createdAt).fromNow()}
        </p>

        <div className="grid grid-cols-2 gap-4 mt-3 text-xs">
          <div className="flex items-center gap-2">
            <FileUp className="w-4 h-4 text-primary shrink-0" />
            <div>
              <div className="font-semibold">Size</div>
              <div>{filesize(image.bytes)}</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Maximize className="w-4 h-4 text-secondary shrink-0" />
            <div>
              <div className="font-semibold">Dimensions</div>
              <div>
                {image.width} × {image.height}
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 mt-4 pt-3 border-t border-base-300">
            <ShareButton type="image" id={image.id} initialShareId={image.shareId} />
            <Link
                href={`/social-share?image=${encodeURIComponent(image.publicId)}`}
                className="btn btn-primary btn-sm"
            >
                Open in Social Share
            </Link>
        </div>
      </div>
    </div>
  );
}