import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { useAuth } from '../hooks/useAuth';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';
import BottomNav from '../components/UI/BottomNav';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isToday, parseISO } from 'date-fns';
import { cn } from '../lib/utils';
import { Calendar as CalendarIcon, Download, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

export default function Calendar() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [view, setView] = useState<'month' | 'week' | 'day'>('month');
  const [savedIdeas, setSavedIdeas] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (!user) return;

    const fetchSavedIdeas = async () => {
      try {
        const q = query(collection(db, 'saved_ideas'), where('userId', '==', user.uid));
        const querySnapshot = await getDocs(q);
        const ideas = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setSavedIdeas(ideas);
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, 'saved_ideas');
      } finally {
        setLoading(false);
      }
    };

    fetchSavedIdeas();
  }, [user]);

  const handleExportICS = () => {
    if (savedIdeas.length === 0) {
      toast.error('No ideas to export!');
      return;
    }

    let icsContent = "BEGIN:VCALENDAR\nVERSION:2.0\nPRODID:-//Deckr//Content Calendar//EN\n";

    savedIdeas.forEach(idea => {
      if (!idea.scheduledDate) return;
      
      const date = idea.scheduledDate.replace(/-/g, '');
      // Create an all-day event
      icsContent += "BEGIN:VEVENT\n";
      icsContent += `DTSTART;VALUE=DATE:${date}\n`;
      icsContent += `DTEND;VALUE=DATE:${date}\n`;
      icsContent += `SUMMARY:[${idea.platform}] ${idea.title}\n`;
      icsContent += `DESCRIPTION:Niche: ${idea.niche}\\nDuration: ${idea.estimatedDuration}\\nViral Score: ${idea.viralScore}%\n`;
      icsContent += "END:VEVENT\n";
    });

    icsContent += "END:VCALENDAR";

    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'deckr_content_calendar.ics');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    toast.success('Calendar exported successfully!');
  };

  const daysInMonth = eachDayOfInterval({
    start: startOfMonth(currentMonth),
    end: endOfMonth(currentMonth)
  });

  const getIdeasForDate = (date: Date) => {
    const dateString = format(date, 'yyyy-MM-dd');
    return savedIdeas.filter(idea => 
      idea.scheduledDate === dateString &&
      (idea.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
       idea.platform.toLowerCase().includes(searchTerm.toLowerCase()))
    );
  };

  const getPlatformColor = (platform: string) => {
    const p = platform.toLowerCase();
    if (p.includes('youtube')) return 'bg-red-600';
    if (p.includes('tiktok')) return 'bg-[#00F2FE] text-black';
    if (p.includes('instagram') || p.includes('reels')) return 'bg-gradient-to-r from-[#833AB4] via-[#FD1D1D] to-[#F56040]';
    if (p.includes('twitter')) return 'bg-[#1DA1F2]';
    return 'bg-[#9B5DE5]';
  };

  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const tmrwStr = format(new Date(Date.now() + 86400000), 'yyyy-MM-dd');
  
  const futurePosts = savedIdeas
    .map(i => i.scheduledDate)
    .filter(d => d >= todayStr)
    .sort();
    
  const nextPostDate = futurePosts[0];
  const nextPostDisplay = nextPostDate === todayStr ? 'Today' : 
                          nextPostDate === tmrwStr ? 'Tmrw' : 
                          nextPostDate ? format(parseISO(nextPostDate), 'MMM d') : 'None';

  return (
    <div className="min-h-screen bg-[#0A0A0F] text-white pb-24">
      {/* Header */}
      <div className="p-6 pb-2 sticky top-0 bg-[#0A0A0F]/80 backdrop-blur-xl z-20 border-b border-white/10">
        <div className="flex items-center justify-between mb-6">
          <h1 className="font-display text-3xl font-bold flex items-center gap-2">
            <CalendarIcon className="w-8 h-8 text-[#06D6A0]" />
            Calendar
          </h1>
          <div className="flex gap-2">
            <button 
              onClick={() => navigate('/swipe')}
              className="p-2 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 transition-colors"
            >
              <Plus className="w-5 h-5 text-white" />
            </button>
            <button 
              onClick={handleExportICS}
              className="p-2 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 transition-colors" 
              title="Export to .ics"
            >
              <Download className="w-5 h-5 text-white" />
            </button>
          </div>
        </div>

        <div className="flex justify-between items-center mb-4">
          <div className="flex gap-2">
            {(['month', 'week', 'day'] as const).map(v => (
              <button 
                key={v}
                onClick={() => setView(v)}
                className={cn(
                  "px-3 py-1 rounded-lg text-sm font-bold capitalize transition-colors",
                  view === v ? "bg-[#06D6A0] text-black" : "bg-white/5 hover:bg-white/10"
                )}
              >
                {v}
              </button>
            ))}
          </div>
          <h2 className="text-xl font-bold text-white/90">{format(currentMonth, 'MMMM yyyy')}</h2>
          <div className="flex gap-2">
            <input 
              type="text" 
              placeholder="Search ideas..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-white/5 border border-white/10 rounded-lg px-3 py-1 text-sm text-white placeholder-[#8B8B9E] focus:outline-none focus:border-[#06D6A0] transition-colors"
            />
            <button 
              onClick={() => setCurrentMonth(new Date(currentMonth.setMonth(currentMonth.getMonth() - 1)))}
              className="px-3 py-1 rounded-lg bg-white/5 hover:bg-white/10"
            >
              ←
            </button>
            <button 
              onClick={() => setCurrentMonth(new Date(currentMonth.setMonth(currentMonth.getMonth() + 1)))}
              className="px-3 py-1 rounded-lg bg-white/5 hover:bg-white/10"
            >
              →
            </button>
          </div>
        </div>

        {/* Days of week */}
        <div className="grid grid-cols-7 gap-1 text-center text-xs font-bold text-[#8B8B9E] uppercase tracking-wider mb-2">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
            <div key={day}>{day}</div>
          ))}
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="px-6 mt-4">
        {loading ? (
          <div className="flex justify-center py-20">
            <div className="w-10 h-10 border-4 border-[#06D6A0] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="grid grid-cols-7 gap-2">
            {/* Empty cells for start of month offset */}
            {Array.from({ length: startOfMonth(currentMonth).getDay() }).map((_, i) => (
              <div key={`empty-${i}`} className="aspect-square rounded-xl bg-white/5 opacity-50 border border-white/5" />
            ))}

            {/* Actual days */}
            {daysInMonth.map((date, i) => {
              const dayIdeas = getIdeasForDate(date);
              const isCurrentMonth = isSameMonth(date, currentMonth);
              const today = isToday(date);

              return (
                <motion.div
                  key={date.toISOString()}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.01 }}
                  onClick={() => navigate('/swipe')}
                  className={cn(
                    "aspect-square rounded-xl border p-1 flex flex-col relative overflow-hidden group cursor-pointer hover:border-white/30 transition-colors",
                    isCurrentMonth ? "bg-white/5 border-white/10" : "bg-transparent border-transparent opacity-30",
                    today && "border-[#06D6A0] bg-[#06D6A0]/10"
                  )}
                >
                  <span className={cn(
                    "text-xs font-bold mb-1",
                    today ? "text-[#06D6A0]" : "text-white/60"
                  )}>
                    {format(date, 'd')}
                  </span>
                  
                  <div className="flex-1 flex flex-col gap-1 overflow-hidden">
                    {dayIdeas.map((idea, idx) => (
                      <div 
                        key={idea.id} 
                        className={cn(
                          "text-[8px] sm:text-[10px] px-1 py-0.5 rounded truncate font-medium",
                          getPlatformColor(idea.platform)
                        )}
                        title={idea.title}
                      >
                        {idea.platform.substring(0, 2).toUpperCase()}
                      </div>
                    ))}
                  </div>

                  {/* Hover Add Button */}
                  <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Plus className="w-4 h-4 text-white" />
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}

        {/* Stats Row */}
        <div className="mt-8 glass-card rounded-2xl p-4 flex justify-between items-center border border-white/10">
          <div className="text-center">
            <p className="text-xs text-[#8B8B9E] uppercase tracking-wider font-bold mb-1">Posts Planned</p>
            <p className="font-display text-2xl font-bold text-white">{savedIdeas.length}</p>
          </div>
          <div className="w-px h-10 bg-white/10" />
          <div className="text-center">
            <p className="text-xs text-[#8B8B9E] uppercase tracking-wider font-bold mb-1">Platforms</p>
            <p className="font-display text-2xl font-bold text-[#FFD166]">
              {new Set(savedIdeas.map(i => i.platform)).size}
            </p>
          </div>
          <div className="w-px h-10 bg-white/10" />
          <div className="text-center">
            <p className="text-xs text-[#8B8B9E] uppercase tracking-wider font-bold mb-1">Next Post</p>
            <p className="font-display text-lg font-bold text-[#06D6A0]">{nextPostDisplay}</p>
          </div>
        </div>

        {savedIdeas.length === 0 && !loading && (
          <div className="mt-8 text-center p-8 border border-dashed border-white/20 rounded-3xl bg-white/5">
            <p className="text-lg font-medium text-white/80 mb-4">Swipe some ideas to fill your calendar! 📅</p>
            <button onClick={() => navigate('/swipe')} className="px-6 py-3 rounded-xl bg-[#FF4D6D] text-white font-bold shadow-[0_0_20px_rgba(255,77,109,0.3)]">
              Go to Swipe Deck →
            </button>
          </div>
        )}
      </div>

      <BottomNav />
    </div>
  );
}
