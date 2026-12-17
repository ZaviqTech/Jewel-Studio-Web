'use client';
import React, { useState, useRef, useEffect } from 'react';
import {
  Upload,
  Download,
  RefreshCw,
  Check,
  AlertCircle,
  Sparkles,
  ExternalLink,
  MessageSquarePlus,
} from 'lucide-react';
import { prepareOriginalRatioPng } from '../utils/imageUtils';
import { editJewelryImage, verifyJewelryImage } from '../services/openai';
import {
  saveJewelryToLibrary,
  checkTrialLimit,
} from '../services/storage';
import { useAuth } from '../context/AuthContext';
import { useStudioStore } from '../store/useStudioStore';
import FeedbackModal from '../components/FeedbackModal';
import ImagePreviewModal from '../components/ImagePreviewModal';

const TRIAL_LIMIT = 10;

const HIGH_DETAIL_MODEL = {
  id: 'sunburst-high',
  label: 'Highly Detailed Jewelry',
  model: 'gpt-image-2.6-sunburst',
  quality: 'high',
  complexity: 'high',
  costInr: 4.50,
  costUsd: 0.053,
};

export default function GeneratePage() {
  const { user } = useAuth();
  const [imageFile, setImageFile] = useState(null);
  const [originalUrl, setOriginalUrl] = useState('');
  const [afterUrl, setAfterUrl] = useState('');

  const [bgType, setBgType] = useState('white');

  // Tags
  const [removeBg, setRemoveBg] = useState(true);
  const [removeStand, setRemoveStand] = useState(true);
  const [straighten, setStraighten] = useState(true);
  const [enhance, setEnhance] = useState(true);

  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [imageRendering, setImageRendering] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [error, setError] = useState('');
  const [mobileView, setMobileView] = useState('after'); // 'after' | 'before' | 'compare'
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const usage = useStudioStore((s) => s.usage);
  const loaded = useStudioStore((s) => s.loaded);
  const storeLoading = useStudioStore((s) => s.loading);
  const fetchStudioData = useStudioStore((s) => s.fetchStudioData);
  const addGeneratedItem = useStudioStore((s) => s.addGeneratedItem);
  const setTrialUsed = useStudioStore((s) => s.setTrialUsed);
  const trialUsed = usage?.total_images ?? 0;
  const trialLoading = Boolean(user?.id) && !loaded && storeLoading;
  const fileInputRef = useRef(null);

  useEffect(() => {
    fetchStudioData(user?.id);
  }, [user?.id, fetchStudioData]);

  // Clean up object URL on unmount or change
  useEffect(() => {
    return () => {
      if (originalUrl && originalUrl.startsWith('blob:')) {
        URL.revokeObjectURL(originalUrl);
      }
    };
  }, [originalUrl]);

  const handleFileChange = (e) => {
    if (loading) return;
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (PNG, JPG, or WebP).');
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setError('Image is too large (max 20 MB).');
      return;
    }
    setError('');
    setImageFile(file);
    setOriginalUrl(URL.createObjectURL(file));
    setAfterUrl('');
  };

  const handleReset = (e) => {
    e.stopPropagation();
    if (loading) return;
    setImageFile(null);
    setOriginalUrl('');
    setAfterUrl('');
    setError('');
    setImageRendering(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleEdit = async () => {
    if (loading) return;
    if (!originalUrl) {
      setError('Please upload an image first.');
      return;
    }
    if (!removeBg && !removeStand && !straighten && !enhance) {
      setError('Please select at least one option.');
      return;
    }

    if (trialUsed >= TRIAL_LIMIT) {
      setError('You have reached your 10-image trial limit. Contact us for more generations.');
      return;
    }

    setLoading(true);
    setError('');
    setAfterUrl('');
    setImageRendering(false);
    setStatusText('Checking trial limit...');

    try {
      if (user?.id) {
        const limitCheck = await checkTrialLimit(user.id);
        if (!limitCheck.allowed) {
          setTrialUsed(limitCheck.usage?.total_images ?? TRIAL_LIMIT);
          throw new Error(
            limitCheck.message ||
            'You have reached your 10-image trial limit. Contact us for more generations.'
          );
        }
      }

      setStatusText('Preparing image...');

      const { blob: ratioBlob, aspectRatio } = await prepareOriginalRatioPng(
        imageFile || originalUrl
      );

      setStatusText('Checking jewelry image...');
      await verifyJewelryImage(ratioBlob);

      const activeConfig = HIGH_DETAIL_MODEL;

      setStatusText('Generating image...');
      const result = await editJewelryImage({
        imageBlob: ratioBlob,
        model: activeConfig.model,
        quality: activeConfig.quality,
        complexity: activeConfig.complexity,
        aspectRatio,
        backgroundType: bgType,
        options: {
          removeBg,
          removeStand,
          straighten,
          enhance,
        },
      });

      if (!result?.url) {
        throw new Error('No image was returned by AI.');
      }

      // Save image to Supabase Storage bucket first, then show the returned Supabase link
      if (user?.id) {
        setStatusText('Saving to library...');
        const savedRecord = await saveJewelryToLibrary({
          userId: user.id,
          imageDataUrl: result.url,
          qualityTier: activeConfig.label,
          backgroundType: bgType,
          costInr: activeConfig.costInr,
          costUsd: activeConfig.costUsd,
        });

        if (!savedRecord?.image_url) {
          throw new Error('Image saved, but no public URL was returned.');
        }

        addGeneratedItem(savedRecord);
        setMobileView('after');
        setImageRendering(true);
        setAfterUrl(savedRecord.image_url);
      } else {
        setMobileView('after');
        setImageRendering(true);
        setAfterUrl(result.url);
      }
    } catch (err) {
      setError(err?.message || 'Unexpected error while processing image.');
      setImageRendering(false);
    } finally {
      setLoading(false);
      setStatusText('');
    }
  };

  const handleDownload = async () => {
    if (!afterUrl || downloading) return;
    setDownloading(true);
    setError('');
    try {
      const res = await fetch(afterUrl);
      if (!res.ok) {
        throw new Error(`Download failed (${res.status}).`);
      }
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `jewelry-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err?.message || 'Could not download image.');
    } finally {
      setDownloading(false);
    }
  };

  const hasResultOrLoading = Boolean(afterUrl || loading || imageRendering);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
      {/* LEFT: Before & After Images (8 cols) */}
      <div className="lg:col-span-8 space-y-2.5 sm:space-y-0">
        {/* Mobile Compare Switcher when result exists */}
        {hasResultOrLoading && (
          <div className="flex sm:hidden items-center justify-between bg-white border border-slate-200 rounded-xl p-1 shadow-xs">
            {[
              { id: 'after', label: 'Generated' },
              { id: 'before', label: 'Original' },
              { id: 'compare', label: 'Side by Side' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMobileView(tab.id)}
                className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-semibold transition-all ${
                  mobileView === tab.id
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}

        <div
          className={`grid gap-2.5 sm:gap-4 ${
            hasResultOrLoading && mobileView === 'compare'
              ? 'grid-cols-2'
              : 'grid-cols-1 sm:grid-cols-2'
          }`}
        >
          {/* Before */}
          <div
            className={`bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm flex flex-col ${
              hasResultOrLoading && mobileView === 'after' ? 'hidden sm:flex' : ''
            }`}
          >
            <div className="px-3 sm:px-4 py-2 sm:py-2.5 border-b border-slate-100 flex items-center justify-between text-[11px] sm:text-xs font-semibold text-slate-700">
              <span>Before</span>
              {originalUrl && !loading && (
                <button
                  onClick={handleReset}
                  className="text-red-500 hover:underline font-normal"
                >
                  Change
                </button>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />

            <div
              onClick={() => !originalUrl && !loading && fileInputRef.current?.click()}
              className={`${
                hasResultOrLoading && mobileView === 'compare'
                  ? 'min-h-[180px] max-h-[240px]'
                  : 'min-h-[220px] max-h-[340px]'
              } sm:min-h-[310px] sm:max-h-[440px] lg:min-h-[340px] lg:max-h-[500px] flex items-center justify-center p-2 sm:p-3 relative ${
                !originalUrl && !loading ? 'cursor-pointer hover:bg-emerald-50/40' : ''
              }`}
            >
              {originalUrl ? (
                <img
                  src={originalUrl}
                  alt="Before"
                  className={`${
                    hasResultOrLoading && mobileView === 'compare'
                      ? 'max-h-[220px]'
                      : 'max-h-[310px]'
                  } sm:max-h-[410px] lg:max-h-[470px] w-auto max-w-full object-contain`}
                />
              ) : (
                <div className="text-center space-y-2 text-slate-400">
                  <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto">
                    <Upload className="w-5 h-5" />
                  </div>
                  <p className="text-xs sm:text-sm font-semibold text-slate-700">
                    Upload Jewelry Image
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* After */}
          <div
            className={`bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm flex flex-col ${
              hasResultOrLoading && mobileView === 'before' ? 'hidden sm:flex' : ''
            } ${!hasResultOrLoading ? 'hidden sm:flex' : ''}`}
          >
            <div className="px-3 sm:px-4 py-2 sm:py-2.5 border-b border-slate-100 flex items-center justify-between text-[11px] sm:text-xs font-semibold text-slate-700">
              <span>After</span>
            </div>

            <div
              className={`${
                hasResultOrLoading && mobileView === 'compare'
                  ? 'min-h-[180px] max-h-[240px]'
                  : 'min-h-[220px] max-h-[340px]'
              } sm:min-h-[310px] sm:max-h-[440px] lg:min-h-[340px] lg:max-h-[500px] flex items-center justify-center p-2 sm:p-3 relative transition-colors ${
                bgType === 'transparent'
                  ? 'bg-transparency-grid'
                  : bgType === 'black'
                  ? 'bg-[#111111]'
                  : 'bg-white'
              }`}
            >
              {afterUrl && (
                <img
                  src={afterUrl}
                  alt="After"
                  onClick={() => !imageRendering && setPreviewOpen(true)}
                  onLoad={() => setImageRendering(false)}
                  onError={() => {
                    setImageRendering(false);
                    setAfterUrl('');
                    setError('Could not load saved image.');
                  }}
                  className={`${
                    hasResultOrLoading && mobileView === 'compare'
                      ? 'max-h-[220px]'
                      : 'max-h-[310px]'
                  } sm:max-h-[410px] lg:max-h-[470px] w-auto max-w-full object-contain transition-opacity cursor-zoom-in ${
                    imageRendering ? 'opacity-0' : 'opacity-100'
                  }`}
                />
              )}

            {(loading || imageRendering) && (
              <div className="absolute inset-0 z-10 overflow-hidden bg-gradient-to-br from-emerald-50 via-slate-100 to-emerald-100/80 flex items-center justify-center p-4">
                {/* ChatGPT-style sweeping shimmer */}
                <div className="absolute inset-0 -translate-x-full animate-gpt-shimmer bg-gradient-to-r from-transparent via-white/70 to-transparent pointer-events-none" />

                {/* High-contrast status card */}
                <div className="relative z-10 bg-white/95 backdrop-blur-sm border border-emerald-200 shadow-md rounded-2xl px-5 py-4 flex flex-col items-center gap-2.5 text-center max-w-[220px] w-full">
                  <div className="w-9 h-9 rounded-xl bg-emerald-700 text-white flex items-center justify-center shadow-sm animate-pulse">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <p className="text-xs font-bold text-slate-900">
                    {loading ? statusText || 'Generating...' : 'Finalizing preview...'}
                  </p>
                  <div className="w-full h-1.5 bg-emerald-100 rounded-full overflow-hidden">
                    <div className="h-full w-1/2 bg-emerald-600 rounded-full animate-gpt-shimmer" />
                  </div>
                </div>
              </div>
            )}

            {!afterUrl && !loading && !imageRendering && (
              <span className="text-xs text-slate-400">
                Result will appear here
              </span>
            )}
          </div>
        </div>
        </div>

        {/* Feedback CTA below generated image */}
        {afterUrl && !loading && (
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setFeedbackOpen(true)}
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors shadow-sm"
            >
              <MessageSquarePlus className="w-4 h-4 text-white shrink-0" />
              <span>Provide us with feedback</span>
            </button>
          </div>
        )}
      </div>

      {/* RIGHT: Controls (4 cols) */}
      <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-4">
        {/* Background Selector */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-semibold text-slate-700 block">
            Output Background
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {['transparent', 'white', 'black'].map((bg) => (
              <button
                key={bg}
                type="button"
                disabled={loading}
                onClick={() => setBgType(bg)}
                className={`py-2 px-1 text-center rounded-xl border text-xs font-semibold capitalize transition-all disabled:opacity-60 ${bgType === bg
                  ? 'border-emerald-700 bg-emerald-700 text-white shadow-sm'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
              >
                {bg}
              </button>
            ))}
          </div>
        </div>

        {/* Options */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-semibold text-slate-700 block">
            Options
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => setRemoveBg(!removeBg)}
              className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between transition-colors disabled:opacity-60 ${removeBg
                ? 'border-emerald-700 bg-emerald-700 text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
            >
              <span>Remove BG</span>
              {removeBg && <Check className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => setRemoveStand(!removeStand)}
              className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between transition-colors disabled:opacity-60 ${removeStand
                ? 'border-emerald-700 bg-emerald-700 text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
            >
              <span>Remove Stand</span>
              {removeStand && <Check className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => setStraighten(!straighten)}
              className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between transition-colors disabled:opacity-60 ${straighten
                ? 'border-emerald-700 bg-emerald-700 text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
            >
              <span>Straighten</span>
              {straighten && <Check className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => setEnhance(!enhance)}
              className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between transition-colors disabled:opacity-60 ${enhance
                ? 'border-emerald-700 bg-emerald-700 text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
            >
              <span>Enhance</span>
              {enhance && <Check className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Trial Status / Quota Exhausted */}
        {trialLoading ? (
          <div className="flex items-center justify-between text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5">
            <span className="font-medium text-slate-500 flex items-center gap-1.5">
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-700" />
              <span>Loading quota...</span>
            </span>
            <span className="h-3.5 w-10 bg-slate-200 rounded animate-pulse" />
          </div>
        ) : trialUsed >= TRIAL_LIMIT ? (
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 space-y-1.5">
            <p className="font-semibold">Quota exhausted.</p>
            <a
              href="https://www.zaviq.tech/inquiry"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-semibold text-emerald-800 hover:underline"
            >
              <span>Contact us for more</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        ) : (
          <div className="flex items-center justify-between text-xs bg-emerald-50/70 border border-emerald-100 rounded-xl px-3 py-2">
            <span className="font-medium text-slate-600">Trial Generations</span>
            <span className="font-bold text-emerald-700">
              {trialUsed} / {TRIAL_LIMIT}
            </span>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="p-2.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Action Buttons */}
        <div className="space-y-2 pt-1">
          <button
            onClick={handleEdit}
            disabled={loading || trialLoading || !originalUrl || trialUsed >= TRIAL_LIMIT}
            className="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-semibold py-3 px-4 rounded-xl text-xs transition-colors flex items-center justify-center gap-2 disabled:bg-slate-200 disabled:text-slate-400 shadow-sm"
          >
            {loading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>{statusText || 'Processing...'}</span>
              </>
            ) : (
              <span>Generate</span>
            )}
          </button>

          {afterUrl && !loading && (
            <button
              onClick={handleDownload}
              disabled={downloading}
              className="w-full bg-slate-900 hover:bg-black text-white text-xs font-semibold py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-colors disabled:bg-slate-400"
            >
              {downloading ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Downloading...</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      <FeedbackModal
        isOpen={feedbackOpen}
        onClose={() => setFeedbackOpen(false)}
        user={user}
      />

      {previewOpen && afterUrl && (
        <ImagePreviewModal
          item={{
            image_url: afterUrl,
            quality_tier: HIGH_DETAIL_MODEL.label,
          }}
          onClose={() => setPreviewOpen(false)}
          onDownload={handleDownload}
        />
      )}
    </div>
  );
}

