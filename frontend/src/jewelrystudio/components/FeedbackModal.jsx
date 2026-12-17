'use client';
import React, { useState } from 'react';
import {
  X,
  Star,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';

const STAR_OPTIONS = [
  { value: 1, label: 'Not Satisfied' },
  { value: 2, label: 'Can Be Better' },
  { value: 3, label: 'Average' },
  { value: 4, label: 'Good' },
  { value: 5, label: 'Excellent' },
];

const VOLUME_PRESETS = ['10', '20', '50', '100+'];

export default function FeedbackModal({ isOpen, onClose, user }) {
  const [step, setStep] = useState(1);
  const [feedbackId, setFeedbackId] = useState(null);
  const [rating, setRating] = useState(0);
  const [readyToUse, setReadyToUse] = useState('Yes, ready to use');
  const [workType, setWorkType] = useState('Business');
  const [imageVolume, setImageVolume] = useState('20');
  const [customVolume, setCustomVolume] = useState('');
  const [improvements, setImprovements] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const selectedStar = STAR_OPTIONS.find((s) => s.value === rating);
  const finalVolume = customVolume.trim() || imageVolume;

  const handleResetAndClose = () => {
    setStep(1);
    setFeedbackId(null);
    setRating(0);
    setReadyToUse('Yes, ready to use');
    setWorkType('Business');
    setImageVolume('20');
    setCustomVolume('');
    setImprovements('');
    setSubmitted(false);
    setError('');
    onClose();
  };

  const saveStepToDb = async (payload) => {
    const authApiUrl = (process.env.NEXT_PUBLIC_AUTH_API_URL || 'http://localhost:4000').replace(/\/+$/, '');
    const resp = await fetch(`${authApiUrl}/api/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...(feedbackId ? { id: feedbackId } : {}),
        userId: user?.id || null,
        userEmail: user?.email || null,
        ...payload,
      }),
    });
    const json = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      throw new Error(json.error?.message || 'Could not save feedback.');
    }
    if (json.id && !feedbackId) {
      setFeedbackId(json.id);
    }
    return json.id || feedbackId;
  };

  const handleNext = async () => {
    setError('');
    if (step === 1 && !rating) {
      setError('Please select a star rating to continue.');
      return;
    }
    if (step === 3 && !finalVolume) {
      setError('Please select or enter how many images you plan to generate.');
      return;
    }

    setSubmitting(true);
    try {
      if (step === 1) {
        await saveStepToDb({ rating, ratingLabel: selectedStar?.label || '' });
      } else if (step === 2) {
        await saveStepToDb({ readyToUse, workType });
      } else if (step === 3) {
        await saveStepToDb({ imageVolume: finalVolume });
      }
      setStep((s) => Math.min(4, s + 1));
    } catch (err) {
      setError(err.message || 'Could not save step.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      await saveStepToDb({
        rating,
        ratingLabel: selectedStar?.label || '',
        readyToUse,
        workType,
        imageVolume: finalVolume,
        improvements,
      });
      setSubmitted(true);
    } catch (err) {
      setError(err.message || 'Could not submit feedback.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-sm sm:text-base font-bold text-slate-900">
            {submitted ? 'Thank You!' : 'Share Your Feedback'}
          </h2>
          <button
            type="button"
            onClick={handleResetAndClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Progress Bar */}
        {!submitted && (
          <div className="h-1 bg-slate-100 w-full">
            <div
              className="h-full bg-emerald-700 transition-all duration-300"
              style={{ width: `${(step / 4) * 100}%` }}
            />
          </div>
        )}

        <div className="p-5 sm:p-6">
          {submitted ? (
            <div className="py-4 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <p className="text-base font-bold text-slate-900">
                  Feedback Saved!
                </p>
                <p className="text-xs sm:text-sm text-slate-600">
                  Thank you for helping us improve Jewelry Studio.
                </p>
              </div>
              <button
                type="button"
                onClick={handleResetAndClose}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition-colors"
              >
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* STEP 1: 5-Star Satisfaction */}
              {step === 1 && (
                <div className="space-y-4">
                  <p className="text-sm font-bold text-slate-900">
                    Are you satisfied with the image generated?
                  </p>

                  <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
                    {STAR_OPTIONS.map((opt) => {
                      const active = rating >= opt.value;
                      const isSelected = rating === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => {
                            setRating(opt.value);
                            setError('');
                          }}
                          className={`py-2.5 px-1 rounded-xl border flex flex-col items-center gap-1.5 transition-all ${
                            isSelected
                              ? 'border-emerald-600 bg-emerald-50/70'
                              : 'border-slate-200 bg-white hover:bg-slate-50'
                          }`}
                        >
                          <Star
                            className={`w-6 h-6 transition-colors ${
                              active
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-slate-300'
                            }`}
                          />
                          <span
                            className={`text-[10px] leading-tight text-center font-semibold ${
                              isSelected ? 'text-emerald-800' : 'text-slate-600'
                            }`}
                          >
                            {opt.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* STEP 2: Ready to use & Personal vs Business */}
              {step === 2 && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <p className="text-sm font-bold text-slate-900">
                      Are you ready to use it in your work?
                    </p>
                    <div className="grid grid-cols-1 gap-2">
                      {['Yes, ready to use', 'Needs a few tweaks', 'Not yet'].map(
                        (opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setReadyToUse(opt)}
                            className={`py-2.5 px-3.5 rounded-xl border text-left text-xs sm:text-sm font-semibold transition-all ${
                              readyToUse === opt
                                ? 'border-emerald-700 bg-emerald-50 text-emerald-900'
                                : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {opt}
                          </button>
                        )
                      )}
                    </div>
                  </div>

                  <div className="space-y-2 pt-1">
                    <p className="text-xs font-bold text-slate-800">
                      Type of work
                    </p>
                    <div className="grid grid-cols-2 gap-2.5">
                      {['Personal', 'Business'].map((type) => (
                        <label
                          key={type}
                          className={`flex items-center gap-2.5 py-2.5 px-3.5 rounded-xl border cursor-pointer text-xs sm:text-sm font-semibold transition-all ${
                            workType === type
                              ? 'border-emerald-700 bg-emerald-50 text-emerald-900'
                              : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <input
                            type="radio"
                            name="workType"
                            value={type}
                            checked={workType === type}
                            onChange={() => setWorkType(type)}
                            className="accent-emerald-700"
                          />
                          <span>{type}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: Image Volume */}
              {step === 3 && (
                <div className="space-y-3.5">
                  <p className="text-sm font-bold text-slate-900">
                    How many images will you generate?
                  </p>

                  <div className="grid grid-cols-4 gap-2">
                    {VOLUME_PRESETS.map((preset) => {
                      const active = !customVolume && imageVolume === preset;
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => {
                            setImageVolume(preset);
                            setCustomVolume('');
                            setError('');
                          }}
                          className={`py-2.5 rounded-xl border text-xs sm:text-sm font-bold transition-all ${
                            active
                              ? 'border-emerald-700 bg-emerald-700 text-white'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {preset}
                        </button>
                      );
                    })}
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-600 block">
                      Or enter exact number
                    </label>
                    <input
                      type="text"
                      value={customVolume}
                      onChange={(e) => setCustomVolume(e.target.value)}
                      placeholder="e.g. 250"
                      className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                    />
                  </div>
                </div>
              )}

              {/* STEP 4: Features / Improvements */}
              {step === 4 && (
                <div className="space-y-2.5">
                  <p className="text-sm font-bold text-slate-900">
                    What feature should we add or what can we improve?
                  </p>
                  <textarea
                    rows={4}
                    value={improvements}
                    onChange={(e) => setImprovements(e.target.value)}
                    placeholder="Share any feature ideas, speed/quality suggestions, or improvements..."
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 resize-none"
                  />
                </div>
              )}

              {error && (
                <p className="text-xs font-medium text-red-600">{error}</p>
              )}

              {/* Navigation Buttons */}
              <div className="flex items-center justify-between gap-2 pt-1">
                {step > 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setStep((s) => s - 1);
                    }}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back</span>
                  </button>
                ) : (
                  <div />
                )}

                {step < 4 ? (
                  <button
                    type="button"
                    onClick={handleNext}
                    disabled={submitting}
                    className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 shadow-sm disabled:bg-emerald-300 transition-colors"
                  >
                    {submitting ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Saving...</span>
                      </>
                    ) : (
                      <>
                        <span>Save &amp; Next</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 shadow-sm disabled:bg-emerald-300 transition-colors"
                  >
                    {submitting ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Submitting...</span>
                      </>
                    ) : (
                      <span>Submit Feedback</span>
                    )}
                  </button>
                )}
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
