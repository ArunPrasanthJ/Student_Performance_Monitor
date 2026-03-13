import React, { useState, useEffect } from 'react';
import { 
  FileText, 
  Search, 
  Download, 
  User, 
  Calendar, 
  Trophy,
  ChevronRight,
  Printer,
  FileDown,
  BarChart3,
  PieChart as PieChartIcon
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';

const Reports = () => {
  const { authFetch } = useAuth();
  const [students, setStudents] = useState<any[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<any>(null);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [marks, setMarks] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    authFetch('/api/students')
      .then(res => res.json())
      .then(data => setStudents(Array.isArray(data) ? data : []))
      .catch(() => toast.error('Failed to fetch students'));
  }, []);

  useEffect(() => {
    if (selectedStudent) {
      fetchReportData();
    }
  }, [selectedStudent]);

  const fetchReportData = async () => {
    setLoading(true);
    try {
      const [attendanceRes, marksRes] = await Promise.all([
        authFetch('/api/attendance'),
        authFetch('/api/marks')
      ]);
      
      const attendanceData = await attendanceRes.json();
      const marksData = await marksRes.json();

      const attendanceList = Array.isArray(attendanceData) ? attendanceData : [];
      const marksList = Array.isArray(marksData) ? marksData : [];

      setAttendance(attendanceList.filter((a: any) => a.student_id === selectedStudent.id));
      setMarks(marksList.filter((m: any) => m.student_id === selectedStudent.id));
    } catch (error) {
      toast.error('Error fetching report data');
    } finally {
      setLoading(false);
    }
  };

  const filteredStudents = students.filter(s => 
    s.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    s.roll_number.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Chart Data Preparation
  const attendancePieData = [
    { name: 'Present', value: attendance.filter(a => a.status === 'present').length, color: '#10b981' },
    { name: 'Absent', value: attendance.filter(a => a.status === 'absent').length, color: '#f43f5e' },
    { name: 'Late', value: attendance.filter(a => a.status === 'late').length, color: '#f59e0b' },
  ].filter(d => d.value > 0);

  const marksBarData = marks.map(m => ({
    subject: m.subject,
    score: m.score,
    max: m.max_score
  }));

  const downloadPDF = () => {
    if (!selectedStudent) return;

    const doc = new jsPDF();
    
    // Header
    doc.setFontSize(22);
    doc.setTextColor(79, 70, 229); // Indigo-600
    doc.text('EduPulse Student Report', 105, 20, { align: 'center' });
    
    doc.setFontSize(12);
    doc.setTextColor(100, 116, 139); // Slate-500
    doc.text(`Generated on ${new Date().toLocaleDateString()}`, 105, 28, { align: 'center' });

    // Student Info
    doc.setDrawColor(226, 232, 240); // Slate-200
    doc.line(20, 35, 190, 35);
    
    doc.setFontSize(14);
    doc.setTextColor(15, 23, 42); // Slate-900
    doc.text('Student Information', 20, 45);
    
    doc.setFontSize(10);
    doc.text(`Name: ${selectedStudent.name}`, 20, 55);
    doc.text(`Roll Number: ${selectedStudent.roll_number}`, 20, 62);
    doc.text(`Class: ${selectedStudent.class_name || 'N/A'}`, 20, 69);
    doc.text(`Email: ${selectedStudent.email}`, 20, 76);

    // Attendance Summary
    const presentCount = attendance.filter(a => a.status === 'present').length;
    const totalAttendance = attendance.length;
    const attendancePercentage = totalAttendance > 0 ? Math.round((presentCount / totalAttendance) * 100) : 0;

    doc.setFontSize(14);
    doc.text('Academic Summary', 120, 45);
    doc.setFontSize(10);
    doc.text(`Overall Attendance: ${attendancePercentage}%`, 120, 55);
    doc.text(`Total Records: ${totalAttendance}`, 120, 62);

    // Marks Table
    doc.setFontSize(14);
    doc.text('Academic Performance (Marks)', 20, 95);
    
    autoTable(doc, {
      startY: 100,
      head: [['Subject', 'Term', 'Score', 'Max', 'Grade']],
      body: marks.map(m => {
        const percentage = (m.score / m.max_score) * 100;
        let grade = 'F';
        if (percentage >= 90) grade = 'A+';
        else if (percentage >= 80) grade = 'A';
        else if (percentage >= 70) grade = 'B';
        else if (percentage >= 60) grade = 'C';
        else if (percentage >= 50) grade = 'D';
        return [m.subject, m.term, m.score, m.max_score, grade];
      }),
      headStyles: { fillColor: [79, 70, 229] },
      alternateRowStyles: { fillColor: [248, 250, 252] },
    });

    // Attendance Table
    const finalY = (doc as any).lastAutoTable.finalY || 150;
    doc.setFontSize(14);
    doc.text('Attendance History', 20, finalY + 15);
    
    autoTable(doc, {
      startY: finalY + 20,
      head: [['Date', 'Status']],
      body: attendance.map(a => [a.date, a.status.toUpperCase()]),
      headStyles: { fillColor: [79, 70, 229] },
      alternateRowStyles: { fillColor: [248, 250, 252] },
    });

    doc.save(`${selectedStudent.name.replace(' ', '_')}_Report.pdf`);
  };

  return (
    <div className="space-y-8">
      <header className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Reports & Analytics</h1>
          <p className="text-slate-500 mt-1">Generate and download detailed student performance reports.</p>
        </div>
        {selectedStudent && (
          <button 
            onClick={downloadPDF}
            className="flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100"
          >
            <Download className="w-5 h-5" />
            Download Full Report
          </button>
        )}
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Sidebar: Student Selection */}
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

        {/* Main Content: Report Preview */}
        <div className="lg:col-span-3 space-y-6">
          <AnimatePresence mode="wait">
            {selectedStudent ? (
              <motion.div 
                key={selectedStudent.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-6"
              >
                {/* Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                        <Calendar className="w-5 h-5" />
                      </div>
                      <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider">Attendance</h3>
                    </div>
                    <p className="text-2xl font-bold text-slate-900">
                      {attendance.length > 0 
                        ? `${Math.round((attendance.filter(a => a.status === 'present').length / attendance.length) * 100)}%`
                        : 'N/A'}
                    </p>
                    <p className="text-xs text-slate-400 mt-1">Overall presence rate</p>
                  </div>
                  
                  <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
                        <Trophy className="w-5 h-5" />
                      </div>
                      <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider">Avg. Score</h3>
                    </div>
                    <p className="text-2xl font-bold text-slate-900">
                      {marks.length > 0 
                        ? `${Math.round(marks.reduce((acc, m) => acc + (m.score/m.max_score)*100, 0) / marks.length)}%`
                        : 'N/A'}
                    </p>
                    <p className="text-xs text-slate-400 mt-1">Academic performance</p>
                  </div>

                  <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="p-2 bg-amber-50 text-amber-600 rounded-lg">
                        <FileText className="w-5 h-5" />
                      </div>
                      <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider">Total Marks</h3>
                    </div>
                    <p className="text-2xl font-bold text-slate-900">{marks.length}</p>
                    <p className="text-xs text-slate-400 mt-1">Subjects recorded</p>
                  </div>
                </div>

                {/* Visual Analytics */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                        <PieChartIcon className="w-4 h-4 text-indigo-500" />
                        Attendance Distribution
                      </h3>
                    </div>
                    <div className="h-[240px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={attendancePieData}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={80}
                            paddingAngle={5}
                            dataKey="value"
                          >
                            {attendancePieData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip 
                            contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                          />
                          <Legend verticalAlign="bottom" height={36}/>
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                        <BarChart3 className="w-4 h-4 text-emerald-500" />
                        Subject Performance
                      </h3>
                    </div>
                    <div className="h-[240px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={marksBarData}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                          <XAxis dataKey="subject" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 10 }} />
                          <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 10 }} domain={[0, 100]} />
                          <Tooltip 
                            cursor={{ fill: '#f8fafc' }}
                            contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                          />
                          <Bar dataKey="score" fill="#4f46e5" radius={[4, 4, 0, 0]} barSize={30} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>

                {/* Detailed Tables */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="p-6 border-b border-slate-100">
                    <h2 className="text-lg font-bold text-slate-900">Academic History</h2>
                  </div>
                  <div className="p-6 space-y-8">
                    {/* Marks History */}
                    <section className="space-y-4">
                      <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                        <Trophy className="w-4 h-4 text-emerald-500" />
                        Marks Record
                      </h3>
                      <div className="overflow-hidden rounded-xl border border-slate-100">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-100">
                              <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase">Subject</th>
                              <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase">Term</th>
                              <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase">Score</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {marks.length === 0 ? (
                              <tr><td colSpan={3} className="px-4 py-8 text-center text-slate-400 italic">No marks found.</td></tr>
                            ) : marks.map((m, i) => (
                              <tr key={i}>
                                <td className="px-4 py-3 text-sm font-bold text-slate-900">{m.subject}</td>
                                <td className="px-4 py-3 text-sm text-slate-600">{m.term}</td>
                                <td className="px-4 py-3 text-sm font-bold text-indigo-600">{m.score}/{m.max_score}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </section>

                    {/* Attendance History */}
                    <section className="space-y-4">
                      <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-indigo-500" />
                        Attendance Log
                      </h3>
                      <div className="overflow-hidden rounded-xl border border-slate-100">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-100">
                              <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase">Date</th>
                              <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {attendance.length === 0 ? (
                              <tr><td colSpan={2} className="px-4 py-8 text-center text-slate-400 italic">No attendance records.</td></tr>
                            ) : attendance.map((a, i) => (
                              <tr key={i}>
                                <td className="px-4 py-3 text-sm text-slate-900">{a.date}</td>
                                <td className="px-4 py-3">
                                  <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                                    a.status === 'present' ? 'bg-emerald-100 text-emerald-700' :
                                    a.status === 'absent' ? 'bg-rose-100 text-rose-700' :
                                    'bg-amber-100 text-amber-700'
                                  }`}>
                                    {a.status.toUpperCase()}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </section>
                  </div>
                </div>
              </motion.div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center p-12 bg-white rounded-3xl border-2 border-dashed border-slate-200 text-center">
                <FileDown className="w-16 h-16 text-slate-200 mb-4" />
                <h2 className="text-xl font-bold text-slate-900 mb-2">Select a Student</h2>
                <p className="text-slate-500 max-w-xs">Choose a student from the list to view their comprehensive academic and attendance report.</p>
              </div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default Reports;
