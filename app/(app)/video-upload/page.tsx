"use client";

import React, { useState } from "react";
import axios from "axios";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import toast, { Toaster } from "react-hot-toast";

function VideoUpload() {
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);

  const router = useRouter();
  const { isSignedIn, isLoaded } = useUser();
  const MAX_FILE_SIZE = 70 * 1024 * 1024; // 70 MB

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!file) return;
    if (file.size > MAX_FILE_SIZE) {
      toast.error("File size too large (max 70 MB)");
      return;
    }

    // only ask for login once they actually try to upload
    if (!isLoaded) return;
    if (!isSignedIn) {
      setShowLoginModal(true);
      return;
    }

    setIsUploading(true);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("title", title);
    formData.append("description", description);
    formData.append("originalSize", file.size.toString());

    try {
      const response = await axios.post("/api/video-upload", formData);

      if (response.status === 200) {
        toast.success("Video uploaded successfully!");
        setTitle("");
        setDescription("");
        setFile(null);
        router.push("/home");
      } else {
        toast.error("Failed to upload video");
      }
    } catch (error) {
      console.error(error);
      // session expired while on the page
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        setShowLoginModal(true);
      } else {
        toast.error("Failed to upload video");
      }
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="container mx-auto p-4 max-w-4xl">
      <Toaster position="top-right" />
      <h1 className="text-2xl font-bold mb-4">Upload Video</h1>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label">
            <span className="label-text">Title</span>
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="input input-bordered w-full"
            required
          />
        </div>

        <div>
          <label className="label">
            <span className="label-text">Description</span>
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="textarea textarea-bordered w-full"
          />
        </div>

        <div>
          <label className="label">
            <span className="label-text">Video File</span>
          </label>
          <input
            type="file"
            accept="video/*"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="file-input file-input-bordered w-full"
            required
          />
        </div>

        <button
          type="submit"
          className="btn btn-primary"
          disabled={isUploading}
        >
          {isUploading ? "Uploading..." : "Upload Video"}
        </button>
      </form>

      {showLoginModal && (
        <div className="modal modal-open">
          <div className="modal-box">
            <h3 className="font-bold text-lg">Sign in to upload</h3>
            <p className="py-4">
              You&apos;re not logged in. Sign in or create a free account to
              upload and compress your video.
            </p>
            <div className="modal-action">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setShowLoginModal(false)}
              >
                Cancel
              </button>
              <Link
                href="/sign-up?redirect_url=/video-upload"
                className="btn btn-outline btn-primary"
              >
                Sign up
              </Link>
              <Link
                href="/sign-in?redirect_url=/video-upload"
                className="btn btn-primary"
              >
                Go to login
              </Link>
            </div>
          </div>
          <div
            className="modal-backdrop"
            onClick={() => setShowLoginModal(false)}
          />
        </div>
      )}
    </div>
  );
}

export default VideoUpload;