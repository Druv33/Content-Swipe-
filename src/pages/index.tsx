import { motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { signInWithGoogle } from '../lib/firebase';
import { useState, useEffect } from 'react';

export default function Landing() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  useEffect(() => {
    if (user) {
      navigate('/swipe');
    }
  }, [user, navigate]);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    try {
      await signInWithGoogle();
      navigate('/setup');
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoggingIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0F] text-white flex flex-col relative overflow-hidden">
      {/* Animated Background Mesh */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <motion.div 
          animate={{ 
            scale: [1, 1.2, 1],
            opacity: [0.3, 0.5, 0.3],
            x: [0, 50, 0],
            y: [0, -50, 0]
          }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -top-[20%] -left-[10%] w-[70vw] h-[70vw] rounded-full bg-[#FF4D6D] blur-[120px] opacity-30 mix-blend-screen"
        />
        <motion.div 
          animate={{ 
            scale: [1, 1.5, 1],
            opacity: [0.2, 0.4, 0.2],
            x: [0, -50, 0],
            y: [0, 50, 0]
          }}
          transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-[40%] -right-[20%] w-[80vw] h-[80vw] rounded-full bg-[#9B5DE5] blur-[150px] opacity-20 mix-blend-screen"
        />
      </div>

      <div className="flex-1 flex flex-col items-center justify-center z-10 px-6 max-w-md mx-auto w-full">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center"
        >
          <h1 className="font-display text-6xl font-extrabold tracking-tighter mb-2">
            DECKR <span className="text-[#FF4D6D]">🃏</span>
          </h1>
          <p className="text-[#8B8B9E] text-lg font-medium mb-6">
            Tinder for Content Ideas
          </p>
          <p className="text-white/80 text-xl leading-relaxed mb-12 max-w-[280px] mx-auto">
            Swipe your way to 30 days of viral content. In 2 minutes.
          </p>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3, duration: 0.5 }}
          className="w-full"
        >
          <button 
            onClick={handleLogin}
            disabled={isLoggingIn}
            className="w-full py-4 rounded-2xl bg-gradient-to-r from-[#FF4D6D] to-[#FF758C] text-white font-bold text-lg shadow-[0_0_40px_rgba(255,77,109,0.4)] hover:shadow-[0_0_60px_rgba(255,77,109,0.6)] transition-all active:scale-95 flex items-center justify-center gap-2"
          >
            {isLoggingIn ? (
              <span className="animate-pulse">Connecting...</span>
            ) : (
              <>Start Swiping — It's Free</>
            )}
          </button>
          <p className="text-center text-[#8B8B9E] text-sm mt-4">
            No credit card required • 10 free swipes/day
          </p>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
          className="mt-16 flex items-center gap-3 bg-white/5 backdrop-blur-md py-2 px-4 rounded-full border border-white/10"
        >
          <div className="flex -space-x-2">
            {[1,2,3].map(i => (
              <img key={i} src={`https://i.pravatar.cc/100?img=${i+10}`} className="w-8 h-8 rounded-full border-2 border-[#0A0A0F]" alt="avatar" referrerPolicy="no-referrer" />
            ))}
          </div>
          <span className="text-xs font-medium text-white/80">Loved by 10,000+ creators</span>
        </motion.div>
      </div>
    </div>
  );
}
