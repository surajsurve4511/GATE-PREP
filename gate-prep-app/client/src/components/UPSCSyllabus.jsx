import React, { useState, useEffect, useMemo } from 'react';
import { BookOpen, CheckCircle2, Circle, Lightbulb, ChevronDown, ChevronUp, Sparkles } from 'lucide-react';

const UPSC_SYLLABUS = [
  {
    id: 'UPSC_HIST', title: 'History (Ancient + Medieval + Modern)',
    weightage: '15–20 Qs', studyMonth: 'Apr–May 2026', color: 'amber',
    topics: [
      'Ancient India: Indus Valley, Vedic Age, Maurya, Gupta empires',
      'Medieval India: Delhi Sultanate, Mughal Empire, Bhakti & Sufi movements',
      'Modern India: British rule, 1857 Revolt, Freedom struggle, Gandhi era',
      'Art & Culture: Architecture, Dance, Music, Literature',
      'NCERT Class 6–8 (Old) + Bipin Chandra (Modern)',
      'Tamil Nadu Board Class 11–12 History'
    ]
  },
  {
    id: 'UPSC_GEO', title: 'Geography (Physical + Indian + World)',
    weightage: '15–18 Qs', studyMonth: 'Jun 2026', color: 'emerald',
    topics: [
      'Physical Geography: Geomorphology, Climatology, Oceanography',
      'Indian Geography: Rivers, Soil, Climate, Agriculture, Industry',
      'World Geography: Continents, Resource distribution',
      'Map-based questions and spatial awareness',
      'NCERT Class 6–12 Geography + GC Leong (Physical)',
      'Mapping practice (India + World)'
    ]
  },
  {
    id: 'UPSC_POLITY', title: 'Indian Polity & Governance',
    weightage: '15–18 Qs', studyMonth: 'Jul 2026', color: 'blue',
    topics: [
      'Constitution: Preamble, Fundamental Rights, DPSPs, Duties',
      'Parliament: Structure, Functions, Committees',
      'Judiciary: Supreme Court, High Courts, PIL, Judicial Review',
      'Federal Structure: Centre-State relations, Schedules',
      'Local Governance: Panchayati Raj, Municipalities',
      'Laxmikanth Indian Polity (primary source)'
    ]
  },
  {
    id: 'UPSC_ECON', title: 'Economy',
    weightage: '12–15 Qs', studyMonth: 'Aug 2026', color: 'violet',
    topics: [
      'Macro Economics: GDP, Inflation, Fiscal Policy, Monetary Policy',
      'Banking: RBI, NABARD, SEBI, Financial inclusion',
      'Taxation: GST, Direct/Indirect taxes, Budget concepts',
      'Agriculture: MSP, PDS, Subsidies, Land reforms',
      'International Trade: WTO, FTAs, Balance of Payments',
      'Ramesh Singh Indian Economy (primary), NCERT Class 11–12'
    ]
  },
  {
    id: 'UPSC_ENV', title: 'Environment & Ecology',
    weightage: '12–15 Qs', studyMonth: 'Sep 2026', color: 'green',
    topics: [
      'Ecology Basics: Ecosystem, Food chain, Biodiversity',
      'Climate Change: Paris Agreement, UNFCCC, Carbon credits',
      'Environmental Laws: EPA, Wildlife Protection Act, Forest Rights',
      'Conservation: National Parks, Wildlife Sanctuaries, Biosphere Reserves',
      'Pollution: Air, Water, Soil — Sources and solutions',
      'Shankar IAS Environment + NCERT Biology chapters'
    ]
  },
  {
    id: 'UPSC_SCI', title: 'Science & Technology',
    weightage: '8–10 Qs', studyMonth: 'Sep 2026', color: 'pink',
    topics: [
      'Space Technology: ISRO missions, satellite programs',
      'Defence Technology: Missiles, Nuclear program',
      'Biotechnology: Genetic engineering, stem cells, GMOs',
      'IT & Cyber Security: Digital India, Data protection',
      'Health: Diseases, Vaccines, Government health schemes',
      'NCERT Class 8–10 Science + Current affairs (PIB, Yojana)'
    ]
  },
  {
    id: 'UPSC_CSAT', title: 'CSAT (GS Paper 2 — Qualifying)',
    weightage: '33% cutoff', studyMonth: 'Nov 2026', color: 'cyan',
    topics: [
      'Quantitative Aptitude — GATE Aptitude overlap ✓',
      'Data Interpretation — GATE Stats + DA background ✓',
      'Logical Reasoning — GATE Aptitude overlap ✓',
      'Reading Comprehension — Daily The Hindu reading helps',
      'English Basics — 1–2 weeks focused prep',
      '10 PYQ sets for practice'
    ]
  },
  {
    id: 'UPSC_CA', title: 'Current Affairs (Daily)',
    weightage: 'Cuts across all subjects', studyMonth: 'Daily (all year)', color: 'orange',
    topics: [
      'The Hindu — 30 min daily reading',
      'PIB — Weekly digest for government schemes',
      'Vision IAS / Insights Monthly CA compilation',
      'Link every news item to a static syllabus topic',
      'Maintain daily notes in structured format',
      'Monthly revision of compiled notes'
    ]
  }
];

