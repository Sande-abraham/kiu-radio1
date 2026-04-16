import { useState, useEffect, useRef } from 'react';
import { collection, query, orderBy, limit, onSnapshot, addDoc, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useAuth } from '../hooks/useAuth';
import { getAvatarUrl } from '../lib/utils';
import { Send, MessageSquare } from 'lucide-react';

export default function Chat() {
  const { profile, isAuthReady, user } = useAuth();
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isAuthReady || !user) return;

    const q = query(collection(db, 'chat'), orderBy('timestamp', 'asc'), limit(50));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setMessages(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setTimeout(() => {
        scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'chat');
    });

    return unsubscribe;
  }, [isAuthReady, user]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !profile || isSending) return;

    setIsSending(true);
    try {
      await addDoc(collection(db, 'chat'), {
        text: newMessage,
        senderId: profile.uid,
        senderName: profile.displayName,
        senderPhoto: profile.photoURL,
        senderGender: profile.gender,
        senderRole: profile.role,
        timestamp: serverTimestamp(),
      });
      setNewMessage('');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'chat');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto h-[calc(100vh-12rem)] flex flex-col bg-slate-900 rounded-3xl border border-slate-800 overflow-hidden">
      <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-900/50 backdrop-blur-md">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <MessageSquare className="text-emerald-500" />
          Live Chat
        </h2>
        <span className="text-slate-400 text-sm">{messages.length} messages</span>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex items-start gap-3 ${msg.senderId === profile?.uid ? 'flex-row-reverse' : ''}`}>
            <div className="flex-shrink-0 relative">
              <img 
                src={getAvatarUrl(msg.senderId, msg.senderGender, msg.senderPhoto)} 
                className={`w-10 h-10 rounded-full border ${msg.senderRole === 'admin' ? 'border-emerald-500' : msg.senderRole === 'lecturer' ? 'border-blue-500' : 'border-slate-700'}`}
                referrerPolicy="no-referrer"
              />
              {msg.senderRole !== 'student' && (
                <div className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center text-[8px] font-bold text-white shadow-lg ${msg.senderRole === 'admin' ? 'bg-emerald-500' : 'bg-blue-500'}`}>
                  {msg.senderRole === 'admin' ? 'A' : 'L'}
                </div>
              )}
            </div>
            <div className={`max-w-[70%] space-y-1 ${msg.senderId === profile?.uid ? 'items-end' : ''}`}>
              <div className={`flex items-center gap-2 ${msg.senderId === profile?.uid ? 'flex-row-reverse' : ''}`}>
                <span className={`text-xs font-bold ${msg.senderRole === 'admin' ? 'text-emerald-400' : msg.senderRole === 'lecturer' ? 'text-blue-400' : 'text-slate-400'}`}>
                  {msg.senderName}
                </span>
                <span className="text-[10px] text-slate-600">
                  {msg.timestamp?.toDate ? new Date(msg.timestamp.toDate()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                </span>
              </div>
              <div className={`p-3 rounded-2xl text-sm shadow-sm ${
                msg.senderId === profile?.uid 
                  ? 'bg-emerald-600 text-white rounded-tr-none' 
                  : msg.senderRole === 'admin'
                    ? 'bg-emerald-900/30 border border-emerald-500/30 text-emerald-100 rounded-tl-none'
                    : msg.senderRole === 'lecturer'
                      ? 'bg-blue-900/30 border border-blue-500/30 text-blue-100 rounded-tl-none'
                      : 'bg-slate-800 text-slate-200 rounded-tl-none'
              }`}>
                {msg.text}
              </div>
            </div>
          </div>
        ))}
        <div ref={scrollRef}></div>
      </div>

      <div className="p-6 bg-slate-950/50 border-t border-slate-800">
        {profile ? (
          <form onSubmit={handleSendMessage} className="flex gap-3">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Type a message..."
              disabled={isSending}
              className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={isSending || !newMessage.trim()}
              className="bg-emerald-600 hover:bg-emerald-500 text-white p-3 rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSending ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <Send size={20} />
              )}
            </button>
          </form>
        ) : (
          <div className="text-center text-slate-500 py-2">Please sign in to join the chat.</div>
        )}
      </div>
    </div>
  );
}
