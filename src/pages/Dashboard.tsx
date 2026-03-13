import React, { useState, useEffect } from 'react';
import { 
  Users, 
  BookOpen, 
  CalendarCheck, 
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  GraduationCap
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  LineChart,
  Line
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';

const Dashboard = () => {
  const { authFetch } = useAuth();
  const [stats, setStats] = useState<any>(null);
  const [attendanceTrends, setAttendanceTrends] = useState<any[]>([]);
  const [performanceTrends, setPerformanceTrends] = useState<any[]>([]);
  const [recentActivities, setRecentActivities] = useState<any[]>([]);
  const [showAllActivities, setShowAllActivities] = useState(false);
  const [allActivities, setAllActivities] = useState<any[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, attendanceRes, performanceRes, activitiesRes] = await Promise.all([
          authFetch('/api/stats'),
          authFetch('/api/dashboard/attendance-trends'),
          authFetch('/api/dashboard/performance-trends'),
          authFetch('/api/dashboard/recent-activities')
        ]);

        const statsData = await statsRes.json();
        const attendanceData = await attendanceRes.json();
        const performanceData = await performanceRes.json();
        const activitiesData = await activitiesRes.json();

        if (statsRes.ok) setStats(statsData);
        if (attendanceRes.ok) setAttendanceTrends(Array.isArray(attendanceData) ? attendanceData : []);
        if (performanceRes.ok) setPerformanceTrends(Array.isArray(performanceData) ? performanceData : []);
        if (activitiesRes.ok) setRecentActivities(Array.isArray(activitiesData) ? activitiesData : []);
      } catch (error) {
        console.error('Dashboard fetch error:', error);
      }
    };

    fetchData();
  }, []);

  const handleViewAllActivities = async () => {
    try {
      const res = await authFetch('/api/dashboard/all-activities');
      const data = await res.json();
      if (res.ok) {
        setAllActivities(Array.isArray(data) ? data : []);
        setShowAllActivities(true);
      } else {
        toast.error(data.error || 'Failed to fetch activities');
      }
    } catch (error) {
      toast.error('Failed to fetch activities');
    }
  };

  const CustomTooltip = ({ active, payload, label, prefix = '', suffix = '' }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-slate-900 text-white p-3 rounded-xl shadow-2xl border border-slate-800 text-sm">
          <p className="font-bold mb-2 text-slate-400 uppercase tracking-wider text-[10px]">{label}</p>
          {payload.map((entry: any, index: number) => (
            <div key={index} className="flex items-center justify-between gap-4 mb-1 last:mb-0">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color || entry.fill }} />
                <span className="text-slate-300 capitalize">{entry.name}:</span>
              </div>
              <span className="font-mono font-bold">
                {prefix}{typeof entry.value === 'number' ? entry.value.toFixed(1) : entry.value}{suffix}
              </span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  const StatCard = ({ title, value, icon: Icon, trend, color }: any) => (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group"
    >
      <div className="flex justify-between items-start mb-6">
        <div className={`p-4 rounded-2xl bg-${color}-50 text-${color}-600 group-hover:scale-110 transition-transform duration-300`}>
          {Icon && <Icon className="w-6 h-6" />}
        </div>
        {trend && (
          <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${trend > 0 ? 'text-emerald-600 bg-emerald-50' : 'text-rose-600 bg-rose-50'}`}>
            {trend > 0 ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
            {Math.abs(trend)}%
          </div>
        )}
      </div>
      <div>
        <h3 className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-2">{title}</h3>
        <p className="text-3xl font-black text-slate-900 tracking-tight">{value}</p>
      </div>
    </motion.div>
  );

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold text-slate-900">Dashboard Overview</h1>
        <p className="text-slate-500 mt-1">Welcome back! Here's what's happening in your institution today.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Total Students" 
          value={stats?.totalStudents || '0'} 
          icon={Users} 
          trend={12} 
          color="indigo" 
        />
        <StatCard 
          title="Avg. Performance" 
          value={`${stats?.avgPerformance || '0'}%`} 
          icon={TrendingUp} 
          trend={5} 
          color="emerald" 
        />
        <StatCard 
          title="Active Classes" 
          value={stats?.totalClasses || '0'} 
          icon={BookOpen} 
          color="amber" 
        />
        <StatCard 
          title="Avg. Attendance" 
          value={`${stats?.avgAttendance || '0'}%`} 
          icon={CalendarCheck} 
          trend={-2} 
          color="rose" 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-8 opacity-[0.03] pointer-events-none group-hover:scale-110 transition-transform duration-700">
            <CalendarCheck className="w-32 h-32" />
          </div>
          <div className="flex justify-between items-center mb-8 relative z-10">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Attendance Trends</h2>
              <p className="text-xs text-slate-500 font-medium">Daily student presence overview</p>
            </div>
            <select className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all">
              <option>Last 7 Days</option>
              <option>Last 30 Days</option>
            </select>
          </div>
          <div className="h-[300px] relative z-10">
            {attendanceTrends.length === 0 ? (
              <div className="h-full flex items-center justify-center text-slate-500 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                No attendance data available yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={attendanceTrends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#f1f5f9" />
                  <XAxis 
                    dataKey="date" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 600 }} 
                    dy={10} 
                  />
                  <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 600 }} 
                  />
                  <Tooltip 
                    cursor={{ fill: '#f8fafc', radius: 8 }}
                    content={<CustomTooltip />}
                  />
                  <Bar dataKey="present" name="Present" fill="#4f46e5" radius={[6, 6, 0, 0]} barSize={20} />
                  <Bar dataKey="absent" name="Absent" fill="#cbd5e1" radius={[6, 6, 0, 0]} barSize={20} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-8 opacity-[0.03] pointer-events-none group-hover:scale-110 transition-transform duration-700">
            <TrendingUp className="w-32 h-32" />
          </div>
          <div className="flex justify-between items-center mb-8 relative z-10">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Academic Performance</h2>
              <p className="text-xs text-slate-500 font-medium">Average scores across terms</p>
            </div>
            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-100">
              <TrendingUp className="w-3 h-3" />
              Real-time
            </div>
          </div>
          <div className="h-[300px] relative z-10">
            {performanceTrends.length === 0 ? (
              <div className="h-full flex items-center justify-center text-slate-500 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                No performance data available yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={performanceTrends} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#f1f5f9" />
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 600 }} 
                    dy={10} 
                  />
                  <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 600 }} 
                  />
                  <Tooltip 
                    content={<CustomTooltip suffix="%" />}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="avg" 
                    name="Average Score"
                    stroke="#4f46e5" 
                    strokeWidth={4} 
                    dot={{ fill: '#4f46e5', strokeWidth: 3, r: 5, stroke: '#fff' }}
                    activeDot={{ r: 8, strokeWidth: 0, fill: '#4f46e5' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden relative">
        <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Recent Activities</h2>
            <p className="text-xs text-slate-500 font-medium">Real-time updates from your institution</p>
          </div>
          <button 
            onClick={handleViewAllActivities}
            className="px-4 py-2 bg-white border border-slate-200 text-indigo-600 text-xs font-bold rounded-xl hover:bg-slate-50 transition-all shadow-sm"
          >
            View All
          </button>
        </div>
        <div className="divide-y divide-slate-100">
          {recentActivities.length === 0 ? (
            <div className="p-12 text-center text-slate-400 italic">No recent activities found.</div>
          ) : recentActivities.map((activity, i) => (
            <div key={i} className="p-6 flex items-center gap-6 hover:bg-slate-50/80 transition-all group">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-all duration-300">
                <Clock className="w-6 h-6" />
              </div>
              <div className="flex-1">
                <p className="text-sm text-slate-900 leading-relaxed">
                  <span className="font-bold text-slate-950">{activity.user || activity.name}</span> 
                  <span className="text-slate-600 mx-1">{activity.action}</span>
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <div className="w-1 h-1 rounded-full bg-slate-300" />
                  <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{activity.time}</p>
                </div>
              </div>
              <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                <ArrowUpRight className="w-5 h-5 text-slate-300" />
              </div>
            </div>
          ))}
        </div>
      </div>

      <AnimatePresence>
        {showAllActivities && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAllActivities(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                <h2 className="text-xl font-bold text-slate-900">All Recent Activities</h2>
                <button 
                  onClick={() => setShowAllActivities(false)}
                  className="p-2 hover:bg-slate-100 rounded-full text-slate-400"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
              <div className="p-6 max-h-[60vh] overflow-y-auto divide-y divide-slate-100">
                {allActivities.length === 0 ? (
                  <div className="text-center py-8 text-slate-500">No activities found.</div>
                ) : allActivities.map((activity, i) => (
                  <div key={i} className="py-4 flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
                      <Clock className="w-5 h-5" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm text-slate-900 font-medium">
                        <span className="font-bold">{activity.user || activity.name}</span> {activity.action}
                      </p>
                      <p className="text-xs text-slate-500">{activity.time}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end">
                <button 
                  onClick={() => setShowAllActivities(false)}
                  className="px-6 py-2 bg-white border border-slate-200 text-slate-600 rounded-xl text-sm font-bold hover:bg-slate-100 transition-all"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Dashboard;
