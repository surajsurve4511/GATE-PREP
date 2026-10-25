import React, { useState, useEffect } from 'react';
import { ArrowLeft, BookOpen, Clock, Target, Calendar, CheckCircle, TrendingUp, CheckCircle2, Circle } from 'lucide-react';

const StudentDetail = ({ student, onBack }) => {
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // New task form state
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [newTask, setNewTask] = useState({ title: '', description: '', due_date: '', priority: 'normal' });

  useEffect(() => {
    fetchProgress();
  }, [student.id]);

  const fetchProgress = async () => {
    try {
      const res = await fetch(`/api/mentor/students/${student.id}/progress`);
      if (res.ok) setProgress(await res.json());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const getPriorityColor = (p) => {
    if (p === 'high') return 'text-red-400 bg-red-400/10 border-red-400/20';
    if (p === 'low') return 'text-slate-400 bg-slate-400/10 border-slate-400/20';
    return 'text-blue-400 bg-blue-400/10 border-blue-400/20';
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
      <button onClick={onBack} className="text-slate-400 hover:text-white flex items-center gap-2 mb-4 transition-colors">
        <ArrowLeft size={16} /> Back to Dashboard
      </button>

      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 bg-blue-500/20 text-blue-400 rounded-full flex items-center justify-center font-bold text-2xl shadow-inner border border-blue-500/30">
            {student.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <h2 className="text-2xl font-bold text-white">{student.name}</h2>
            <p className="text-slate-400 flex items-center gap-2">
              <span>{student.email}</span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 text-xs border border-emerald-500/20">Active Student</span>
            </p>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center p-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <div className="xl:col-span-2 space-y-6">
            
            {/* TASKS SECTION */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-bold text-white flex items-center gap-2"><Target className="text-blue-400" size={20} /> Assigned Tasks</h3>
                <button onClick={() => setShowTaskForm(!showTaskForm)} className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm font-medium transition-colors shadow-sm flex items-center gap-2">
                  + New Task
                </button>
              </div>
              
              {showTaskForm && (
                <div className="bg-slate-950 p-5 rounded-xl mb-6 space-y-4 border border-blue-500/30 animate-in fade-in slide-in-from-top-2">
                  <h4 className="font-medium text-white mb-2">Create New Assignment</h4>
                  <input type="text" placeholder="Task Title" className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-blue-500" value={newTask.title} onChange={e => setNewTask({...newTask, title: e.target.value})} />
                  <textarea placeholder="Description" className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2.5 text-white h-24 focus:outline-none focus:border-blue-500 resize-none" value={newTask.description} onChange={e => setNewTask({...newTask, description: e.target.value})}></textarea>
                  <div className="flex gap-4">
                    <div className="flex-1">
                      <label className="block text-xs text-slate-400 mb-1 ml-1">Due Date</label>
                      <input type="date" className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500" value={newTask.due_date} onChange={e => setNewTask({...newTask, due_date: e.target.value})} />
                    </div>
                    <div className="flex-1">
                      <label className="block text-xs text-slate-400 mb-1 ml-1">Priority</label>
                      <select className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500" value={newTask.priority} onChange={e => setNewTask({...newTask, priority: e.target.value})}>
                        <option value="low">Low Priority</option>
                        <option value="normal">Normal</option>
                        <option value="high">High Priority</option>
                      </select>
                    </div>
                  </div>
                  <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                    <button onClick={() => setShowTaskForm(false)} className="px-4 py-2 text-slate-400 hover:text-white font-medium transition-colors">Cancel</button>
                    <button onClick={async () => {
                       if(!newTask.title) return;
                       const res = await fetch('/api/mentor/tasks', { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({...newTask, student_id: student.id}) });
                       if (res.ok) { setShowTaskForm(false); setNewTask({ title: '', description: '', due_date: '', priority: 'normal' }); fetchProgress(); }
                    }} className="px-5 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg font-medium shadow-sm transition-colors">Assign to Student</button>
                  </div>
                </div>
              )}
              
              <div className="space-y-3">
                {progress?.tasks?.length > 0 ? progress.tasks.map(t => (
                  <div key={t.id} className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-4 bg-slate-950/50 border border-slate-800 rounded-xl hover:border-slate-700 transition-colors group gap-4 sm:gap-0">
                    <div className="flex gap-3">
                      <div className="mt-1">
                        {t.status === 'completed' ? <CheckCircle2 className="text-emerald-500" size={20}/> : <Circle className="text-slate-600 group-hover:text-blue-500 transition-colors" size={20}/>}
                      </div>
                      <div>
                        <h4 className={`font-medium ${t.status === 'completed' ? 'text-slate-400 line-through' : 'text-white'}`}>{t.title}</h4>
                        <p className="text-sm text-slate-400 mt-1 line-clamp-2">{t.description}</p>
                        <div className="flex items-center gap-3 mt-2 text-xs">
                          {t.due_date && <span className="flex items-center gap-1 text-slate-500"><Calendar size={12}/> {new Date(t.due_date).toLocaleDateString()}</span>}
                          <span className={`px-2 py-0.5 rounded border ${getPriorityColor(t.priority)} capitalize`}>{t.priority}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                       <button onClick={async () => {
                         if (confirm('Delete this task?')) {
                           await fetch(`/api/mentor/tasks/${t.id}`, { method: 'DELETE' });
                           fetchProgress();
                         }
                       }} className="px-3 py-1.5 text-xs font-medium text-red-400 hover:text-white hover:bg-red-500/20 rounded-lg transition-colors opacity-0 group-hover:opacity-100">
                         Delete
                       </button>
                    </div>
                  </div>
                )) : (
                  <div className="text-center py-8 text-slate-500 border border-dashed border-slate-700 rounded-xl">
                    <Target className="mx-auto mb-2 opacity-50" size={24} />
                    <p>No tasks assigned yet.</p>
                  </div>
                )}
              </div>
            </div>

            {/* SESSIONS SECTION */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm">
              <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2"><Clock className="text-blue-400" size={20} /> Recent Study Sessions</h3>
              {progress?.sessions?.length > 0 ? (
                <div className="space-y-3">
                  {progress.sessions.map(s => (
                    <div key={s.id} className="flex justify-between items-center p-4 bg-slate-950/50 border border-slate-800 rounded-xl hover:bg-slate-800/50 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className={`w-2 h-2 rounded-full ${s.mode === 'focus' ? 'bg-red-500' : 'bg-blue-500'}`}></div>
                        <div>
                          <span className="text-white font-medium block">{s.session_label || 'Focus Session'}</span>
                          <span className="text-xs text-slate-400">{new Date(s.start_time).toLocaleString()}</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-emerald-400 font-bold block">{Math.round(s.duration / 60)} min</span>
                        <span className="text-xs text-slate-500 capitalize">{s.mode}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-slate-500 border border-dashed border-slate-700 rounded-xl">
                  <p>No recent sessions logged.</p>
                </div>
              )}
            </div>
          </div>
          
          <div className="space-y-6">
            {/* STATS */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm">
              <h3 className="text-lg font-bold text-white mb-4">Student Stats</h3>
              <div className="flex flex-col gap-4">
                <div className="flex items-center gap-4 bg-slate-950/50 p-4 rounded-xl border border-slate-800">
                  <div className="p-3 bg-amber-500/20 text-amber-400 rounded-lg shadow-inner"><TrendingUp size={24}/></div>
                  <div>
                    <p className="text-sm text-slate-400 font-medium">Total XP</p>
                    <p className="text-2xl font-bold text-white">{progress?.xp || 0}</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-4 bg-slate-950/50 p-4 rounded-xl border border-slate-800">
                  <div className="p-3 bg-blue-500/20 text-blue-400 rounded-lg shadow-inner"><BookOpen size={24}/></div>
                  <div>
                    <p className="text-sm text-slate-400 font-medium">Topics Completed</p>
                    <p className="text-2xl font-bold text-white">{progress?.syllabus?.length || 0}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentDetail;
