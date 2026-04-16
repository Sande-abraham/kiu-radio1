import { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, doc, updateDoc, where } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useAuth } from '../hooks/useAuth';
import { motion, AnimatePresence } from 'motion/react';
import { AlertCircle, CheckCircle2, Clock, MessageSquare, Send, ShieldAlert } from 'lucide-react';

export default function Complaints() {
  const { profile, user, isAuthReady } = useAuth();
  const [complaints, setComplaints] = useState<any[]>([]);
  const [newComplaint, setNewComplaint] = useState({ title: '', description: '' });
  const [response, setResponse] = useState<{ id: string, text: string } | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isAuthReady || !user || !profile) return;

    let q;
    if (profile.role === 'admin') {
      q = query(collection(db, 'complaints'), orderBy('createdAt', 'desc'));
    } else {
      q = query(collection(db, 'complaints'), where('studentId', '==', user.uid), orderBy('createdAt', 'desc'));
    }

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setComplaints(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'complaints');
    });

    return unsubscribe;
  }, [isAuthReady, user, profile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComplaint.title.trim() || !newComplaint.description.trim() || !profile) return;

    setLoading(true);
    try {
      await addDoc(collection(db, 'complaints'), {
        title: newComplaint.title,
        description: newComplaint.description,
        studentId: profile.uid,
        studentName: profile.displayName,
        status: 'pending',
        createdAt: serverTimestamp(),
      });
      setNewComplaint({ title: '', description: '' });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'complaints');
    } finally {
      setLoading(false);
    }
  };

  const handleRespond = async (complaintId: string) => {
    if (!response?.text.trim() || profile?.role !== 'admin') return;

    try {
      await updateDoc(doc(db, 'complaints', complaintId), {
        adminResponse: response.text,
        status: 'resolved',
      });
      setResponse(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'complaints');
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-10">
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between"
      >
        <div>
          <h1 className="text-3xl font-bold text-white">Student Complaints</h1>
          <p className="text-slate-400">Submit and track your academic or campus complaints.</p>
        </div>
        <div className="flex items-center gap-3 bg-slate-900 px-4 py-2 rounded-xl border border-slate-800">
          <ShieldAlert className="text-emerald-500" size={20} />
          <span className="text-sm font-bold text-white uppercase tracking-wider">{profile?.role} Portal</span>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        {/* Submission Form (Students only) */}
        {profile?.role === 'student' && (
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="lg:col-span-1 space-y-6"
          >
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 space-y-6 sticky top-24">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <AlertCircle className="text-emerald-500" />
                New Complaint
              </h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-sm font-bold text-slate-400">Subject</label>
                  <input 
                    required
                    type="text"
                    value={newComplaint.title}
                    onChange={(e) => setNewComplaint({ ...newComplaint, title: e.target.value })}
                    placeholder="e.g. Missing results"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-bold text-slate-400">Description</label>
                  <textarea 
                    required
                    value={newComplaint.description}
                    onChange={(e) => setNewComplaint({ ...newComplaint, description: e.target.value })}
                    placeholder="Provide details about your issue..."
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all h-32 resize-none"
                  />
                </div>
                <button 
                  type="submit"
                  disabled={loading}
                  className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white py-4 rounded-2xl font-bold transition-all shadow-lg shadow-emerald-900/20 flex items-center justify-center gap-2"
                >
                  <Send size={20} />
                  {loading ? 'Submitting...' : 'Submit Complaint'}
                </button>
              </form>
            </div>
          </motion.div>
        )}

        {/* Complaints List */}
        <div className={`${profile?.role === 'student' ? 'lg:col-span-2' : 'lg:col-span-3'} space-y-6`}>
          <motion.h2 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-2xl font-bold text-white flex items-center gap-2"
          >
            <Clock className="text-emerald-500" />
            {profile?.role === 'admin' ? 'All Complaints' : 'Your History'}
          </motion.h2>
          
          {complaints.length === 0 ? (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-slate-900 border border-slate-800 rounded-3xl p-12 text-center space-y-4"
            >
              <CheckCircle2 size={48} className="mx-auto text-slate-700" />
              <p className="text-slate-500">No complaints found. Everything seems to be in order!</p>
            </motion.div>
          ) : (
            <div className="space-y-4">
              <AnimatePresence mode="popLayout">
                {complaints.map((complaint, index) => (
                  <motion.div 
                    layout
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ delay: index * 0.05 }}
                    key={complaint.id} 
                    className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden"
                  >
                  <div className="p-6 space-y-4">
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <div className="flex items-center gap-3">
                          <h3 className="text-xl font-bold text-white">{complaint.title}</h3>
                          <span className={`text-[10px] font-bold uppercase px-2 py-1 rounded-full ${
                            complaint.status === 'resolved' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-amber-500/10 text-amber-500'
                          }`}>
                            {complaint.status}
                          </span>
                        </div>
                        <p className="text-slate-500 text-xs">
                          Submitted by {complaint.studentName} • {complaint.createdAt?.toDate ? complaint.createdAt.toDate().toLocaleString() : 'Just now'}
                        </p>
                      </div>
                    </div>
                    
                    <p className="text-slate-300 bg-slate-800/50 p-4 rounded-2xl border border-slate-800/50">
                      {complaint.description}
                    </p>

                    {complaint.adminResponse && (
                      <div className="bg-emerald-600/5 border border-emerald-500/20 p-6 rounded-2xl space-y-2">
                        <p className="text-emerald-500 text-xs font-bold uppercase tracking-wider flex items-center gap-2">
                          <MessageSquare size={14} />
                          Admin Response
                        </p>
                        <p className="text-slate-200">{complaint.adminResponse}</p>
                      </div>
                    )}

                    {profile?.role === 'admin' && !complaint.adminResponse && (
                      <div className="space-y-4 pt-4 border-t border-slate-800">
                        <textarea 
                          value={response?.id === complaint.id ? response.text : ''}
                          onChange={(e) => setResponse({ id: complaint.id, text: e.target.value })}
                          placeholder="Type your response here..."
                          className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white text-sm focus:ring-2 focus:ring-emerald-500 outline-none transition-all h-24 resize-none"
                        />
                        <button 
                          onClick={() => handleRespond(complaint.id)}
                          className="bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-2 rounded-xl font-bold text-sm transition-all"
                        >
                          Send Response & Resolve
                        </button>
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
