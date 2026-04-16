import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Newspaper, TrendingUp, Mic2, Music, BookOpen, Calendar, Play, Pause } from 'lucide-react';
import { usePlayer } from '../hooks/usePlayer';

export default function Home() {
  const [news, setNews] = useState<any[]>([]);
  const [blogs, setBlogs] = useState<any[]>([]);
  const { playLive, togglePlay, isPlaying, currentTrack } = usePlayer();
  const isLivePlaying = isPlaying && currentTrack?.title === 'KIU Radio Live';

  useEffect(() => {
    const qNews = query(collection(db, 'news'), orderBy('publishedAt', 'desc'), limit(3));
    const unsubscribeNews = onSnapshot(qNews, (snapshot) => {
      setNews(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'news');
    });

    const qBlogs = query(collection(db, 'blogs'), orderBy('publishedAt', 'desc'), limit(3));
    const unsubscribeBlogs = onSnapshot(qBlogs, (snapshot) => {
      setBlogs(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'blogs');
    });

    return () => {
      unsubscribeNews();
      unsubscribeBlogs();
    };
  }, []);

  const sampleNews = [
    { id: 'n1', title: 'KIU Main Campus Graduation 2026', content: 'The university is proud to announce the upcoming graduation ceremony for the class of 2026. Join us in celebrating our graduates.', category: 'Campus', imageUrl: 'https://images.unsplash.com/photo-1541339907198-e08756ebafe3?auto=format&fit=crop&q=80&w=800', publishedAt: new Date().toISOString() },
    { id: 'n2', title: 'New Research Grant for KIU Medical School', content: 'KIU has received a significant grant to advance research in infectious diseases and community health.', category: 'Research', imageUrl: 'https://images.unsplash.com/photo-1576086213369-97a306d36557?auto=format&fit=crop&q=80&w=800', publishedAt: new Date().toISOString() },
  ];

  const sampleBlogs = [
    { id: 'b1', title: 'Life as a KIU Student: Tips for Freshers', publishedAt: new Date().toISOString(), imageUrl: 'https://images.unsplash.com/photo-1523240715630-9918c13d190c?auto=format&fit=crop&q=80&w=400' },
    { id: 'b2', title: 'Best Study Spots in Kampala', publishedAt: new Date().toISOString(), imageUrl: 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&q=80&w=400' },
    { id: 'b3', title: 'KIU Sports: Upcoming Inter-Campus Games', publishedAt: new Date().toISOString(), imageUrl: 'https://images.unsplash.com/photo-1517649763962-0c623066013b?auto=format&fit=crop&q=80&w=400' },
  ];

  const displayNews = news.length > 0 ? news : sampleNews;
  const displayBlogs = blogs.length > 0 ? blogs : sampleBlogs;

  return (
    <div className="space-y-12">
      {/* Hero Section */}
      <section className="relative min-h-[400px] lg:h-[500px] rounded-3xl overflow-hidden group shadow-2xl shadow-emerald-900/20">
        <img 
          src="https://images.unsplash.com/photo-1492538368677-f6e0afe31dcc?auto=format&fit=crop&q=80&w=2070" 
          alt="KIU Campus Atmosphere" 
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent"></div>
        <div className="absolute bottom-0 left-0 p-6 lg:p-12 space-y-4 lg:space-y-6 w-full">
          <div className="flex items-center gap-3">
            <span className="bg-emerald-600 text-white px-3 lg:px-4 py-1 rounded-full text-[10px] lg:text-sm font-bold uppercase tracking-wider shadow-lg">Live on Air</span>
            <div className="flex gap-1">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className={`w-1 bg-emerald-500 rounded-full animate-bounce`} style={{ animationDelay: `${i * 0.1}s`, height: `${Math.random() * 15 + 5}px` }}></div>
              ))}
            </div>
          </div>
          <h1 className="text-3xl lg:text-6xl font-bold text-white max-w-3xl leading-tight">KIU Campus Radio: Your Voice, Your Future</h1>
          <p className="text-slate-200 text-sm lg:text-xl max-w-2xl font-medium line-clamp-3 lg:line-clamp-none">The official broadcast station of Kampala International University. Tune in for campus news, academic insights, and the best music.</p>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 lg:gap-4 pt-2 lg:pt-4">
            <button 
              onClick={() => {
                if (currentTrack?.title === 'KIU Radio Live') {
                  togglePlay();
                } else {
                  playLive();
                }
              }}
              className="bg-emerald-600 hover:bg-emerald-500 text-white px-6 lg:px-8 py-3 lg:py-4 rounded-2xl font-bold flex items-center justify-center gap-3 transition-all shadow-xl shadow-emerald-900/40 hover:scale-105 active:scale-95"
            >
              {isLivePlaying ? <Pause size={20} className="lg:w-6 lg:h-6" fill="currentColor" /> : <Play size={20} className="lg:w-6 lg:h-6" fill="currentColor" />}
              {isLivePlaying ? 'Pause Broadcast' : 'Listen Now'}
            </button>
            <Link to="/programs" className="bg-white/10 hover:bg-white/20 backdrop-blur-md text-white px-6 lg:px-8 py-3 lg:py-4 rounded-2xl font-bold transition-all border border-white/20 text-center">
              View Schedule
            </Link>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Latest News */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
              <Newspaper className="text-emerald-500" />
              Latest News
            </h2>
            <Link to="/news" className="text-emerald-400 hover:text-emerald-300 font-medium">View All</Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {displayNews.map((item) => (
              <div key={item.id} className="bg-slate-900 rounded-2xl overflow-hidden border border-slate-800 hover:border-emerald-500/30 transition-colors group">
                <div className="h-48 overflow-hidden">
                  <img 
                    src={item.imageUrl || `https://picsum.photos/seed/${item.id}/400/250`} 
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" 
                    referrerPolicy="no-referrer" 
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = `https://picsum.photos/seed/${item.id}/400/250`;
                    }}
                  />
                </div>
                <div className="p-6 space-y-3">
                  <span className="text-emerald-500 text-xs font-bold uppercase">{item.category || 'General'}</span>
                  <h3 className="text-xl font-bold text-white leading-snug group-hover:text-emerald-400 transition-colors">{item.title}</h3>
                  <p className="text-slate-400 text-sm line-clamp-2">{item.content}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Trending Gossip */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
              <TrendingUp className="text-emerald-500" />
              Gossip & Blogs
            </h2>
            <Link to="/blogs" className="text-emerald-400 hover:text-emerald-300 font-medium text-sm">View All</Link>
          </div>
          <div className="space-y-4">
            {displayBlogs.map((item) => (
              <div key={item.id} className="flex gap-4 p-4 bg-slate-900 rounded-2xl border border-slate-800 hover:border-emerald-500/30 transition-all cursor-pointer group">
                <img 
                  src={item.imageUrl || `https://picsum.photos/seed/${item.id}/100/100`} 
                  className="w-20 h-20 rounded-xl object-cover flex-shrink-0 transition-transform duration-500 group-hover:scale-105" 
                  referrerPolicy="no-referrer" 
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = `https://picsum.photos/seed/${item.id}/100/100`;
                  }}
                />
                <div className="space-y-1">
                  <h3 className="text-white font-bold line-clamp-2 group-hover:text-emerald-400 transition-colors">{item.title}</h3>
                  <p className="text-slate-500 text-xs">{new Date(item.publishedAt).toLocaleDateString()}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Access Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Link to="/podcasts" className="bg-gradient-to-br from-emerald-600 to-emerald-800 p-8 rounded-3xl text-white space-y-4 shadow-xl shadow-emerald-900/20 hover:scale-105 transition-transform group">
          <Mic2 size={40} className="group-hover:rotate-12 transition-transform" />
          <h3 className="text-2xl font-bold">Podcasts</h3>
          <p className="text-emerald-100">Listen to academic discussions and campus shows.</p>
        </Link>
        <Link to="/mixes" className="bg-gradient-to-br from-green-600 to-green-800 p-8 rounded-3xl text-white space-y-4 shadow-xl shadow-green-900/20 hover:scale-105 transition-transform group">
          <Music size={40} className="group-hover:rotate-12 transition-transform" />
          <h3 className="text-2xl font-bold">DJ Mixes</h3>
          <p className="text-green-100">The hottest campus mixes from our student DJs.</p>
        </Link>
        <Link to="/education" className="bg-gradient-to-br from-teal-600 to-teal-800 p-8 rounded-3xl text-white space-y-4 shadow-xl shadow-teal-900/20 hover:scale-105 transition-transform group">
          <BookOpen size={40} className="group-hover:rotate-12 transition-transform" />
          <h3 className="text-2xl font-bold">Education</h3>
          <p className="text-teal-100">Access KIU study notes and video lessons.</p>
        </Link>
        <Link to="/programs" className="bg-gradient-to-br from-lime-600 to-lime-800 p-8 rounded-3xl text-white space-y-4 shadow-xl shadow-lime-900/20 hover:scale-105 transition-transform group">
          <Calendar size={40} className="group-hover:rotate-12 transition-transform" />
          <h3 className="text-2xl font-bold">Programs</h3>
          <p className="text-lime-100">Check out our weekly KIU Radio schedule.</p>
        </Link>
      </section>
    </div>
  );
}
