import { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, doc, updateDoc, increment, arrayUnion, deleteDoc } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { db, storage, handleFirestoreError, OperationType } from '../firebase';
import { useAuth } from '../hooks/useAuth';
import { motion, AnimatePresence } from 'motion/react';
import { MessageSquare, Calendar, User, Heart, Share2, Plus, X, Upload, Send, Edit2, Trash2, CheckCircle2 } from 'lucide-react';

export default function Blogs() {
  const { profile } = useAuth();
  const [blogs, setBlogs] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editingBlog, setEditingBlog] = useState<any>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [showToast, setShowToast] = useState<{ message: string, type: 'success' | 'error' } | null>(null);
  const [newBlog, setNewBlog] = useState({ title: '', content: '', category: 'Campus Life', imageUrl: '' });
  const [commentingOn, setCommentingOn] = useState<string | null>(null);
  const [selectedBlog, setSelectedBlog] = useState<any | null>(null);
  const [commentText, setCommentText] = useState('');
  const [blogComments, setBlogComments] = useState<{ [key: string]: any[] }>({});

  useEffect(() => {
    const q = query(collection(db, 'blogs'), orderBy('publishedAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const blogsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setBlogs(blogsData);
      
      // Listen for comments for each blog
      blogsData.forEach(blog => {
        const commentsQ = query(collection(db, `blogs/${blog.id}/comments`), orderBy('createdAt', 'asc'));
        onSnapshot(commentsQ, (commentSnapshot) => {
          setBlogComments(prev => ({
            ...prev,
            [blog.id]: commentSnapshot.docs.map(d => ({ id: d.id, ...d.data() }))
          }));
        }, (error) => {
          handleFirestoreError(error, OperationType.LIST, `blogs/${blog.id}/comments`);
        });
      });
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'blogs');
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
    const storageRef = ref(storage, `blogs/${Date.now()}_${file.name}`);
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
          setNewBlog(prev => ({ ...prev, imageUrl: downloadURL }));
          setIsUploading(false);
          setUploadProgress(null);
        });
      }
    );
  };

  const handleAddBlog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;

    if (!newBlog.imageUrl) {
      alert("Please upload an image or provide a URL.");
      return;
    }

    try {
      if (editingBlog) {
        await updateDoc(doc(db, 'blogs', editingBlog.id), {
          ...newBlog,
          updatedAt: serverTimestamp()
        });
        setShowToast({ message: 'Blog post updated successfully', type: 'success' });
      } else {
        await addDoc(collection(db, 'blogs'), {
          ...newBlog,
          authorName: profile.displayName,
          authorId: profile.uid,
          publishedAt: serverTimestamp(),
          likes: 0,
          likedBy: [],
          commentsCount: 0
        });
        setShowToast({ message: 'Blog post published successfully', type: 'success' });
      }
      setShowModal(false);
      setEditingBlog(null);
      setNewBlog({ title: '', content: '', category: 'Campus Life', imageUrl: '' });
      setTimeout(() => setShowToast(null), 3000);
    } catch (error) {
      handleFirestoreError(error, editingBlog ? OperationType.UPDATE : OperationType.CREATE, 'blogs');
    }
  };

  const handleDeleteBlog = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'blogs', id));
      setDeleteConfirm(null);
      setShowToast({ message: 'Blog post deleted successfully', type: 'success' });
      setTimeout(() => setShowToast(null), 3000);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `blogs/${id}`);
    }
  };

  const openEditModal = (blog: any) => {
    setEditingBlog(blog);
    setNewBlog({
      title: blog.title,
      content: blog.content,
      category: blog.category,
      imageUrl: blog.imageUrl || ''
    });
    setShowModal(true);
  };

  const handleLike = async (blogId: string, likedBy: string[]) => {
    if (!profile) return;
    const isLiked = likedBy?.includes(profile.uid);
    
    try {
      await updateDoc(doc(db, 'blogs', blogId), {
        likes: increment(isLiked ? -1 : 1),
        likedBy: isLiked ? likedBy.filter(id => id !== profile.uid) : arrayUnion(profile.uid)
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `blogs/${blogId}`);
    }
  };

  const handleAddComment = async (e: React.FormEvent, blogId: string) => {
    e.preventDefault();
    if (!profile || !commentText.trim()) return;

    try {
      await addDoc(collection(db, `blogs/${blogId}/comments`), {
        text: commentText,
        authorName: profile.displayName,
        authorId: profile.uid,
        createdAt: serverTimestamp()
      });
      await updateDoc(doc(db, 'blogs', blogId), {
        commentsCount: increment(1)
      });
      setCommentText('');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `blogs/${blogId}/comments`);
    }
  };

  const sampleBlogs = [
    { 
      id: 'b1', 
      title: 'Life as a KIU Student: Tips for Freshers', 
      content: 'Starting university can be overwhelming. Here are some essential tips to help you navigate life at KIU, from finding the best study spots to joining campus clubs.', 
      authorName: 'Student Council', 
      publishedAt: new Date().toISOString(), 
      category: 'Campus Life', 
      imageUrl: 'https://images.unsplash.com/photo-1523240715630-9918c13d190c?auto=format&fit=crop&q=80&w=800',
      likes: 124,
      comments: 18
    },
    { 
      id: 'b2', 
      title: 'Best Study Spots in Kampala', 
      content: 'Looking for a quiet place to hit the books? We\'ve rounded up the best study spots in and around Kampala, including some hidden gems on the KIU campus.', 
      authorName: 'Academic Advisor', 
      publishedAt: new Date().toISOString(), 
      category: 'Education', 
      imageUrl: 'https://images.unsplash.com/photo-1498243639359-2830cbd75951?auto=format&fit=crop&q=80&w=800',
      likes: 89,
      comments: 12
    },
    { 
      id: 'b3', 
      title: 'KIU Sports: Upcoming Inter-Campus Games', 
      content: 'Get ready for the biggest sports event of the semester! KIU is hosting the inter-campus games, featuring football, basketball, and more. Come cheer for your team!', 
      authorName: 'Sports Coordinator', 
      publishedAt: new Date().toISOString(), 
      category: 'Sports', 
      imageUrl: 'https://images.unsplash.com/photo-1504450758481-7338eba7524a?auto=format&fit=crop&q=80&w=800',
      likes: 156,
      comments: 25
    }
  ];

  const displayBlogs = blogs.length > 0 ? blogs : sampleBlogs;

  return (
    <div className="space-y-8">
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3">
          <MessageSquare className="text-emerald-500" size={28} />
          <h1 className="text-2xl lg:text-3xl font-bold text-white">Gossip & Blogs</h1>
        </div>
        {profile && (
          <button 
            onClick={() => setShowModal(true)}
            className="w-full sm:w-auto flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-3 rounded-xl font-bold transition-all shadow-lg shadow-emerald-900/20 text-sm"
          >
            <Plus size={20} />
            Write Blog
          </button>
        )}
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        <AnimatePresence mode="popLayout">
          {displayBlogs.map((blog, index) => (
            <motion.div 
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ delay: index * 0.05 }}
              key={blog.id} 
              className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden hover:border-emerald-500/30 transition-all group flex flex-col"
            >
            <div className="h-56 overflow-hidden relative">
              <img 
                src={blog.imageUrl || `https://picsum.photos/seed/${blog.id}/800/600`} 
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" 
                referrerPolicy="no-referrer" 
                onError={(e) => {
                  (e.target as HTMLImageElement).src = `https://picsum.photos/seed/${blog.id}/800/600`;
                }}
              />
              <div className="absolute top-4 right-4 flex gap-2">
                <span className="bg-emerald-600 text-white px-3 py-1 rounded-full text-xs font-bold uppercase shadow-lg">{blog.category}</span>
                {(profile?.role === 'admin' || profile?.uid === blog.authorId) && (
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={() => openEditModal(blog)}
                      className="p-1.5 bg-slate-900/80 text-emerald-500 rounded-lg hover:bg-emerald-600 hover:text-white transition-all backdrop-blur-sm"
                    >
                      <Edit2 size={14} />
                    </button>
                    <button 
                      onClick={() => setDeleteConfirm(blog.id)}
                      className="p-1.5 bg-slate-900/80 text-rose-500 rounded-lg hover:bg-rose-600 hover:text-white transition-all backdrop-blur-sm"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                )}
              </div>
            </div>
            <div className="p-6 flex-1 flex flex-col space-y-4">
              <h2 
                onClick={() => setSelectedBlog(blog)}
                className="text-xl font-bold text-white group-hover:text-emerald-400 transition-colors line-clamp-2 cursor-pointer"
              >
                {blog.title}
              </h2>
              <p className="text-slate-400 text-sm line-clamp-3 leading-relaxed flex-1">{blog.content}</p>
              <button 
                onClick={() => setSelectedBlog(blog)}
                className="text-emerald-500 hover:text-emerald-400 font-bold text-xs transition-colors text-left"
              >
                Read More →
              </button>
              
              <div className="pt-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-500">
                <div className="flex items-center gap-2">
                  <User size={14} className="text-emerald-500" />
                  <span>{blog.authorName}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar size={14} className="text-emerald-500" />
                  <span>{blog.publishedAt?.toDate ? blog.publishedAt.toDate().toLocaleDateString() : new Date(blog.publishedAt).toLocaleDateString()}</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <div className="flex items-center gap-4">
                  <button 
                    onClick={() => handleLike(blog.id, blog.likedBy || [])}
                    className={`flex items-center gap-1 transition-colors ${blog.likedBy?.includes(profile?.uid) ? 'text-rose-500' : 'text-slate-400 hover:text-rose-500'}`}
                  >
                    <Heart size={16} fill={blog.likedBy?.includes(profile?.uid) ? "currentColor" : "none"} />
                    <span className="text-xs">{blog.likes || 0}</span>
                  </button>
                  <button 
                    onClick={() => setCommentingOn(commentingOn === blog.id ? null : blog.id)}
                    className={`flex items-center gap-1 transition-colors ${commentingOn === blog.id ? 'text-emerald-500' : 'text-slate-400 hover:text-emerald-500'}`}
                  >
                    <MessageSquare size={16} />
                    <span className="text-xs">{blog.commentsCount || 0}</span>
                  </button>
                </div>
                <button className="text-slate-400 hover:text-emerald-500 transition-colors">
                  <Share2 size={16} />
                </button>
              </div>

              {commentingOn === blog.id && (
                <div className="pt-4 space-y-4 animate-in slide-in-from-top-2 duration-200">
                  <div className="max-h-40 overflow-y-auto space-y-3 pr-2 custom-scrollbar">
                    {blogComments[blog.id]?.map((comment) => (
                      <div key={comment.id} className="bg-slate-800/50 p-3 rounded-xl space-y-1">
                        <div className="flex justify-between items-center">
                          <span className="text-[10px] font-bold text-emerald-500">{comment.authorName}</span>
                          <span className="text-[8px] text-slate-500">
                            {comment.createdAt?.toDate ? comment.createdAt.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just now'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-300">{comment.text}</p>
                      </div>
                    ))}
                    {(!blogComments[blog.id] || blogComments[blog.id].length === 0) && (
                      <p className="text-[10px] text-slate-500 text-center py-2 italic">No comments yet. Be the first!</p>
                    )}
                  </div>
                  
                  {profile && (
                    <form onSubmit={(e) => handleAddComment(e, blog.id)} className="flex gap-2">
                      <input 
                        type="text"
                        value={commentText}
                        onChange={(e) => setCommentText(e.target.value)}
                        placeholder="Add a comment..."
                        className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:ring-1 focus:ring-emerald-500 outline-none"
                      />
                      <button 
                        type="submit"
                        className="bg-emerald-600 hover:bg-emerald-500 text-white p-1.5 rounded-lg transition-colors"
                      >
                        <Send size={14} />
                      </button>
                    </form>
                  )}
                </div>
              )}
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
              <h2 className="text-2xl font-bold text-white mb-2">Delete Blog?</h2>
              <p className="text-slate-400 mb-8">This action cannot be undone. Are you sure you want to remove this post?</p>
              <div className="flex gap-3">
                <button 
                  onClick={() => setDeleteConfirm(null)}
                  className="flex-1 bg-slate-800 hover:bg-slate-700 text-white py-4 rounded-2xl font-bold transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={() => handleDeleteBlog(deleteConfirm)}
                  className="flex-1 bg-red-600 hover:bg-red-500 text-white py-4 rounded-2xl font-bold transition-all shadow-lg shadow-red-900/20"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Write Blog Modal */}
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
                  {editingBlog ? 'Edit Blog Post' : 'Write Blog Post'}
                </h2>
                <button 
                  onClick={() => {
                    setShowModal(false);
                    setEditingBlog(null);
                    setNewBlog({ title: '', content: '', category: 'Campus Life', imageUrl: '' });
                  }} 
                  className="text-slate-500 hover:text-white transition-colors"
                >
                  <X size={24} />
                </button>
              </div>
              <form onSubmit={handleAddBlog} className="p-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-sm font-bold text-slate-400">Category</label>
                    <select 
                      value={newBlog.category}
                      onChange={(e) => setNewBlog({ ...newBlog, category: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                    >
                      <option value="Campus Life">Campus Life</option>
                      <option value="Education">Education</option>
                      <option value="Sports">Sports</option>
                      <option value="Gossip">Gossip</option>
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
                          id="blog-image-upload"
                          disabled={isUploading}
                        />
                        <label 
                          htmlFor="blog-image-upload"
                          className={`flex items-center justify-center gap-2 w-full py-2 rounded-xl border-2 border-dashed transition-all cursor-pointer text-xs ${isUploading ? 'border-emerald-500/50 bg-emerald-500/5 cursor-wait' : newBlog.imageUrl ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400' : 'border-slate-700 hover:border-emerald-500/50 text-slate-400'}`}
                        >
                          {isUploading ? (
                            <div className="flex items-center gap-2">
                              <div className="w-3 h-3 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                              <span>{Math.round(uploadProgress || 0)}%</span>
                            </div>
                          ) : newBlog.imageUrl ? (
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
                        value={newBlog.imageUrl}
                        onChange={(e) => setNewBlog({ ...newBlog, imageUrl: e.target.value })}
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
                    value={newBlog.title}
                    onChange={(e) => setNewBlog({ ...newBlog, title: e.target.value })}
                    placeholder="Blog title"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-bold text-slate-400">Content</label>
                  <textarea 
                    required
                    value={newBlog.content}
                    onChange={(e) => setNewBlog({ ...newBlog, content: e.target.value })}
                    placeholder="Share your thoughts..."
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
                    {editingBlog ? 'Save Changes' : 'Publish Blog'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Read More Modal */}
      <AnimatePresence>
        {selectedBlog && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-slate-900 border border-slate-800 rounded-[2.5rem] w-full max-w-3xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col"
            >
            <div className="relative h-64 sm:h-80 flex-shrink-0">
              <img 
                src={selectedBlog.imageUrl || `https://picsum.photos/seed/${selectedBlog.id}/800/600`} 
                className="w-full h-full object-cover" 
                referrerPolicy="no-referrer"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = `https://picsum.photos/seed/${selectedBlog.id}/800/600`;
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900 to-transparent"></div>
              <button 
                onClick={() => setSelectedBlog(null)}
                className="absolute top-6 right-6 p-2 bg-slate-900/50 hover:bg-slate-900 rounded-full text-white transition-colors backdrop-blur-md"
              >
                <X size={24} />
              </button>
              <div className="absolute bottom-6 left-8 right-8">
                <span className="bg-emerald-600 text-white px-3 py-1 rounded-full text-xs font-bold uppercase mb-3 inline-block">{selectedBlog.category}</span>
                <h2 className="text-3xl font-bold text-white">{selectedBlog.title}</h2>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-8 space-y-6 custom-scrollbar">
              <div className="flex items-center gap-6 text-sm text-slate-500 pb-6 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <User size={16} className="text-emerald-500" />
                  <span className="font-bold text-slate-300">{selectedBlog.authorName}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar size={16} className="text-emerald-500" />
                  <span>{selectedBlog.publishedAt?.toDate ? selectedBlog.publishedAt.toDate().toLocaleDateString() : new Date(selectedBlog.publishedAt).toLocaleDateString()}</span>
                </div>
              </div>
              <div className="text-slate-300 leading-relaxed space-y-4 text-lg">
                {selectedBlog.content.split('\n').map((paragraph: string, i: number) => (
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
