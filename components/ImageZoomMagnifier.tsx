"use client";

import React, { useState, useRef } from "react";
import { ZoomIn } from "lucide-react";

interface ImageZoomMagnifierProps {
  src: string;
  alt: string;
  zoomScale?: number;
  onClick?: () => void;
  className?: string;
}

/**
 * Lupa interativa HD para joias:
 * Renderiza a imagem em resolução nativa (sem downscale) e amplia suavemente
 * acompanhando o cursor do mouse via transform-origin dinâmico.
 */
export default function ImageZoomMagnifier({
  src,
  alt,
  zoomScale = 2.4,
  onClick,
  className = "",
}: ImageZoomMagnifierProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isZoomed, setIsZoomed] = useState(false);
  const [origin, setOrigin] = useState({ x: 50, y: 50 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    setOrigin({ x, y });
  };

  return (
    <div
      ref={containerRef}
      onMouseEnter={() => setIsZoomed(true)}
      onMouseLeave={() => {
        setIsZoomed(false);
        setOrigin({ x: 50, y: 50 });
      }}
      onMouseMove={handleMouseMove}
      onClick={onClick}
      className={`relative w-full h-full overflow-hidden select-none ${
        isZoomed ? "cursor-crosshair" : "cursor-zoom-in"
      } ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        decoding="async"
        draggable={false}
        style={{
          transformOrigin: `${origin.x}% ${origin.y}%`,
          transform: isZoomed ? `scale(${zoomScale})` : "scale(1)",
        }}
        className="w-full h-full object-cover object-center transition-transform duration-150 ease-out will-change-transform"
      />

      {/* Dica discreta de lupa (some automaticamente durante o zoom) */}
      <span
        className={`pointer-events-none hidden sm:inline-flex items-center gap-1.5 absolute bottom-3 right-3 z-10 rounded-full bg-black/55 backdrop-blur-xs px-3 py-1 text-[10px] font-medium text-white transition-opacity duration-200 ${
          isZoomed ? "opacity-0" : "opacity-90"
        }`}
      >
        <ZoomIn className="h-3 w-3 text-brand-gold" /> Passe o mouse para ampliar
      </span>
    </div>
  );
}