const colorMap = {
  amber: { bg: 'bg-amber-500/10', border: 'border-amber-500/30', text: 'text-amber-400', check: 'text-amber-500' },
  emerald: { bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', text: 'text-emerald-400', check: 'text-emerald-500' },
  blue: { bg: 'bg-blue-500/10', border: 'border-blue-500/30', text: 'text-blue-400', check: 'text-blue-500' },
  violet: { bg: 'bg-violet-500/10', border: 'border-violet-500/30', text: 'text-violet-400', check: 'text-violet-500' },
  green: { bg: 'bg-green-500/10', border: 'border-green-500/30', text: 'text-green-400', check: 'text-green-500' },
  pink: { bg: 'bg-pink-500/10', border: 'border-pink-500/30', text: 'text-pink-400', check: 'text-pink-500' },
  cyan: { bg: 'bg-cyan-500/10', border: 'border-cyan-500/30', text: 'text-cyan-400', check: 'text-cyan-500' },
  orange: { bg: 'bg-orange-500/10', border: 'border-orange-500/30', text: 'text-orange-400', check: 'text-orange-500' },
};

const UPSCSyllabus = ({ handleExplainTopic }) => {
  const [checkedTopics, setCheckedTopics] = useState({});
  const [expandedSections, setExpandedSections] = useState({});

  useEffect(() => {
    fetch('/api/upsc/progress').then(r => r.json()).then(setCheckedTopics).catch(() => {});
  }, []);

  const toggleTopic = async (topicId) => {
    setCheckedTopics(prev => ({ ...prev, [topicId]: !prev[topicId] }));
    try {
      await fetch('/api/upsc/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic_id: topicId })
      });
    } catch (err) { console.error(err); }
  };

  const progress = useMemo(() => {
    let total = 0, completed = 0;
    UPSC_SYLLABUS.forEach(section => {
      section.topics.forEach(topic => {
        total++;
        if (checkedTopics[`${section.id}-${topic}`]) completed++;
      });
    });
    return total === 0 ? 0 : Math.round((completed / total) * 100);
  }, [checkedTopics]);

  const toggleSection = (id) => {
    setExpandedSections(prev => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <header className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white tracking-tight">UPSC Prelims Syllabus</h1>
            <p className="text-slate-400 mt-1">GS Paper 1 + CSAT — Track your NCERTs & preparation</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="text-3xl font-bold text-amber-400">{progress}%</div>
              <div className="text-xs text-slate-500">Overall Progress</div>
            </div>
          </div>
        </div>
        {/* Progress bar */}
        <div className="w-full bg-slate-800 rounded-full h-2 mt-4 overflow-hidden">
          <div className="h-2 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 transition-all duration-500" style={{ width: `${progress}%` }} />
        </div>
      </header>

      {/* GATE-UPSC Overlap Card */}
      <div className="p-4 rounded-xl border border-cyan-500/20 bg-cyan-500/5">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="w-4 h-4 text-cyan-400" />
          <span className="text-sm font-semibold text-cyan-400">GATE-UPSC Overlap Advantage</span>
        </div>
        <p className="text-xs text-slate-400">
          Statistics, Data Interpretation, Probability, and Reasoning appear in both exams.
          When you study these for GATE, you're getting double value for UPSC CSAT!
        </p>
      </div>

      {/* Syllabus Sections */}
      <div className="space-y-4">
        {UPSC_SYLLABUS.map(section => {
          const colors = colorMap[section.color] || colorMap.amber;
          const sectionCompleted = section.topics.filter(t => checkedTopics[`${section.id}-${t}`]).length;
          const sectionTotal = section.topics.length;
          const sectionProgress = Math.round((sectionCompleted / sectionTotal) * 100);
          const isExpanded = expandedSections[section.id] !== false; // default expanded

          return (
            <div key={section.id} className={`rounded-xl border ${colors.border} ${colors.bg} overflow-hidden transition-all`}>
              <button
                onClick={() => toggleSection(section.id)}
                className="w-full p-5 flex items-center justify-between text-left hover:bg-white/5 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <BookOpen className={`w-5 h-5 ${colors.text}`} />
                  <div>
                    <h3 className="font-semibold text-white text-lg">{section.title}</h3>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-xs text-slate-400">{section.weightage}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-400">{section.studyMonth}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <span className={`text-sm font-bold ${colors.text}`}>{sectionProgress}%</span>
                    <span className="text-[10px] text-slate-500 block">{sectionCompleted}/{sectionTotal}</span>
                  </div>
                  {isExpanded ? <ChevronUp size={18} className="text-slate-400" /> : <ChevronDown size={18} className="text-slate-400" />}
                </div>
              </button>

              {isExpanded && (
                <div className="px-5 pb-5 space-y-2">
                  {section.topics.map((topic, i) => {
                    const topicId = `${section.id}-${topic}`;
                    const isChecked = checkedTopics[topicId];
                    return (
                      <div key={i} className="flex items-center gap-3 group">
                        <button onClick={() => toggleTopic(topicId)} className="flex-shrink-0 transition-colors">
                          {isChecked
                            ? <CheckCircle2 size={18} className={colors.check} />
                            : <Circle size={18} className="text-slate-600 group-hover:text-slate-400" />
                          }
                        </button>
                        <span className={`flex-1 text-sm ${isChecked ? 'line-through text-slate-500' : 'text-slate-300'}`}>
                          {topic}
                        </span>
                        {handleExplainTopic && (
                          <button
                            onClick={() => handleExplainTopic(topic)}
                            className="opacity-0 group-hover:opacity-100 transition-opacity text-slate-500 hover:text-amber-400"
                            title="AI Explain"
                          >
                            <Lightbulb size={14} />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default UPSCSyllabus;
