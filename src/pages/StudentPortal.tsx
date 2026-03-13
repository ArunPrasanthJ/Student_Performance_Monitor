import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';
import { motion } from 'motion/react';
import { 
  GraduationCap, 
  CalendarCheck, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  TrendingUp, 
  User,
  Mail,
  Phone,
  Hash
} from 'lucide-react';

const StudentPortal = () => {
  const { authFetch } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    authFetch('/api/student/me')
      .then(res => {
        if (!res.ok) throw new Error('Failed to fetch data');
        return res.json();
      })
      .then(data => {
        setData(data);
        setLoading(false);
      })
      .catch(err => {
        toast.error(err.message);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!data) return null;

  const { student, attendance, marks } = data;

  const attendanceRate = attendance.length > 0 
    ? Math.round((attendance.filter((a: any) => a.status === 'present').length / attendance.length) * 100)
    : 0;

  const avgPerformance = marks.length > 0
    ? Math.round(marks.reduce((acc: number, m: any) => acc + (m.score / m.max_score * 100), 0) / marks.length)
    : 0;

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold text-slate-900">Welcome back, {student.name}</h1>
        <p className="text-slate-500 mt-1">Here's an overview of your academic progress and attendance.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600">
              <CalendarCheck className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-500 uppercase tracking-wider">Attendance</p>
              <p className="text-2xl font-bold text-slate-900">{attendanceRate}%</p>
            </div>
          </div>
          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
            <div 
              className="bg-indigo-600 h-full transition-all duration-1000" 
              style={{ width: `${attendanceRate}%` }} 
            />
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600">
              <TrendingUp className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-500 uppercase tracking-wider">Avg. Performance</p>
              <p className="text-2xl font-bold text-slate-900">{avgPerformance}%</p>
            </div>
          </div>
          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
            <div 
              className="bg-emerald-500 h-full transition-all duration-1000" 
              style={{ width: `${avgPerformance}%` }} 
            />
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 bg-amber-50 rounded-xl flex items-center justify-center text-amber-600">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-500 uppercase tracking-wider">Class</p>
              <p className="text-2xl font-bold text-slate-900">{student.class_name} - {student.class_section}</p>
            </div>
          </div>
          <p className="text-sm text-slate-500 font-medium">Roll Number: #{student.roll_number}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Academic Performance */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100">
            <h2 className="text-xl font-bold text-slate-900">Academic Scores</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Subject</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Term</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Score</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Grade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {marks.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-8 text-center text-slate-400 italic">No marks recorded yet.</td>
                  </tr>
                ) : marks.map((m: any, i: number) => {
                  const percentage = (m.score / m.max_score) * 100;
                  let grade = 'F';
                  if (percentage >= 90) grade = 'A+';
                  else if (percentage >= 80) grade = 'A';
                  else if (percentage >= 70) grade = 'B';
                  else if (percentage >= 60) grade = 'C';
                  else if (percentage >= 50) grade = 'D';

                  return (
                    <tr key={i} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4 text-sm font-bold text-slate-900">{m.subject}</td>
                      <td className="px-6 py-4 text-sm text-slate-600">{m.term}</td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-slate-900">{m.score}</span>
                          <span className="text-xs text-slate-400">/ {m.max_score}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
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

        {/* Recent Attendance */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100">
            <h2 className="text-xl font-bold text-slate-900">Recent Attendance</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Date</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {attendance.length === 0 ? (
                  <tr>
                    <td colSpan={2} className="px-6 py-8 text-center text-slate-400 italic">No attendance records found.</td>
                  </tr>
                ) : attendance.slice(0, 10).map((a: any, i: number) => (
                  <tr key={i} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 text-sm font-medium text-slate-900">{a.date}</td>
                    <td className="px-6 py-4">
                      <span className={`flex items-center gap-1.5 text-xs font-bold ${
                        a.status === 'present' ? 'text-emerald-600' :
                        a.status === 'absent' ? 'text-rose-600' :
                        'text-amber-600'
                      }`}>
                        {a.status === 'present' ? <CheckCircle2 className="w-3.5 h-3.5" /> :
                         a.status === 'absent' ? <XCircle className="w-3.5 h-3.5" /> :
                         <Clock className="w-3.5 h-3.5" />}
                        <span className="capitalize">{a.status}</span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Profile Details */}
      <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm">
        <h2 className="text-xl font-bold text-slate-900 mb-6">Profile Information</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-1">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
              <User className="w-3 h-3" /> Full Name
            </p>
            <p className="text-sm font-semibold text-slate-900">{student.name}</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
              <Mail className="w-3 h-3" /> Email Address
            </p>
            <p className="text-sm font-semibold text-slate-900">{student.email}</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
              <Hash className="w-3 h-3" /> Roll Number
            </p>
            <p className="text-sm font-semibold text-slate-900">#{student.roll_number}</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
              <Phone className="w-3 h-3" /> Parent Contact
            </p>
            <p className="text-sm font-semibold text-slate-900">{student.parent_contact}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentPortal;
