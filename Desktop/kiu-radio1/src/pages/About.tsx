import { motion } from 'motion/react';
import { Info, Mail, Phone, MapPin, Globe, Target, Heart, Award } from 'lucide-react';

export default function About() {
  const stats = [
    { label: 'Founded', value: '2015', icon: Award },
    { label: 'Listeners', value: '50K+', icon: Heart },
    { label: 'Programs', value: '24/7', icon: Target },
  ];

  return (
    <div className="space-y-12 pb-12">
      {/* Hero Section */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative h-64 lg:h-80 rounded-[3rem] overflow-hidden"
      >
        <img 
          src="https://picsum.photos/seed/kiu-radio/1920/1080" 
          alt="KIU Radio Studio" 
          className="w-full h-full object-cover"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent flex flex-col justify-end p-8 lg:p-12">
          <h1 className="text-4xl lg:text-6xl font-black text-white tracking-tighter">
            KIU Campus <span className="text-emerald-500">Radio</span>
          </h1>
          <p className="text-slate-200 text-lg lg:text-xl max-w-2xl mt-2 font-medium">
            The Voice of the Campus. Empowering students through information, entertainment, and education.
          </p>
        </div>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {stats.map((stat, i) => (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            key={stat.label}
            className="bg-slate-900 border border-slate-800 p-8 rounded-3xl flex items-center gap-6"
          >
            <div className="p-4 rounded-2xl bg-emerald-500/10 text-emerald-500">
              <stat.icon size={32} />
            </div>
            <div>
              <p className="text-3xl font-black text-white">{stat.value}</p>
              <p className="text-slate-500 font-bold uppercase tracking-widest text-xs">{stat.label}</p>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        {/* Mission & Vision */}
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="space-y-8"
        >
          <section className="space-y-4">
            <h2 className="text-3xl font-bold text-white flex items-center gap-3">
              <Target className="text-emerald-500" />
              Our Mission
            </h2>
            <p className="text-slate-400 leading-relaxed text-lg">
              To provide a platform for students to express their creativity, share knowledge, and stay connected with the campus community. We strive to deliver high-quality content that educates, entertains, and inspires the next generation of leaders.
            </p>
          </section>

          <section className="space-y-4">
            <h2 className="text-3xl font-bold text-white flex items-center gap-3">
              <Heart className="text-emerald-500" />
              Our Vision
            </h2>
            <p className="text-slate-400 leading-relaxed text-lg">
              To be the leading campus radio station in the region, recognized for excellence in broadcasting, student engagement, and community service. We aim to foster a vibrant campus culture where every voice is heard.
            </p>
          </section>
        </motion.div>

        {/* Contact Details */}
        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-slate-900 border border-slate-800 rounded-[3rem] p-8 lg:p-12 space-y-8"
        >
          <h2 className="text-3xl font-bold text-white flex items-center gap-3">
            <Mail className="text-emerald-500" />
            Get in Touch
          </h2>
          
          <div className="space-y-6">
            <div className="flex items-start gap-4">
              <div className="p-3 rounded-xl bg-slate-800 text-emerald-500">
                <MapPin size={24} />
              </div>
              <div>
                <p className="text-white font-bold">Location</p>
                <p className="text-slate-400">KIU Main Campus, Kampala, Uganda</p>
                <p className="text-slate-400">Block B, 3rd Floor, Studio A</p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="p-3 rounded-xl bg-slate-800 text-emerald-500">
                <Phone size={24} />
              </div>
              <div>
                <p className="text-white font-bold">Phone</p>
                <p className="text-slate-400">+256 700 000 000</p>
                <p className="text-slate-400">+256 780 000 000</p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="p-3 rounded-xl bg-slate-800 text-emerald-500">
                <Mail size={24} />
              </div>
              <div>
                <p className="text-white font-bold">Email</p>
                <p className="text-slate-400">radio@kiu.ac.ug</p>
                <p className="text-slate-400">portal@kiu.ac.ug</p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="p-3 rounded-xl bg-slate-800 text-emerald-500">
                <Globe size={24} />
              </div>
              <div>
                <p className="text-white font-bold">Website</p>
                <p className="text-slate-400">www.kiu.ac.ug/radio</p>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
