"use client";

import React, { useRef, useState } from "react";
import { Volume2, VolumeX, Play } from "lucide-react";
import { parseVideoUrl } from "@/lib/video-utils";

interface MediaVideoProps {
  url: string;
  poster?: string;
  mode?: "banner" | "product";
  className?: string;
  title?: string;
}

export default function MediaVideo({
  url,
  poster,
  mode = "product",
  className = "",
  title = "Vídeo FEMMI Joias",
}: MediaVideoProps) {
  const parsed = parseVideoUrl(url);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isMuted, setIsMuted] = useState(true);

  if (!parsed) return null;

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!videoRef.current) return;
    const nextMuted = !isMuted;
    videoRef.current.muted = nextMuted;
    setIsMuted(nextMuted);
  };

  if (parsed.type === "youtube" || parsed.type === "vimeo") {
    return (
      <div className={`relative w-full h-full bg-black overflow-hidden ${className}`}>
        <iframe
          src={parsed.embedUrl}
          title={title}
          className="absolute inset-0 w-full h-full border-0"
          allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
          allowFullScreen
        />
      </div>
    );
  }

  return (
    <div className={`relative w-full h-full bg-stone-950 overflow-hidden ${className}`}>
      <video
        ref={videoRef}
        src={parsed.src}
        poster={poster || undefined}
        autoPlay
        muted={isMuted}
        loop
        playsInline
        controls={mode === "product"}
        preload="metadata"
        className="w-full h-full object-cover object-center"
      />
      {mode === "banner" && (
        <button
          type="button"
          onClick={toggleMute}
          aria-label={isMuted ? "Ativar som do vídeo" : "Silenciar vídeo"}
          title={isMuted ? "Ativar som" : "Silenciar"}
          className="absolute bottom-3 right-3 z-20 inline-flex items-center gap-1.5 rounded-full bg-black/60 hover:bg-black/80 text-white px-3 py-1.5 text-[11px] font-medium backdrop-blur-sm transition-colors cursor-pointer"
        >
          {isMuted ? (
            <>
              <VolumeX className="h-3.5 w-3.5" /> Som
            </>
          ) : (
            <>
              <Volume2 className="h-3.5 w-3.5" /> Ativo
            </>
          )}
        </button>
      )}
    </div>
  );
}

export function VideoBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-stone-950/80 text-white px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider backdrop-blur-sm">
      <Play className="h-2.5 w-2.5 fill-current" /> Vídeo
    </span>
  );
}
