import { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, addDoc, deleteDoc, doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { db, storage, handleFirestoreError, OperationType } from '../firebase';
import { useAuth } from '../hooks/useAuth';
import { motion, AnimatePresence } from 'motion/react';
import { Mic2, Play, Clock, User, Pause, Plus, Trash2, X, Upload, CheckCircle2, Edit2 } from 'lucide-react';
import { usePlayer } from '../hooks/usePlayer';

export default function Podcasts() {
  const { profile } = useAuth();
  const [podcasts, setPodcasts] = useState<any[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingPodcast, setEditingPodcast] = useState<any>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [coverUploadProgress, setCoverUploadProgress] = useState<number | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [newPodcast, setNewPodcast] = useState({
    title: '',
    description: '',
    hostName: '',
    audioUrl: '',
    imageUrl: ''
  });
  const { playTrack, togglePlay, isPlaying, currentTrack } = usePlayer();

  useEffect(() => {
    const q = query(collection(db, 'podcasts'), orderBy('publishedAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setPodcasts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'podcasts');
    });
    return unsubscribe;
  }, []);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('audio/')) {
      alert('Please upload an audio file (MP3, WAV, etc.)');
      return;
    }

    setIsUploading(true);
    const storageRef = ref(storage, `podcasts/${Date.now()}_${file.name}`);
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
          setNewPodcast(prev => ({ ...prev, audioUrl: downloadURL }));
          setIsUploading(false);
          setUploadProgress(null);
        });
      }
    );
  };

  const handleCoverUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please upload an image file');
      return;
    }

    setIsUploadingCover(true);
    const storageRef = ref(storage, `podcasts/covers/${Date.now()}_${file.name}`);
    const uploadTask = uploadBytesResumable(storageRef, file);

    uploadTask.on('state_changed', 
      (snapshot) => {
        const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
        setCoverUploadProgress(progress);
      }, 
      (error) => {
        console.error("Upload error:", error);
        alert("Failed to upload cover image.");
        setIsUploadingCover(false);
        setCoverUploadProgress(null);
      }, 
      () => {
        getDownloadURL(uploadTask.snapshot.ref).then((downloadURL) => {
          setNewPodcast(prev => ({ ...prev, imageUrl: downloadURL }));
          setIsUploadingCover(false);
          setCoverUploadProgress(null);
        });
      }
    );
  };

  const handleAddPodcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPodcast.audioUrl) {
      alert("Please upload an audio file or provide a URL.");
      return;
    }

    try {
      if (editingPodcast) {
        await updateDoc(doc(db, 'podcasts', editingPodcast.id), {
          ...newPodcast,
          updatedAt: new Date().toISOString()
        });
      } else {
        await addDoc(collection(db, 'podcasts'), {
          ...newPodcast,
          publishedAt: new Date().toISOString(),
          timestamp: serverTimestamp()
        });
      }
      setShowAddModal(false);
      setEditingPodcast(null);
      setNewPodcast({
        title: '',
        description: '',
        hostName: '',
        audioUrl: '',
        imageUrl: ''
      });
    } catch (error) {
      handleFirestoreError(error, editingPodcast ? OperationType.UPDATE : OperationType.CREATE, 'podcasts');
    }
  };

  const openEditModal = (podcast: any) => {
    setEditingPodcast(podcast);
    setNewPodcast({
      title: podcast.title,
      description: podcast.description,
      hostName: podcast.hostName,
      audioUrl: podcast.audioUrl,
      imageUrl: podcast.imageUrl || ''
    });
    setShowAddModal(true);
  };

  const handleDeletePodcast = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this podcast?')) return;
    try {
      await deleteDoc(doc(db, 'podcasts', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `podcasts/${id}`);
    }
  };

  const samplePodcasts = [
    { 
      id: 'p1', 
      title: 'KIU Research Hour: AI in Education', 
      description: 'Exploring the impact of artificial intelligence on modern learning environments.', 
      hostName: 'Dr. Okello', 
      publishedAt: new Date().toISOString(), 
      audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3' 
    },
    { 
      id: 'p2', 
      title: 'Student Life: Managing Stress', 
      description: 'Practical tips and advice for KIU students on maintaining mental well-being.', 
      hostName: 'Sarah M.', 
      publishedAt: new Date().toISOString(), 
      audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3' 
    },
    { 
      id: 'p3', 
      title: 'Campus Gossip: The Truth Behind the Rumors', 
      description: 'Join us as we dive into the latest campus gossip and separate fact from fiction.', 
      hostName: 'The Insider', 
      publishedAt: new Date().toISOString(), 
      audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3' 
    },
    { 
      id: 'p4', 
      title: 'KIU Sports Weekly: Inter-Campus Games', 
      description: 'All the highlights and results from the recent inter-campus sports competitions.', 
      hostName: 'Coach Mike', 
      publishedAt: new Date().toISOString(), 
      audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3' 
    },
  ];

  const displayPodcasts = podcasts.length > 0 ? podcasts : samplePodcasts;

  return (
    <div className="space-y-8">
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between"
      >
        <div className="flex items-center gap-3">
          <Mic2 className="text-emerald-500" size={32} />
          <h1 className="text-3xl font-bold text-white">Podcasts</h1>
        </div>
        {profile?.role === 'admin' && (
          <button 
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-xl font-bold transition-all shadow-lg shadow-emerald-900/20"
          >
            <Plus size={18} />
            Add Podcast
          </button>
        )}
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <AnimatePresence mode="popLayout">
          {displayPodcasts.map((podcast, index) => (
            <motion.div 
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ delay: index * 0.05 }}
              key={podcast.id} 
              className="bg-slate-900 border border-slate-800 rounded-3xl p-6 flex gap-6 hover:border-slate-700 transition-all group relative"
            >
            {profile?.role === 'admin' && (
              <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <button 
                  onClick={() => openEditModal(podcast)}
                  className="p-2 rounded-lg bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500 hover:text-white transition-all backdrop-blur-sm shadow-lg"
                >
                  <Edit2 size={16} />
                </button>
                <button 
                  onClick={() => handleDeletePodcast(podcast.id)}
                  className="p-2 rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white transition-all backdrop-blur-sm shadow-lg"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            )}
            <div className="w-32 h-32 bg-emerald-600 rounded-2xl flex items-center justify-center flex-shrink-0 shadow-lg shadow-emerald-900/20 group-hover:scale-105 transition-transform overflow-hidden">
              {podcast.imageUrl ? (
                <img src={podcast.imageUrl} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                <Mic2 size={48} className="text-white" />
              )}
            </div>
            <div className="flex-1 space-y-2">
              <h2 className="text-xl font-bold text-white">{podcast.title}</h2>
              <p className="text-slate-400 text-sm line-clamp-2">{podcast.description}</p>
              <div className="flex items-center gap-4 pt-2 text-xs text-slate-500">
                <div className="flex items-center gap-1">
                  <User size={14} />
                  <span>{podcast.hostName}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Clock size={14} />
                  <span>{new Date(podcast.publishedAt).toLocaleDateString()}</span>
                </div>
              </div>
              <button 
                onClick={() => {
                  if (currentTrack?.title === podcast.title) {
                    togglePlay();
                  } else {
                    playTrack(podcast.title, podcast.hostName, podcast.audioUrl);
                  }
                }}
                className="mt-4 bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-colors"
              >
                {isPlaying && currentTrack?.title === podcast.title ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" />}
                {isPlaying && currentTrack?.title === podcast.title ? 'Pause' : 'Listen Now'}
              </button>
            </div>
          </motion.div>
        ))}
        </AnimatePresence>
      </div>

      {/* Add Podcast Modal */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-slate-900 border border-slate-800 rounded-[2.5rem] w-full max-w-md overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
            >
              <div className="p-8 border-b border-slate-800 flex items-center justify-between flex-shrink-0">
                <h2 className="text-2xl font-bold text-white">{editingPodcast ? 'Edit Podcast' : 'Add New Podcast'}</h2>
                <button onClick={() => {
                  setShowAddModal(false);
                  setEditingPodcast(null);
                  setNewPodcast({
                    title: '',
                    description: '',
                    hostName: '',
                    audioUrl: '',
                    imageUrl: ''
                  });
                }} className="p-2 hover:bg-slate-800 rounded-full text-slate-400 hover:text-white transition-colors">
                  <X size={24} />
                </button>
              </div>

              <div className="overflow-y-auto p-8 custom-scrollbar">
                <form onSubmit={handleAddPodcast} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Podcast Title</label>
                  <input 
                    required
                    type="text"
                    value={newPodcast.title}
                    onChange={(e) => setNewPodcast({ ...newPodcast, title: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-2xl px-5 py-3 text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                    placeholder="e.g., KIU Weekly Round-up"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Host Name</label>
                  <input 
                    required
                    type="text"
                    value={newPodcast.hostName}
                    onChange={(e) => setNewPodcast({ ...newPodcast, hostName: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-2xl px-5 py-3 text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                    placeholder="e.g., Sarah M."
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Description</label>
                  <textarea 
                    required
                    value={newPodcast.description}
                    onChange={(e) => setNewPodcast({ ...newPodcast, description: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-2xl px-5 py-3 text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all h-24 resize-none"
                    placeholder="What is this podcast about?"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Audio Source</label>
                  <div className="space-y-3">
                    <div className="relative">
                      <input 
                        type="file"
                        accept="audio/*"
                        onChange={handleFileUpload}
                        className="hidden"
                        id="podcast-file-upload"
                        disabled={isUploading}
                      />
                      <label 
                        htmlFor="podcast-file-upload"
                        className={`flex items-center justify-center gap-2 w-full py-4 rounded-2xl border-2 border-dashed transition-all cursor-pointer ${isUploading ? 'border-emerald-500/50 bg-emerald-500/5 cursor-wait' : newPodcast.audioUrl ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400' : 'border-slate-700 hover:border-emerald-500/50 text-slate-400'}`}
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
                        ) : newPodcast.audioUrl ? (
                          <>
                            <CheckCircle2 size={20} />
                            <span>File Uploaded Successfully</span>
                          </>
                        ) : (
                          <>
                            <Upload size={20} />
                            <span>Choose Audio File</span>
                          </>
                        )}
                      </label>
                    </div>

                    <div className="relative flex items-center gap-2">
                      <div className="h-px flex-1 bg-slate-800" />
                      <span className="text-[10px] font-bold text-slate-600 uppercase">OR</span>
                      <div className="h-px flex-1 bg-slate-800" />
                    </div>

                    <input 
                      type="url"
                      value={newPodcast.audioUrl}
                      onChange={(e) => setNewPodcast({ ...newPodcast, audioUrl: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-2xl px-5 py-3 text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all text-sm"
                      placeholder="Paste public URL (MP3)"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Cover Image</label>
                  <div className="space-y-3">
                    <div className="relative">
                      <input 
                        type="file"
                        accept="image/*"
                        onChange={handleCoverUpload}
                        className="hidden"
                        id="podcast-cover-upload"
                        disabled={isUploadingCover}
                      />
                      <label 
                        htmlFor="podcast-cover-upload"
                        className={`flex items-center justify-center gap-2 w-full py-4 rounded-2xl border-2 border-dashed transition-all cursor-pointer ${isUploadingCover ? 'border-emerald-500/50 bg-emerald-500/5 cursor-wait' : newPodcast.imageUrl ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400' : 'border-slate-700 hover:border-emerald-500/50 text-slate-400'}`}
                      >
                        {isUploadingCover ? (
                          <div className="flex flex-col items-center gap-2">
                            <div className="flex items-center gap-2">
                              <div className="w-4 h-4 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                              <span>Uploading... {Math.round(coverUploadProgress || 0)}%</span>
                            </div>
                            <div className="w-48 h-1 bg-slate-800 rounded-full overflow-hidden">
                              <div className="h-full bg-emerald-500 transition-all duration-300" style={{ width: `${coverUploadProgress}%` }} />
                            </div>
                          </div>
                        ) : newPodcast.imageUrl ? (
                          <>
                            <CheckCircle2 size={20} />
                            <span>Cover Uploaded Successfully</span>
                          </>
                        ) : (
                          <>
                            <Upload size={20} />
                            <span>Choose Cover Image</span>
                          </>
                        )}
                      </label>
                    </div>

                    <input 
                      type="url"
                      value={newPodcast.imageUrl}
                      onChange={(e) => setNewPodcast({ ...newPodcast, imageUrl: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-2xl px-5 py-3 text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all text-sm"
                      placeholder="Or paste image URL"
                    />
                  </div>
                </div>

                <div className="flex gap-3 mt-4">
                  <button 
                    type="button"
                    onClick={() => {
                      setShowAddModal(false);
                      setEditingPodcast(null);
                      setNewPodcast({
                        title: '',
                        description: '',
                        hostName: '',
                        audioUrl: '',
                        imageUrl: ''
                      });
                    }}
                    className="flex-1 bg-slate-800 hover:bg-slate-700 text-white py-4 rounded-2xl font-bold transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={isUploading}
                    className="flex-[2] bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:hover:bg-emerald-600 text-white py-4 rounded-2xl font-bold transition-all shadow-lg shadow-emerald-900/20"
                  >
                    {isUploading ? 'Uploading...' : editingPodcast ? 'Save Changes' : 'Publish Podcast'}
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
