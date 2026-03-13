import React, { useState, useEffect } from 'react';
import { Plus, BookOpen, Users, User, Search, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';

const Classes = () => {
  const { authFetch, user } = useAuth();
  const [classes, setClasses] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedClass, setSelectedClass] = useState<any>(null);
  const [classStudents, setClassStudents] = useState<any[]>([]);
  const [newClass, setNewClass] = useState({
    name: '',
    section: '',
    teacher_id: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [classesRes, teachersRes] = await Promise.all([
        authFetch('/api/classes'),
        authFetch('/api/teachers')
      ]);
      const classesData = await classesRes.json();
      const teachersData = await teachersRes.json();
      setClasses(Array.isArray(classesData) ? classesData : []);
      setTeachers(Array.isArray(teachersData) ? teachersData : []);
    } catch (error) {
      toast.error('Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetails = async (cls: any) => {
    setSelectedClass(cls);
    try {
      const res = await authFetch(`/api/classes/${cls.id}/students`);
      const data = await res.json();
      setClassStudents(Array.isArray(data) ? data : []);
      setShowDetailsModal(true);
    } catch (error) {
      toast.error('Failed to fetch class details');
    }
  };

  const handleAddClass = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await authFetch('/api/classes', {
        method: 'POST',
        body: JSON.stringify(newClass)
      });
      if (res.ok) {
        toast.success('Class created successfully');
        setShowAddModal(false);
        fetchData();
        setNewClass({ name: '', section: '', teacher_id: '' });
      } else {
        const error = await res.json();
        toast.error(error.error || 'Failed to create class');
      }
    } catch (error) {
      toast.error('Failed to create class');
    }
  };

  return (
    <div className="space-y-8">
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Class Management</h1>
          <p className="text-slate-500 mt-1">Organize sections and assign teachers to classes.</p>
        </div>
        {user?.role === 'admin' && (
          <button 
            onClick={() => setShowAddModal(true)}
            className="bg-indigo-600 text-white px-6 py-3 rounded-xl font-semibold flex items-center gap-2 hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200"
          >
            <Plus className="w-5 h-5" />
            Create Class
          </button>
        )}
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          <p className="col-span-full text-center py-12 text-slate-500">Loading classes...</p>
        ) : classes.length === 0 ? (
          <div className="col-span-full bg-white border-2 border-dashed border-slate-200 rounded-3xl p-12 text-center">
            <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-500 font-medium">No classes created yet.</p>
          </div>
        ) : classes.map((cls) => (
          <motion.div 
            key={cls.id}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all group"
          >
            <div className="flex justify-between items-start mb-4">
              <div className="w-12 h-12 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600">
                <BookOpen className="w-6 h-6" />
              </div>
              <span className="px-3 py-1 bg-slate-100 text-slate-600 rounded-full text-xs font-bold uppercase tracking-wider">
                Section {cls.section}
              </span>
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">{cls.name}</h3>
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm text-slate-600 font-medium">
                <User className="w-4 h-4 text-slate-400" />
                <span>Teacher: {cls.teacher_name || 'Not assigned'}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-600 font-medium">
                <Users className="w-4 h-4 text-slate-400" />
                <span>Capacity: 40 Students</span>
              </div>
            </div>
            <div className="mt-6 pt-6 border-t border-slate-100 flex justify-between items-center">
              <button 
                onClick={() => handleViewDetails(cls)}
                className="text-indigo-600 text-sm font-bold hover:underline"
              >
                View Details
              </button>
              <button className="p-2 text-slate-400 hover:text-rose-600 transition-colors opacity-0 group-hover:opacity-100">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        ))}
      </div>

      <AnimatePresence>
        {showDetailsModal && selectedClass && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDetailsModal(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">{selectedClass.name} - Section {selectedClass.section}</h2>
                  <p className="text-sm text-slate-500">Class Teacher: {selectedClass.teacher_name || 'Not assigned'}</p>
                </div>
                <button 
                  onClick={() => setShowDetailsModal(false)}
                  className="p-2 hover:bg-slate-100 rounded-full text-slate-400"
                >
                  <Plus className="w-6 h-6 rotate-45" />
                </button>
              </div>
              <div className="p-6 max-h-[60vh] overflow-y-auto">
                <h3 className="text-sm font-bold text-slate-900 mb-4 uppercase tracking-wider">Student List ({classStudents.length})</h3>
                {classStudents.length === 0 ? (
                  <div className="text-center py-8 text-slate-500">No students enrolled in this class.</div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {classStudents.map((student) => (
                      <div key={student.id} className="py-3 flex justify-between items-center">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 text-xs font-bold">
                            {student.name.charAt(0)}
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-slate-900">{student.name}</p>
                            <p className="text-xs text-slate-500">Roll: {student.roll_number}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-xs font-medium text-slate-600">{student.email}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end">
                <button 
                  onClick={() => setShowDetailsModal(false)}
                  className="px-6 py-2 bg-white border border-slate-200 text-slate-600 rounded-xl text-sm font-bold hover:bg-slate-100 transition-all"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddModal(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100">
                <h2 className="text-xl font-bold text-slate-900">Create New Class</h2>
                <p className="text-sm text-slate-500">Define a new class and assign a class teacher.</p>
              </div>
              <form onSubmit={handleAddClass} className="p-6 space-y-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-slate-700">Class Name</label>
                  <input 
                    required
                    value={newClass.name}
                    onChange={e => setNewClass({...newClass, name: e.target.value})}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                    placeholder="e.g. Grade 10"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-slate-700">Section</label>
                  <input 
                    required
                    value={newClass.section}
                    onChange={e => setNewClass({...newClass, section: e.target.value})}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                    placeholder="e.g. A"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-slate-700">Class Teacher</label>
                  <select 
                    value={newClass.teacher_id}
                    onChange={e => setNewClass({...newClass, teacher_id: e.target.value})}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none appearance-none"
                  >
                    <option value="">Select a teacher</option>
                    {teachers.map(t => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                </div>
                <div className="flex justify-end gap-3 pt-4">
                  <button 
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-6 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-50 rounded-xl transition-colors"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="px-6 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200"
                  >
                    Create Class
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Classes;
