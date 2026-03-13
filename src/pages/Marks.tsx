import React, { useState, useEffect } from 'react';
import { GraduationCap, Search, Plus, Save, TrendingUp, Sparkles, BrainCircuit } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { getStudentPerformanceInsight } from '../services/geminiService';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';

const Marks = () => {
  const { authFetch } = useAuth();
  const [students, setStudents] = useState<any[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<any>(null);
  const [marks, setMarks] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [aiInsight, setAiInsight] = useState('');
  const [generatingInsight, setGeneratingInsight] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [newMark, setNewMark] = useState({
    subject: '',
    score: '',
    max_score: '100',
    term: 'Term 1'
  });

  useEffect(() => {
    authFetch('/api/students')
      .then(res => res.json())
      .then(data => setStudents(Array.isArray(data) ? data : []))
      .catch(() => toast.error('Failed to fetch students'));
  }, []);

  useEffect(() => {
    if (selectedStudent) {
      fetchMarks();
    }
  }, [selectedStudent]);

  const fetchMarks = () => {
    setLoading(true);
    authFetch('/api/marks')
      .then(res => res.json())
      .then(data => {
        const marksList = Array.isArray(data) ? data : [];
        const filtered = marksList.filter((m: any) => m.student_id === selectedStudent.id);
        setMarks(filtered);
        setLoading(false);
        setAiInsight('');
      })
      .catch(() => {
        toast.error('Failed to fetch marks');
        setLoading(false);
      });
  };

  const handleAddMark = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await authFetch('/api/marks', {
        method: 'POST',
        body: JSON.stringify({
          student_id: selectedStudent.id,
          ...newMark,
          score: parseInt(newMark.score),
          max_score: parseInt(newMark.max_score)
        })
      });
      if (res.ok) {
        toast.success('Marks added successfully');
        fetchMarks();
        setNewMark({ subject: '', score: '', max_score: '100', term: 'Term 1' });
      } else {
        const error = await res.json();
        toast.error(error.error || 'Failed to add marks');
      }
    } catch (error) {
      toast.error('Failed to add marks');
    }
  };

  const generateAIInsight = async () => {
    if (!selectedStudent || marks.length === 0) return;
    setGeneratingInsight(true);
    const insight = await getStudentPerformanceInsight(selectedStudent.name, marks);
    setAiInsight(insight);
    setGeneratingInsight(false);
  };

  const filteredStudents = students.filter(s => 
    s.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    s.roll_number.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold text-slate-900">Marks & Performance</h1>
        <p className="text-slate-500 mt-1">Record academic scores and generate AI-driven performance insights.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Student Selection Sidebar */}
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input 
                type="text" 
                placeholder="Search students..." 
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            </div>
            <div className="space-y-1 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
              {filteredStudents.length === 0 ? (
                <div className="text-center py-8 text-slate-400 text-sm italic">No students found.</div>
              ) : filteredStudents.map(student => (
                <button
                  key={student.id}
                  onClick={() => setSelectedStudent(student)}
                  className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all ${
                    selectedStudent?.id === student.id 
                      ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' 
                      : 'hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${
                    selectedStudent?.id === student.id ? 'bg-white/20' : 'bg-slate-100 text-slate-500'
                  }`}>
                    {student.name.charAt(0)}
                  </div>
                  <div className="text-left overflow-hidden">
                    <p className="text-sm font-bold truncate">{student.name}</p>
                    <p className={`text-xs truncate ${selectedStudent?.id === student.id ? 'text-indigo-100' : 'text-slate-500'}`}>
                      Roll: #{student.roll_number}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Marks Entry & View */}
        <div className="lg:col-span-2 space-y-6">
          {selectedStudent ? (
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="space-y-6"
            >
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-xl font-bold text-slate-900">Performance: {selectedStudent.name}</h2>
                  <button 
                    onClick={generateAIInsight}
                    disabled={generatingInsight || marks.length === 0}
                    className="flex items-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-600 rounded-xl text-sm font-bold hover:bg-indigo-100 transition-all disabled:opacity-50"
                  >
                    {generatingInsight ? (
                      <div className="w-4 h-4 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
                    ) : <BrainCircuit className="w-4 h-4" />}
                    AI Performance Analysis
                  </button>
                </div>

                <AnimatePresence>
                  {aiInsight && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="mb-6 p-4 bg-indigo-600 text-white rounded-2xl shadow-lg relative overflow-hidden group"
                    >
                      <Sparkles className="absolute top-2 right-2 w-12 h-12 opacity-10 group-hover:scale-125 transition-transform" />
                      <h3 className="text-sm font-bold mb-2 flex items-center gap-2">
                        <Sparkles className="w-4 h-4" />
                        Gemini AI Insight
                      </h3>
                      <p className="text-sm leading-relaxed text-indigo-50">{aiInsight}</p>
                    </motion.div>
                  )}
                </AnimatePresence>

                <form onSubmit={handleAddMark} className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase">Subject</label>
                    <input 
                      required
                      value={newMark.subject}
                      onChange={e => setNewMark({...newMark, subject: e.target.value})}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                      placeholder="Math"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase">Score</label>
                    <input 
                      required
                      type="number"
                      value={newMark.score}
                      onChange={e => setNewMark({...newMark, score: e.target.value})}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                      placeholder="85"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase">Term</label>
                    <select 
                      value={newMark.term}
                      onChange={e => setNewMark({...newMark, term: e.target.value})}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option>Term 1</option>
                      <option>Term 2</option>
                      <option>Finals</option>
                    </select>
                  </div>
                  <div className="flex items-end">
                    <button 
                      type="submit"
                      className="w-full py-2 bg-indigo-600 text-white rounded-lg text-sm font-bold hover:bg-indigo-700 transition-all flex items-center justify-center gap-2"
                    >
                      <Plus className="w-4 h-4" />
                      Add Score
                    </button>
                  </div>
                </form>

                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Academic Record</h3>
                  <div className="overflow-hidden rounded-xl border border-slate-100">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-100">
                          <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase">Subject</th>
                          <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase">Term</th>
                          <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase">Score</th>
                          <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase">Grade</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {marks.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="px-4 py-8 text-center text-slate-400 text-sm italic">No marks recorded yet.</td>
                          </tr>
                        ) : marks.map((m, i) => {
                          const percentage = (m.score / m.max_score) * 100;
                          let grade = 'F';
                          if (percentage >= 90) grade = 'A+';
                          else if (percentage >= 80) grade = 'A';
                          else if (percentage >= 70) grade = 'B';
                          else if (percentage >= 60) grade = 'C';
                          else if (percentage >= 50) grade = 'D';

                          return (
                            <tr key={i} className="hover:bg-slate-50 transition-colors">
                              <td className="px-4 py-3 text-sm font-bold text-slate-900">{m.subject}</td>
                              <td className="px-4 py-3 text-sm text-slate-600">{m.term}</td>
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-bold text-slate-900">{m.score}</span>
                                  <span className="text-xs text-slate-400">/ {m.max_score}</span>
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                                  grade.startsWith('A') ? 'bg-emerald-100 text-emerald-700' :
                                  grade === 'B' ? 'bg-indigo-100 text-indigo-700' :
                                  grade === 'C' ? 'bg-amber-100 text-amber-700' :
                                  'bg-rose-100 text-rose-700'
                                }`}>
                                  {grade}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </motion.div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center p-12 bg-white rounded-3xl border-2 border-dashed border-slate-200 text-center">
              <GraduationCap className="w-16 h-16 text-slate-200 mb-4" />
              <h2 className="text-xl font-bold text-slate-900 mb-2">No Student Selected</h2>
              <p className="text-slate-500 max-w-xs">Select a student from the directory to manage their academic performance and view AI insights.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Marks;
