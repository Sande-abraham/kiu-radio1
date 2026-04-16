import { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, updateDoc, doc, deleteDoc } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { db, storage, handleFirestoreError, OperationType } from '../firebase';
import { useAuth } from '../hooks/useAuth';
import { motion, AnimatePresence } from 'motion/react';
import { Newspaper, Calendar, User, Plus, X, Upload, Edit2, Trash2, CheckCircle2 } from 'lucide-react';

export default function News() {
  const { profile } = useAuth();
  const [news, setNews] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editingNews, setEditingNews] = useState<any>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [showToast, setShowToast] = useState<{ message: string, type: 'success' | 'error' } | null>(null);
  const [newNews, setNewNews] = useState({ title: '', content: '', category: 'Campus', imageUrl: '' });
  const [selectedNews, setSelectedNews] = useState<any | null>(null);

  useEffect(() => {
    const q = query(collection(db, 'news'), orderBy('publishedAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setNews(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'news');
    });
    return unsubscribe;
  }, []);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please upload an image file');
      return;
    }

    setIsUploading(true);
    const storageRef = ref(storage, `news/${Date.now()}_${file.name}`);
    const uploadTask = uploadBytesResumable(storageRef, file);

    uploadTask.on('state_changed', 
      (snapshot) => {
        const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
        setUploadProgress(progress);
      }, 
      (error) => {
        console.error("Upload error:", error);
        alert("Failed to upload image. Please try again.");
        setIsUploading(false);
        setUploadProgress(null);
      }, 
      () => {
        getDownloadURL(uploadTask.snapshot.ref).then((downloadURL) => {
          setNewNews(prev => ({ ...prev, imageUrl: downloadURL }));
          setIsUploading(false);
          setUploadProgress(null);
        });
      }
    );
  };

  const handleAddNews = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || profile.role !== 'admin') return;

    if (!newNews.imageUrl) {
      alert("Please upload an image or provide a URL.");
      return;
    }

    try {
      if (editingNews) {
        await updateDoc(doc(db, 'news', editingNews.id), {
          ...newNews,
          updatedAt: serverTimestamp()
        });
        setShowToast({ message: 'News article updated successfully', type: 'success' });
      } else {
        await addDoc(collection(db, 'news'), {
          ...newNews,
          authorName: profile.displayName,
          authorId: profile.uid,
          publishedAt: serverTimestamp(),
        });
        setShowToast({ message: 'News article published successfully', type: 'success' });
      }
      setShowModal(false);
      setEditingNews(null);
      setNewNews({ title: '', content: '', category: 'Campus', imageUrl: '' });
      setTimeout(() => setShowToast(null), 3000);
    } catch (error) {
      handleFirestoreError(error, editingNews ? OperationType.UPDATE : OperationType.CREATE, 'news');
    }
  };

  const handleDeleteNews = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'news', id));
      setDeleteConfirm(null);
      setShowToast({ message: 'News article deleted successfully', type: 'success' });
      setTimeout(() => setShowToast(null), 3000);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `news/${id}`);
    }
  };

  const openEditModal = (item: any) => {
    setEditingNews(item);
    setNewNews({
      title: item.title,
      content: item.content,
      category: item.category,
      imageUrl: item.imageUrl || ''
    });
    setShowModal(true);
  };

  const sampleNews = [
    { 
      id: '1', 
      title: 'KIU Main Campus Graduation 2026', 
      content: 'The university is proud to announce the upcoming graduation ceremony for the class of 2026. Join us in celebrating our graduates with a grand ceremony at the main campus.', 
      authorName: 'KIU News Team', 
      publishedAt: new Date().toISOString(), 
      category: 'Campus', 
      imageUrl: 'https://images.unsplash.com/photo-1523050853064-80357588702e?auto=format&fit=crop&q=80&w=1200' 
    },
    { 
      id: '2', 
      title: 'New Research Grant for KIU Medical School', 
      content: 'KIU has received a significant grant to advance research in infectious diseases and community health. This grant will support our medical students and faculty in groundbreaking studies.', 
      authorName: 'Research Dept', 
      publishedAt: new Date().toISOString(), 
      category: 'Research', 
      imageUrl: 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&q=80&w=1200' 
    },
    { 
      id: '3', 
      title: 'KIU Sports: Inter-Campus Games 2026', 
      content: 'The annual inter-campus games are back! Get ready for a week of intense competition, campus spirit, and athletic excellence across all KIU campuses.', 
      authorName: 'Sports Office', 
      publishedAt: new Date().toISOString(), 
      category: 'Sports', 
      imageUrl: 'https://images.unsplash.com/photo-1504450758481-7338eba7524a?auto=format&fit=crop&q=80&w=1200' 
    },
  ];

  const displayNews = news.length > 0 ? news : sampleNews;

  return (
    <div className="space-y-8">
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3">
          <Newspaper className="text-emerald-500" size={28} />
          <h1 className="text-2xl lg:text-3xl font-bold text-white">News & Updates</h1>
        </div>
        {profile?.role === 'admin' && (
          <button 
            onClick={() => setShowModal(true)}
            className="w-full sm:w-auto flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-3 rounded-xl font-bold transition-all shadow-lg shadow-emerald-900/20 text-sm"
          >
            <Plus size={20} />
            Post News
          </button>
        )}
      </motion.div>

      <div className="grid grid-cols-1 gap-8">
        <AnimatePresence mode="popLayout">
          {displayNews.map((item, index) => (
            <motion.div 
              layout
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              transition={{ delay: index * 0.1 }}
              key={item.id} 
              className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden hover:border-emerald-500/30 transition-all group"
            >
            <div className="grid grid-cols-1 md:grid-cols-3">
              <div className="md:col-span-1 h-64 md:h-full overflow-hidden">
                <img 
                  src={item.imageUrl || `https://picsum.photos/seed/${item.id}/800/600`} 
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" 
                  referrerPolicy="no-referrer" 
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = `https://picsum.photos/seed/${item.id}/800/600`;
                  }}
                />
              </div>
              <div className="md:col-span-2 p-8 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="bg-emerald-600/10 text-emerald-500 px-3 py-1 rounded-full text-xs font-bold uppercase">{item.category}</span>
                  {profile?.role === 'admin' && (
                    <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={() => openEditModal(item)}
                        className="p-2 bg-slate-800 text-emerald-500 rounded-xl hover:bg-emerald-600 hover:text-white transition-all"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button 
                        onClick={() => setDeleteConfirm(item.id)}
                        className="p-2 bg-slate-800 text-rose-500 rounded-xl hover:bg-rose-600 hover:text-white transition-all"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  )}
                </div>
                <h2 className="text-2xl font-bold text-white">{item.title}</h2>
                <p className="text-slate-400 leading-relaxed line-clamp-3">{item.content}</p>
                <button 
                  onClick={() => setSelectedNews(item)}
                  className="text-emerald-500 hover:text-emerald-400 font-bold text-sm transition-colors"
                >
                  Read More →
                </button>
                <div className="flex items-center gap-6 pt-4 border-t border-slate-800 text-sm text-slate-500">
                  <div className="flex items-center gap-2">
                    <User size={16} />
                    <span>{item.authorName}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar size={16} />
                    <span>{item.publishedAt?.toDate ? item.publishedAt.toDate().toLocaleDateString() : new Date(item.publishedAt).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        ))}
        </AnimatePresence>
      </div>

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
                <Trash2 size={32} />
              </div>
              <h2 className="text-2xl font-bold text-white mb-2">Delete News?</h2>
              <p className="text-slate-400 mb-8">This action cannot be undone. Are you sure you want to remove this article?</p>
              <div className="flex gap-3">
                <button 
                  onClick={() => setDeleteConfirm(null)}
                  className="flex-1 bg-slate-800 hover:bg-slate-700 text-white py-4 rounded-2xl font-bold transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={() => handleDeleteNews(deleteConfirm)}
                  className="flex-1 bg-red-600 hover:bg-red-500 text-white py-4 rounded-2xl font-bold transition-all shadow-lg shadow-red-900/20"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Post News Modal */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl"
            >
              <div className="p-6 border-b border-slate-800 flex items-center justify-between">
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <Upload className="text-emerald-500" size={20} />
                  {editingNews ? 'Edit News Article' : 'Post News Article'}
                </h2>
                <button 
                  onClick={() => {
                    setShowModal(false);
                    setEditingNews(null);
                    setNewNews({ title: '', content: '', category: 'Campus', imageUrl: '' });
                  }} 
                  className="text-slate-500 hover:text-white transition-colors"
                >
                  <X size={24} />
                </button>
              </div>
              <form onSubmit={handleAddNews} className="p-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-sm font-bold text-slate-400">Category</label>
                    <select 
                      value={newNews.category}
                      onChange={(e) => setNewNews({ ...newNews, category: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                    >
                      <option value="Campus">Campus</option>
                      <option value="Research">Research</option>
                      <option value="Sports">Sports</option>
                      <option value="Events">Events</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-sm font-bold text-slate-400">Image Source</label>
                    <div className="space-y-2">
                      <div className="relative">
                        <input 
                          type="file"
                          accept="image/*"
                          onChange={handleImageUpload}
                          className="hidden"
                          id="news-image-upload"
                          disabled={isUploading}
                        />
                        <label 
                          htmlFor="news-image-upload"
                          className={`flex items-center justify-center gap-2 w-full py-2 rounded-xl border-2 border-dashed transition-all cursor-pointer text-xs ${isUploading ? 'border-emerald-500/50 bg-emerald-500/5 cursor-wait' : newNews.imageUrl ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400' : 'border-slate-700 hover:border-emerald-500/50 text-slate-400'}`}
                        >
                          {isUploading ? (
                            <div className="flex items-center gap-2">
                              <div className="w-3 h-3 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                              <span>{Math.round(uploadProgress || 0)}%</span>
                            </div>
                          ) : newNews.imageUrl ? (
                            <>
                              <CheckCircle2 size={14} />
                              <span>Uploaded</span>
                            </>
                          ) : (
                            <>
                              <Upload size={14} />
                              <span>Upload Image</span>
                            </>
                          )}
                        </label>
                      </div>
                      <input 
                        type="url"
                        value={newNews.imageUrl}
                        onChange={(e) => setNewNews({ ...newNews, imageUrl: e.target.value })}
                        placeholder="Or paste image URL"
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-white focus:ring-2 focus:ring-emerald-500 outline-none text-xs"
                      />
                    </div>
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-bold text-slate-400">Title</label>
                  <input 
                    required
                    type="text"
                    value={newNews.title}
                    onChange={(e) => setNewNews({ ...newNews, title: e.target.value })}
                    placeholder="Article title"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-bold text-slate-400">Content</label>
                  <textarea 
                    required
                    value={newNews.content}
                    onChange={(e) => setNewNews({ ...newNews, content: e.target.value })}
                    placeholder="Article content..."
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-white focus:ring-2 focus:ring-emerald-500 outline-none h-40 resize-none"
                  />
                </div>
                <div className="flex gap-3 mt-4">
                  <button 
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="flex-1 bg-slate-800 hover:bg-slate-700 text-white py-3 rounded-xl font-bold transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="flex-[2] bg-emerald-600 hover:bg-emerald-500 text-white py-3 rounded-xl font-bold transition-all shadow-lg shadow-emerald-900/20"
                  >
                    {editingNews ? 'Save Changes' : 'Publish Article'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Read More Modal */}
      <AnimatePresence>
        {selectedNews && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-slate-900 border border-slate-800 rounded-[2.5rem] w-full max-w-3xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col"
            >
            <div className="relative h-64 sm:h-80 flex-shrink-0">
              <img 
                src={selectedNews.imageUrl || `https://picsum.photos/seed/${selectedNews.id}/800/600`} 
                className="w-full h-full object-cover" 
                referrerPolicy="no-referrer"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = `https://picsum.photos/seed/${selectedNews.id}/800/600`;
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900 to-transparent"></div>
              <button 
                onClick={() => setSelectedNews(null)}
                className="absolute top-6 right-6 p-2 bg-slate-900/50 hover:bg-slate-900 rounded-full text-white transition-colors backdrop-blur-md"
              >
                <X size={24} />
              </button>
              <div className="absolute bottom-6 left-8 right-8">
                <span className="bg-emerald-600 text-white px-3 py-1 rounded-full text-xs font-bold uppercase mb-3 inline-block">{selectedNews.category}</span>
                <h2 className="text-3xl font-bold text-white">{selectedNews.title}</h2>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-8 space-y-6 custom-scrollbar">
              <div className="flex items-center gap-6 text-sm text-slate-500 pb-6 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <User size={16} className="text-emerald-500" />
                  <span className="font-bold text-slate-300">{selectedNews.authorName}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar size={16} className="text-emerald-500" />
                  <span>{selectedNews.publishedAt?.toDate ? selectedNews.publishedAt.toDate().toLocaleDateString() : new Date(selectedNews.publishedAt).toLocaleDateString()}</span>
                </div>
              </div>
              <div className="text-slate-300 leading-relaxed space-y-4 text-lg">
                {selectedNews.content.split('\n').map((paragraph: string, i: number) => (
                  <p key={i}>{paragraph}</p>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
    </div>
  );
}
