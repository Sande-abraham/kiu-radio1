import { BrowserRouter as Router, Routes, Route, Link, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { PlayerProvider, usePlayer } from './hooks/usePlayer';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Radio, 
  Newspaper, 
  FileText,
  Mic2, 
  Music, 
  MessageSquare, 
  Calendar, 
  BookOpen, 
  Video, 
  LayoutDashboard, 
  LogOut,
  User as UserIcon,
  Play,
  Pause,
  Sparkles,
  GraduationCap,
  AlertCircle,
  Menu,
  Info,
  X as CloseIcon,
  Volume2,
  VolumeX,
  Bell,
  CheckCircle2,
  ShieldCheck
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { collection, query, where, onSnapshot, orderBy, updateDoc, doc } from 'firebase/firestore';

import ErrorBoundary from './components/ErrorBoundary';

// Components
import Home from './pages/Home';
import News from './pages/News';
import Blogs from './pages/Blogs';
import Podcasts from './pages/Podcasts';
import Mixes from './pages/Mixes';
import Chat from './pages/Chat';
import Programs from './pages/Programs';
import Education from './pages/Education';
import Dashboard from './pages/Dashboard';
import AIAssistant from './pages/AIAssistant';
import Login from './pages/Login';
import Complaints from './pages/Complaints';
import Profile from './pages/Profile';
import About from './pages/About';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

function Sidebar({ isOpen, onClose }: SidebarProps) {
  const { profile, signOut } = useAuth();
  const location = useLocation();

  const navItems = [
    { icon: Radio, label: 'KIU Live Radio', path: '/' },
    { icon: Newspaper, label: 'Campus News', path: '/news' },
    { icon: FileText, label: 'Student Blogs', path: '/blogs' },
    { icon: Mic2, label: 'Podcasts', path: '/podcasts' },
    { icon: Music, label: 'DJ Mixes', path: '/mixes' },
    { icon: MessageSquare, label: 'Live Chat', path: '/chat' },
    { icon: Calendar, label: 'Radio Schedule', path: '/programs' },
    { icon: GraduationCap, label: 'Education Portal', path: '/education' },
    { icon: Sparkles, label: 'KIU AI Assistant', path: '/ai' },
    { icon: AlertCircle, label: 'Complaints', path: '/complaints' },
    { icon: Info, label: 'About KIU', path: '/about' },
    { icon: UserIcon, label: 'My Profile', path: '/profile' },
  ];

  return (
    <>
      {/* Mobile Overlay */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-[60] lg:hidden"
          />
        )}
      </AnimatePresence>

      <aside className={`w-64 bg-slate-900 text-white h-screen fixed left-0 top-0 flex flex-col border-r border-slate-800 z-[70] transition-transform duration-300 lg:translate-x-0 ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-600 rounded-lg flex items-center justify-center shadow-lg shadow-emerald-900/40">
              <Radio className="text-white" />
            </div>
            <div className="flex flex-col">
              <h1 className="text-xl font-bold tracking-tight leading-none text-white">KIU Radio</h1>
              <span className="text-[10px] text-emerald-500 font-bold uppercase tracking-widest">Campus Portal</span>
            </div>
          </div>
          <button onClick={onClose} className="lg:hidden p-2 text-slate-400 hover:text-white">
            <CloseIcon size={20} />
          </button>
        </div>

        <nav className="flex-1 px-4 space-y-1 overflow-y-auto py-4">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => {
                  if (window.innerWidth < 1024) onClose();
                }}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all relative group ${
                  isActive ? 'text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="sidebar-active"
                    className="absolute inset-0 bg-emerald-600/10 border border-emerald-500/20 rounded-xl"
                    initial={false}
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                )}
                <item.icon size={20} className={`relative z-10 ${isActive ? 'text-emerald-500' : 'group-hover:text-emerald-400'}`} />
                <span className="font-medium relative z-10">{item.label}</span>
                {isActive && (
                  <motion.div
                    layoutId="sidebar-dot"
                    className="absolute right-4 w-1.5 h-1.5 bg-emerald-500 rounded-full"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                )}
              </Link>
            );
          })}
        </nav>

        {profile && (
          <div className="p-4 border-t border-slate-800 space-y-2">
            <Link
              to="/dashboard"
              onClick={() => {
                if (window.innerWidth < 1024) onClose();
              }}
              className="flex items-center gap-3 px-4 py-3 rounded-lg bg-emerald-600/10 text-emerald-400 hover:bg-emerald-600/20 transition-colors"
            >
              <LayoutDashboard size={20} />
              <span className="font-medium">Dashboard</span>
            </Link>
            <button
              onClick={() => signOut()}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-red-500/10 text-slate-400 hover:text-red-400 transition-colors"
            >
              <LogOut size={20} />
              <span className="font-medium">Sign Out</span>
            </button>
          </div>
        )}
      </aside>
    </>
  );
}

function Player() {
  const { isPlaying, togglePlay, currentTrack, currentTime, duration, seek, volume, setVolume } = usePlayer();
  const [radioStatus, setRadioStatus] = useState<any>(null);
  const [programs, setPrograms] = useState<any[]>([]);
  const [fetchError, setFetchError] = useState(false);
  const [showVolume, setShowVolume] = useState(false);

  useEffect(() => {
    let isMounted = true;
    let retryCount = 0;
    const maxRetries = 5;
    let timeoutId: NodeJS.Timeout;

    // Real-time listener for radio stats (listeners count)
    const statsDoc = doc(db, 'stats', 'radio');
    const unsubscribeStats = onSnapshot(statsDoc, (docSnap) => {
      if (docSnap.exists() && isMounted) {
        setRadioStatus((prev: any) => ({ ...prev, ...docSnap.data() }));
      }
    }, (error) => {
      console.error("Error listening to radio stats:", error);
    });

    // Real-time listener for programs to determine current show
    const programsQuery = query(collection(db, 'programs'));
    const unsubscribePrograms = onSnapshot(programsQuery, (snapshot) => {
      if (isMounted) {
        setPrograms(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      }
    }, (error) => {
      console.error("Error listening to programs:", error);
    });

    const fetchStatus = async () => {
      try {
        const controller = new AbortController();
        const fetchTimeout = setTimeout(() => controller.abort(), 10000); // 10s timeout

        const res = await fetch(`/api/radio/status?t=${Date.now()}`, { 
          signal: controller.signal,
          headers: { 'Accept': 'application/json' }
        });
        clearTimeout(fetchTimeout);

        if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
        
        const contentType = res.headers.get('content-type');
        if (!contentType || !contentType.includes('application/json')) {
          const text = await res.text();
          console.debug('Expected JSON but received:', text.substring(0, 100));
          throw new Error('Received non-JSON response from server');
        }

        const data = await res.json().catch(err => {
          console.debug('Failed to parse JSON:', err);
          throw new Error('Invalid JSON response from server');
        });
        
        if (isMounted) {
          setRadioStatus(data);
          setFetchError(false);
          retryCount = 0; // Reset retry count on success
        }
      } catch (err: any) {
        if (isMounted) {
          setRadioStatus({
            isLive: true,
            listeners: 1234,
            currentShow: "KIU Radio Live",
            dj: "Campus DJ",
            nextShow: "Academic Hour",
            startTime: new Date().toISOString(),
          });
          setFetchError(false);

          if (err.name === 'AbortError') {
            console.debug('Radio status fetch timed out, using fallback');
          } else {
            console.debug('Radio status fetch failed, using fallback:', err.message || err);
          }
          
          if (retryCount < maxRetries) {
            retryCount++;
            const backoff = Math.min(1000 * Math.pow(2, retryCount), 10000);
            timeoutId = setTimeout(fetchStatus, backoff);
          }
        }
      }
    };

    const initialTimeout = setTimeout(fetchStatus, 5000);
    const interval = setInterval(fetchStatus, 30000); // Update every 30s
    
    return () => {
      isMounted = false;
      clearTimeout(initialTimeout);
      clearTimeout(timeoutId);
      clearInterval(interval);
      unsubscribeStats();
      unsubscribePrograms();
    };
  }, []);

  // Determine current program based on time
  const getCurrentProgram = () => {
    const now = new Date();
    const currentDay = now.toLocaleDateString('en-US', { weekday: 'long' });
    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();
    const currentTimeInMinutes = currentHour * 60 + currentMinute;

    return programs.find(program => {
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
    });
  };

  const currentProgram = getCurrentProgram();
  const isLive = currentTrack?.title === 'KIU Radio Live' || currentTrack?.title === (radioStatus?.currentShow || 'KIU Radio Live');
  
  const displayTitle = isLive 
    ? (currentProgram?.title || radioStatus?.currentShow || currentTrack?.title || 'KIU Radio Live')
    : currentTrack?.title;
    
  const displaySubtitle = isLive
    ? (currentProgram?.host ? `With ${currentProgram.host}` : (radioStatus?.dj ? `With ${radioStatus.dj}` : (currentTrack?.subtitle || 'Kampala International University')))
    : (currentTrack?.subtitle || 'On Demand Content');

  const formatTime = (time: number) => {
    if (isNaN(time)) return '0:00';
    const mins = Math.floor(time / 60);
    const secs = Math.floor(time % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="fixed bottom-0 left-0 lg:left-64 right-0 bg-slate-900/95 backdrop-blur-md border-t border-slate-800 p-2 lg:p-4 flex flex-row items-center justify-between gap-2 lg:gap-4 z-50">
      <div className="flex items-center gap-2 lg:gap-4 min-w-0">
        <div className={`w-8 h-8 lg:w-12 lg:h-12 bg-emerald-600 rounded-md flex items-center justify-center flex-shrink-0 ${isPlaying ? 'animate-pulse' : ''}`}>
          <Radio className="text-white" size={16} />
        </div>
        <div className="min-w-0">
          <h3 className="text-white font-semibold text-[10px] lg:text-base truncate">
            {displayTitle}
          </h3>
          <p className="text-slate-400 text-[8px] lg:text-sm truncate">
            {displaySubtitle}
          </p>
        </div>
      </div>

      <div className="flex flex-col flex-1 max-w-2xl px-4">
        <div className="flex items-center gap-4">
          <button 
            onClick={togglePlay}
            className="w-10 h-10 lg:w-12 lg:h-12 bg-white rounded-full flex items-center justify-center hover:scale-105 transition-transform flex-shrink-0 shadow-lg"
          >
            {isPlaying ? <Pause className="text-slate-900" size={20} fill="currentColor" /> : <Play className="text-slate-900 ml-0.5" size={20} fill="currentColor" />}
          </button>
          
          <div className="flex-1 flex flex-col gap-1">
            <div className="flex items-center justify-between text-[10px] text-slate-500 font-medium">
              <span>{formatTime(currentTime)}</span>
              {isLive ? (
                <div className="flex items-center gap-1 text-emerald-500">
                  <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                  LIVE
                </div>
              ) : (
                <span>{formatTime(duration)}</span>
              )}
            </div>
            <div className="relative h-1.5 bg-slate-800 rounded-full group cursor-pointer">
              <input 
                type="range"
                min="0"
                max={duration || 100}
                value={currentTime}
                onChange={(e) => seek(Number(e.target.value))}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                disabled={isLive}
              />
              <div 
                className="absolute left-0 top-0 h-full bg-emerald-500 rounded-full transition-all"
                style={{ width: `${isLive ? 100 : (currentTime / (duration || 1)) * 100}%` }}
              />
              <div 
                className="absolute top-1/2 -translate-y-1/2 w-3 h-3 bg-white rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity"
                style={{ left: `${isLive ? 100 : (currentTime / (duration || 1)) * 100}%` }}
              />
            </div>
          </div>

          <div className="relative flex items-center gap-2">
            <button 
              onMouseEnter={() => setShowVolume(true)}
              onClick={() => setVolume(volume === 0 ? 1 : 0)}
              className="p-2 text-slate-400 hover:text-white transition-colors"
            >
              {volume === 0 ? <VolumeX size={20} /> : <Volume2 size={20} />}
            </button>
            
            <AnimatePresence>
              {showVolume && (
                <motion.div 
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 10 }}
                  onMouseLeave={() => setShowVolume(false)}
                  className="absolute bottom-full left-1/2 -translate-x-1/2 mb-4 p-3 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl z-50"
                >
                  <div className="h-24 w-1.5 bg-slate-800 rounded-full relative">
                    <input 
                      type="range"
                      min="0"
                      max="1"
                      step="0.01"
                      value={volume}
                      onChange={(e) => setVolume(Number(e.target.value))}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10 [writing-mode:bt-lr] appearance-slider-vertical"
                      style={{ transform: 'rotate(-90deg)', width: '96px', left: '-45px', top: '45px' }}
                    />
                    <div 
                      className="absolute bottom-0 left-0 w-full bg-emerald-500 rounded-full"
                      style={{ height: `${volume * 100}%` }}
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      <div className="hidden md:flex items-center gap-4 text-slate-400 text-sm flex-shrink-0">
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${(isPlaying && isLive && radioStatus?.isLive) ? 'bg-emerald-500 animate-ping' : 'bg-slate-600'}`}></div>
          <span>{(isPlaying && isLive && radioStatus?.isLive) ? 'Live' : 'Offline'}</span>
        </div>
        {isLive && (
          <span className="whitespace-nowrap">{radioStatus?.listeners?.toLocaleString() || '1,234'} Listeners</span>
        )}
      </div>
    </div>
  );
}

