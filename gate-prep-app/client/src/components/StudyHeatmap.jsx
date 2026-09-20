import React, { useState, useEffect, useMemo } from 'react';

const StudyHeatmap = () => {
  const [data, setData] = useState([]);
  const [hoveredDay, setHoveredDay] = useState(null);

  useEffect(() => {
    fetch('/api/sessions/heatmap')
      .then(res => res.json())
      .then(rows => setData(rows))
      .catch(() => {});
  }, []);

  const { grid, months, totalMinutes, activeDays } = useMemo(() => {
    const today = new Date();
    const startDate = new Date(today);
    startDate.setDate(startDate.getDate() - 364); // 52 weeks back
    startDate.setDate(startDate.getDate() - startDate.getDay()); // Align to Sunday

    // Build lookup
    const lookup = {};
    data.forEach(d => {
      const key = typeof d.study_date === 'string'
        ? d.study_date.split('T')[0]
        : d.study_date instanceof Date
          ? `${d.study_date.getFullYear()}-${String(d.study_date.getMonth()+1).padStart(2,'0')}-${String(d.study_date.getDate()).padStart(2,'0')}`
          : String(d.study_date);
      lookup[key] = { minutes: Math.round((parseInt(d.total_seconds) || 0) / 60), sessions: parseInt(d.session_count) || 0 };
    });

    const weeks = [];
    const monthLabels = [];
    let totalMin = 0;
    let active = 0;
    let currentDate = new Date(startDate);
    let lastMonth = -1;

    while (currentDate <= today) {
      const weekIdx = weeks.length === 0 ? 0 : weeks.length - 1;
      const dayOfWeek = currentDate.getDay();

      if (dayOfWeek === 0 || weeks.length === 0) {
        weeks.push([]);
      }

      const key = `${currentDate.getFullYear()}-${String(currentDate.getMonth()+1).padStart(2,'0')}-${String(currentDate.getDate()).padStart(2,'0')}`;
      const entry = lookup[key] || { minutes: 0, sessions: 0 };

      if (entry.minutes > 0) { totalMin += entry.minutes; active++; }

      const month = currentDate.getMonth();
      if (month !== lastMonth) {
        monthLabels.push({ label: currentDate.toLocaleString('default', { month: 'short' }), weekIdx: weeks.length - 1 });
        lastMonth = month;
      }

      weeks[weeks.length - 1].push({
        date: key,
        dayOfWeek,
        minutes: entry.minutes,
        sessions: entry.sessions,
        isToday: key === `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`,
        isFuture: currentDate > today,
      });

      currentDate.setDate(currentDate.getDate() + 1);
    }

    return { grid: weeks, months: monthLabels, totalMinutes: totalMin, activeDays: active };
  }, [data]);

  const getColor = (minutes) => {
    if (minutes === 0) return 'bg-slate-800/50';
    if (minutes < 30) return 'bg-emerald-900/60';
    if (minutes < 60) return 'bg-emerald-700/70';
    if (minutes < 120) return 'bg-emerald-500/80';
    if (minutes < 240) return 'bg-emerald-400';
    return 'bg-emerald-300';
  };

  const dayLabels = ['', 'Mon', '', 'Wed', '', 'Fri', ''];

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-white">Study Activity</h3>
        <div className="flex items-center gap-4 text-[10px] text-slate-500">
          <span>{activeDays} active days</span>
          <span>{Math.round(totalMinutes / 60)}h total</span>
        </div>
      </div>

      <div className="flex gap-1 overflow-x-auto pb-2">
        {/* Day labels */}
        <div className="flex flex-col gap-[3px] mr-1 flex-shrink-0">
          {dayLabels.map((label, i) => (
            <div key={i} className="h-[11px] text-[9px] text-slate-600 flex items-center justify-end pr-1 w-6">{label}</div>
          ))}
        </div>

        {/* Heatmap grid */}
        <div className="flex gap-[3px]">
          {grid.map((week, wi) => (
            <div key={wi} className="flex flex-col gap-[3px]">
              {[0,1,2,3,4,5,6].map(dayIdx => {
                const day = week.find(d => d.dayOfWeek === dayIdx);
                if (!day) return <div key={dayIdx} className="w-[11px] h-[11px]" />;
                return (
                  <div
                    key={dayIdx}
                    className={`w-[11px] h-[11px] rounded-[2px] transition-all cursor-pointer hover:ring-1 hover:ring-white/30 ${day.isFuture ? 'bg-transparent' : getColor(day.minutes)} ${day.isToday ? 'ring-1 ring-amber-400/50' : ''}`}
                    onMouseEnter={() => setHoveredDay(day)}
                    onMouseLeave={() => setHoveredDay(null)}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Month labels */}
      <div className="flex gap-[3px] ml-7 mt-1 mb-2">
        {months.map((m, i) => (
          <div key={i} className="text-[9px] text-slate-600" style={{ marginLeft: i === 0 ? 0 : `${Math.max(0, (m.weekIdx - (months[i-1]?.weekIdx || 0) - 1)) * 14}px` }}>
            {m.label}
          </div>
        ))}
      </div>

      {/* Tooltip */}
      {hoveredDay && (
        <div className="flex items-center justify-between px-2 py-1.5 rounded-lg bg-slate-800 mt-1">
          <span className="text-[10px] text-slate-400">{hoveredDay.date}</span>
          <span className="text-[10px] font-medium text-white">
            {hoveredDay.minutes === 0 ? 'No study' : `${hoveredDay.minutes} min · ${hoveredDay.sessions} session${hoveredDay.sessions > 1 ? 's' : ''}`}
          </span>
        </div>
      )}

      {/* Legend */}
      <div className="flex items-center gap-1 justify-end mt-2">
        <span className="text-[9px] text-slate-600 mr-1">Less</span>
        {['bg-slate-800/50', 'bg-emerald-900/60', 'bg-emerald-700/70', 'bg-emerald-500/80', 'bg-emerald-400', 'bg-emerald-300'].map((c, i) => (
          <div key={i} className={`w-[11px] h-[11px] rounded-[2px] ${c}`} />
        ))}
        <span className="text-[9px] text-slate-600 ml-1">More</span>
      </div>
    </div>
  );
};

export default StudyHeatmap;
