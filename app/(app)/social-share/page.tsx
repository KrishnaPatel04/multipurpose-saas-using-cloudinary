"use client";

import React, { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { CldImage, getCldImageUrl } from "next-cloudinary";
import JSZip from "jszip";

export const socialFormats = {
  "Instagram Square (1:1)": { width: 1080, height: 1080 },
  "Instagram Portrait (4:5)": { width: 1080, height: 1350 },
  "Instagram Story / Reel (9:16)": { width: 1080, height: 1920 },
  "Twitter Post (16:9)": { width: 1200, height: 675 },
  "Twitter Header (3:1)": { width: 1500, height: 500 },
  "Facebook Cover (205:78)": { width: 820, height: 312 },
  "Facebook Feed Post (4:5)": { width: 1080, height: 1350 },
  "LinkedIn Post (1.91:1)": { width: 1200, height: 627 },
  "LinkedIn Banner (4:1)": { width: 1584, height: 396 },
  "YouTube Thumbnail (16:9)": { width: 1280, height: 720 },
  "Pinterest Pin (2:3)": { width: 1000, height: 1500 },
} as const;

type SocialFormatKey = keyof typeof socialFormats;

const toFileName = (name: string) =>
  name.replace(/[^a-zA-Z0-9]+/g, "_").replace(/^_|_$/g, "").toLowerCase();

const saveBlob = (blob: Blob, fileName: string) => {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
};

export default function SocialShare() {
  const router = useRouter();
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [selectedFormat, setSelectedFormat] =
    useState<SocialFormatKey>("Instagram Square (1:1)");
  const [isUploading, setIsUploading] = useState(false);
  const [isZipping, setIsZipping] = useState(false);
  const [zipProgress, setZipProgress] = useState(0);
  const imageRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("image");
    if (id) setUploadedImage(id);
  }, []);


  const handleFileUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch("/api/image-upload", {
        method: "POST",
        body: formData,
      });

      if (response.status === 401) {
        alert("Your free try is used up. Please sign in to continue.");
        router.push("/sign-in?redirect_url=/social-share");
        return;
      }
      if (!response.ok) throw new Error("Failed to upload image");

      const data = await response.json();
      setUploadedImage(data.publicId);
    } catch (error) {
      console.error(error);
      alert("Failed to upload image");
    } finally {
      setIsUploading(false);
    }
  };

  const handleDownload = async () => {
    if (!imageRef.current) return;
    try {
      const response = await fetch(imageRef.current.src);
      const blob = await response.blob();
      saveBlob(blob, `${toFileName(selectedFormat)}.png`);
    } catch (error) {
      console.error(error);
      alert("Download failed");
    }
  };

  const handleDownloadAll = async () => {
    if (!uploadedImage) return;

    setIsZipping(true);
    setZipProgress(0);

    try {
      const zip = new JSZip();
      const entries = Object.entries(socialFormats);
      let done = 0;

      const results = await Promise.allSettled(
        entries.map(async ([name, size]) => {
          const url = getCldImageUrl({
            src: uploadedImage,
            width: size.width,
            height: size.height,
            crop: "fill",
            gravity: "auto",
            format: "jpg",
            quality: "auto",
          });

          const response = await fetch(url);
          if (!response.ok) throw new Error(`Failed: ${name}`);

          const blob = await response.blob();
          zip.file(`${toFileName(name)}.jpg`, blob);
          setZipProgress(Math.round((++done / entries.length) * 100));
        })
      );

      const failed = results.filter((r) => r.status === "rejected").length;
      if (failed === entries.length) throw new Error("All formats failed");

      const content = await zip.generateAsync({ type: "blob" });
      saveBlob(content, "social-media-pack.zip");

      if (failed > 0) {
        alert(`${failed} format(s) failed and were left out of the ZIP.`);
      }
    } catch (error) {
      console.error(error);
      alert("Could not create the ZIP file");
    } finally {
      setIsZipping(false);
      setZipProgress(0);
    }
  };

  return (
    <div className="container mx-auto p-4 max-w-4xl">
      <h1 className="text-3xl font-bold mb-6 text-center">
        Social Media Image Creator
      </h1>

      <div className="card">
        <div className="card-body">
          <h2 className="card-title mb-4">Upload an Image</h2>
          <div className="form-control">
            <label className="label">
              <span className="label-text">Choose an image file</span>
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
            <div className="mt-4">
              <progress className="progress progress-primary w-full" />
            </div>
          )}

          {uploadedImage && (
            <div className="mt-6 space-y-6">
              <div className="form-control">
                <label className="label">
                  <span className="label-text">Select Social Format</span>
                </label>
                <select
                  className="select select-bordered w-full"
                  value={selectedFormat}
                  onChange={(e) =>
                    setSelectedFormat(e.target.value as SocialFormatKey)
                  }
                >
                  {(Object.keys(socialFormats) as SocialFormatKey[]).map(
                    (format) => (
                      <option key={format} value={format}>
                        {format}
                      </option>
                    )
                  )}
                </select>
              </div>

              <div className="mt-6">
                <h3 className="text-lg font-semibold mb-2">Preview:</h3>
                <div className="flex justify-center">
                  <CldImage
                    key={selectedFormat}
                    src={uploadedImage}
                    width={socialFormats[selectedFormat].width}
                    height={socialFormats[selectedFormat].height}
                    crop="fill"
                    gravity="auto"
                    sizes="100vw"
                    alt={selectedFormat}
                    ref={imageRef}
                  />
                </div>
              </div>

              {isZipping && (
                <progress
                  className="progress progress-secondary w-full"
                  value={zipProgress}
                  max={100}
                />
              )}

              <div className="card-actions justify-end mt-6 gap-2">
                <button
                  type="button"
                  className="btn btn-outline btn-primary"
                  onClick={handleDownloadAll}
                  disabled={isZipping}
                >
                  {isZipping
                    ? `Creating ZIP... ${zipProgress}%`
                    : "Download all formats (ZIP)"}
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleDownload}
                  disabled={isZipping}
                >
                  Download for {selectedFormat}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}