import { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { collection, onSnapshot, query, orderBy, addDoc, serverTimestamp, doc, updateDoc, increment, setDoc, deleteDoc, getDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { motion, AnimatePresence } from 'motion/react';
import { db, storage, handleFirestoreError, OperationType } from '../firebase';
import { useAuth } from '../hooks/useAuth';
import { SCHOOLS_DATA, SchoolId } from '../constants/schools';
import { BookOpen, Video, Download, Play, Plus, Trash2, X, FileText, Upload, Heart, MessageCircle, ChevronDown, ChevronUp, Maximize, Volume2, VolumeX, Pause, SkipBack, SkipForward, Search, Filter, Edit2, CheckCircle2, AlertTriangle } from 'lucide-react';

const SAMPLE_NOTES = [
  {
    id: 'n1',
    title: 'Introduction to Computer Science',
    description: 'Fundamental concepts of computing, algorithms, and data structures.',
    fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    lecturerName: 'Dr. James',
    uploadedAt: new Date().toISOString(),
    courseUnit: 'CS101',
    likesCount: 24
  },
  {
    id: 'n2',
    title: 'Principles of Management',
    description: 'Overview of management theories, planning, and organizational behavior.',
    fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    lecturerName: 'Prof. Alice',
    uploadedAt: new Date().toISOString(),
    courseUnit: 'MGMT201',
    likesCount: 15
  },
  {
    id: 'n3',
    title: 'Human Anatomy & Physiology',
    description: 'Detailed study of human body systems and their functions.',
    fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    lecturerName: 'Dr. Sarah',
    uploadedAt: new Date().toISOString(),
    courseUnit: 'MED105',
    likesCount: 42
  }
];

const SAMPLE_VIDEOS = [
  {
    id: 'v1',
    title: 'Web Development Masterclass',
    description: 'Learn the basics of HTML, CSS, and JavaScript in this comprehensive video lesson.',
    videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4',
    lecturerName: 'Dr. James',
    uploadedAt: new Date().toISOString(),
    courseUnit: 'CS102',
    likesCount: 128
  },
  {
    id: 'v2',
    title: 'Business Ethics & Leadership',
    description: 'Exploring the importance of ethics in modern business management and leadership.',
    videoUrl: 'https://www.w3schools.com/html/movie.mp4',
    lecturerName: 'Prof. Alice',
    uploadedAt: new Date().toISOString(),
    courseUnit: 'MGMT305',
    likesCount: 85
  }
];

interface Comment {
  id: string;
  text: string;
  userId: string;
  userName: string;
  userPhoto: string;
  createdAt: any;
}

function VideoPlayer({ url, title }: { url: string; title: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [showControls, setShowControls] = useState(true);

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      const currentProgress = (videoRef.current.currentTime / videoRef.current.duration) * 100;
      setProgress(currentProgress);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (videoRef.current) {
      const time = (Number(e.target.value) / 100) * videoRef.current.duration;
      videoRef.current.currentTime = time;
      setProgress(Number(e.target.value));
    }
  };

  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVolume = Number(e.target.value);
    if (videoRef.current) {
      videoRef.current.volume = newVolume;
      setVolume(newVolume);
      setIsMuted(newVolume === 0);
    }
  };

  const toggleFullscreen = () => {
    if (videoRef.current) {
      if (document.fullscreenElement) {
        document.exitFullscreen();
      } else {
        videoRef.current.requestFullscreen();
      }
    }
  };

  return (
    <div 
      className="relative group bg-black rounded-2xl overflow-hidden aspect-video"
      onMouseEnter={() => setShowControls(true)}
      onMouseLeave={() => setShowControls(false)}
    >
      <video 
        ref={videoRef}
        src={url}
        className="w-full h-full"
        onTimeUpdate={handleTimeUpdate}
        onClick={togglePlay}
      />
      
      {/* Custom Controls */}
      <div className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-4 transition-opacity duration-300 ${showControls ? 'opacity-100' : 'opacity-0'}`}>
        {/* Progress Bar */}
        <input 
          type="range" 
          min="0" 
          max="100" 
          value={progress} 
          onChange={handleSeek}
          className="w-full h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-500 mb-4"
        />
        
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button onClick={togglePlay} className="text-white hover:text-emerald-400 transition-colors">
              {isPlaying ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" />}
            </button>
            
            <div className="flex items-center gap-2 group/volume">
              <button onClick={toggleMute} className="text-white hover:text-emerald-400 transition-colors">
                {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
              </button>
              <input 
                type="range" 
                min="0" 
                max="1" 
                step="0.1"
                value={isMuted ? 0 : volume} 
                onChange={handleVolumeChange}
                className="w-0 group-hover/volume:w-20 transition-all h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-500"
              />
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <span className="text-white text-xs font-mono">
              {videoRef.current ? Math.floor(videoRef.current.currentTime / 60) : 0}:
              {videoRef.current ? Math.floor(videoRef.current.currentTime % 60).toString().padStart(2, '0') : '00'} / 
              {videoRef.current ? Math.floor(videoRef.current.duration / 60) : 0}:
              {videoRef.current ? Math.floor(videoRef.current.duration % 60).toString().padStart(2, '0') : '00'}
            </span>
            <button onClick={toggleFullscreen} className="text-white hover:text-emerald-400 transition-colors">
              <Maximize size={20} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function InteractionSection({ type, id, likesCount }: { type: 'notes' | 'videos', id: string, likesCount: number }) {
  const { user, profile } = useAuth();
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [isLiked, setIsLiked] = useState(false);
  const [showComments, setShowComments] = useState(false);

  useEffect(() => {
    if (!id) return;
    
    const unsubscribeComments = onSnapshot(
      query(collection(db, type, id, 'comments'), orderBy('createdAt', 'desc')),
      (snapshot) => {
        setComments(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Comment)));
      }, (error) => {
        handleFirestoreError(error, OperationType.LIST, `${type}/${id}/comments`);
      }
    );

    let unsubscribeLike: (() => void) | undefined;
    if (user) {
      unsubscribeLike = onSnapshot(doc(db, type, id, 'likes', user.uid), (doc) => {
        setIsLiked(doc.exists());
      });
    }

    return () => {
      unsubscribeComments();
      if (unsubscribeLike) unsubscribeLike();
    };
  }, [id, type, user]);

  const handleLike = async () => {
    if (!user) return;
    const likeRef = doc(db, type, id, 'likes', user.uid);
    const resourceRef = doc(db, type, id);

    try {
      if (isLiked) {
        await deleteDoc(likeRef);
        await updateDoc(resourceRef, { likesCount: increment(-1) });
      } else {
        await setDoc(likeRef, { createdAt: serverTimestamp() });
        await updateDoc(resourceRef, { likesCount: increment(1) });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `${type}/${id}/likes`);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile || !newComment.trim()) return;

    try {
      await addDoc(collection(db, type, id, 'comments'), {
        text: newComment,
        userId: user.uid,
        userName: profile.displayName || 'Anonymous',
        userPhoto: profile.photoURL || '',
        createdAt: serverTimestamp()
      });
      setNewComment('');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `${type}/${id}/comments`);
    }
  };

  return (
    <div className="space-y-4 pt-4 border-t border-slate-800">
      <div className="flex items-center gap-6">
        <button 
          onClick={handleLike}
          className={`flex items-center gap-2 transition-colors ${isLiked ? 'text-rose-500' : 'text-slate-400 hover:text-rose-500'}`}
        >
          <Heart size={20} fill={isLiked ? "currentColor" : "none"} />
          <span className="font-bold">{likesCount || 0}</span>
        </button>
        <button 
          onClick={() => setShowComments(!showComments)}
          className="flex items-center gap-2 text-slate-400 hover:text-emerald-400 transition-colors"
        >
          <MessageCircle size={20} />
          <span className="font-bold">{comments.length}</span>
        </button>
      </div>

      {showComments && (
        <div className="space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
          <form onSubmit={handleAddComment} className="flex gap-2">
            <input 
              type="text" 
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Add a comment..."
              className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-white text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
            />
            <button 
              type="submit"
              className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-xl text-sm font-bold transition-all"
            >
              Post
            </button>
          </form>

          <div className="space-y-3 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
            {comments.map(comment => (
              <div key={comment.id} className="flex gap-3">
                <div className="w-8 h-8 rounded-full bg-slate-800 flex-shrink-0 overflow-hidden">
                  {comment.userPhoto ? (
                    <img src={comment.userPhoto} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs font-bold text-slate-500">
                      {comment.userName.charAt(0)}
                    </div>
                  )}
                </div>
                <div className="bg-slate-800/50 rounded-2xl px-4 py-2 flex-1">
                  <p className="text-xs font-bold text-emerald-400">{comment.userName}</p>
                  <p className="text-sm text-slate-300">{comment.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function Education() {
  const { profile, isAuthReady, user } = useAuth();
  const location = useLocation();
  const [notes, setNotes] = useState<any[]>([]);
  const [videos, setVideos] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'notes' | 'videos'>('notes');
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [editingResource, setEditingResource] = useState<any>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{ type: 'notes' | 'videos', id: string } | null>(null);
  const [showToast, setShowToast] = useState<{ message: string, type: 'success' | 'error' } | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadData, setUploadData] = useState({ 
    title: '', 
    description: '', 
    url: '', 
    type: 'notes' as 'notes' | 'videos',
    school: '' as SchoolId | '',
    department: '',
    course: '',
    courseUnit: ''
  });

  const [filters, setFilters] = useState({
    school: '' as SchoolId | '',
    department: '',
    course: '',
    courseUnit: ''
  });

  useEffect(() => {
    if (!isAuthReady || !user) return;

    // Check for upload query param
    const params = new URLSearchParams(location.search);
    if (params.get('upload') === 'true') {
      const type = params.get('type');
      if (type === 'notes' || type === 'videos') {
        setUploadData(prev => ({ ...prev, type }));
      }
      setShowUploadModal(true);
    }

    const unsubscribeNotes = onSnapshot(query(collection(db, 'notes'), orderBy('uploadedAt', 'desc')), (snapshot) => {
      setNotes(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'notes');
    });

    const unsubscribeVideos = onSnapshot(query(collection(db, 'videos'), orderBy('uploadedAt', 'desc')), (snapshot) => {
      setVideos(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'videos');
    });

    return () => {
      unsubscribeNotes();
      unsubscribeVideos();
    };
  }, [isAuthReady, user]);

  useEffect(() => {
    if (searchQuery.trim().length > 1) {
      const allContent = [...notes, ...videos, ...SAMPLE_NOTES, ...SAMPLE_VIDEOS];
      const query = searchQuery.toLowerCase();
      const filtered = allContent.filter(item => 
        item.title.toLowerCase().includes(query) ||
        item.description?.toLowerCase().includes(query) ||
        item.courseUnit?.toLowerCase().includes(query) ||
        item.course?.toLowerCase().includes(query) ||
        item.schoolName?.toLowerCase().includes(query) ||
        item.departmentName?.toLowerCase().includes(query)
      ).slice(0, 5);
      
      // Remove duplicates by ID
      const uniqueSuggestions = Array.from(new Map(filtered.map(item => [item.id, item])).values());
      
      setSuggestions(uniqueSuggestions);
      setShowSuggestions(true);
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
    }
  }, [searchQuery, notes, videos]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const folder = uploadData.type === 'notes' ? 'notes' : 'videos';
    const storageRef = ref(storage, `${folder}/${Date.now()}_${file.name}`);
    const uploadTask = uploadBytesResumable(storageRef, file);

    uploadTask.on('state_changed', 
      (snapshot) => {
        const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
        setUploadProgress(progress);
      }, 
      (error) => {
        console.error("Upload error:", error);
        alert("Failed to upload file. Please try again.");
        setIsUploading(false);
        setUploadProgress(null);
      }, 
      () => {
        getDownloadURL(uploadTask.snapshot.ref).then((downloadURL) => {
          setUploadData(prev => ({ ...prev, url: downloadURL }));
          setIsUploading(false);
          setUploadProgress(null);
        });
      }
    );
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || (profile.role !== 'admin' && profile.role !== 'lecturer')) return;

    try {
      const collectionName = uploadData.type === 'notes' ? 'notes' : 'videos';
      if (editingResource) {
        await updateDoc(doc(db, collectionName, editingResource.id), {
          title: uploadData.title,
          description: uploadData.description,
          [uploadData.type === 'notes' ? 'fileUrl' : 'videoUrl']: uploadData.url,
          school: uploadData.school,
          schoolName: uploadData.school ? SCHOOLS_DATA[uploadData.school as SchoolId].name : '',
          department: uploadData.department,
          departmentName: (uploadData.school && uploadData.department) ? (SCHOOLS_DATA[uploadData.school as SchoolId].departments as any)[uploadData.department]?.name : '',
          course: uploadData.course,
          courseUnit: uploadData.courseUnit,
        });
        setShowToast({ message: 'Resource updated successfully', type: 'success' });
      } else {
        await addDoc(collection(db, collectionName), {
          title: uploadData.title,
          description: uploadData.description,
          [uploadData.type === 'notes' ? 'fileUrl' : 'videoUrl']: uploadData.url,
          lecturerName: profile.displayName,
          lecturerId: profile.uid,
          school: uploadData.school,
          schoolName: uploadData.school ? SCHOOLS_DATA[uploadData.school as SchoolId].name : '',
          department: uploadData.department,
          departmentName: (uploadData.school && uploadData.department) ? (SCHOOLS_DATA[uploadData.school as SchoolId].departments as any)[uploadData.department]?.name : '',
          course: uploadData.course,
          courseUnit: uploadData.courseUnit,
          likesCount: 0,
          uploadedAt: serverTimestamp(),
        });
        setShowToast({ message: 'Resource published successfully', type: 'success' });
      }
      setShowUploadModal(false);
      setEditingResource(null);
      setUploadData({ 
        title: '', 
        description: '', 
        url: '', 
        type: 'notes',
        school: '',
        department: '',
        course: '',
        courseUnit: ''
      });
      setTimeout(() => setShowToast(null), 3000);
    } catch (error) {
      handleFirestoreError(error, editingResource ? OperationType.UPDATE : OperationType.CREATE, uploadData.type);
    }
  };

  const openEditModal = (resource: any, type: 'notes' | 'videos') => {
    setEditingResource(resource);
    setUploadData({
      title: resource.title || '',
      description: resource.description || '',
      url: (type === 'notes' ? resource.fileUrl : resource.videoUrl) || '',
      type: type,
      school: resource.school || '',
      department: resource.department || '',
      course: resource.course || '',
      courseUnit: resource.courseUnit || ''
    });
    setShowUploadModal(true);
  };

  const filterContent = (items: any[]) => {
    const query = searchQuery.toLowerCase();
    return items.filter(item => {
      const matchesSearch = !searchQuery || 
                           item.title.toLowerCase().includes(query) || 
                           item.description.toLowerCase().includes(query) ||
                           item.schoolName?.toLowerCase().includes(query) ||
                           item.departmentName?.toLowerCase().includes(query) ||
                           item.course?.toLowerCase().includes(query) ||
                           item.courseUnit?.toLowerCase().includes(query);
      const matchesSchool = !filters.school || item.school === filters.school;
      const matchesDept = !filters.department || item.department === filters.department;
      const matchesCourse = !filters.course || item.course === filters.course;
      const matchesUnit = !filters.courseUnit || item.courseUnit?.toLowerCase().includes(filters.courseUnit.toLowerCase());
      return matchesSearch && matchesSchool && matchesDept && matchesCourse && matchesUnit;
    });
  };

  const filteredNotes = filterContent(notes);
  const filteredVideos = filterContent(videos);

  const displayNotes = filteredNotes;
  const displayVideos = filteredVideos;

  const handleDelete = async (type: 'notes' | 'videos', id: string) => {
    try {
      await deleteDoc(doc(db, type, id));
      setDeleteConfirm(null);
      setShowToast({ message: `${type === 'notes' ? 'Note' : 'Video'} deleted successfully`, type: 'success' });
      setTimeout(() => setShowToast(null), 3000);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `${type}/${id}`);
    }
  };

  return (
    <div className="space-y-8">
      <motion.div 
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        className="flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-white">KIU Education Portal</h1>
          <p className="text-slate-400 text-sm lg:text-base">Access study notes and video lessons grouped by school and department.</p>
        </div>
        {(profile?.role === 'admin' || profile?.role === 'lecturer') && (
          <button 
            onClick={() => setShowUploadModal(true)}
            className="w-full md:w-auto bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-900/20"
          >
            <Plus size={20} />
            Upload Content
          </button>
        )}
      </motion.div>

      {/* Search and Filters */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="space-y-6 bg-slate-900/50 p-4 lg:p-8 rounded-[2rem] lg:rounded-[2.5rem] border border-slate-800 shadow-xl"
      >
        <div className="relative" ref={searchRef}>
          <input 
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => searchQuery.length > 1 && setShowSuggestions(true)}
            placeholder="Search notes and videos..."
            className="w-full bg-slate-800/50 border border-slate-700 rounded-2xl px-12 py-4 text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all placeholder:text-slate-500"
          />
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={20} />
          
          {showSuggestions && suggestions.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
              {suggestions.map((item, index) => (
                <button
                  key={index}
                  onClick={() => {
                    setSearchQuery(item.title);
                    setShowSuggestions(false);
                  }}
                  className="w-full px-6 py-3 text-left hover:bg-slate-800 flex items-center justify-between group transition-colors"
                >
                  <div className="flex items-center gap-3">
                    {item.fileUrl ? <FileText size={16} className="text-emerald-500" /> : <Video size={16} className="text-emerald-500" />}
                    <div>
                      <p className="text-sm font-bold text-white group-hover:text-emerald-400 transition-colors">{item.title}</p>
                      <p className="text-[10px] text-slate-500">{item.courseUnit || 'General'}</p>
                    </div>
                  </div>
                  <ChevronUp className="rotate-90 text-slate-600 group-hover:text-emerald-500 transition-colors" size={14} />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1">School</label>
            <div className="relative">
              <select 
                value={filters.school}
                onChange={(e) => setFilters({ ...filters, school: e.target.value as SchoolId, department: '', course: '' })}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2.5 text-white text-sm outline-none focus:ring-2 focus:ring-emerald-500 appearance-none"
              >
                <option value="">All Schools</option>
                {Object.entries(SCHOOLS_DATA).map(([id, data]) => (
                  <option key={id} value={id}>{data.name}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" size={16} />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1">Department</label>
            <div className="relative">
              <select 
                disabled={!filters.school}
                value={filters.department}
                onChange={(e) => setFilters({ ...filters, department: e.target.value, course: '' })}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2.5 text-white text-sm outline-none focus:ring-2 focus:ring-emerald-500 appearance-none disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <option value="">All Departments</option>
                {filters.school && Object.entries(SCHOOLS_DATA[filters.school as SchoolId].departments).map(([id, data]) => (
                  <option key={id} value={id}>{data.name}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" size={16} />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1">Course</label>
            <div className="relative">
              <select 
                disabled={!filters.department}
                value={filters.course}
                onChange={(e) => setFilters({ ...filters, course: e.target.value })}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2.5 text-white text-sm outline-none focus:ring-2 focus:ring-emerald-500 appearance-none disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <option value="">All Courses</option>
                {filters.school && filters.department && (SCHOOLS_DATA[filters.school as SchoolId].departments as any)[filters.department]?.courses.map((c: string) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" size={16} />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1">Course Unit</label>
            <div className="relative">
              <input 
                type="text"
                value={filters.courseUnit}
                onChange={(e) => setFilters({ ...filters, courseUnit: e.target.value })}
                placeholder="Filter by unit..."
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2.5 text-white text-sm outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <Filter className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
            </div>
          </div>
        </div>
      </motion.div>

      <div className="flex gap-4 border-b border-slate-800">
        <button 
          onClick={() => setActiveTab('notes')}
          className={`pb-4 px-4 font-bold transition-all border-b-2 flex items-center gap-2 ${activeTab === 'notes' ? 'border-emerald-500 text-emerald-500' : 'border-transparent text-slate-500 hover:text-slate-300'}`}
        >
          <BookOpen size={18} />
          Study Notes ({filteredNotes.length})
        </button>
        <button 
          onClick={() => setActiveTab('videos')}
          className={`pb-4 px-4 font-bold transition-all border-b-2 flex items-center gap-2 ${activeTab === 'videos' ? 'border-emerald-500 text-emerald-500' : 'border-transparent text-slate-500 hover:text-slate-300'}`}
        >
          <Video size={18} />
          Video Lessons ({filteredVideos.length})
        </button>
      </div>

      {activeTab === 'notes' ? (
        <motion.div 
          layout
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          <AnimatePresence mode="popLayout">
            {displayNotes.length > 0 ? displayNotes.map((note) => (
              <motion.div 
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                key={note.id} 
                className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 hover:border-emerald-500/30 transition-all group relative"
              >
                <div className="flex justify-between items-start">
                  <div className="w-12 h-12 bg-emerald-600/10 rounded-xl flex items-center justify-center group-hover:bg-emerald-600/20 transition-colors">
                    <FileText className="text-emerald-500" />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold bg-slate-800 text-emerald-400 px-2 py-1 rounded-full uppercase">{note.courseUnit || 'General'}</span>
                    {(profile?.role === 'admin' || profile?.uid === note.lecturerId) && note.id.length > 5 && (
                      <div className="flex items-center gap-1">
                        <button 
                          onClick={() => openEditModal(note, 'notes')}
                          className="p-2 rounded-lg bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500 hover:text-white transition-all"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button 
                          onClick={() => setDeleteConfirm({ type: 'notes', id: note.id })}
                          className="p-2 rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white transition-all"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white group-hover:text-emerald-400 transition-colors">{note.title}</h3>
                  <p className="text-slate-400 text-sm line-clamp-2">{note.description}</p>
                </div>

                {/* Detailed Course Info Section */}
                <div className="bg-slate-800/30 rounded-xl p-3 space-y-2">
                  <div className="flex items-center gap-2 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    <Filter size={12} className="text-emerald-500" />
                    Course Details
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-0.5">
                      <p className="text-[10px] text-slate-500">School</p>
                      <p className="text-xs text-slate-300 font-medium truncate" title={note.schoolName}>{note.schoolName || 'N/A'}</p>
                    </div>
                    <div className="space-y-0.5">
                      <p className="text-[10px] text-slate-500">Department</p>
                      <p className="text-xs text-slate-300 font-medium truncate" title={note.departmentName}>{note.departmentName || 'N/A'}</p>
                    </div>
                    <div className="space-y-0.5">
                      <p className="text-[10px] text-slate-500">Course</p>
                      <p className="text-xs text-slate-300 font-medium truncate" title={note.course}>{note.course || 'N/A'}</p>
                    </div>
                    <div className="space-y-0.5">
                      <p className="text-[10px] text-slate-500">Unit</p>
                      <p className="text-xs text-emerald-400 font-bold truncate">{note.courseUnit || 'N/A'}</p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-slate-800">
                  <div className="text-xs text-slate-500">
                    <p className="font-bold text-slate-400">By {note.lecturerName}</p>
                    <p>{note.uploadedAt?.toDate ? note.uploadedAt.toDate().toLocaleDateString() : new Date(note.uploadedAt).toLocaleDateString()}</p>
                  </div>
                  <a 
                    href={note.fileUrl} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="p-3 bg-slate-800 hover:bg-emerald-600 rounded-xl text-slate-300 hover:text-white transition-all"
                    title="Download Notes"
                  >
                    <Download size={18} />
                  </a>
                </div>
                <InteractionSection type="notes" id={note.id} likesCount={note.likesCount} />
              </motion.div>
            )) : (
              <div className="col-span-full py-20 text-center space-y-4">
                <div className="w-20 h-20 bg-slate-800 rounded-full flex items-center justify-center mx-auto text-slate-600">
                  <Search size={40} />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">No notes found</h3>
                  <p className="text-slate-500">Try adjusting your search or filters to find what you're looking for.</p>
                </div>
              </div>
            )}
          </AnimatePresence>
        </motion.div>
      ) : (
        <motion.div 
          layout
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
        >
          <AnimatePresence mode="popLayout">
            {displayVideos.length > 0 ? displayVideos.map((video) => (
              <motion.div 
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                key={video.id} 
                className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden group hover:border-emerald-500/30 transition-all relative"
              >
                {(profile?.role === 'admin' || profile?.uid === video.lecturerId) && (
                  <div className="absolute top-4 right-4 z-10 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={() => openEditModal(video, 'videos')}
                      className="p-2 rounded-lg bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500 hover:text-white transition-all shadow-lg backdrop-blur-md"
                    >
                      <Edit2 size={16} />
                    </button>
                    <button 
                      onClick={() => setDeleteConfirm({ type: 'videos', id: video.id })}
                      className="p-2 rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white transition-all shadow-lg backdrop-blur-md"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                )}
                <VideoPlayer url={video.videoUrl} title={video.title} />
                <div className="p-6 space-y-4">
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-[10px] font-bold bg-emerald-600/10 text-emerald-400 px-2 py-1 rounded-full uppercase">{video.courseUnit || 'General'}</span>
                      <p className="text-slate-500 text-xs">{video.uploadedAt?.toDate ? video.uploadedAt.toDate().toLocaleDateString() : new Date(video.uploadedAt).toLocaleDateString()}</p>
                    </div>
                    <h3 className="text-xl font-bold text-white group-hover:text-emerald-400 transition-colors">{video.title}</h3>
                    <p className="text-slate-400 text-sm">Lecturer: {video.lecturerName}</p>
                  </div>

                  {/* Detailed Course Info Section */}
                  <div className="bg-slate-800/30 rounded-xl p-3 space-y-2">
                    <div className="flex items-center gap-2 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                      <Filter size={12} className="text-emerald-500" />
                      Course Details
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-0.5">
                        <p className="text-[10px] text-slate-500">School</p>
                        <p className="text-xs text-slate-300 font-medium truncate" title={video.schoolName}>{video.schoolName || 'N/A'}</p>
                      </div>
                      <div className="space-y-0.5">
                        <p className="text-[10px] text-slate-500">Department</p>
                        <p className="text-xs text-slate-300 font-medium truncate" title={video.departmentName}>{video.departmentName || 'N/A'}</p>
                      </div>
                      <div className="space-y-0.5">
                        <p className="text-[10px] text-slate-500">Course</p>
                        <p className="text-xs text-slate-300 font-medium truncate" title={video.course}>{video.course || 'N/A'}</p>
                      </div>
                      <div className="space-y-0.5">
                        <p className="text-[10px] text-slate-500">Unit</p>
                        <p className="text-xs text-emerald-400 font-bold truncate">{video.courseUnit || 'N/A'}</p>
                      </div>
                    </div>
                  </div>

                  <InteractionSection type="videos" id={video.id} likesCount={video.likesCount} />
                </div>
              </motion.div>
            )) : (
              <div className="col-span-full py-20 text-center space-y-4">
                <div className="w-20 h-20 bg-slate-800 rounded-full flex items-center justify-center mx-auto text-slate-600">
                  <Video size={40} />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">No videos found</h3>
                  <p className="text-slate-500">Try adjusting your search or filters to find what you're looking for.</p>
                </div>
              </div>
            )}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Toast Notification */}
      <AnimatePresence>
        {showToast && (
          <motion.div 
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className={`fixed bottom-8 left-1/2 -translate-x-1/2 z-[120] px-6 py-3 rounded-2xl shadow-2xl flex items-center gap-3 border ${showToast.type === 'success' ? 'bg-emerald-600 border-emerald-500 text-white' : 'bg-red-600 border-red-500 text-white'}`}
          >
            <CheckCircle2 size={20} />
            <span className="font-bold">{showToast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deleteConfirm && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-[110] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-slate-900 border border-slate-800 rounded-[2.5rem] w-full max-w-sm p-8 text-center"
            >
              <div className="w-16 h-16 bg-red-500/10 text-red-500 rounded-full flex items-center justify-center mx-auto mb-6">
                <AlertTriangle size={32} />
              </div>
              <h2 className="text-2xl font-bold text-white mb-2">Delete {deleteConfirm.type === 'notes' ? 'Note' : 'Video'}?</h2>
              <p className="text-slate-400 mb-8">This action cannot be undone. Are you sure you want to remove this resource?</p>
              <div className="flex gap-3">
                <button 
                  onClick={() => setDeleteConfirm(null)}
                  className="flex-1 bg-slate-800 hover:bg-slate-700 text-white py-4 rounded-2xl font-bold transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={() => handleDelete(deleteConfirm.type, deleteConfirm.id)}
                  className="flex-1 bg-red-600 hover:bg-red-500 text-white py-4 rounded-2xl font-bold transition-all shadow-lg shadow-red-900/20"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Upload/Edit Modal */}
      <AnimatePresence>
        {showUploadModal && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
            >
              <div className="p-6 border-b border-slate-800 flex items-center justify-between flex-shrink-0">
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <Upload className="text-emerald-500" size={20} />
                  {editingResource ? 'Edit Resource' : 'Upload Resource'}
                </h2>
                <button 
                  onClick={() => {
                    setShowUploadModal(false);
                    setEditingResource(null);
                    setUploadData({ 
                      title: '', 
                      description: '', 
                      url: '', 
                      type: 'notes',
                      school: '',
                      department: '',
                      course: '',
                      courseUnit: ''
                    });
                  }} 
                  className="text-slate-500 hover:text-white transition-colors"
                >
                  <X size={24} />
                </button>
              </div>
              <div className="overflow-y-auto p-6 custom-scrollbar">
                <form onSubmit={handleUpload} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1 md:col-span-2">
                    <label className="text-sm font-bold text-slate-400">Resource Type</label>
                    <div className="flex gap-2">
                      <button 
                        type="button"
                        disabled={!!editingResource}
                        onClick={() => setUploadData({ ...uploadData, type: 'notes' })}
                        className={`flex-1 py-2 rounded-xl border transition-all ${uploadData.type === 'notes' ? 'bg-emerald-600 border-emerald-500 text-white' : 'bg-slate-800 border-slate-700 text-slate-400'} disabled:opacity-50`}
                      >
                        Notes
                      </button>
                      <button 
                        type="button"
                        disabled={!!editingResource}
                        onClick={() => setUploadData({ ...uploadData, type: 'videos' })}
                        className={`flex-1 py-2 rounded-xl border transition-all ${uploadData.type === 'videos' ? 'bg-emerald-600 border-emerald-500 text-white' : 'bg-slate-800 border-slate-700 text-slate-400'} disabled:opacity-50`}
                      >
                        Video
                      </button>
                    </div>
                  </div>
                  
                  <div className="space-y-1">
                    <label className="text-sm font-bold text-slate-400">School</label>
                    <select 
                      required
                      value={uploadData.school}
                      onChange={(e) => setUploadData({ ...uploadData, school: e.target.value as SchoolId, department: '', course: '' })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                    >
                      <option value="">Select School</option>
                      {Object.entries(SCHOOLS_DATA).map(([id, data]) => (
                        <option key={id} value={id}>{data.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-sm font-bold text-slate-400">Department</label>
                    <select 
                      required
                      disabled={!uploadData.school}
                      value={uploadData.department}
                      onChange={(e) => setUploadData({ ...uploadData, department: e.target.value, course: '' })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-white focus:ring-2 focus:ring-emerald-500 outline-none disabled:opacity-50"
                    >
                      <option value="">Select Department</option>
                      {uploadData.school && Object.entries(SCHOOLS_DATA[uploadData.school as SchoolId].departments).map(([id, data]) => (
                        <option key={id} value={id}>{data.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-sm font-bold text-slate-400">Course</label>
                    <select 
                      required
                      disabled={!uploadData.department}
                      value={uploadData.course}
                      onChange={(e) => setUploadData({ ...uploadData, course: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-white focus:ring-2 focus:ring-emerald-500 outline-none disabled:opacity-50"
                    >
                      <option value="">Select Course</option>
                      {uploadData.school && uploadData.department && (SCHOOLS_DATA[uploadData.school as SchoolId].departments as any)[uploadData.department]?.courses.map((c: string) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-sm font-bold text-slate-400">Course Unit</label>
                    <input 
                      required
                      type="text" 
                      value={uploadData.courseUnit}
                      onChange={(e) => setUploadData({ ...uploadData, courseUnit: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                      placeholder="e.g. Web Development"
                    />
                  </div>

                  <div className="space-y-1 md:col-span-2">
                    <label className="text-sm font-bold text-slate-400">Title</label>
                    <input 
                      required
                      type="text" 
                      value={uploadData.title}
                      onChange={(e) => setUploadData({ ...uploadData, title: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                      placeholder="Resource Title"
                    />
                  </div>

                  <div className="space-y-1 md:col-span-2">
                    <label className="text-sm font-bold text-slate-400">Description</label>
                    <textarea 
                      required
                      value={uploadData.description}
                      onChange={(e) => setUploadData({ ...uploadData, description: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-white focus:ring-2 focus:ring-emerald-500 outline-none h-24 resize-none"
                      placeholder="Brief description..."
                    />
                  </div>

                  <div className="space-y-1 md:col-span-2">
                    <label className="text-sm font-bold text-slate-400">Resource URL or Upload</label>
                    <div className="space-y-3">
                      <div className="relative">
                        <input 
                          type="file"
                          accept={uploadData.type === 'notes' ? '.pdf,.doc,.docx,.ppt,.pptx' : 'video/*'}
                          onChange={handleFileUpload}
                          className="hidden"
                          id="edu-file-upload"
                          disabled={isUploading}
                        />
                        <label 
                          htmlFor="edu-file-upload"
                          className={`flex items-center justify-center gap-2 w-full py-4 rounded-2xl border-2 border-dashed transition-all cursor-pointer ${isUploading ? 'border-emerald-500/50 bg-emerald-500/5 cursor-wait' : uploadData.url ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400' : 'border-slate-700 hover:border-emerald-500/50 text-slate-400'}`}
                        >
                          {isUploading ? (
                            <div className="flex flex-col items-center gap-2">
                              <div className="flex items-center gap-2">
                                <div className="w-4 h-4 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                                <span>Uploading... {Math.round(uploadProgress || 0)}%</span>
                              </div>
                              <div className="w-48 h-1 bg-slate-800 rounded-full overflow-hidden">
                                <div className="h-full bg-emerald-500 transition-all duration-300" style={{ width: `${uploadProgress}%` }} />
                              </div>
                            </div>
                          ) : uploadData.url ? (
                            <div className="flex items-center gap-2">
                              <CheckCircle2 size={20} />
                              <span className="truncate max-w-[200px]">File Ready</span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <Upload size={20} />
                              <span>Choose {uploadData.type === 'notes' ? 'Document' : 'Video'}</span>
                            </div>
                          )}
                        </label>
                      </div>

                      <div className="relative flex items-center gap-2">
                        <div className="h-px flex-1 bg-slate-800" />
                        <span className="text-[10px] font-bold text-slate-600 uppercase">OR</span>
                        <div className="h-px flex-1 bg-slate-800" />
                      </div>

                      <input 
                        required
                        type="url" 
                        value={uploadData.url}
                        onChange={(e) => setUploadData({ ...uploadData, url: e.target.value })}
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                        placeholder="https://..."
                      />
                    </div>
                  </div>

                  <div className="flex gap-3 mt-4 md:col-span-2">
                    <button 
                      type="button"
                      disabled={isUploading}
                      onClick={() => {
                        setShowUploadModal(false);
                        setEditingResource(null);
                        setUploadData({ 
                          title: '', 
                          description: '', 
                          url: '', 
                          type: 'notes',
                          school: '',
                          department: '',
                          course: '',
                          courseUnit: ''
                        });
                      }}
                      className="flex-1 bg-slate-800 hover:bg-slate-700 text-white py-3 rounded-xl font-bold transition-all disabled:opacity-50"
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit"
                      disabled={isUploading}
                      className="flex-[2] bg-emerald-600 hover:bg-emerald-500 text-white py-3 rounded-xl font-bold transition-all shadow-lg shadow-emerald-900/20 disabled:opacity-50"
                    >
                      {isUploading ? 'Uploading...' : editingResource ? 'Save Changes' : 'Publish Content'}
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
