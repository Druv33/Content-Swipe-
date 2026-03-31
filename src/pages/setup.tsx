import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../hooks/useAuth';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { doc, updateDoc } from 'firebase/firestore';
import { cn } from '../lib/utils';
import { generateIdeas } from '../lib/claudeApi';
import toast from 'react-hot-toast';
import { fetchNiches } from '../lib/config';

const PLATFORMS = [
  { id: 'youtube', label: 'YouTube' },
  { id: 'reels', label: 'Instagram Reels' },
  { id: 'tiktok', label: 'TikTok' },
  { id: 'shorts', label: 'YouTube Shorts' },
  { id: 'linkedin', label: 'LinkedIn' },
  { id: 'twitter', label: 'Twitter/X' },
];

const FREQUENCIES = [
  { id: 'daily', label: 'Daily' },
  { id: '3-4x', label: '3-4x/week' },
  { id: '1-2x', label: '1-2x/week' },
  { id: 'starting', label: 'Just starting' },
];

export default function Setup() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const [step, setStep] = useState(1);
  const [niches, setNiches] = useState<{id: string, label: string}[]>([]);
  const [selectedNiches, setSelectedNiches] = useState<string[]>([]);
  const [customNiche, setCustomNiche] = useState('');
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([]);
  const [frequency, setFrequency] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isLoadingNiches, setIsLoadingNiches] = useState(true);

  useEffect(() => {
    fetchNiches().then(data => {
      setNiches(data);
      setIsLoadingNiches(false);
    });
  }, []);

  const handleAddCustomNiche = () => {
    if (!customNiche.trim()) return;
    const newNiche = { id: customNiche.toLowerCase().replace(/\s+/g, '-'), label: customNiche.trim() };
    setNiches([...niches, newNiche]);
    setSelectedNiches([...selectedNiches, newNiche.label]);
    setCustomNiche('');
  };

  const handleNext = () => {
    if (step === 1 && selectedNiches.length === 0) {
      toast.error('Please select at least one niche');
      return;
    }
    if (step === 2 && selectedPlatforms.length === 0) {
      toast.error('Please select at least one platform');
      return;
    }
    setStep(s => s + 1);
  };

  const handleSubmit = async () => {
    if (!frequency) {
      toast.error('Please select a posting frequency');
      return;
    }

    if (!user) return;
    setIsGenerating(true);

    try {
      const finalNiches = [...selectedNiches];

      // Update profile
      await updateDoc(doc(db, 'profiles', user.uid), {
        niches: finalNiches,
        platforms: selectedPlatforms,
        postingFrequency: frequency,
      });

      // Pre-generate ideas in background
      toast.success('Profile setup complete! Generating your first ideas...', { icon: '🎲' });
      
      setTimeout(() => {
        navigate('/swipe');
      }, 1500);

    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `profiles/${user.uid}`);
      setIsGenerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0F] text-white flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-md glass-card rounded-3xl p-8 relative overflow-hidden">
        
        {/* Progress Bar */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-white/10">
          <motion.div 
            className="h-full bg-[#FF4D6D]"
            initial={{ width: '33%' }}
            animate={{ width: `${(step / 3) * 100}%` }}
          />
        </div>

        <div className="text-center mb-8 mt-4">
          <span className="text-[#8B8B9E] text-sm font-bold tracking-widest uppercase">Step {step} of 3</span>
        </div>

        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="flex flex-col gap-6"
            >
              <h2 className="font-display text-3xl font-bold text-center">What do you create?</h2>
              
              {isLoadingNiches ? (
                <div className="flex justify-center py-8">
                  <div className="animate-pulse text-[#8B8B9E]">Loading niches...</div>
                </div>
              ) : (
                <div className="flex flex-wrap gap-3 justify-center">
                  {niches.map(niche => (
                    <button
                      key={niche.id}
                      onClick={() => {
                        if (selectedNiches.includes(niche.label)) {
                          setSelectedNiches(selectedNiches.filter(n => n !== niche.label));
                        } else {
                          const plan = profile?.plan || 'free';
                          const limit = plan === 'pro' ? Infinity : plan === 'creator' ? 3 : 1;
                          if (selectedNiches.length >= limit) {
                            toast(`Your plan is limited to ${limit} niche${limit > 1 ? 's' : ''}. Upgrade for more!`, { icon: '🔒' });
                          } else {
                            setSelectedNiches([...selectedNiches, niche.label]);
                          }
                        }
                      }}
                      className={cn(
                        "px-4 py-2 rounded-full text-sm font-medium transition-all border",
                        selectedNiches.includes(niche.label) 
                          ? "bg-[#FF4D6D] border-[#FF4D6D] text-white shadow-[0_0_15px_rgba(255,77,109,0.4)]" 
                          : "bg-white/5 border-white/10 text-[#8B8B9E] hover:bg-white/10"
                      )}
                    >
                      {niche.label}
                    </button>
                  ))}
                </div>
              )}

              <div className="mt-4 flex gap-2">
                <input 
                  type="text"
                  placeholder="Or type custom niche..."
                  value={customNiche}
                  onChange={(e) => setCustomNiche(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddCustomNiche()}
                  className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-[#8B8B9E] focus:outline-none focus:border-[#FF4D6D] transition-colors"
                />
                <button 
                  onClick={handleAddCustomNiche}
                  disabled={!customNiche.trim()}
                  className="px-4 py-3 bg-white/10 rounded-xl font-bold disabled:opacity-50 hover:bg-white/20 transition-colors"
                >
                  Add
                </button>
              </div>

              <button 
                onClick={handleNext}
                className="w-full py-4 rounded-xl bg-white text-black font-bold text-lg mt-4 hover:bg-gray-200 transition-colors"
              >
                Continue →
              </button>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="flex flex-col gap-6"
            >
              <h2 className="font-display text-3xl font-bold text-center">Which platforms do you post on?</h2>
              
              <div className="flex flex-col gap-3">
                {PLATFORMS.map(platform => (
                  <button
                    key={platform.id}
                    onClick={() => {
                      if (selectedPlatforms.includes(platform.label)) {
                        setSelectedPlatforms(selectedPlatforms.filter(p => p !== platform.label));
                      } else {
                        setSelectedPlatforms([...selectedPlatforms, platform.label]);
                      }
                    }}
                    className={cn(
                      "px-6 py-4 rounded-xl text-left font-medium transition-all border flex items-center justify-between",
                      selectedPlatforms.includes(platform.label) 
                        ? "bg-[#9B5DE5]/20 border-[#9B5DE5] text-white" 
                        : "bg-white/5 border-white/10 text-[#8B8B9E] hover:bg-white/10"
                    )}
                  >
                    {platform.label}
                    {selectedPlatforms.includes(platform.label) && <span className="text-[#9B5DE5]">✓</span>}
                  </button>
                ))}
              </div>

              <button 
                onClick={handleNext}
                className="w-full py-4 rounded-xl bg-white text-black font-bold text-lg mt-4 hover:bg-gray-200 transition-colors"
              >
                Continue →
              </button>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="flex flex-col gap-6"
            >
              <h2 className="font-display text-3xl font-bold text-center">How often do you post?</h2>
              
              <div className="flex flex-col gap-3">
                {FREQUENCIES.map(freq => (
                  <button
                    key={freq.id}
                    onClick={() => setFrequency(freq.label)}
                    className={cn(
                      "px-6 py-4 rounded-xl text-left font-medium transition-all border flex items-center justify-between",
                      frequency === freq.label 
                        ? "bg-[#06D6A0]/20 border-[#06D6A0] text-white" 
                        : "bg-white/5 border-white/10 text-[#8B8B9E] hover:bg-white/10"
                    )}
                  >
                    {freq.label}
                    {frequency === freq.label && <span className="text-[#06D6A0]">✓</span>}
                  </button>
                ))}
              </div>

              <button 
                onClick={handleSubmit}
                disabled={isGenerating}
                className="w-full py-4 rounded-xl bg-gradient-to-r from-[#FF4D6D] to-[#FF758C] text-white font-bold text-lg mt-4 shadow-[0_0_30px_rgba(255,77,109,0.3)] hover:shadow-[0_0_50px_rgba(255,77,109,0.5)] transition-all flex items-center justify-center gap-2 disabled:opacity-70"
              >
                {isGenerating ? (
                  <span className="animate-pulse">Setting up...</span>
                ) : (
                  <>Generate My Ideas →</>
                )}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
