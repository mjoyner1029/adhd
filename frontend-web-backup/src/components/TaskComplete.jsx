export default function TaskComplete({ stats, onNewTask }) {
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-2xl p-8 text-center">
      <div className="text-5xl mb-4">🎉</div>
      <h2 className="text-2xl font-bold text-white mb-2">Task Complete!</h2>
      <p className="text-gray-400 mb-6">
        You crushed it. Every step counts.
      </p>

      <div className="flex justify-center gap-8 mb-6">
        <div className="text-center">
          <p className="text-3xl font-bold text-violet-400">{stats.points}</p>
          <p className="text-xs text-gray-500 mt-1">Total Points</p>
        </div>
        <div className="text-center">
          <p className="text-3xl font-bold text-orange-400">{stats.streak}</p>
          <p className="text-xs text-gray-500 mt-1">Streak</p>
        </div>
        <div className="text-center">
          <p className="text-3xl font-bold text-green-400">
            {stats.steps_completed_today}
          </p>
          <p className="text-xs text-gray-500 mt-1">Steps Today</p>
        </div>
      </div>

      <button
        onClick={onNewTask}
        className="bg-violet-600 hover:bg-violet-500 text-white px-8 py-3 rounded-xl font-semibold transition-all"
      >
        Start Next Task →
      </button>
    </div>
  );
}
