'use client';
import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, ZoomIn, ZoomOut, RotateCcw, Download } from 'lucide-react';

function stripPrice(label) {
  return String(label || 'Retouched Jewelry')
    .replace(/\s*\([^)]*[₹$][^)]*\)/g, '')
    .trim();
}

function getTouchDistance(touches) {
  const dx = touches[0].clientX - touches[1].clientX;
  const dy = touches[0].clientY - touches[1].clientY;
  return Math.hypot(dx, dy);
}

function getTouchMidpoint(touches) {
  return {
    x: (touches[0].clientX + touches[1].clientX) / 2,
    y: (touches[0].clientY + touches[1].clientY) / 2,
  };
}

/**
 * Full-screen image modal supporting focal-point pinch-to-zoom, 1-finger drag/pan,
 * double-tap zoom at tap location, mouse wheel zoom at cursor, and toolbar controls.
 */
export default function ImagePreviewModal({ item, onClose, onDownload }) {
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const viewportRef = useRef(null);
  const gestureRef = useRef({
    mode: null, // 'pan' | 'pinch'
    startDist: 0,
    startScale: 1,
    startMidX: 0,
    startMidY: 0,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
    lastTap: 0,
  });

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  const resetZoom = () => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  };

  const clampScale = (next) => Math.min(5, Math.max(1, next));

  const zoomAroundPoint = (nextScaleRaw, clientX, clientY) => {
    const nextScale = clampScale(nextScaleRaw);
    if (nextScale === 1) {
      resetZoom();
      return;
    }

    const rect = viewportRef.current?.getBoundingClientRect();
    if (!rect || clientX == null || clientY == null) {
      setScale(nextScale);
      return;
    }

    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const fx = clientX - cx;
    const fy = clientY - cy;
    const ratio = nextScale / scale;

    setScale(nextScale);
    setOffset((prev) => ({
      x: fx - (fx - prev.x) * ratio,
      y: fy - (fy - prev.y) * ratio,
    }));
  };

  const handleZoomBy = (delta) => {
    const next = clampScale(Number((scale + delta).toFixed(2)));
    if (next === 1) {
      resetZoom();
    } else {
      const ratio = next / scale;
      setScale(next);
      setOffset((prev) => ({ x: prev.x * ratio, y: prev.y * ratio }));
    }
  };

  const handleDoubleTapOrClick = (clientX, clientY) => {
    if (scale > 1) {
      resetZoom();
    } else {
      zoomAroundPoint(2.5, clientX, clientY);
    }
  };

  const handleTouchStart = (e) => {
    if (e.touches.length === 2) {
      e.preventDefault();
      const mid = getTouchMidpoint(e.touches);
      gestureRef.current.mode = 'pinch';
      gestureRef.current.startDist = getTouchDistance(e.touches);
      gestureRef.current.startScale = scale;
      gestureRef.current.startMidX = mid.x;
      gestureRef.current.startMidY = mid.y;
      gestureRef.current.origX = offset.x;
      gestureRef.current.origY = offset.y;
    } else if (e.touches.length === 1) {
      const touch = e.touches[0];
      const now = Date.now();
      if (now - gestureRef.current.lastTap < 280) {
        handleDoubleTapOrClick(touch.clientX, touch.clientY);
        gestureRef.current.lastTap = 0;
        return;
      }
      gestureRef.current.lastTap = now;

      if (scale > 1) {
        gestureRef.current.mode = 'pan';
        gestureRef.current.startX = touch.clientX;
        gestureRef.current.startY = touch.clientY;
        gestureRef.current.origX = offset.x;
        gestureRef.current.origY = offset.y;
      }
    }
  };

  const handleTouchMove = (e) => {
    if (gestureRef.current.mode === 'pinch' && e.touches.length === 2) {
      e.preventDefault();
      const dist = getTouchDistance(e.touches);
      const mid = getTouchMidpoint(e.touches);
      if (gestureRef.current.startDist > 0) {
        const nextScale = clampScale(
          gestureRef.current.startScale * (dist / gestureRef.current.startDist)
        );
        if (nextScale === 1) {
          resetZoom();
          return;
        }
        const rect = viewportRef.current?.getBoundingClientRect();
        if (rect) {
          const cx = rect.left + rect.width / 2;
          const cy = rect.top + rect.height / 2;
          const startFx = gestureRef.current.startMidX - cx;
          const startFy = gestureRef.current.startMidY - cy;
          const curFx = mid.x - cx;
          const curFy = mid.y - cy;
          const ratio = nextScale / gestureRef.current.startScale;

          setScale(nextScale);
          setOffset({
            x: curFx - (startFx - gestureRef.current.origX) * ratio,
            y: curFy - (startFy - gestureRef.current.origY) * ratio,
          });
        } else {
          setScale(nextScale);
        }
      }
    } else if (
      gestureRef.current.mode === 'pan' &&
      e.touches.length === 1 &&
      scale > 1
    ) {
      e.preventDefault();
      const dx = e.touches[0].clientX - gestureRef.current.startX;
      const dy = e.touches[0].clientY - gestureRef.current.startY;
      setOffset({
        x: gestureRef.current.origX + dx,
        y: gestureRef.current.origY + dy,
      });
    }
  };

  const handleTouchEnd = (e) => {
    if (e.touches.length === 1 && scale > 1) {
      // Smoothly transition from 2-finger pinch to 1-finger pan if one finger remains
      gestureRef.current.mode = 'pan';
      gestureRef.current.startX = e.touches[0].clientX;
      gestureRef.current.startY = e.touches[0].clientY;
      gestureRef.current.origX = offset.x;
      gestureRef.current.origY = offset.y;
    } else {
      gestureRef.current.mode = null;
    }
  };

  const handleMouseDown = (e) => {
    if (scale <= 1) return;
    e.preventDefault();
    gestureRef.current.mode = 'pan';
    gestureRef.current.startX = e.clientX;
    gestureRef.current.startY = e.clientY;
    gestureRef.current.origX = offset.x;
    gestureRef.current.origY = offset.y;
  };

  const handleMouseMove = (e) => {
    if (gestureRef.current.mode !== 'pan' || scale <= 1) return;
    const dx = e.clientX - gestureRef.current.startX;
    const dy = e.clientY - gestureRef.current.startY;
    setOffset({
      x: gestureRef.current.origX + dx,
      y: gestureRef.current.origY + dy,
    });
  };

  const handleMouseUp = () => {
    gestureRef.current.mode = null;
  };

  const handleWheel = (e) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.35 : -0.35;
    zoomAroundPoint(Number((scale + delta).toFixed(2)), e.clientX, e.clientY);
  };

  if (!item || typeof document === 'undefined') return null;

  const cleanTitle = 'Retouched Jewelry';

  return createPortal(
    <div
      className="fixed inset-0 z-[100] bg-black flex flex-col select-none !m-0"
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      {/* Top Toolbar */}
      <div className="flex items-center justify-between px-3 sm:px-5 py-3 bg-black/80 backdrop-blur-sm border-b border-white/10 text-white z-10">
        <div className="min-w-0 pr-3">
          <p className="text-xs sm:text-sm font-semibold truncate">
            {cleanTitle}
          </p>
          <p className="text-[11px] text-white/60">
            Pinch or double-tap to zoom • {Math.round(scale * 100)}%
          </p>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleZoomBy(-0.5)}
            disabled={scale <= 1}
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-40 transition-colors"
            title="Zoom Out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleZoomBy(0.5)}
            disabled={scale >= 5}
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-40 transition-colors"
            title="Zoom In"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          {scale > 1 && (
            <button
              type="button"
              onClick={resetZoom}
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors"
              title="Reset Zoom"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
          {onDownload && (
            <button
              type="button"
              onClick={() => onDownload(item.image_url)}
              className="p-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 transition-colors"
              title="Download"
            >
              <Download className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-white/10 hover:bg-red-500/80 transition-colors"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Interactive Zoomable Viewport */}
      <div
        ref={viewportRef}
        className="flex-1 flex items-center justify-center overflow-hidden touch-none p-3 sm:p-6"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onWheel={handleWheel}
        onDoubleClick={(e) => handleDoubleTapOrClick(e.clientX, e.clientY)}
        onMouseDown={handleMouseDown}
        onClick={(e) => {
          if (e.target === e.currentTarget && scale === 1) {
            onClose();
          }
        }}
      >
        <img
          src={item.image_url}
          alt={cleanTitle}
          draggable={false}
          style={{
            transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
            transition: gestureRef.current.mode ? 'none' : 'transform 150ms ease-out',
          }}
          className={`max-h-full max-w-full object-contain rounded-lg ${
            scale > 1 ? 'cursor-grab active:cursor-grabbing' : 'cursor-zoom-in'
          }`}
        />
      </div>
    </div>,
    document.body
  );
}
