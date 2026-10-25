import React from 'react';
import { Sparkles, X, Loader2, ShieldAlert } from 'lucide-react';
import Markdown from 'react-markdown';

const AIModal = ({ aiModalOpen, setAiModalOpen, aiLoading, aiContent }) => {
  if (!aiModalOpen) return null;

  const isBlocked =
    aiContent?.isBlocked ||
    aiContent?.code === 'PARENTAL_CONTROL_BLOCKED' ||
    (typeof aiContent?.body === 'string' &&
      aiContent.body.toLowerCase().includes('blocked by your parent'));

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700 rounded-xl w-full max-w-2xl shadow-2xl flex flex-col max-h-[80vh]">
        <div className="p-4 border-b border-slate-800 flex justify-between items-center bg-slate-900 rounded-t-xl">
          <div className="flex items-center gap-2 text-indigo-400 font-semibold">
            <Sparkles size={20} />
            <span>GATE AI Tutor</span>
          </div>
          <button onClick={() => setAiModalOpen(false)} className="text-slate-400 hover:text-white transition-colors">
            <X size={20} />
          </button>
        </div>
        <div className="p-6 overflow-y-auto text-slate-300 leading-relaxed">
          {aiLoading ? (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
              <Loader2 size={32} className="animate-spin text-indigo-500" />
              <span className="text-sm text-slate-500">Consulting the neural network...</span>
            </div>
          ) : isBlocked ? (
            <div className="py-6 px-4 bg-amber-500/10 border border-amber-500/30 rounded-xl text-center space-y-4 animate-in fade-in">
              <div className="w-14 h-14 rounded-full bg-amber-500/20 text-amber-400 mx-auto flex items-center justify-center border border-amber-500/30">
                <ShieldAlert size={32} />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-lg font-bold text-white">Parental Control Restriction</h3>
                <p className="text-amber-200 font-medium text-base">
                  Access to AI Tutor has been blocked by your parent.
                </p>
                <p className="text-slate-400 text-xs mt-2 max-w-md mx-auto">
                  A parental safety rule is currently active. If you require assistance with this topic, please review standard study notes or consult your mentor.
                </p>
              </div>
              <div className="pt-2">
                <button
                  onClick={() => setAiModalOpen(false)}
                  className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-sm font-medium transition-colors border border-slate-700"
                >
                  Dismiss Notice
                </button>
              </div>
            </div>
          ) : (
            <>
              <h3 className="text-xl font-bold text-white mb-4">{aiContent.title}</h3>
              <div className="prose prose-invert prose-sm max-w-none
                prose-headings:text-white prose-headings:font-semibold
                prose-p:text-slate-300 prose-p:leading-relaxed
                prose-strong:text-white prose-strong:font-semibold
                prose-code:text-indigo-300 prose-code:bg-slate-800 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:text-sm
                prose-pre:bg-slate-950 prose-pre:border prose-pre:border-slate-800 prose-pre:rounded-lg
                prose-li:text-slate-300 prose-li:marker:text-slate-500
                prose-a:text-indigo-400 prose-a:no-underline hover:prose-a:underline
                prose-blockquote:border-indigo-500 prose-blockquote:text-slate-400
                prose-hr:border-slate-800">
                <Markdown>{aiContent.body || ''}</Markdown>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default AIModal;

