'use client';
import React, { useEffect, useState } from 'react';
import { Download, Trash2, Images, RefreshCw, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { deleteJewelryItem } from '../services/storage';
import { useStudioStore } from '../store/useStudioStore';
import ImagePreviewModal from '../components/ImagePreviewModal';

function SkeletonCard() {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm flex flex-col">
      <div className="aspect-square bg-slate-100 relative overflow-hidden border-b border-slate-100">
        <div className="absolute inset-0 -translate-x-full animate-gpt-shimmer bg-gradient-to-r from-transparent via-white/70 to-transparent" />
      </div>
      <div className="p-3 flex items-center justify-between gap-2">
        <div className="space-y-1.5 flex-1">
          <div className="h-3.5 w-32 bg-slate-200 rounded animate-pulse" />
          <div className="h-2.5 w-24 bg-slate-100 rounded animate-pulse" />
        </div>
        <div className="flex gap-1">
          <div className="w-8 h-8 rounded-lg bg-slate-100 animate-pulse" />
          <div className="w-8 h-8 rounded-lg bg-slate-100 animate-pulse" />
        </div>
      </div>
    </div>
  );
}

function ProgressiveLibraryCard({
  item,
  shouldLoad,
  onImageDone,
  onPreview,
  onDownload,
  onDelete,
}) {
  const [imgLoaded, setImgLoaded] = useState(false);

  const handleLoad = () => {
    setImgLoaded(true);
    onImageDone();
  };

  const handleError = () => {
    setImgLoaded(true);
    onImageDone();
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm flex flex-col">
      <div
        onClick={onPreview}
        className="aspect-square bg-transparency-grid p-3 flex items-center justify-center border-b border-slate-100 relative overflow-hidden cursor-zoom-in"
      >
        {!imgLoaded && (
          <div className="absolute inset-0 bg-slate-100 z-10 overflow-hidden">
            <div className="absolute inset-0 -translate-x-full animate-gpt-shimmer bg-gradient-to-r from-transparent via-white/75 to-transparent" />
          </div>
        )}

        {shouldLoad && (
          <img
            src={item.image_url}
            alt="Saved jewelry"
            onLoad={handleLoad}
            onError={handleError}
            className={`max-h-full max-w-full object-contain transition-opacity duration-300 ${
              imgLoaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}
      </div>

      <div className="p-3 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-slate-800 truncate">
            Retouched Jewelry
          </p>
          <p className="text-[11px] text-slate-400 capitalize">
            {item.background_type || 'transparent'} •{' '}
            {new Date(item.created_at).toLocaleDateString()}
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => onDownload(item.image_url)}
            className="p-2 rounded-lg text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 transition-colors"
            title="Download"
          >
            <Download className="w-4 h-4" />
          </button>
          <button
            onClick={() => onDelete(item)}
            className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
            title="Delete"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default function LibraryPage({ onNavigate }) {
  const { user } = useAuth();
  const items = useStudioStore((s) => s.items);
  const loaded = useStudioStore((s) => s.loaded);
  const storeLoading = useStudioStore((s) => s.loading);
  const storeError = useStudioStore((s) => s.error);
  const fetchStudioData = useStudioStore((s) => s.fetchStudioData);
  const removeItem = useStudioStore((s) => s.removeItem);

  const [loadedCount, setLoadedCount] = useState(1);
  const [localError, setLocalError] = useState('');
  const [selectedItem, setSelectedItem] = useState(null);

  const loading = !loaded && storeLoading;
  const error = localError || storeError;

  const loadLibrary = async () => {
    setLocalError('');
    setLoadedCount(1);
    await fetchStudioData(user?.id, true);
  };

  useEffect(() => {
    fetchStudioData(user?.id);
  }, [user?.id, fetchStudioData]);

  const handleImageDone = (index) => {
    setLoadedCount((prev) => Math.max(prev, index + 2));
  };

  const handleDelete = async (item) => {
    try {
      await deleteJewelryItem(item);
      removeItem(item.id);
    } catch (err) {
      setLocalError(err.message || 'Delete failed.');
    }
  };

  const handleDownload = async (url) => {
    try {
      const res = await fetch(url);
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = `jewelry-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(url, '_blank');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-slate-900">Library</h1>
          <p className="text-xs text-slate-500">
            Your saved jewelry photos
          </p>
        </div>

        <button
          onClick={loadLibrary}
          className="text-xs font-semibold text-slate-600 hover:text-emerald-700 bg-white border border-slate-200 px-3 py-2 rounded-xl flex items-center gap-1.5"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${storeLoading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <SkeletonCard key={idx} />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-12 text-center space-y-3">
          <div className="w-11 h-11 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto">
            <Images className="w-5 h-5" />
          </div>
          <p className="text-sm font-semibold text-slate-800">No saved images yet</p>
          <p className="text-xs text-slate-500">
            Retouch an image in Generate to save it here automatically.
          </p>
          <button
            onClick={() => onNavigate('generate')}
            className="inline-flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold px-4 py-2 rounded-xl transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Go to Generate</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {items.map((item, idx) => (
            <ProgressiveLibraryCard
              key={item.id}
              item={item}
              shouldLoad={idx < loadedCount}
              onImageDone={() => handleImageDone(idx)}
              onPreview={() => setSelectedItem(item)}
              onDownload={handleDownload}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      {selectedItem && (
        <ImagePreviewModal
          item={selectedItem}
          onClose={() => setSelectedItem(null)}
          onDownload={handleDownload}
        />
      )}
    </div>
  );
}

