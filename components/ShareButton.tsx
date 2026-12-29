"use client";

import React, { useState } from "react";
import { Share2, Copy, Check } from "lucide-react";

interface ShareButtonProps {
  type: "video" | "image";
  id: string;
  initialShareId: string | null;
}

export default function ShareButton({ type, id, initialShareId }: ShareButtonProps) {
  const [shareId, setShareId] = useState<string | null>(initialShareId);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    if (shareId) {
      setOpen(true);
      return;
    }
    setLoading(true);
    try {
      const response = await fetch("/api/share", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, id }),
      });
      if (!response.ok) throw new Error("Failed");
      const data = await response.json();
      setShareId(data.shareId);
      setOpen(true);
    } catch (error) {
      console.error(error);
      alert("Could not create a share link");
    } finally {
      setLoading(false);
    }
  };

  const handleStopSharing = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/share", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, id }),
      });
      if (!response.ok) throw new Error("Failed");
      setShareId(null);
      setOpen(false);
    } catch (error) {
      console.error(error);
      alert("Could not stop sharing");
    } finally {
      setLoading(false);
    }
  };

  const url = open && shareId ? `${window.location.origin}/share/${shareId}` : "";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      alert("Copy failed. Select the link and copy it manually.");
    }
  };

  return (
    <>
      <button
        type="button"
        className="btn btn-outline btn-sm"
        onClick={handleShare}
        disabled={loading}
      >
        <Share2 className="w-4 h-4" />
        Share
      </button>

      {open && shareId && (
        <div className="modal modal-open">
          <div className="modal-box">
            <h3 className="font-bold text-lg">Share link</h3>
            <p className="py-2 text-sm text-base-content/70">
              Anyone with this link can view this file, even without an account.
            </p>
            <div className="join w-full">
              <input
                readOnly
                value={url}
                onFocus={(e) => e.target.select()}
                className="input input-bordered join-item w-full text-sm"
              />
              <button
                type="button"
                className="btn btn-primary join-item"
                onClick={handleCopy}
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <div className="modal-action">
              <button
                type="button"
                className="btn btn-outline btn-error btn-sm"
                onClick={handleStopSharing}
                disabled={loading}
              >
                Stop sharing
              </button>
              <button type="button" className="btn btn-sm" onClick={() => setOpen(false)}>
                Close
              </button>
            </div>
          </div>
          <div className="modal-backdrop" onClick={() => setOpen(false)} />
        </div>
      )}
    </>
  );
}