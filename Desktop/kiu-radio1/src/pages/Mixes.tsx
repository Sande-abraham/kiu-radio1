import { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, addDoc, deleteDoc, doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { db, storage, handleFirestoreError, OperationType } from '../firebase';
import { useAuth } from '../hooks/useAuth';
import { motion, AnimatePresence } from 'motion/react';
import { Music, Play, User, Calendar, Pause, Plus, Trash2, X, Upload, CheckCircle2, Edit2 } from 'lucide-react';
import { usePlayer } from '../hooks/usePlayer';

export default function Mixes() {
  const { profile } = useAuth();
  const [mixes, setMixes] = useState<any[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingMix, setEditingMix] = useState<any>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [coverUploadProgress, setCoverUploadProgress] = useState<number | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [newMix, setNewMix] = useState({
    title: '',
    djName: '',
    audioUrl: '',
    coverUrl: ''
  });
  const { playTrack, togglePlay, isPlaying, currentTrack } = usePlayer();

  useEffect(() => {
    const q = query(collection(db, 'mixes'), orderBy('uploadedAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setMixes(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'mixes');
    });
    return unsubscribe;
  }, []);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Only allow audio files
    if (!file.type.startsWith('audio/')) {
      alert('Please upload an audio file (MP3, WAV, etc.)');
      return;
    }

    setIsUploading(true);
    const storageRef = ref(storage, `mixes/${Date.now()}_${file.name}`);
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
          setNewMix(prev => ({ ...prev, audioUrl: downloadURL }));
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
    const storageRef = ref(storage, `mixes/covers/${Date.now()}_${file.name}`);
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
          setNewMix(prev => ({ ...prev, coverUrl: downloadURL }));
          setIsUploadingCover(false);
          setCoverUploadProgress(null);
        });
      }
    );
  };

  const handleAddMix = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMix.audioUrl) {
      alert("Please upload an audio file or provide a URL.");
      return;
    }

    try {
      if (editingMix) {
        await updateDoc(doc(db, 'mixes', editingMix.id), {
          ...newMix,
          updatedAt: new Date().toISOString()
        });
      } else {
        await addDoc(collection(db, 'mixes'), {
          ...newMix,
          uploadedAt: new Date().toISOString(),
          timestamp: serverTimestamp()
        });
      }
      setShowAddModal(false);
      setEditingMix(null);
      setNewMix({
        title: '',
        djName: '',
        audioUrl: '',
        coverUrl: ''
      });
    } catch (error) {
      handleFirestoreError(error, editingMix ? OperationType.UPDATE : OperationType.CREATE, 'mixes');
    }
  };

  const openEditModal = (mix: any) => {
    setEditingMix(mix);
    setNewMix({
      title: mix.title,
      djName: mix.djName,
      audioUrl: mix.audioUrl,
      coverUrl: mix.coverUrl || 'https://picsum.photos/seed/mix/400/400'
    });
    setShowAddModal(true);
  };

  const handleDeleteMix = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this mix?')) return;
    try {
      await deleteDoc(doc(db, 'mixes', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `mixes/${id}`);
    }
  };

  const sampleMixes = [
    { 
      id: 'm1', 
      title: 'KIU Freshers Welcome Mix 2026', 
      djName: 'DJ Campus', 
      uploadedAt: new Date().toISOString(), 
      coverUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&q=80&w=400', 
      audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' 
    },
    { 
      id: 'm2', 
      title: 'Friday Night Campus Vibes', 
      djName: 'DJ Echo', 
      uploadedAt: new Date().toISOString(), 
      coverUrl: 'https://images.unsplash.com/photo-1493225255756-d9584f8606e9?auto=format&fit=crop&q=80&w=400', 
      audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' 
    },
    { 
      id: 'm3', 
      title: 'Afrobeats & Amapiano Session', 
      djName: 'DJ Vibe', 
      uploadedAt: new Date().toISOString(), 
      coverUrl: 'https://images.unsplash.com/photo-1514525253361-bee8718a74a2?auto=format&fit=crop&q=80&w=400', 
      audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3' 
    },
    { 
      id: 'm4', 
      title: 'Reggae & Dancehall Mix', 
      djName: 'DJ Lion', 
      uploadedAt: new Date().toISOString(), 
      coverUrl: 'https://images.unsplash.com/photo-1459749411177-042180ce673c?auto=format&fit=crop&q=80&w=400', 
      audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3' 
    },
  ];

  const displayMixes = mixes.length > 0 ? mixes : sampleMixes;

  return (
    <div className="space-y-8">
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3">
          <Music className="text-emerald-500" size={28} />
          <h1 className="text-2xl lg:text-3xl font-bold text-white">Campus DJ Mixes</h1>
        </div>
        {profile?.role === 'admin' && (
          <button 
            onClick={() => setShowAddModal(true)}
            className="w-full sm:w-auto flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2.5 rounded-xl font-bold transition-all shadow-lg shadow-emerald-900/20 text-sm"
          >
            <Plus size={18} />
            Add Mix
          </button>
        )}
      </motion.div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        <AnimatePresence mode="popLayout">
          {displayMixes.map((mix, index) => (
            <motion.div 
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ delay: index * 0.05 }}
              key={mix.id} 
              className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden hover:border-emerald-500/30 transition-all group relative"
            >
            {profile?.role === 'admin' && (
              <div className="absolute top-2 right-2 z-10 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button 
                  onClick={() => openEditModal(mix)}
                  className="p-2 rounded-lg bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500 hover:text-white transition-all backdrop-blur-sm"
                >
                  <Edit2 size={16} />
                </button>
                <button 
                  onClick={() => handleDeleteMix(mix.id)}
                  className="p-2 rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white transition-all backdrop-blur-sm"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            )}
            <div className="aspect-square relative overflow-hidden">
              <img 
                src={mix.coverUrl} 
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" 
                referrerPolicy="no-referrer" 
                onError={(e) => {
                  (e.target as HTMLImageElement).src = `https://picsum.photos/seed/${mix.id}/400/400`;
                }}
              />
              <button 
                onClick={() => {
                  if (currentTrack?.title === mix.title) {
                    togglePlay();
                  } else {
                    playTrack(mix.title, mix.djName, mix.audioUrl);
                  }
                }}
                className="absolute inset-0 flex items-center justify-center bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <div className="w-14 h-14 bg-emerald-600 rounded-full flex items-center justify-center scale-90 group-hover:scale-100 transition-transform shadow-xl">
                  {isPlaying && currentTrack?.title === mix.title ? <Pause className="text-white" fill="currentColor" /> : <Play className="text-white ml-1" fill="currentColor" />}
                </div>
              </button>
            </div>
            <div className="p-6 space-y-2">
              <h2 className="text-lg font-bold text-white line-clamp-1">{mix.title}</h2>
              <div className="flex items-center justify-between text-xs text-slate-500">
                <div className="flex items-center gap-1">
                  <User size={14} />
                  <span>{mix.djName}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Calendar size={14} />
                  <span>{new Date(mix.uploadedAt).toLocaleDateString()}</span>
                </div>
              </div>
            </div>
          </motion.div>
        ))}
        </AnimatePresence>
      </div>

      {/* Add Mix Modal */}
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
                <h2 className="text-2xl font-bold text-white">{editingMix ? 'Edit DJ Mix' : 'Add New DJ Mix'}</h2>
                <button onClick={() => {
                  setShowAddModal(false);
                  setEditingMix(null);
                  setNewMix({
                    title: '',
                    djName: '',
                    audioUrl: '',
                    coverUrl: ''
                  });
                }} className="p-2 hover:bg-slate-800 rounded-full text-slate-400 hover:text-white transition-colors">
                  <X size={24} />
                </button>
              </div>

              <div className="overflow-y-auto p-8 custom-scrollbar">
                <form onSubmit={handleAddMix} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Mix Title</label>
                  <input 
                    required
                    type="text"
                    value={newMix.title}
                    onChange={(e) => setNewMix({ ...newMix, title: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-2xl px-5 py-3 text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                    placeholder="e.g., Summer Vibes 2026"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">DJ Name</label>
                  <input 
                    required
                    type="text"
                    value={newMix.djName}
                    onChange={(e) => setNewMix({ ...newMix, djName: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-2xl px-5 py-3 text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                    placeholder="e.g., DJ Echo"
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
                        id="mix-file-upload"
                        disabled={isUploading}
                      />
                      <label 
                        htmlFor="mix-file-upload"
                        className={`flex items-center justify-center gap-2 w-full py-4 rounded-2xl border-2 border-dashed transition-all cursor-pointer ${isUploading ? 'border-emerald-500/50 bg-emerald-500/5 cursor-wait' : newMix.audioUrl ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400' : 'border-slate-700 hover:border-emerald-500/50 text-slate-400'}`}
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
                        ) : newMix.audioUrl ? (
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
                      value={newMix.audioUrl}
                      onChange={(e) => setNewMix({ ...newMix, audioUrl: e.target.value })}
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
                        id="cover-upload"
                        disabled={isUploadingCover}
                      />
                      <label 
                        htmlFor="cover-upload"
                        className={`flex items-center justify-center gap-2 w-full py-4 rounded-2xl border-2 border-dashed transition-all cursor-pointer ${isUploadingCover ? 'border-emerald-500/50 bg-emerald-500/5 cursor-wait' : newMix.coverUrl ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400' : 'border-slate-700 hover:border-emerald-500/50 text-slate-400'}`}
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
                        ) : newMix.coverUrl ? (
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
                      value={newMix.coverUrl}
                      onChange={(e) => setNewMix({ ...newMix, coverUrl: e.target.value })}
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
                      setEditingMix(null);
                      setNewMix({
                        title: '',
                        djName: '',
                        audioUrl: '',
                        coverUrl: 'https://picsum.photos/seed/mix/400/400'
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
                    {isUploading ? 'Uploading...' : editingMix ? 'Save Changes' : 'Upload Mix'}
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
