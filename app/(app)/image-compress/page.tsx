"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getCldImageUrl } from "next-cloudinary";
import { filesize } from "filesize";

const QUALITY_PRESETS = {
  "Auto (recommended)": "auto",
  "High quality": 80,
  Medium: 60,
  "Smallest file": 40,
} as const;

const FORMATS = {
  "Auto (best for your browser)": "auto",
  JPG: "jpg",
  WebP: "webp",
  AVIF: "avif",
} as const;

const MAX_WIDTHS = {
  "Keep original size": null,
  "2000 px": 2000,
  "1600 px": 1600,
  "1200 px": 1200,
  "800 px": 800,
} as const;

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

type QualityKey = keyof typeof QUALITY_PRESETS;
type FormatKey = keyof typeof FORMATS;
type WidthKey = keyof typeof MAX_WIDTHS;

interface Result {
  url: string;
  size: number;
  type: string;
}

export default function ImageCompress() {
  const router = useRouter();

  const [file, setFile] = useState<File | null>(null);
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [publicId, setPublicId] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const [quality, setQuality] = useState<QualityKey>("Auto (recommended)");
  const [format, setFormat] = useState<FormatKey>("Auto (best for your browser)");
  const [maxWidth, setMaxWidth] = useState<WidthKey>("Keep original size");

  const [result, setResult] = useState<Result | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // free browser memory when previews change
  useEffect(() => {
    return () => {
      if (originalUrl) URL.revokeObjectURL(originalUrl);
    };
  }, [originalUrl]);

  useEffect(() => {
    return () => {
      if (result) URL.revokeObjectURL(result.url);
    };
  }, [result]);

  // build the compressed version whenever settings change
  useEffect(() => {
    if (!publicId) return;

    const controller = new AbortController();
    setIsProcessing(true);
    setError(null);

    const timer = setTimeout(async () => {
      try {
        const options: Parameters<typeof getCldImageUrl>[0] = {
          src: publicId,
          quality: QUALITY_PRESETS[quality],
          format: FORMATS[format],
        };
        const width = MAX_WIDTHS[maxWidth];
        if (width) {
          options.width = width;
          options.crop = "limit"; // only shrinks, never enlarges
        }

        const response = await fetch(getCldImageUrl(options), {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Compression failed");

        const blob = await response.blob();
        setResult({
          url: URL.createObjectURL(blob),
          size: blob.size,
          type: blob.type,
        });
      } catch (err) {
        if (controller.signal.aborted) return;
        console.error(err);
        setError("Could not compress the image. Try different settings.");
      } finally {
        if (!controller.signal.aborted) setIsProcessing(false);
      }
    }, 400);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [publicId, quality, format, maxWidth]);

  const handleFileUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const selected = event.target.files?.[0];
    if (!selected) return;

    if (!selected.type.startsWith("image/")) {
      alert("Please choose an image file");
      return;
    }
    if (selected.size > MAX_FILE_SIZE) {
      alert("Image is too large (max 10 MB)");
      return;
    }

    setIsUploading(true);
    setResult(null);
    setPublicId(null);

    const formData = new FormData();
    formData.append("file", selected);

    try {
      const response = await fetch("/api/image-upload", {
        method: "POST",
        body: formData,
      });

      if (response.status === 401) {
        alert("Your free try is used up. Please sign in to continue.");
        router.push("/sign-in?redirect_url=/image-compress");
        return;
      }
      if (!response.ok) throw new Error("Upload failed");

      const data = await response.json();
      setFile(selected);
      setOriginalUrl(URL.createObjectURL(selected));
      setPublicId(data.publicId);
    } catch (err) {
      console.error(err);
      alert("Failed to upload image");
    } finally {
      setIsUploading(false);
    }
  };

  const handleDownload = () => {
    if (!result || !file) return;

    let ext = result.type.split("/")[1] || "jpg";
    if (ext === "jpeg") ext = "jpg";
    const baseName = file.name.replace(/\.[^.]+$/, "");

    const link = document.createElement("a");
    link.href = result.url;
    link.download = `${baseName}-compressed.${ext}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const savedPercent =
    result && file ? Math.round((1 - result.size / file.size) * 100) : 0;

  return (
    <div className="container mx-auto p-4 max-w-5xl">
      <h1 className="text-3xl font-bold mb-6 text-center">Image Compressor</h1>

      <div className="card bg-base-100 shadow-xl">
        <div className="card-body">
          <div className="form-control">
            <label className="label">
              <span className="label-text">Choose an image (max 10 MB)</span>
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              disabled={isUploading}
              className="file-input file-input-bordered file-input-primary w-full"
            />
          </div>

          {isUploading && (
            <progress className="progress progress-primary w-full mt-4" />
          )}

          {publicId && file && originalUrl && (
            <div className="mt-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Quality</span>
                  </label>
                  <select
                    className="select select-bordered w-full"
                    value={quality}
                    onChange={(e) => setQuality(e.target.value as QualityKey)}
                  >
                    {(Object.keys(QUALITY_PRESETS) as QualityKey[]).map((key) => (
                      <option key={key} value={key}>
                        {key}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Format</span>
                  </label>
                  <select
                    className="select select-bordered w-full"
                    value={format}
                    onChange={(e) => setFormat(e.target.value as FormatKey)}
                  >
                    {(Object.keys(FORMATS) as FormatKey[]).map((key) => (
                      <option key={key} value={key}>
                        {key}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Max width</span>
                  </label>
                  <select
                    className="select select-bordered w-full"
                    value={maxWidth}
                    onChange={(e) => setMaxWidth(e.target.value as WidthKey)}
                  >
                    {(Object.keys(MAX_WIDTHS) as WidthKey[]).map((key) => (
                      <option key={key} value={key}>
                        {key}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {error && <div className="alert alert-error">{error}</div>}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h3 className="font-semibold mb-2">
                    Original · {filesize(file.size)}
                  </h3>
                  <div className="bg-base-200 rounded-lg flex items-center justify-center min-h-48">
                    <img
                      src={originalUrl}
                      alt="Original"
                      className="max-h-80 w-auto object-contain rounded-lg"
                    />
                  </div>
                </div>

                <div>
                  <h3 className="font-semibold mb-2">
                    Compressed {result ? `· ${filesize(result.size)}` : ""}
                  </h3>
                  <div className="bg-base-200 rounded-lg flex items-center justify-center min-h-48 relative">
                    {result && (
                      <img
                        src={result.url}
                        alt="Compressed"
                        className="max-h-80 w-auto object-contain rounded-lg"
                      />
                    )}
                    {isProcessing && (
                      <div className="absolute inset-0 flex items-center justify-center bg-base-100/60 rounded-lg">
                        <span className="loading loading-spinner loading-lg" />
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {result && !isProcessing && (
                <div className="stats stats-vertical sm:stats-horizontal shadow w-full">
                  <div className="stat">
                    <div className="stat-title">Original</div>
                    <div className="stat-value text-2xl">{filesize(file.size)}</div>
                  </div>
                  <div className="stat">
                    <div className="stat-title">Compressed</div>
                    <div className="stat-value text-2xl">{filesize(result.size)}</div>
                  </div>
                  <div className="stat">
                    <div className="stat-title">Saved</div>
                    <div
                      className={`stat-value text-2xl ${
                        savedPercent > 0 ? "text-success" : "text-warning"
                      }`}
                    >
                      {savedPercent > 0 ? `${savedPercent}%` : "None"}
                    </div>
                    {savedPercent <= 0 && (
                      <div className="stat-desc">
                        Already well optimized. Try a lower quality or smaller width.
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="card-actions justify-end">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleDownload}
                  disabled={!result || isProcessing}
                >
                  Download compressed image
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}