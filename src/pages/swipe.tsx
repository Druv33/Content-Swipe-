import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import TinderCard from 'react-tinder-card';
import { useAuth } from '../hooks/useAuth';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, addDoc, serverTimestamp, getDocs, query, where } from 'firebase/firestore';
import { generateIdeas, generateScript } from '../lib/claudeApi';
import { generatePlaceholderImage } from '../lib/geminiService';
import BottomNav from '../components/UI/BottomNav';
import toast from 'react-hot-toast';
import { X, Star, Bookmark, Menu, Flame, ArrowDown, Share2 } from 'lucide-react';
import { cn } from '../lib/utils';
import Confetti from 'react-confetti';
import { useNavigate } from 'react-router-dom';

const PLAN_LIMITS = {
  free: { swipesPerDay: 10, scriptsPerMonth: 3, showViralScore: false },
  creator: { swipesPerDay: Infinity, scriptsPerMonth: 5, showViralScore: true },
  pro: { swipesPerDay: Infinity, scriptsPerMonth: Infinity, showViralScore: true }
};

export default function SwipeDeck() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [ideas, setIdeas] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [swipedCount, setSwipedCount] = useState(0);
  const [showConfetti, setShowConfetti] = useState(false);
  const [showScriptModal, setShowScriptModal] = useState(false);
  const [activeScriptIdea, setActiveScriptIdea] = useState<any>(null);
  const [generatedScript, setGeneratedScript] = useState<any>(null);
  const [isGeneratingScript, setIsGeneratingScript] = useState(false);
  const [scriptsCount, setScriptsCount] = useState(0);
  const lastSwipeTime = useRef<number>(Date.now());

  const [showOnboarding, setShowOnboarding] = useState(false);
  const [onboardingStep, setOnboardingStep] = useState(0);
  const [placeholderImage, setPlaceholderImage] = useState<string | null>(null);

  useEffect(() => {
    if (profile && profile.niches?.length === 0) {
      generatePlaceholderImage('A creative content creator workspace with a camera, laptop, and ring light, professional style, high quality').then(setPlaceholderImage);
    }
  }, [profile]);

  useEffect(() => {
    if (!user) return;
    const fetchScriptsCount = async () => {
      try {
        const q = query(collection(db, 'scripts'), where('userId', '==', user.uid));
        const snap = await getDocs(q);
        setScriptsCount(snap.size);
      } catch (error) {
        console.error('Failed to fetch scripts count', error);
      }
    };
    fetchScriptsCount();

    // Initialize daily swipe count from local storage
    const today = new Date().toISOString().split('T')[0];
    const storedDate = localStorage.getItem('swipeDate');
    if (storedDate === today) {
      setSwipedCount(parseInt(localStorage.getItem('swipeCount') || '0', 10));
    } else {
      localStorage.setItem('swipeDate', today);
      localStorage.setItem('swipeCount', '0');
      setSwipedCount(0);
    }

    // Check onboarding
    if (localStorage.getItem('onboardingComplete') !== 'true') {
      setShowOnboarding(true);
    }
  }, [user]);

  const fetchIdeas = async () => {
    if (!profile?.niches || profile.niches.length === 0) return;
    setLoading(true);
    try {
      const newIdeas = await generateIdeas(profile.niches[0], profile.platforms || ['YouTube']);
      setIdeas(prev => [...prev, ...newIdeas]);
    } catch (error: any) {
      console.error(error);
      if (error?.status === 'RESOURCE_EXHAUSTED') {
        toast.error('Rate limit exceeded. Please wait a moment and try again.');
      } else {
        toast.error('Failed to generate ideas');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (profile && ideas.length === 0) {
      fetchIdeas();
    }
  }, [profile]);

  const handleSwipe = async (dir: string, idea: any) => {
    if (!user) return;
    
    // Swipe speed tracking
    const now = Date.now();
    const timeDiff = now - lastSwipeTime.current;
    if (timeDiff < 600 && swipedCount > 0) {
      toast('Speedy swiper! 💨', {
        icon: '⚡',
        style: { background: '#9B5DE5', color: '#fff' }
      });
    }
    lastSwipeTime.current = now;

    // Check limits
    const plan = profile?.plan || 'free';
    const swipeLimit = PLAN_LIMITS[plan as keyof typeof PLAN_LIMITS]?.swipesPerDay || 10;
    if (swipedCount >= swipeLimit) {
      toast.error('You\'ve used your free swipes today 🎯 Upgrade to keep swiping →', { 
        duration: 4000,
        style: { background: '#FF4D6D', color: '#fff' }
      });
      navigate('/upgrade');
      return;
    }

    const newCount = swipedCount + 1;
    setSwipedCount(newCount);
    localStorage.setItem('swipeCount', newCount.toString());

    try {
      // Map direction to action
      let action = 'skip';
      if (dir === 'right') action = 'save';
      if (dir === 'up') action = 'super';

      // Log swipe
      await addDoc(collection(db, 'swiped_ideas'), {
        userId: user.uid,
        ideaHash: idea.title || 'Untitled', // simplistic hash
        action: action,
        createdAt: serverTimestamp()
      });

      if (dir === 'right') {
        // Save to calendar
        await addDoc(collection(db, 'saved_ideas'), {
          userId: user.uid,
          title: idea.title || 'Untitled',
          hook: idea.hook || '',
          platform: idea.platform || 'Unknown',
          format: idea.format || '',
          duration: idea.duration || '',
          viralScore: idea.viralScore || 0,
          competition: idea.competition || '',
          niche: idea.niche || 'General',
          scheduledDate: new Date().toISOString().split('T')[0], // default today
          createdAt: serverTimestamp()
        });
        toast.success('Saved to your calendar! 📅', {
          style: { background: '#06D6A0', color: '#000' }
        });

        // Add to scripts collection as an empty script
        await addDoc(collection(db, 'scripts'), {
          userId: user.uid,
          ideaId: idea.id || 'temp',
          title: idea.title || 'Untitled Script',
          description: idea.description || '',
          platform: idea.platform || 'Unknown',
          duration: idea.duration || '',
          niche: idea.niche || 'General',
          format: idea.format || '',
          hook: '',
          intro: '',
          mainContent: [],
          cta: '',
          hashtags: [],
          thumbnailIdea: '',
          createdAt: serverTimestamp()
        });
        toast.success('Added to Scripts! 📝', {
          style: { background: '#9B5DE5', color: '#fff' }
        });
        
        if (swipedCount === 0) { // First save
          setShowConfetti(true);
          setTimeout(() => setShowConfetti(false), 3000);
        }
      } else if (dir === 'up') {
        const plan = profile?.plan || 'free';
        const scriptLimit = PLAN_LIMITS[plan as keyof typeof PLAN_LIMITS]?.scriptsPerMonth || 3;
        
        if (scriptsCount >= scriptLimit) {
          toast('You\'ve reached your script limit! 🔒 Upgrade to generate more.', { icon: '⭐' });
          navigate('/upgrade');
          return;
        }

        // Super swipe -> Script
        toast('⭐ Generating your script...', {
          style: { background: '#FFD166', color: '#000' }
        });
        setActiveScriptIdea(idea);
        setShowScriptModal(true);
        setIsGeneratingScript(true);
        
        try {
          const script = await generateScript(idea);
          setGeneratedScript(script);
          
          // Save script to db
          if (script) {
            await addDoc(collection(db, 'scripts'), {
              userId: user.uid,
              ideaId: idea.id || 'temp', // Need real idea ID if saved
              title: script.title || idea.title || 'Untitled Script',
              description: script.description || '',
              platform: idea.platform || 'Unknown',
              duration: idea.duration || '',
              niche: idea.niche || 'General',
              format: idea.format || '',
              hook: script.hook || '',
              intro: script.intro || '',
              mainContent: Array.isArray(script.mainContent) ? script.mainContent : [script.mainContent || ''],
              cta: script.cta || '',
              hashtags: Array.isArray(script.hashtags) ? script.hashtags : [script.hashtags || ''],
              thumbnailIdea: script.thumbnailIdea || '',
              createdAt: serverTimestamp()
            });
          }
        } catch (error: any) {
          console.error(error);
          if (error?.status === 'RESOURCE_EXHAUSTED') {
            toast.error('Rate limit exceeded. Please wait a moment and try again.');
          } else {
            toast.error('Failed to generate script');
          }
          setShowScriptModal(false);
        } finally {
          setIsGeneratingScript(false);
        }
      } else {
        toast('✕ Skipped — we\'ll show you better ones!', {
          style: { background: '#FF4D6D', color: '#fff' }
        });
      }

      // Remove from local state
      setIdeas(prev => prev.filter(i => i.title !== idea.title));

      // Fetch more if running low
      if (ideas.length <= 3) {
        fetchIdeas();
      }

    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'swipes_or_saves');
    }
  };

  const getPlatformColor = (platform: string) => {
    const p = platform.toLowerCase();
    if (p.includes('youtube')) return 'bg-red-600';
    if (p.includes('tiktok')) return 'bg-[#00F2FE]';
    if (p.includes('instagram') || p.includes('reels')) return 'bg-gradient-to-r from-[#833AB4] via-[#FD1D1D] to-[#F56040]';
    if (p.includes('twitter')) return 'bg-[#1DA1F2]';
    return 'bg-[#9B5DE5]';
  };

  return (
    <div className="min-h-screen bg-[#0A0A0F] text-white flex flex-col overflow-y-auto overflow-x-hidden pb-20">
      {showConfetti && <Confetti recycle={false} numberOfPieces={200} />}
      
      {/* Onboarding Overlay */}
      <AnimatePresence>
        {showOnboarding && ideas.length > 0 && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center p-6"
          >
            <div className="max-w-sm w-full bg-[#13131A] rounded-3xl p-8 border border-white/10 text-center relative overflow-hidden">
              {/* Decorative background */}
              <div className="absolute -top-20 -right-20 w-40 h-40 bg-[#FF4D6D] rounded-full blur-[80px] opacity-20" />
              <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-[#06D6A0] rounded-full blur-[80px] opacity-20" />
              
              <div className="relative z-10">
                {onboardingStep === 0 && (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                    <div className="w-16 h-16 bg-[#06D6A0]/20 rounded-full flex items-center justify-center mx-auto mb-6">
                      <Bookmark className="w-8 h-8 text-[#06D6A0] fill-[#06D6A0]" />
                    </div>
                    <h3 className="font-display text-2xl font-bold mb-3">Swipe Right</h3>
                    <p className="text-[#8B8B9E] mb-8">Save the best ideas to your content calendar for later.</p>
                  </motion.div>
                )}
                
                {onboardingStep === 1 && (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                    <div className="w-16 h-16 bg-[#FFD166]/20 rounded-full flex items-center justify-center mx-auto mb-6">
                      <Star className="w-8 h-8 text-[#FFD166] fill-[#FFD166]" />
                    </div>
                    <h3 className="font-display text-2xl font-bold mb-3">Swipe Up</h3>
                    <p className="text-[#8B8B9E] mb-8">Super swipe to instantly generate a full viral script using AI.</p>
                  </motion.div>
                )}

                {onboardingStep === 2 && (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                    <div className="w-16 h-16 bg-[#FF4D6D]/20 rounded-full flex items-center justify-center mx-auto mb-6">
                      <X className="w-8 h-8 text-[#FF4D6D]" />
                    </div>
                    <h3 className="font-display text-2xl font-bold mb-3">Swipe Left</h3>
                    <p className="text-[#8B8B9E] mb-8">Skip ideas that don't fit your vibe. We'll learn what you like.</p>
                  </motion.div>
                )}

                <div className="flex gap-2 justify-center mb-8">
                  {[0, 1, 2].map(step => (
                    <div key={step} className={`h-1.5 rounded-full transition-all duration-300 ${step === onboardingStep ? 'w-6 bg-white' : 'w-2 bg-white/20'}`} />
                  ))}
                </div>

                <button 
                  onClick={() => {
                    if (onboardingStep < 2) {
                      setOnboardingStep(prev => prev + 1);
                    } else {
                      setShowOnboarding(false);
                      localStorage.setItem('onboardingComplete', 'true');
                    }
                  }}
                  className="w-full py-4 rounded-xl bg-white text-black font-bold text-lg hover:bg-white/90 transition-colors"
                >
                  {onboardingStep < 2 ? 'Next' : 'Start Swiping'}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Bar */}
      <div className="flex items-center justify-between p-6 z-10">
        <button onClick={() => navigate('/profile')} className="p-2 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 transition-colors">
          <Menu className="w-5 h-5 text-[#8B8B9E] pointer-events-none" />
        </button>
        <div className="flex flex-col items-center">
          <h1 className="font-display text-2xl font-bold tracking-tighter">
            DECKR <span className="text-[#FF4D6D]">🃏</span>
          </h1>
          <span className="text-xs text-[#8B8B9E]">{Math.max(0, (PLAN_LIMITS[profile?.plan as keyof typeof PLAN_LIMITS]?.swipesPerDay || 10) - swipedCount)} swipes left</span>
        </div>
        <div className="relative">
          <img src={profile?.avatarUrl || `https://i.pravatar.cc/150?u=${user?.uid}`} alt="Profile" className="w-10 h-10 rounded-full border-2 border-[#FF4D6D]" referrerPolicy="no-referrer" />
          <div className="absolute -top-1 -right-1 bg-[#FF4D6D] text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
            {swipedCount}
          </div>
        </div>
      </div>

      {/* Niche Pills */}
      <div className="flex gap-3 px-6 overflow-x-auto no-scrollbar pb-4 z-10">
        {profile?.niches?.map((niche: string) => (
          <div key={niche} className="px-4 py-1.5 rounded-full bg-white/10 border border-white/20 text-sm whitespace-nowrap font-medium">
            {niche}
          </div>
        ))}
      </div>

      {/* Card Stack Area */}
      <div className="relative w-full px-4 mt-4 mb-4 flex flex-col flex-grow">
        {loading && ideas.length === 0 ? (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-sm h-fit glass-card rounded-3xl flex flex-col items-center justify-center border border-white/10 p-8 mx-auto my-auto"
          >
            <div className="w-16 h-16 border-4 border-[#FF4D6D] border-t-transparent rounded-full animate-spin mb-4" />
            <p className="font-display text-xl font-bold text-white/80">Getting more ideas... 🎲</p>
          </motion.div>
        ) : ideas.length === 0 ? (
          <div className="text-center my-auto">
            {placeholderImage ? (
              <img src={placeholderImage} alt="Placeholder" className="w-64 h-64 rounded-2xl mb-6 mx-auto" referrerPolicy="no-referrer" />
            ) : (
              <div className="w-64 h-64 rounded-2xl bg-white/5 mb-6 mx-auto flex items-center justify-center">
                <span className="text-[#8B8B9E]">No ideas yet</span>
              </div>
            )}
            <p className="font-display text-2xl font-bold mb-2">No ideas found! 🎉</p>
            <p className="text-[#8B8B9E]">Update your profile to get fresh ideas</p>
          </div>
        ) : (
          <div className="relative w-full max-w-sm mx-auto h-fit">
            {ideas.slice(0, 3).reverse().map((idea, index) => {
              const isTop = index === ideas.slice(0, 3).length - 1;
              return (
                <div key={idea.title} className={cn("w-full h-fit", isTop ? "relative z-10" : "absolute top-0 left-0 z-0")}>
                  <TinderCard
                    className="w-full h-fit"
                    preventSwipe={['down']}
                    onSwipe={(dir) => handleSwipe(dir, idea)}
                    swipeRequirementType="velocity"
                    swipeThreshold={1}
                  >
                    <motion.div 
                      className="w-full h-fit glass-card rounded-3xl overflow-hidden flex flex-col shadow-[0_25px_60px_rgba(0,0,0,0.5)] border border-white/10 relative bg-[#13131A]"
                      style={{
                        scale: isTop ? 1 : 1 - ((ideas.slice(0, 3).length - 1 - index) * 0.05),
                        zIndex: index
                      }}
                      animate={{ scale: isTop ? 1 : 1 - ((ideas.slice(0, 3).length - 1 - index) * 0.05) }}
                      transition={{ type: "spring", stiffness: 300, damping: 20 }}
                    >
                      {/* Platform Strip */}
                      <div className={cn("h-2 w-full shrink-0", getPlatformColor(idea.platform))} />
                      
                      <div className="p-6 flex flex-col h-fit">
                        <div className="flex justify-between items-start mb-6">
                          <span className="text-xs font-bold uppercase tracking-wider text-white/60 bg-white/5 px-3 py-1 rounded-full">
                            {idea.platform}
                          </span>
                          
                          {PLAN_LIMITS[profile?.plan as keyof typeof PLAN_LIMITS]?.showViralScore ? (
                            <div className="flex items-center gap-2">
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (navigator.share) {
                                    navigator.share({
                                      title: idea.title,
                                      text: idea.hook,
                                    }).catch(console.error);
                                  }
                                }}
                                className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
                              >
                                <Share2 className="w-4 h-4 text-white pointer-events-none" />
                              </button>
                              <div className="flex items-center gap-1 bg-white/10 px-3 py-1 rounded-full border border-white/20 shadow-[0_0_15px_rgba(255,209,102,0.2)]">
                                <Flame className="w-3 h-3 text-[#FFD166] pointer-events-none" />
                                <span className="text-xs font-bold text-[#FFD166]">{idea.viralScore}% Viral</span>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (navigator.share) {
                                    navigator.share({
                                      title: idea.title,
                                      text: idea.hook,
                                    }).catch(console.error);
                                  }
                                }}
                                className="p-2 rounded-full bg-white/5 hover:bg-white/10 transition-colors"
                              >
                                <Share2 className="w-4 h-4 text-white pointer-events-none" />
                              </button>
                              <div className="flex items-center gap-1 bg-white/5 px-3 py-1 rounded-full border border-white/10">
                                <span className="text-xs font-bold text-[#8B8B9E]">🔒 Pro Score</span>
                              </div>
                            </div>
                          )}
                        </div>

                        <h2 className="font-display text-2xl sm:text-3xl font-bold leading-tight mb-3">
                          {idea.title}
                        </h2>

                        <div className="bg-[#FF4D6D]/10 border border-[#FF4D6D]/20 rounded-2xl p-4 mb-4 relative overflow-hidden w-full">
                          <div className="absolute top-0 left-0 w-1 h-full bg-[#FF4D6D]" />
                          <p className="text-[#FF4D6D] font-medium italic text-sm sm:text-base leading-relaxed break-words">
                            "{idea.hook}"
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-2 mt-auto">
                          <span className="text-xs bg-white/5 border border-white/10 px-3 py-1.5 rounded-lg text-white/80">
                            ⏱ {idea.duration}
                          </span>
                          <span className="text-xs bg-white/5 border border-white/10 px-3 py-1.5 rounded-lg text-white/80">
                            📊 {idea.competition} Comp
                          </span>
                          <span className="text-xs bg-white/5 border border-white/10 px-3 py-1.5 rounded-lg text-white/80">
                            🏷️ {idea.niche}
                          </span>
                        </div>
                      </div>
                    </motion.div>
                  </TinderCard>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex justify-center items-center gap-6 mb-4 z-10 relative shrink-0">
        <motion.button 
          whileTap={{ scale: 0.9 }}
          onClick={() => ideas.length > 0 && handleSwipe('left', ideas[0])}
          className="w-16 h-16 rounded-full bg-white/5 border border-white/10 flex items-center justify-center hover:bg-white/10 transition-colors shadow-lg"
        >
          <X className="w-8 h-8 text-[#FF4D6D] pointer-events-none" />
        </motion.button>
        
        <motion.button 
          whileTap={{ scale: 0.9 }}
          onClick={() => ideas.length > 0 && handleSwipe('up', ideas[0])}
          className="w-20 h-20 rounded-full bg-gradient-to-tr from-[#FFD166] to-[#FFA62B] flex items-center justify-center shadow-[0_0_30px_rgba(255,209,102,0.4)] hover:shadow-[0_0_50px_rgba(255,209,102,0.6)] transition-all"
        >
          <Star className="w-10 h-10 text-black fill-black pointer-events-none" />
        </motion.button>
        
        <motion.button 
          whileTap={{ scale: 0.9 }}
          onClick={() => ideas.length > 0 && handleSwipe('right', ideas[0])}
          className="w-16 h-16 rounded-full bg-white/5 border border-white/10 flex items-center justify-center hover:bg-white/10 transition-colors shadow-lg"
        >
          <Bookmark className="w-7 h-7 text-[#06D6A0] fill-[#06D6A0] pointer-events-none" />
        </motion.button>
      </div>

      <BottomNav />

      {/* Script Modal */}
      <AnimatePresence>
        {showScriptModal && (
          <motion.div 
            initial={{ opacity: 0, y: '100%' }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed inset-0 z-50 bg-[#0A0A0F] flex flex-col"
          >
            <div className="flex items-center justify-between p-6 border-b border-white/10 bg-[#13131A]">
              <h2 className="font-display text-xl font-bold flex items-center gap-2">
                ✨ {isGeneratingScript ? 'Generating Script...' : 'Your Script'}
              </h2>
              <button onClick={() => setShowScriptModal(false)} className="p-2 bg-white/10 rounded-full">
                <X className="w-5 h-5 pointer-events-none" />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 pb-32">
              {isGeneratingScript ? (
                <div className="flex flex-col items-center justify-center h-full gap-6">
                  <div className="w-20 h-20 border-4 border-[#FFD166] border-t-transparent rounded-full animate-spin" />
                  <p className="text-[#8B8B9E] animate-pulse">AI is writing your masterpiece...</p>
                </div>
              ) : generatedScript ? (
                <div className="max-w-2xl mx-auto space-y-8">
                  <div>
                    <textarea 
                      className="w-full font-display text-3xl font-bold mb-2 bg-transparent border-none focus:outline-none"
                      value={generatedScript.title}
                      onChange={(e) => setGeneratedScript({...generatedScript, title: e.target.value})}
                    />
                    <textarea 
                      className="w-full text-[#8B8B9E] bg-transparent border-none focus:outline-none"
                      value={generatedScript.description}
                      onChange={(e) => setGeneratedScript({...generatedScript, description: e.target.value})}
                    />
                    <div className="flex flex-wrap gap-2 mt-2">
                      <span className="text-xs bg-white/10 px-2 py-1 rounded text-[#8B8B9E]">{activeScriptIdea?.platform}</span>
                      {activeScriptIdea?.duration && (
                        <span className="text-xs bg-[#06D6A0]/10 px-2 py-1 rounded text-[#06D6A0]">{activeScriptIdea.duration}</span>
                      )}
                      {activeScriptIdea?.format && (
                        <span className="text-xs bg-[#9B5DE5]/10 px-2 py-1 rounded text-[#9B5DE5]">{activeScriptIdea.format}</span>
                      )}
                      {activeScriptIdea?.niche && (
                        <span className="text-xs bg-[#FFD166]/10 px-2 py-1 rounded text-[#FFD166]">{activeScriptIdea.niche}</span>
                      )}
                    </div>
                  </div>

                  <div className="space-y-6 relative">
                      <section>
                      <h3 className="text-xs font-bold text-[#FF4D6D] uppercase tracking-widest mb-3">🎣 Hook (First 3s)</h3>
                      <textarea 
                        className="w-full text-xl font-medium leading-relaxed bg-[#FF4D6D]/10 p-4 rounded-xl border border-[#FF4D6D]/20 text-white focus:outline-none focus:border-[#FF4D6D]"
                        value={generatedScript.hook}
                        onChange={(e) => setGeneratedScript({...generatedScript, hook: e.target.value})}
                      />
                    </section>

                    <section>
                      <h3 className="text-xs font-bold text-[#8B8B9E] uppercase tracking-widest mb-3">📖 Intro (0-30s)</h3>
                      <textarea 
                        className="w-full text-white/90 leading-relaxed bg-white/5 p-4 rounded-xl border border-white/10 focus:outline-none focus:border-[#06D6A0]"
                        value={generatedScript.intro}
                        onChange={(e) => setGeneratedScript({...generatedScript, intro: e.target.value})}
                      />
                    </section>

                    <section>
                      <h3 className="text-xs font-bold text-[#8B8B9E] uppercase tracking-widest mb-3">🎯 Main Content</h3>
                      <ul className="space-y-4">
                        {generatedScript.mainContent?.map((beat: string, i: number) => (
                          <li key={i} className="flex gap-4">
                            <span className="text-[#06D6A0] font-bold mt-4">{i+1}.</span>
                            <textarea 
                              className="flex-1 text-white/90 leading-relaxed bg-white/5 p-4 rounded-xl border border-white/10 focus:outline-none focus:border-[#06D6A0]"
                              value={beat}
                              onChange={(e) => {
                                const newContent = [...generatedScript.mainContent];
                                newContent[i] = e.target.value;
                                setGeneratedScript({...generatedScript, mainContent: newContent});
                              }}
                            />
                          </li>
                        ))}
                      </ul>
                    </section>

                    <section>
                      <h3 className="text-xs font-bold text-[#8B8B9E] uppercase tracking-widest mb-3">🔚 CTA + Outro</h3>
                      <textarea 
                        className="w-full text-white/90 leading-relaxed bg-white/5 p-4 rounded-xl border border-white/10 focus:outline-none focus:border-[#06D6A0]"
                        value={generatedScript.cta}
                        onChange={(e) => setGeneratedScript({...generatedScript, cta: e.target.value})}
                      />
                    </section>

                    <section>
                      <h3 className="text-xs font-bold text-[#8B8B9E] uppercase tracking-widest mb-3">🖼️ Thumbnail Idea</h3>
                      <p className="text-white/90 leading-relaxed italic border-l-2 border-[#FFD166] pl-4">{generatedScript.thumbnailIdea}</p>
                    </section>

                    <section>
                      <div className="flex flex-wrap gap-2">
                        {generatedScript.hashtags?.map((tag: string) => (
                          <span key={tag} className="text-sm text-[#9B5DE5]">{tag}</span>
                        ))}
                      </div>
                    </section>
                  </div>
                </div>
              ) : (
                <div className="text-center text-[#8B8B9E]">Failed to generate script.</div>
              )}
            </div>

            {/* Modal Actions */}
            {!isGeneratingScript && generatedScript && (
              <div className="fixed bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-[#0A0A0F] via-[#0A0A0F] to-transparent z-20">
                <div className="max-w-2xl mx-auto flex gap-4">
                  <button 
                    onClick={() => {
                      const shareUrl = `${window.location.origin}/share/${activeScriptIdea.id}`;
                      navigator.clipboard.writeText(shareUrl);
                      toast.success('Share link copied to clipboard!');
                    }}
                    className="flex-1 py-4 rounded-xl bg-[#9B5DE5] text-white font-bold hover:bg-[#8A4DC4] transition-colors"
                  >
                    Share Script
                  </button>
                  <button 
                    onClick={() => setShowScriptModal(false)}
                    className="flex-1 py-4 rounded-xl bg-[#06D6A0] text-black font-bold shadow-[0_0_20px_rgba(6,214,160,0.3)] hover:shadow-[0_0_30px_rgba(6,214,160,0.5)] transition-all"
                  >
                    Done
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
