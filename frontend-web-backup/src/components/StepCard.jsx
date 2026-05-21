import { useState } from 'react';

export default function StepCard({
  currentStep,
  progress,
  taskName,
  onComplete,
  onSkip,
  rewardMessage,
  loading,
}) {
  const [animating, setAnimating] = useState(false);

  if (!currentStep) return null;

  const percent = progress
    ? Math.round((progress.completed / progress.total) * 100)
    : 0;

  const handleDone = () => {
    setAnimating(true);
    onComplete();
    setTimeout(() => setAnimating(false), 400);
  };

  return (
    <div
      className={`bg-gray-900 border border-gray-800 rounded-2xl p-6 ${
        animating ? 'step-complete-animation' : ''
      }`}
    >
      {/* Task header */}
      <div className="flex items-center justify-between mb-4">
        <p className="text-xs text-gray-500 uppercase tracking-wider font-medium">
          Current Task
        </p>
        <span className="text-xs text-gray-500">
          Step {progress?.completed + 1} of {progress?.total}
        </span>
      </div>

      <p className="text-sm text-gray-400 mb-3 truncate">{taskName}</p>

      {/* Progress bar */}
      <div className="w-full h-2 bg-gray-800 rounded-full mb-5 overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-violet-600 to-violet-400 rounded-full transition-all duration-500 ease-out"
          style={{ width: `${percent}%` }}
        />
      </div>

      {/* Current step */}
      <div className="bg-gray-800/60 border border-gray-700/50 rounded-xl p-5 mb-5">
        <p className="text-lg font-medium text-white leading-snug">
          {currentStep.step_text}
        </p>
      </div>

      {/* Reward message */}
      {rewardMessage && (
        <div className="mb-4 text-center">
          <p className="text-violet-400 font-medium text-sm">{rewardMessage}</p>
        </div>
      )}

      {/* Action buttons */}
      <div className="flex gap-3">
        <button
          onClick={handleDone}
          disabled={loading}
          className="flex-1 bg-violet-600 hover:bg-violet-500 active:bg-violet-700 text-white py-3.5 rounded-xl font-semibold text-base transition-all disabled:opacity-50 cursor-pointer"
        >
          {loading ? (
            <span className="inline-block w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            '✓ Done'
          )}
        </button>
        <button
          onClick={onSkip}
          disabled={loading}
          className="px-5 py-3.5 bg-gray-800 hover:bg-gray-700 text-gray-400 rounded-xl font-medium transition-all disabled:opacity-50 cursor-pointer"
        >
          Skip
        </button>
      </div>
    </div>
  );
}
