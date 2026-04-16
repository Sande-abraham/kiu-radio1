import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { collection, onSnapshot, query, doc, updateDoc, getDocs, addDoc, serverTimestamp, setDoc, deleteDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useAuth } from '../hooks/useAuth';
import { getAvatarUrl } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Users, 
  FileText, 
  Music, 
  Mic2, 
  Settings, 
  Plus, 
  BarChart3,
  ShieldCheck,
  GraduationCap,
  UserCheck,
  BookOpen,
  Award,
  Clock,
  UserPlus,
  Shield,
  X,
  Edit2,
  Trash2,
  Mail,
  User as UserIcon
} from 'lucide-react';

export default function Dashboard() {
  const { profile, user: currentUser } = useAuth();
  const [studentRecords, setStudentRecords] = useState<any>(null);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [stats, setStats] = useState([
    { label: 'Live Listeners', value: '0', icon: Users, color: 'text-emerald-500' },
    { label: 'Active Programs', value: '0', icon: BarChart3, color: 'text-green-500' },
    { label: 'Podcasts', value: '0', icon: Mic2, color: 'text-teal-500' },
    { label: 'DJ Mixes', value: '0', icon: Music, color: 'text-lime-500' },
  ]);
  const [radioStats, setRadioStats] = useState({ listeners: 1234, currentShow: 'KIU Radio Live', dj: 'Campus DJ' });
  const [showRadioModal, setShowRadioModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);
  const [activeCategory, setActiveCategory] = useState<'student' | 'lecturer' | 'admin' | 'pending'>('student');
  const [copySuccess, setCopySuccess] = useState(false);
  const [userForm, setUserForm] = useState({
    displayName: '',
    email: '',
    role: 'student',
    gender: 'Male',
    photoURL: '',
    registrationNumber: '',
    contact: '',
    password: ''
  });

  useEffect(() => {
    // Real-time stats listeners
    const unsubMixes = onSnapshot(collection(db, 'mixes'), (snap) => {
      setStats(prev => prev.map(s => s.label === 'DJ Mixes' ? { ...s, value: snap.size.toString() } : s));
    });
    const unsubPodcasts = onSnapshot(collection(db, 'podcasts'), (snap) => {
      setStats(prev => prev.map(s => s.label === 'Podcasts' ? { ...s, value: snap.size.toString() } : s));
    });
    const unsubPrograms = onSnapshot(collection(db, 'programs'), (snap) => {
      setStats(prev => prev.map(s => s.label === 'Active Programs' ? { ...s, value: snap.size.toString() } : s));
    });

    const unsubRadioStats = onSnapshot(doc(db, 'stats', 'radio'), (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        setRadioStats(data as any);
        setStats(prev => prev.map(s => s.label === 'Live Listeners' ? { ...s, value: data.listeners?.toLocaleString() || '0' } : s));
      }
    });

    return () => {
      unsubMixes();
      unsubPodcasts();
      unsubPrograms();
      unsubRadioStats();
    };
  }, []);

  useEffect(() => {
    if (profile?.role === 'student') {
      setLoading(true);
      fetch('/api/student/records')
        .then(res => {
          if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
          return res.json();
        })
        .then(data => {
          setStudentRecords(data);
          setLoading(false);
        })
        .catch(err => {
          // Silent fallback for student records to avoid console noise
          console.debug('Failed to fetch student records, using mock data:', err.message);
          setStudentRecords({
            gpa: 3.8,
            credits: 120,
            semester: "Spring 2026",
            courses: [
              { id: "CS101", name: "Introduction to Computer Science", grade: "A" },
              { id: "MA201", name: "Calculus II", grade: "B+" },
              { id: "ENG102", name: "Academic Writing", grade: "A-" },
            ]
          });
          setLoading(false);
        });
    }

    if (profile?.role === 'admin') {
      let unsubscribe: (() => void) | undefined;
      let retryCount = 0;
      const maxRetries = 5;

      const startListening = () => {
        // Ensure we are still an admin before retrying
        if (profile?.role !== 'admin') return;

        unsubscribe = onSnapshot(collection(db, 'users'), (snapshot) => {
          setAllUsers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        }, (error) => {
          // If permission denied, it might be due to propagation delay of the user document
          if (error.message.includes('permission') && retryCount < maxRetries) {
            retryCount++;
            console.warn(`Permission denied for users list, retrying in ${retryCount}s...`);
            setTimeout(startListening, 1000 * retryCount);
          } else {
            handleFirestoreError(error, OperationType.LIST, 'users');
          }
        });
      };

      startListening();
      return () => unsubscribe?.();
    }
  }, [profile]);

  const handleUpdateRadioStats = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await setDoc(doc(db, 'stats', 'radio'), {
        ...radioStats,
        updatedAt: serverTimestamp()
      }, { merge: true });
      setShowRadioModal(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'stats/radio');
    }
  };

  const handleRoleChange = async (userId: string, newRole: string) => {
    try {
      await updateDoc(doc(db, 'users', userId), { role: newRole });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${userId}`);
    }
  };

  const handleVerifyUser = async (userId: string) => {
    try {
      await updateDoc(doc(db, 'users', userId), { status: 'active' });
      // Add notification for the user
      await addDoc(collection(db, 'notifications'), {
        userId: userId,
        title: 'Account Verified',
        message: 'Your account has been verified by the admin. You now have full access to the portal.',
        type: 'success',
        read: false,
        createdAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${userId}`);
    }
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const userRef = doc(db, 'users', userForm.registrationNumber || Date.now().toString());
      await setDoc(userRef, {
        ...userForm,
        uid: userForm.registrationNumber,
        createdAt: serverTimestamp(),
        bio: `New ${userForm.role} at KIU`,
        email: userForm.email || `${userForm.registrationNumber}@kiu.ac.ug`,
        status: 'active' // Admin-created users are active by default
      });
      setShowAddUserModal(false);
      setUserForm({ 
        displayName: '', 
        email: '', 
        role: 'student', 
        gender: 'Male',
        photoURL: '', 
        registrationNumber: '', 
        contact: '', 
        password: '' 
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'users');
    }
  };

  const handleEditUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    try {
      await updateDoc(doc(db, 'users', editingUser.id), {
        displayName: userForm.displayName,
        role: userForm.role,
        gender: userForm.gender,
        photoURL: userForm.photoURL,
        contact: userForm.contact,
        password: userForm.password,
        registrationNumber: userForm.registrationNumber
      });
      setEditingUser(null);
      setUserForm({ 
        displayName: '', 
        email: '', 
        role: 'student', 
        gender: 'Male',
        photoURL: '', 
        registrationNumber: '', 
        contact: '', 
        password: '' 
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${editingUser.id}`);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (!window.confirm('Are you sure you want to delete this user? This action cannot be undone.')) return;
    try {
      await deleteDoc(doc(db, 'users', userId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `users/${userId}`);
    }
  };

  const openEditModal = (user: any) => {
    setEditingUser(user);
    setUserForm({
      displayName: user.displayName || '',
      email: user.email || '',
      role: user.role || 'student',
      gender: user.gender || 'Male',
      photoURL: user.photoURL || '',
      registrationNumber: user.registrationNumber || '',
      contact: user.contact || '',
      password: user.password || ''
    });
  };

  const copyRegistrationLink = () => {
    const url = `${window.location.origin}/login?mode=register`;
    navigator.clipboard.writeText(url).then(() => {
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    });
  };

  const adminActions = [
    { label: 'Manage Users', icon: UserCheck, description: 'Approve lecturers and students.', path: '/dashboard' },
    { label: 'Publish News', icon: FileText, description: 'Write and edit news articles.', path: '/news' },
    { label: 'Radio Schedule', icon: Settings, description: 'Update the weekly program list.', path: '/programs' },
  ];

  const lecturerActions = [
    { label: 'Upload Notes', icon: Plus, description: 'Share study materials with students.', path: '/education?upload=true&type=notes' },
    { label: 'Post Video', icon: Plus, description: 'Upload recorded lessons.', path: '/education?upload=true&type=videos' },
    { label: 'My Courses', icon: GraduationCap, description: 'Manage your educational content.', path: '/education' },
  ];

  return (
    <div className="space-y-10">
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
      >
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-white">KIU Control Center</h1>
          <p className="text-slate-400 text-sm lg:text-base">Welcome to your {profile?.role} dashboard.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          {(profile?.role === 'admin' || profile?.role === 'lecturer') && (
            <Link 
              to="/education?upload=true"
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2.5 rounded-xl text-sm font-bold transition-all shadow-lg shadow-emerald-900/20"
            >
              <Plus size={16} />
              Upload Content
            </Link>
          )}
          <div className="flex-1 sm:flex-none flex items-center justify-center gap-3 bg-slate-900 px-4 py-2.5 rounded-xl border border-slate-800">
            <ShieldCheck className="text-emerald-500" size={20} />
            <span className="text-xs font-bold text-white uppercase tracking-wider">{profile?.role} Access</span>
          </div>
        </div>
      </motion.div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.1 }}
            key={stat.label} 
            className="bg-slate-900 border border-slate-800 p-6 rounded-3xl space-y-4 hover:border-emerald-500/30 transition-all group relative"
          >
            <div className={`w-12 h-12 rounded-2xl bg-slate-800 flex items-center justify-center ${stat.color} group-hover:scale-110 transition-transform`}>
              <stat.icon size={24} />
            </div>
            <div className="flex items-end justify-between">
              <div>
                <p className="text-slate-500 text-sm font-medium">{stat.label}</p>
                <h3 className="text-3xl font-bold text-white">{stat.value}</h3>
              </div>
              {profile?.role === 'admin' && stat.label === 'Live Listeners' && (
                <button 
                  onClick={() => setShowRadioModal(true)}
                  className="p-2 bg-slate-800 text-emerald-500 rounded-xl hover:bg-emerald-600 hover:text-white transition-all shadow-lg"
                >
                  <Settings size={16} />
                </button>
              )}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Quick Actions - Horizontal Row */}
      {(profile?.role === 'admin' || profile?.role === 'lecturer') && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <h2 className="text-xl lg:text-2xl font-bold text-white">Quick Actions</h2>
            {profile?.role === 'admin' && (
              <button 
                onClick={copyRegistrationLink}
                className={`w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all ${copySuccess ? 'bg-emerald-500 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
              >
                {copySuccess ? <ShieldCheck size={16} /> : <UserPlus size={16} />}
                {copySuccess ? 'Link Copied!' : 'Copy Registration Link'}
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
            {(profile?.role === 'admin' ? adminActions : lecturerActions).map((action) => (
              <Link key={action.label} to={action.path} className="flex items-center gap-4 p-4 lg:p-6 bg-slate-900 border border-slate-800 rounded-2xl lg:rounded-3xl hover:bg-slate-800 transition-all text-left group">
                <div className="w-12 h-12 lg:w-14 lg:h-14 bg-emerald-600/10 rounded-xl lg:rounded-2xl flex items-center justify-center text-emerald-500 group-hover:bg-emerald-600 group-hover:text-white transition-all flex-shrink-0">
                  <action.icon size={24} className="lg:hidden" />
                  <action.icon size={28} className="hidden lg:block" />
                </div>
                <div>
                  <h3 className="text-base lg:text-lg font-bold text-white">{action.label}</h3>
                  <p className="text-slate-500 text-xs lg:text-sm line-clamp-1 lg:line-clamp-none">{action.description}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="space-y-10">
        {profile?.role === 'student' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
            <div className="p-8 bg-slate-900 border border-slate-800 rounded-3xl text-center space-y-4">
              <GraduationCap size={48} className="mx-auto text-emerald-500" />
              <h3 className="text-xl font-bold text-white">Student Portal</h3>
              <p className="text-slate-400">You have access to all educational resources. Check the Education tab for notes and videos.</p>
            </div>

            {loading ? (
              <div className="p-8 bg-slate-900 border border-slate-800 rounded-3xl animate-pulse flex items-center justify-center">
                <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : studentRecords && (
              <div className="p-8 bg-slate-900 border border-slate-800 rounded-3xl space-y-6">
                <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                  <h3 className="text-xl font-bold text-white flex items-center gap-2">
                    <Award className="text-emerald-500" />
                    Academic Records
                  </h3>
                  <span className="text-emerald-500 font-bold">{studentRecords.semester}</span>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-800/50 p-4 rounded-2xl text-center">
                    <p className="text-slate-500 text-xs uppercase font-bold tracking-wider">Current GPA</p>
                    <p className="text-2xl font-bold text-white">{studentRecords.gpa}</p>
                  </div>
                  <div className="bg-slate-800/50 p-4 rounded-2xl text-center">
                    <p className="text-slate-500 text-xs uppercase font-bold tracking-wider">Total Credits</p>
                    <p className="text-2xl font-bold text-white">{studentRecords.credits}</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <p className="text-sm font-bold text-slate-400 uppercase tracking-wider">Current Courses</p>
                  {studentRecords.courses.map((course: any) => (
                    <div key={course.id} className="flex items-center justify-between p-3 bg-slate-800/30 rounded-xl border border-slate-800">
                      <div className="flex items-center gap-3">
                        <BookOpen size={16} className="text-emerald-500" />
                        <span className="text-sm font-medium text-white">{course.name}</span>
                      </div>
                      <span className="text-xs font-bold text-emerald-500 bg-emerald-500/10 px-2 py-1 rounded">{course.grade}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* User Management - Full Width for Admin */}
        {profile?.role === 'admin' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                <UserCheck className="text-emerald-500" />
                User Management
              </h2>
              <button 
                onClick={() => setShowAddUserModal(true)}
                className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-xl text-sm font-bold transition-all"
              >
                <UserPlus size={16} />
                Add User
              </button>
            </div>

            {/* Category Tabs */}
            <div className="flex gap-2 bg-slate-900 p-1.5 rounded-2xl border border-slate-800 w-full sm:max-w-xl overflow-x-auto">
              {(['student', 'lecturer', 'admin', 'pending'] as const).map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`flex-1 py-2.5 px-4 rounded-xl text-[10px] sm:text-xs font-bold uppercase tracking-widest transition-all whitespace-nowrap relative ${
                    activeCategory === cat 
                      ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/20' 
                      : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {cat}s
                  {cat === 'pending' && allUsers.filter(u => u.status === 'pending').length > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 bg-rose-500 text-white text-[8px] flex items-center justify-center rounded-full">
                      {allUsers.filter(u => u.status === 'pending').length}
                    </span>
                  )}
                </button>
              ))}
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-950/50">
                    <th className="p-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">User</th>
                    <th className="p-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Reg Number</th>
                    <th className="p-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Contact</th>
                    <th className="p-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Email</th>
                    <th className="p-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Password</th>
                    <th className="p-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {allUsers
                    .filter(u => (activeCategory === 'pending' ? u.status === 'pending' : u.role === activeCategory && u.status === 'active') && u.id !== currentUser?.uid)
                    .map((u) => (
                      <tr key={u.id} className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors group">
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <img 
                              src={getAvatarUrl(u.id, u.gender, u.photoURL)} 
                              className="w-8 h-8 rounded-full object-cover border border-slate-700" 
                              referrerPolicy="no-referrer"
                            />
                            <div className="flex flex-col">
                              <span className="text-sm font-bold text-white whitespace-nowrap">{u.displayName}</span>
                              {activeCategory === 'pending' && (
                                <span className="text-[8px] font-bold text-amber-500 uppercase tracking-widest">Pending Verification</span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="p-4 text-xs text-slate-400 font-mono">{u.registrationNumber || 'N/A'}</td>
                        <td className="p-4 text-xs text-slate-400">{u.contact || 'N/A'}</td>
                        <td className="p-4 text-xs text-slate-400 truncate max-w-[150px]">{u.email || 'N/A'}</td>
                        <td className="p-4">
                          <span className="text-xs font-mono text-emerald-500 bg-emerald-500/10 px-2 py-1 rounded">
                            {u.password || 'No Password'}
                          </span>
                        </td>
                        <td className="p-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {u.status === 'pending' && (
                              <button 
                                onClick={() => handleVerifyUser(u.id)}
                                className="px-3 py-1.5 bg-emerald-600 text-white text-[10px] font-bold rounded-lg hover:bg-emerald-500 transition-colors flex items-center gap-1 shadow-lg shadow-emerald-900/20"
                                title="Approve User"
                              >
                                <ShieldCheck size={12} />
                                Approve
                              </button>
                            )}
                            <button 
                              onClick={() => openEditModal(u)}
                              className="p-2 text-slate-500 hover:text-emerald-500 transition-colors"
                              title="Edit User"
                            >
                              <Edit2 size={16} />
                            </button>
                            <button 
                              onClick={() => handleDeleteUser(u.id)}
                              className="p-2 text-slate-500 hover:text-red-500 transition-colors"
                              title="Delete User"
                            >
                              <Trash2 size={16} />
                            </button>
                            {u.status === 'active' && (
                              <select 
                                value={u.role}
                                onChange={(e) => handleRoleChange(u.id, e.target.value)}
                                className="bg-slate-800 border border-slate-700 rounded-lg px-2 py-1 text-[10px] text-emerald-500 font-bold outline-none"
                              >
                                <option value="student">Student</option>
                                <option value="lecturer">Lecturer</option>
                                <option value="admin">Admin</option>
                              </select>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  {allUsers.filter(u => (activeCategory === 'pending' ? u.status === 'pending' : u.role === activeCategory && u.status === 'active') && u.id !== currentUser?.uid).length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-10 text-center text-slate-500 text-sm italic">
                        No {activeCategory}s found in this category.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Recent Activity for Non-Admins */}
        {profile?.role !== 'admin' && profile?.role !== 'student' && (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-white">Recent Activity</h2>
            <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden">
              <div className="p-6 space-y-6">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="flex items-center gap-4">
                    <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
                    <div className="flex-1">
                      <p className="text-white text-sm font-medium">New study note uploaded: "Advanced Radio Production"</p>
                      <p className="text-slate-500 text-xs">2 hours ago</p>
                    </div>
                  </div>
                ))}
              </div>
              <button className="w-full p-4 bg-slate-800 text-slate-400 text-sm font-bold hover:text-white transition-colors">
                View All Activity
              </button>
            </div>
          </div>
        )}
      </div>
      {/* Radio Stats Modal */}
      <AnimatePresence>
        {showRadioModal && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-slate-900 border border-slate-800 rounded-[2.5rem] w-full max-w-md p-8 shadow-2xl"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                  <Settings className="text-emerald-500" />
                  Radio Stats
                </h2>
                <button 
                  onClick={() => setShowRadioModal(false)} 
                  className="p-2 hover:bg-slate-800 rounded-full text-slate-400 hover:text-white transition-colors"
                >
                  <X size={24} />
                </button>
              </div>

              <form onSubmit={handleUpdateRadioStats} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Live Listeners</label>
                  <input 
                    required
                    type="number"
                    value={radioStats.listeners}
                    onChange={(e) => setRadioStats({ ...radioStats, listeners: parseInt(e.target.value) })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-2xl px-5 py-3 text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Current Show</label>
                  <input 
                    required
                    type="text"
                    value={radioStats.currentShow}
                    onChange={(e) => setRadioStats({ ...radioStats, currentShow: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-2xl px-5 py-3 text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Current DJ</label>
                  <input 
                    required
                    type="text"
                    value={radioStats.dj}
                    onChange={(e) => setRadioStats({ ...radioStats, dj: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-2xl px-5 py-3 text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                  />
                </div>

                <div className="flex gap-3 mt-4">
                  <button 
                    type="button"
                    onClick={() => setShowRadioModal(false)}
                    className="flex-1 bg-slate-800 hover:bg-slate-700 text-white py-4 rounded-2xl font-bold transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="flex-[2] bg-emerald-600 hover:bg-emerald-500 text-white py-4 rounded-2xl font-bold transition-all shadow-lg shadow-emerald-900/20"
                  >
                    Update Stats
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add/Edit User Modal */}
      <AnimatePresence>
        {(showAddUserModal || editingUser) && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-slate-900 border border-slate-800 rounded-[2.5rem] w-full max-w-md overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
            >
              <div className="p-8 border-b border-slate-800 flex items-center justify-between flex-shrink-0">
                <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                  {editingUser ? <Edit2 className="text-emerald-500" /> : <UserPlus className="text-emerald-500" />}
                  {editingUser ? 'Edit User' : 'Add New User'}
                </h2>
                <button 
                  onClick={() => {
                    setShowAddUserModal(false);
                    setEditingUser(null);
                    setUserForm({ 
                      displayName: '', 
                      email: '', 
                      role: 'student', 
                      gender: 'Male',
                      photoURL: '', 
                      registrationNumber: '', 
                      contact: '', 
                      password: '' 
                    });
                  }} 
                  className="p-2 hover:bg-slate-800 rounded-full text-slate-400 hover:text-white transition-colors"
                >
                  <X size={24} />
                </button>
              </div>

              <div className="overflow-y-auto p-8 custom-scrollbar">
                <form onSubmit={editingUser ? handleEditUser : handleAddUser} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Full Name</label>
                    <div className="relative">
                      <UserIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                      <input 
                        required
                        type="text"
                        value={userForm.displayName}
                        onChange={(e) => setUserForm({ ...userForm, displayName: e.target.value })}
                        className="w-full bg-slate-800 border border-slate-700 rounded-2xl pl-12 pr-5 py-3 text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                        placeholder="John Doe"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Gender</label>
                    <select 
                      value={userForm.gender}
                      onChange={(e) => setUserForm({ ...userForm, gender: e.target.value as any })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-2xl px-5 py-3 text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Reg Number</label>
                    <input 
                      required
                      type="text"
                      value={userForm.registrationNumber}
                      onChange={(e) => setUserForm({ ...userForm, registrationNumber: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-2xl px-5 py-3 text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                      placeholder="202408..."
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Contact</label>
                    <input 
                      required
                      type="text"
                      value={userForm.contact}
                      onChange={(e) => setUserForm({ ...userForm, contact: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-2xl px-5 py-3 text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                      placeholder="+256..."
                    />
                  </div>
                </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Password</label>
                    <input 
                      required
                      type="text"
                      value={userForm.password}
                      onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-2xl px-5 py-3 text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                      placeholder="Set password"
                    />
                  </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Email (Optional)</label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                    <input 
                      type="email"
                      value={userForm.email}
                      onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-2xl pl-12 pr-5 py-3 text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                      placeholder="e.g., john@kiu.ac.ug"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Role</label>
                  <select 
                    value={userForm.role}
                    onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-2xl px-5 py-3 text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                  >
                    <option value="student">Student (Learner)</option>
                    <option value="lecturer">Lecturer</option>
                    <option value="admin">Administrator</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Photo URL (Optional)</label>
                  <input 
                    type="url"
                    value={userForm.photoURL}
                    onChange={(e) => setUserForm({ ...userForm, photoURL: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-2xl px-5 py-3 text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                    placeholder="https://..."
                  />
                </div>

                <div className="flex gap-3 mt-4">
                  <button 
                    type="button"
                    onClick={() => {
                      setShowAddUserModal(false);
                      setEditingUser(null);
                      setUserForm({ 
                        displayName: '', 
                        email: '', 
                        role: 'student', 
                        gender: 'Male',
                        photoURL: '', 
                        registrationNumber: '', 
                        contact: '', 
                        password: '' 
                      });
                    }}
                    className="flex-1 bg-slate-800 hover:bg-slate-700 text-white py-4 rounded-2xl font-bold transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="flex-[2] bg-emerald-600 hover:bg-emerald-500 text-white py-4 rounded-2xl font-bold transition-all shadow-lg shadow-emerald-900/20"
                  >
                    {editingUser ? 'Save Changes' : 'Create User'}
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
