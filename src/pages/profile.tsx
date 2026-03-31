import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { useAuth } from '../hooks/useAuth';
import { logout, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';
import BottomNav from '../components/UI/BottomNav';
import { User, Settings, LogOut, Flame, Star, Bookmark, ChevronRight, Calendar as CalendarIcon } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { format, parseISO } from 'date-fns';

export default function Profile() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [savedCount, setSavedCount] = useState(0);
  const [scriptsCount, setScriptsCount] = useState(0);

  useEffect(() => {
    if (!user) return;
    const fetchStats = async () => {
      try {
        const savedQ = query(collection(db, 'saved_ideas'), where('userId', '==', user.uid));
        const scriptsQ = query(collection(db, 'scripts'), where('userId', '==', user.uid));
        
        const [savedSnap, scriptsSnap] = await Promise.all([
          getDocs(savedQ),
          getDocs(scriptsQ)
        ]);
        
        setSavedCount(savedSnap.size);
        setScriptsCount(scriptsSnap.size);
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, 'profile_stats');
      }
    };
    fetchStats();
  }, [user]);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-[#0A0A0F] text-white pb-24">
      {/* Header */}
      <div className="p-6 pb-4 sticky top-0 bg-[#0A0A0F]/80 backdrop-blur-xl z-20 border-b border-white/10">
        <h1 className="font-display text-3xl font-bold flex items-center gap-2 mb-6">
          <User className="w-8 h-8 text-[#9B5DE5]" />
          Profile
        </h1>
      </div>

      {/* Profile Header */}
      <div className="p-6 flex flex-col items-center text-center">
        <div className="relative mb-4">
          <img 
            src={profile?.avatarUrl || `https://i.pravatar.cc/150?u=${user?.uid}`} 
            alt="Profile" 
            className="w-24 h-24 rounded-full border-4 border-[#9B5DE5] shadow-[0_0_30px_rgba(155,93,229,0.3)]" 
            referrerPolicy="no-referrer" 
          />
        </div>
        
        <h2 className="font-display text-2xl font-bold mb-1 flex items-center justify-center gap-2">
          {profile?.name || 'Creator'}
          <div className="bg-[#FF4D6D]/20 border border-[#FF4D6D]/30 rounded-full px-2 py-0.5 flex items-center gap-1">
            <Flame className="w-3.5 h-3.5 text-[#FF4D6D]" />
            <span className="text-xs font-bold text-[#FF4D6D]">{profile?.streakDays || 0}</span>
          </div>
        </h2>
        <p className="text-[#8B8B9E] text-sm mb-4">{user?.email}</p>

        <div className="flex flex-col items-center gap-2">
          <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-full px-4 py-1.5">
            <span className={`w-2 h-2 rounded-full animate-pulse ${profile?.plan === 'pro' ? 'bg-[#FFD166]' : profile?.plan === 'creator' ? 'bg-[#9B5DE5]' : 'bg-[#06D6A0]'}`} />
            <span className="text-xs font-bold uppercase tracking-wider text-white/80">
              {profile?.plan || 'Free'} Plan
            </span>
          </div>
          {profile?.subscriptionEnd && profile.plan !== 'free' && (
            <span className="text-[10px] text-[#8B8B9E] flex items-center gap-1">
              <CalendarIcon className="w-3 h-3" /> Renews {format(parseISO(profile.subscriptionEnd), 'MMM d, yyyy')}
            </span>
          )}
        </div>
      </div>

      {/* Stats Row */}
      <div className="px-6 mb-8">
        <div className="glass-card rounded-2xl p-4 flex justify-between items-center border border-white/10">
          <div className="text-center flex-1">
            <Bookmark className="w-5 h-5 text-[#06D6A0] mx-auto mb-2" />
            <p className="font-display text-xl font-bold text-white">{savedCount}</p>
            <p className="text-[10px] text-[#8B8B9E] uppercase tracking-wider font-bold">Saved</p>
          </div>
          <div className="w-px h-12 bg-white/10" />
          <div className="text-center flex-1">
            <Star className="w-5 h-5 text-[#FFD166] mx-auto mb-2" />
            <p className="font-display text-xl font-bold text-white">{scriptsCount}</p>
            <p className="text-[10px] text-[#8B8B9E] uppercase tracking-wider font-bold">Scripts</p>
          </div>
          <div className="w-px h-12 bg-white/10" />
          <div className="text-center flex-1">
            <Flame className="w-5 h-5 text-[#FF4D6D] mx-auto mb-2" />
            <p className="font-display text-xl font-bold text-white">{profile?.streakDays || 0}</p>
            <p className="text-[10px] text-[#8B8B9E] uppercase tracking-wider font-bold">Streak</p>
          </div>
        </div>
      </div>

      {/* Menu Items */}
      <div className="px-6 flex flex-col gap-3">
        {[
          { icon: Settings, label: 'My Niches & Platforms', path: '/setup' },
          { icon: Star, label: profile?.plan === 'pro' ? 'Manage Subscription' : 'Upgrade Plan', path: '/upgrade', highlight: profile?.plan !== 'pro' },
        ].map((item, i) => (
          <motion.button
            key={item.label}
            whileTap={{ scale: 0.98 }}
            onClick={() => navigate(item.path)}
            className={`w-full flex items-center justify-between p-4 rounded-xl border transition-colors ${
              item.highlight 
                ? 'bg-gradient-to-r from-[#9B5DE5]/20 to-[#B5179E]/20 border-[#9B5DE5]/50 hover:bg-[#9B5DE5]/30' 
                : 'bg-white/5 border-white/10 hover:bg-white/10'
            }`}
          >
            <div className="flex items-center gap-3">
              <item.icon className={`w-5 h-5 ${item.highlight ? 'text-[#9B5DE5]' : 'text-[#8B8B9E]'}`} />
              <span className={`font-medium ${item.highlight ? 'text-white font-bold' : 'text-white/90'}`}>
                {item.label}
              </span>
            </div>
            <ChevronRight className={`w-5 h-5 ${item.highlight ? 'text-[#9B5DE5]' : 'text-[#8B8B9E]'}`} />
          </motion.button>
        ))}

        <motion.button
          whileTap={{ scale: 0.98 }}
          onClick={handleLogout}
          className="w-full flex items-center justify-between p-4 rounded-xl border bg-white/5 border-white/10 hover:bg-white/10 transition-colors mt-4"
        >
          <div className="flex items-center gap-3">
            <LogOut className="w-5 h-5 text-[#FF4D6D]" />
            <span className="font-medium text-[#FF4D6D]">Log Out</span>
          </div>
        </motion.button>
      </div>

      <BottomNav />
    </div>
  );
}
