import React, { useState, useEffect } from 'react';
import { Target, CheckCircle2, Circle, Calendar, AlertCircle } from 'lucide-react';

const StudentTasks = () => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    try {
      const res = await fetch('/api/mentor/my-tasks');
      if (res.ok) {
        setTasks(await res.json());
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const toggleTask = async (task) => {
    const newStatus = task.status === 'completed' ? 'pending' : 'completed';
    setTasks(tasks.map(t => t.id === task.id ? { ...t, status: newStatus } : t));
    
    try {
      await fetch(`/api/mentor/my-tasks/${task.id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
    } catch (e) {
      fetchTasks(); // rollback on error
    }
  };

  const getPriorityColor = (p) => {
    if (p === 'high') return 'text-red-400 bg-red-400/10 border-red-400/20';
    if (p === 'low') return 'text-slate-400 bg-slate-400/10 border-slate-400/20';
    return 'text-blue-400 bg-blue-400/10 border-blue-400/20';
  };

  if (loading) return <div className="text-slate-400">Loading your tasks...</div>;

  const pendingTasks = tasks.filter(t => t.status !== 'completed');
  const completedTasks = tasks.filter(t => t.status === 'completed');

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <Target className="text-blue-400" /> Mentor Assignments
        </h2>
      </div>

      {tasks.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-12 text-center shadow-sm">
          <CheckCircle2 className="mx-auto text-emerald-500 mb-4" size={48} />
          <h3 className="text-xl font-bold text-white mb-2">You're all caught up!</h3>
          <p className="text-slate-400">Your mentor hasn't assigned any tasks yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              To-Do ({pendingTasks.length})
            </h3>
            
            {pendingTasks.length === 0 && (
              <div className="p-6 text-center text-slate-500 border border-dashed border-slate-700 rounded-xl bg-slate-900/50">
                No pending tasks!
              </div>
            )}
            
            {pendingTasks.map(t => (
              <div key={t.id} className="bg-slate-900 border border-slate-700 hover:border-blue-500/50 rounded-xl p-5 shadow-sm transition-all flex gap-4 group">
                <button onClick={() => toggleTask(t)} className="mt-1 flex-shrink-0 transition-transform active:scale-90">
                  <Circle className="text-slate-500 group-hover:text-blue-400 transition-colors" size={24}/>
                </button>
                <div className="flex-1">
                  <h4 className="font-bold text-white text-lg">{t.title}</h4>
                  {t.description && <p className="text-slate-400 mt-2 text-sm">{t.description}</p>}
                  
                  <div className="flex flex-wrap items-center gap-3 mt-4 text-xs">
                    {t.due_date && (
                      <span className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md border ${
                        new Date(t.due_date) < new Date() ? 'text-red-400 bg-red-400/10 border-red-400/20' : 'text-slate-300 bg-slate-800 border-slate-700'
                      }`}>
                        {new Date(t.due_date) < new Date() ? <AlertCircle size={14}/> : <Calendar size={14}/>} 
                        {new Date(t.due_date).toLocaleDateString()}
                      </span>
                    )}
                    <span className={`px-2.5 py-1 rounded-md border capitalize font-medium ${getPriorityColor(t.priority)}`}>
                      {t.priority}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
          
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-slate-400 flex items-center gap-2">
              Completed ({completedTasks.length})
            </h3>
            
            {completedTasks.map(t => (
              <div key={t.id} className="bg-slate-950/50 border border-slate-800 rounded-xl p-5 flex gap-4 opacity-70 hover:opacity-100 transition-opacity">
                <button onClick={() => toggleTask(t)} className="mt-1 flex-shrink-0">
                  <CheckCircle2 className="text-emerald-500" size={24}/>
                </button>
                <div className="flex-1">
                  <h4 className="font-medium text-slate-300 line-through">{t.title}</h4>
                  <div className="flex items-center gap-3 mt-2 text-xs">
                    <span className="text-slate-500">Completed recently</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

        </div>
      )}
    </div>
  );
};

export default StudentTasks;