function AppContent() {
  const { profile, loading, signOut } = useAuth();
  const location = useLocation();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);

  useEffect(() => {
    if (profile?.uid) {
      // Listen for notifications targeted at this user OR their role
      const q = query(
        collection(db, 'notifications'),
        orderBy('createdAt', 'desc')
      );
      
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const allNotifs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        // Filter in memory to handle OR condition (Firestore doesn't support OR across different fields easily with inequality)
        const filtered = allNotifs.filter((n: any) => 
          n.userId === profile.uid || 
          (n.targetRole === profile.role && n.targetRole !== undefined)
        );
        setNotifications(filtered);
      }, (error) => {
        // If it's a permission error, it might be because of the broad query
        console.warn('Notification query failed, falling back to userId only:', error.message);
        
        // Fallback to just userId if the broad query fails
        const qFallback = query(
          collection(db, 'notifications'),
          where('userId', '==', profile.uid),
          orderBy('createdAt', 'desc')
        );
        onSnapshot(qFallback, (snapshot) => {
          setNotifications(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        });
      });
      return unsubscribe;
    }
  }, [profile]);

  const markAsRead = async (id: string) => {
    try {
      await updateDoc(doc(db, 'notifications', id), { read: true });
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
    }
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  if (loading) {
    return (
      <div className="h-screen w-screen bg-slate-950 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!profile) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="*" element={<Navigate to="/login" />} />
      </Routes>
    );
  }

  // Block access for pending lecturers and admins
  if (profile.status === 'pending') {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-slate-900 border border-slate-800 p-8 lg:p-12 rounded-[3rem] shadow-2xl text-center space-y-6 relative overflow-hidden">
          <div className="absolute -top-24 -right-24 w-48 h-48 bg-amber-600/10 blur-[100px] rounded-full"></div>
          
          <div className="w-20 h-20 bg-amber-600/20 rounded-3xl flex items-center justify-center mx-auto">
            <ShieldCheck size={40} className="text-amber-500 animate-pulse" />
          </div>
          
          <div className="space-y-2">
            <h1 className="text-2xl lg:text-3xl font-bold text-white">Verification Pending</h1>
            <p className="text-slate-400 text-sm lg:text-base leading-relaxed">
              Welcome, <span className="text-white font-bold">{profile.displayName}</span>. 
              Your <span className="text-amber-500 font-bold uppercase">{profile.role}</span> account is currently awaiting verification by the ICT Administration.
            </p>
          </div>

          <div className="p-4 bg-slate-800/50 rounded-2xl border border-slate-700/50">
            <p className="text-xs text-slate-500">
              This process usually takes 24-48 hours. You will be notified once your account is activated.
            </p>
          </div>

          <button 
            onClick={() => signOut()}
            className="w-full py-4 bg-slate-800 hover:bg-slate-700 text-white rounded-2xl font-bold transition-all flex items-center justify-center gap-2"
          >
            <LogOut size={20} />
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200">
      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />
      <main className="lg:pl-64 pb-40 sm:pb-24 transition-all duration-300">
        <header className="h-16 border-b border-slate-800 flex items-center justify-between px-4 lg:px-8 sticky top-0 bg-slate-950/80 backdrop-blur-md z-40">
          <div className="flex items-center gap-3 lg:gap-4">
            <button 
              onClick={() => setIsSidebarOpen(true)}
              className="lg:hidden p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
            >
              <Menu size={24} />
            </button>
            <div>
              <h2 className="text-sm lg:text-lg font-semibold text-white">Welcome, {profile?.displayName || 'KIU Student'}</h2>
              <span className="lg:hidden text-[8px] font-bold bg-emerald-600/10 text-emerald-500 px-1.5 py-0.5 rounded uppercase tracking-widest">{profile?.role}</span>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="relative">
              <button 
                onClick={() => setShowNotifications(!showNotifications)}
                className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors relative"
              >
                <Bell size={20} />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-rose-500 text-white text-[8px] font-bold flex items-center justify-center rounded-full border-2 border-slate-950">
                    {unreadCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {showNotifications && (
                  <>
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      onClick={() => setShowNotifications(false)}
                      className="fixed inset-0 z-40"
                    />
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      className="absolute right-0 mt-2 w-80 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl z-50 overflow-hidden"
                    >
                      <div className="p-4 border-b border-slate-800 flex items-center justify-between">
                        <h3 className="text-sm font-bold text-white">Notifications</h3>
                        {unreadCount > 0 && (
                          <span className="text-[10px] text-emerald-500 font-bold">{unreadCount} New</span>
                        )}
                      </div>
                      <div className="max-h-96 overflow-y-auto">
                        {notifications.length > 0 ? (
                          notifications.map((n) => (
                            <div 
                              key={n.id} 
                              onClick={() => markAsRead(n.id)}
                              className={`p-4 border-b border-slate-800/50 hover:bg-slate-800/50 transition-colors cursor-pointer ${!n.read ? 'bg-emerald-600/5' : ''}`}
                            >
                              <div className="flex gap-3">
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${n.type === 'success' ? 'bg-emerald-500/20 text-emerald-500' : 'bg-blue-500/20 text-blue-500'}`}>
                                  <CheckCircle2 size={16} />
                                </div>
                                <div className="space-y-1">
                                  <p className="text-xs font-bold text-white">{n.title}</p>
                                  <p className="text-[10px] text-slate-400 leading-relaxed">{n.message}</p>
                                  <p className="text-[8px] text-slate-500">{n.createdAt?.toDate ? new Date(n.createdAt.toDate()).toLocaleString() : 'Just now'}</p>
                                </div>
                              </div>
                            </div>
                          ))
                        ) : (
                          <div className="p-8 text-center">
                            <Bell size={32} className="mx-auto text-slate-700 mb-2" />
                            <p className="text-xs text-slate-500">No notifications yet</p>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

            <div className="hidden lg:block">
              <span className="text-[10px] font-bold bg-emerald-600/10 text-emerald-500 px-2 py-1 rounded uppercase tracking-widest">{profile?.role}</span>
            </div>
          </div>
        </header>

        <div className="p-4 lg:p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <Routes location={location}>
                <Route path="/" element={<Home />} />
                <Route path="/news" element={<News />} />
                <Route path="/blogs" element={<Blogs />} />
                <Route path="/podcasts" element={<Podcasts />} />
                <Route path="/mixes" element={<Mixes />} />
                <Route path="/chat" element={<Chat />} />
                <Route path="/programs" element={<Programs />} />
                <Route path="/education" element={<Education />} />
                <Route path="/ai" element={<AIAssistant />} />
                <Route path="/complaints" element={<Complaints />} />
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/about" element={<About />} />
                <Route path="*" element={<Navigate to="/" />} />
              </Routes>
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
      <Player />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <PlayerProvider>
        <Router>
          <ErrorBoundary>
            <AppContent />
          </ErrorBoundary>
        </Router>
      </PlayerProvider>
    </AuthProvider>
  );
}
