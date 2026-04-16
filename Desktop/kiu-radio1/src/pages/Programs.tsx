import { useState, useEffect } from 'react';
import { collection, onSnapshot, query, orderBy, addDoc, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useAuth } from '../hooks/useAuth';
import { motion, AnimatePresence } from 'motion/react';
import { Calendar, Clock, Radio, Play, User, Plus, Trash2, X, AlertTriangle, ChevronRight, Edit2, CheckCircle2 } from 'lucide-react';

interface Program {
  id: string;
  title: string;
  host: string;
  startTime: string;
  endTime: string;
  day: string;
  description: string;
}

export default function Programs() {
  const { profile } = useAuth();
  const [programs, setPrograms] = useState<Program[]>([]);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingProgram, setEditingProgram] = useState<Program | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [showToast, setShowToast] = useState<{ message: string, type: 'success' | 'error' } | null>(null);
  const [newProgram, setNewProgram] = useState({
    title: '',
    host: '',
    startTime: '09:00',
    endTime: '10:00',
    day: 'Monday',
    description: ''
  });

  useEffect(() => {
    const unsubscribe = onSnapshot(query(collection(db, 'programs'), orderBy('startTime', 'asc')), (snapshot) => {
      setPrograms(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Program)));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'programs');
    });

    const timer = setInterval(() => setCurrentTime(new Date()), 60000); // Update every minute

    return () => {
      unsubscribe();
      clearInterval(timer);
    };
  }, []);

  const handleAddProgram = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingProgram) {
        await updateDoc(doc(db, 'programs', editingProgram.id), newProgram);
        setShowToast({ message: 'Program updated successfully', type: 'success' });
      } else {
        await addDoc(collection(db, 'programs'), newProgram);
        setShowToast({ message: 'Program added successfully', type: 'success' });
      }
      setShowAddModal(false);
      setEditingProgram(null);
      setNewProgram({
        title: '',
        host: '',
        startTime: '09:00',
        endTime: '10:00',
        day: 'Monday',
        description: ''
      });
      setTimeout(() => setShowToast(null), 3000);
    } catch (error) {
      handleFirestoreError(error, editingProgram ? OperationType.UPDATE : OperationType.CREATE, 'programs');
    }
  };

  const openEditModal = (program: Program) => {
    setEditingProgram(program);
    setNewProgram({
      title: program.title,
      host: program.host,
      startTime: program.startTime,
      endTime: program.endTime,
      day: program.day,
      description: program.description
    });
    setShowAddModal(true);
  };

  const handleDeleteProgram = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'programs', id));
      setDeleteConfirm(null);
      setShowToast({ message: 'Program deleted successfully', type: 'success' });
      setTimeout(() => setShowToast(null), 3000);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `programs/${id}`);
    }
  };

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const currentDay = currentTime.toLocaleDateString('en-US', { weekday: 'long' });
  const [selectedDay, setSelectedDay] = useState(currentDay);
  const currentHour = currentTime.getHours();
  const currentMinute = currentTime.getMinutes();
  const currentTimeInMinutes = currentHour * 60 + currentMinute;

  useEffect(() => {
    setSelectedDay(currentDay);
  }, [currentDay]);

  const isProgramActive = (program: Program) => {
    if (program.day !== currentDay) return false;
    
    try {
      const [startH, startM] = program.startTime.split(':').map(Number);
      const [endH, endM] = program.endTime.split(':').map(Number);
      
      const startTotal = startH * 60 + startM;
      const endTotal = endH * 60 + endM;
      
      return currentTimeInMinutes >= startTotal && currentTimeInMinutes < endTotal;
    } catch (e) {
      return false;
    }
  };

  return (
    <div className="space-y-8 pb-20">
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3">
          <div className="p-3 bg-emerald-500/10 rounded-2xl">
            <Calendar className="text-emerald-500" size={28} />
          </div>
          <div>
            <h1 className="text-2xl lg:text-3xl font-black text-white tracking-tight">Radio Schedule</h1>
            <p className="text-slate-500 text-sm font-medium">Weekly broadcast lineup and showtimes</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          {profile?.role === 'admin' && (
            <button 
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-3 rounded-2xl font-bold transition-all shadow-lg shadow-emerald-900/20"
            >
              <Plus size={20} />
              Add Show
            </button>
          )}
          <div className="flex items-center gap-2 bg-slate-900 text-emerald-400 px-4 py-3 rounded-2xl border border-slate-800">
            <Clock size={18} />
            <span className="font-mono font-bold">
              {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>
        </div>
      </motion.div>

      {/* Day Navigation */}
      <div className="bg-slate-900/50 p-2 rounded-[2rem] border border-slate-800/50 flex gap-2 overflow-x-auto no-scrollbar">
        {days.map(day => (
          <button 
            key={day}
            onClick={() => setSelectedDay(day)}
            className={`px-6 py-3 rounded-2xl text-sm font-bold whitespace-nowrap transition-all flex items-center gap-2 ${selectedDay === day ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/20' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}
          >
            {day}
            {day === currentDay && <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />}
          </button>
        ))}
      </div>

      {/* Organized Table View */}
      <div className="bg-slate-900 border border-slate-800 rounded-[2.5rem] overflow-hidden shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-800/50">
                <th className="px-8 py-5 text-xs font-black text-slate-400 uppercase tracking-widest">Time</th>
                <th className="px-8 py-5 text-xs font-black text-slate-400 uppercase tracking-widest">Program & Host</th>
                <th className="px-8 py-5 text-xs font-black text-slate-400 uppercase tracking-widest">Description</th>
                <th className="px-8 py-5 text-xs font-black text-slate-400 uppercase tracking-widest text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              <AnimatePresence mode="popLayout">
                {programs.filter(p => p.day === selectedDay).length > 0 ? (
                  programs.filter(p => p.day === selectedDay).map((program, index) => {
                    const active = isProgramActive(program);
                    return (
                      <motion.tr 
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={{ delay: index * 0.05 }}
                        key={program.id}
                        className={`group transition-colors ${active ? 'bg-emerald-600/5' : 'hover:bg-slate-800/30'}`}
                      >
                        <td className="px-8 py-6">
                          <div className={`flex items-center gap-2 font-mono font-bold ${active ? 'text-emerald-400' : 'text-slate-300'}`}>
                            <Clock size={14} className="text-emerald-500" />
                            {program.startTime} - {program.endTime}
                          </div>
                        </td>
                        <td className="px-8 py-6">
                          <div className="space-y-1">
                            <h3 className={`font-bold text-lg ${active ? 'text-emerald-400' : 'text-white'}`}>
                              {program.title}
                            </h3>
                            <div className="flex items-center gap-2 text-sm text-slate-500">
                              <User size={14} />
                              <span className="font-medium">{program.host}</span>
                            </div>
                          </div>
                        </td>
                        <td className="px-8 py-6">
                          <p className="text-sm text-slate-400 max-w-xs line-clamp-2">
                            {program.description}
                          </p>
                        </td>
                        <td className="px-8 py-6 text-right">
                          <div className="flex items-center justify-end gap-3">
                            {active && (
                              <div className="flex items-center gap-2 bg-emerald-500 text-white px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider animate-pulse">
                                <Radio size={12} />
                                On Air
                              </div>
                            )}
                            {profile?.role === 'admin' && (
                              <div className="flex items-center gap-2">
                                <button 
                                  onClick={() => openEditModal(program)}
                                  className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500 hover:text-white transition-all"
                                  title="Edit Program"
                                >
                                  <Edit2 size={18} />
                                </button>
                                <button 
                                  onClick={() => setDeleteConfirm(program.id)}
                                  className="p-2 rounded-xl bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white transition-all"
                                  title="Delete Program"
                                >
                                  <Trash2 size={18} />
                                </button>
                              </div>
                            )}
                          </div>
                        </td>
                      </motion.tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={4} className="px-8 py-20 text-center">
                      <div className="flex flex-col items-center gap-4">
                        <div className="p-4 bg-slate-800 rounded-full text-slate-600">
                          <Calendar size={40} />
                        </div>
                        <div>
                          <p className="text-white font-bold">No programs scheduled</p>
                          <p className="text-slate-500 text-sm">There are no shows listed for {selectedDay}.</p>
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      </div>

      {/* Toast Notification */}
      <AnimatePresence>
        {showToast && (
          <motion.div 
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className={`fixed bottom-24 left-1/2 -translate-x-1/2 z-[100] px-6 py-3 rounded-2xl shadow-2xl flex items-center gap-3 border ${showToast.type === 'success' ? 'bg-emerald-600 border-emerald-500 text-white' : 'bg-red-600 border-red-500 text-white'}`}
          >
            <CheckCircle2 size={20} />
            <span className="font-bold">{showToast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deleteConfirm && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-[70] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-slate-900 border border-slate-800 rounded-[2.5rem] w-full max-w-sm p-8 text-center"
            >
              <div className="w-16 h-16 bg-red-500/10 text-red-500 rounded-full flex items-center justify-center mx-auto mb-6">
                <AlertTriangle size={32} />
              </div>
              <h2 className="text-2xl font-bold text-white mb-2">Delete Program?</h2>
              <p className="text-slate-400 mb-8">This action cannot be undone. Are you sure you want to remove this show from the schedule?</p>
              <div className="flex gap-3">
                <button 
                  onClick={() => setDeleteConfirm(null)}
                  className="flex-1 bg-slate-800 hover:bg-slate-700 text-white py-4 rounded-2xl font-bold transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={() => handleDeleteProgram(deleteConfirm)}
                  className="flex-1 bg-red-600 hover:bg-red-500 text-white py-4 rounded-2xl font-bold transition-all shadow-lg shadow-red-900/20"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add Program Modal */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-slate-900 border border-slate-800 rounded-[2.5rem] w-full max-w-md p-8 shadow-2xl max-h-[90vh] overflow-y-auto custom-scrollbar"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-white">{editingProgram ? 'Edit Program' : 'Add New Program'}</h2>
                <button onClick={() => { setShowAddModal(false); setEditingProgram(null); }} className="p-2 hover:bg-slate-800 rounded-full text-slate-400 hover:text-white transition-colors">
                  <X size={24} />
                </button>
              </div>

              <form onSubmit={handleAddProgram} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Program Title</label>
                  <input 
                    required
                    type="text"
                    value={newProgram.title}
                    onChange={(e) => setNewProgram({ ...newProgram, title: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-2xl px-5 py-3 text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                    placeholder="e.g., Morning Vibes"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Host Name</label>
                  <input 
                    required
                    type="text"
                    value={newProgram.host}
                    onChange={(e) => setNewProgram({ ...newProgram, host: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-2xl px-5 py-3 text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                    placeholder="e.g., DJ Sparkle"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Start Time</label>
                    <input 
                      required
                      type="time"
                      value={newProgram.startTime}
                      onChange={(e) => setNewProgram({ ...newProgram, startTime: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-2xl px-5 py-3 text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">End Time</label>
                    <input 
                      required
                      type="time"
                      value={newProgram.endTime}
                      onChange={(e) => setNewProgram({ ...newProgram, endTime: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-2xl px-5 py-3 text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Day of Week</label>
                  <select 
                    value={newProgram.day}
                    onChange={(e) => setNewProgram({ ...newProgram, day: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-2xl px-5 py-3 text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all appearance-none"
                  >
                    {days.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Description</label>
                  <textarea 
                    required
                    value={newProgram.description}
                    onChange={(e) => setNewProgram({ ...newProgram, description: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-2xl px-5 py-3 text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all h-24 resize-none"
                    placeholder="Briefly describe the show..."
                  />
                </div>

                <div className="flex gap-3 mt-4">
                  <button 
                    type="button"
                    onClick={() => { setShowAddModal(false); setEditingProgram(null); }}
                    className="flex-1 bg-slate-800 hover:bg-slate-700 text-white py-4 rounded-2xl font-bold transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="flex-[2] bg-emerald-600 hover:bg-emerald-500 text-white py-4 rounded-2xl font-bold transition-all shadow-lg shadow-emerald-900/20"
                  >
                    {editingProgram ? 'Update Program' : 'Save Program'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
