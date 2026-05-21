export default function StatsBar({ stats }) {
  return (
    <div className="flex items-center gap-5 text-sm">
      {/* Points */}
      <div className="flex items-center gap-1.5">
        <span className="text-yellow-400">★</span>
        <span className="font-semibold text-white">{stats.points}</span>
        <span className="text-gray-500">pts</span>
      </div>

      {/* Streak */}
      <div className="flex items-center gap-1.5">
        <span className="text-orange-400">🔥</span>
        <span className="font-semibold text-white">{stats.streak}</span>
        <span className="text-gray-500">streak</span>
      </div>

      {/* Today's steps */}
      <div className="flex items-center gap-1.5">
        <span className="text-green-400">✓</span>
        <span className="font-semibold text-white">
          {stats.steps_completed_today}
        </span>
        <span className="text-gray-500">today</span>
      </div>
    </div>
  );
}
