import { motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { Check, X, Star, Zap, Crown } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../hooks/useAuth';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { doc, updateDoc } from 'firebase/firestore';

export default function Upgrade() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();

  const handleUpgrade = async (plan: string) => {
    if (!user) return;
    toast.success(`Processing ${plan} plan upgrade...`);
    
    try {
      const endDate = new Date();
      endDate.setMonth(endDate.getMonth() + 1);

      await updateDoc(doc(db, 'profiles', user.uid), {
        plan: plan.toLowerCase(),
        subscriptionEnd: endDate.toISOString()
      });

      toast.success(`Successfully upgraded to ${plan}! 🎉`);
      setTimeout(() => {
        navigate('/profile');
      }, 1500);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `profiles/${user.uid}`);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0F] text-white flex flex-col relative overflow-hidden pb-24">
      {/* Animated Background Mesh */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <motion.div 
          animate={{ 
            scale: [1, 1.2, 1],
            opacity: [0.2, 0.4, 0.2],
            x: [0, 50, 0],
            y: [0, -50, 0]
          }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-[10%] -left-[10%] w-[60vw] h-[60vw] rounded-full bg-[#9B5DE5] blur-[120px] opacity-20 mix-blend-screen"
        />
        <motion.div 
          animate={{ 
            scale: [1, 1.5, 1],
            opacity: [0.1, 0.3, 0.1],
            x: [0, -50, 0],
            y: [0, 50, 0]
          }}
          transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
          className="absolute bottom-[20%] -right-[20%] w-[70vw] h-[70vw] rounded-full bg-[#FFD166] blur-[150px] opacity-10 mix-blend-screen"
        />
      </div>

      <div className="p-6 pt-12 z-10 flex flex-col items-center text-center">
        <button 
          onClick={() => navigate(-1)}
          className="absolute top-6 left-6 p-2 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 transition-colors"
        >
          <X className="w-5 h-5 text-white" />
        </button>

        <h1 className="font-display text-4xl font-extrabold tracking-tighter mb-4 leading-tight">
          Unlock Your Full <br/>
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#9B5DE5] to-[#FF4D6D]">
            Creative Power
          </span>
        </h1>
        <p className="text-[#8B8B9E] text-lg max-w-xs mx-auto mb-12">
          Stop staring at a blank page. Generate 30 days of viral content in minutes.
        </p>

        <div className="w-full max-w-sm flex flex-col gap-6">
          {/* Free Plan */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card rounded-3xl p-6 border border-white/10 relative"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center">
                <span className="w-3 h-3 rounded-full bg-white/50" />
              </div>
              <h2 className="font-display text-2xl font-bold">Free</h2>
            </div>
            
            <div className="flex items-end gap-1 mb-6">
              <span className="font-display text-4xl font-bold">$0</span>
              <span className="text-[#8B8B9E] font-medium pb-1">/mo</span>
            </div>

            <ul className="space-y-3 mb-8 text-left">
              {[
                '10 Swipes per day',
                '1 Niche',
                '3 Scripts / month',
                'Basic Analytics'
              ].map((feature, i) => (
                <li key={i} className="flex items-center gap-3">
                  <div className="bg-white/10 p-1 rounded-full">
                    <Check className="w-3 h-3 text-white/50" />
                  </div>
                  <span className="text-white/70 font-medium">{feature}</span>
                </li>
              ))}
            </ul>

            {profile?.plan === 'free' || !profile?.plan ? (
              <button disabled className="w-full py-4 rounded-xl bg-[#06D6A0]/20 text-[#06D6A0] font-bold text-lg border border-[#06D6A0]/30 cursor-default flex items-center justify-center gap-2">
                <Check className="w-5 h-5" /> Active Plan
              </button>
            ) : (
              <button 
                onClick={() => handleUpgrade('free')}
                className="w-full py-4 rounded-xl bg-white/5 text-white/70 font-bold text-lg border border-white/10 hover:bg-white/10 transition-all active:scale-95"
              >
                Downgrade to Free
              </button>
            )}
          </motion.div>

          {/* Creator Plan */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className={`glass-card rounded-3xl p-6 border-2 relative ${profile?.plan === 'creator' ? 'border-[#06D6A0] shadow-[0_0_40px_rgba(6,214,160,0.2)]' : 'border-[#9B5DE5] shadow-[0_0_40px_rgba(155,93,229,0.2)]'}`}
          >
            {profile?.plan !== 'creator' && (
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-gradient-to-r from-[#9B5DE5] to-[#B5179E] text-white text-xs font-bold uppercase tracking-widest px-4 py-1.5 rounded-full shadow-lg">
                Most Popular
              </div>
            )}
            
            <div className="flex items-center gap-3 mb-4 mt-2">
              <Zap className="w-6 h-6 text-[#9B5DE5]" />
              <h2 className="font-display text-2xl font-bold">Creator</h2>
            </div>
            
            <div className="flex items-end gap-1 mb-6">
              <span className="font-display text-4xl font-bold">$12</span>
              <span className="text-[#8B8B9E] font-medium pb-1">/mo</span>
            </div>

            <ul className="space-y-3 mb-8 text-left">
              {[
                'Unlimited Swipes',
                '3 Niches',
                '30-Day Calendar',
                '5 Scripts / month',
                'Viral Score Unlocked'
              ].map((feature, i) => (
                <li key={i} className="flex items-center gap-3">
                  <div className="bg-[#06D6A0]/20 p-1 rounded-full">
                    <Check className="w-3 h-3 text-[#06D6A0]" />
                  </div>
                  <span className="text-white/90 font-medium">{feature}</span>
                </li>
              ))}
            </ul>

            {profile?.plan === 'creator' ? (
              <button disabled className="w-full py-4 rounded-xl bg-[#06D6A0]/20 text-[#06D6A0] font-bold text-lg border border-[#06D6A0]/30 cursor-default flex items-center justify-center gap-2">
                <Check className="w-5 h-5" /> Active Plan
              </button>
            ) : (
              <button 
                onClick={() => handleUpgrade('creator')}
                className="w-full py-4 rounded-xl bg-gradient-to-r from-[#9B5DE5] to-[#B5179E] text-white font-bold text-lg shadow-[0_0_20px_rgba(155,93,229,0.4)] hover:shadow-[0_0_30px_rgba(155,93,229,0.6)] transition-all active:scale-95"
              >
                {profile?.plan === 'pro' ? 'Downgrade to Creator' : 'Get Creator'}
              </button>
            )}
          </motion.div>

          {/* Pro Plan */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className={`glass-card rounded-3xl p-6 border-2 relative ${profile?.plan === 'pro' ? 'border-[#06D6A0] shadow-[0_0_40px_rgba(6,214,160,0.2)]' : 'border-white/10'}`}
          >
            <div className="flex items-center gap-3 mb-4">
              <Crown className="w-6 h-6 text-[#FFD166]" />
              <h2 className="font-display text-2xl font-bold">Pro</h2>
            </div>
            
            <div className="flex items-end gap-1 mb-6">
              <span className="font-display text-4xl font-bold">$29</span>
              <span className="text-[#8B8B9E] font-medium pb-1">/mo</span>
            </div>

            <ul className="space-y-3 mb-8 text-left">
              {[
                'Everything in Creator',
                'Unlimited Niches',
                '90-Day Calendar',
                'Unlimited Scripts',
                'Thumbnail Ideas & Hashtags'
              ].map((feature, i) => (
                <li key={i} className="flex items-center gap-3">
                  <div className="bg-[#FFD166]/20 p-1 rounded-full">
                    <Check className="w-3 h-3 text-[#FFD166]" />
                  </div>
                  <span className="text-white/90 font-medium">{feature}</span>
                </li>
              ))}
            </ul>

            {profile?.plan === 'pro' ? (
              <button disabled className="w-full py-4 rounded-xl bg-[#06D6A0]/20 text-[#06D6A0] font-bold text-lg border border-[#06D6A0]/30 cursor-default flex items-center justify-center gap-2">
                <Check className="w-5 h-5" /> Active Plan
              </button>
            ) : (
              <button 
                onClick={() => handleUpgrade('pro')}
                className="w-full py-4 rounded-xl bg-white/10 text-white font-bold text-lg border border-white/20 hover:bg-white/20 transition-all active:scale-95"
              >
                Get Pro
              </button>
            )}
          </motion.div>
        </div>

        <div className="mt-8 flex items-center justify-center gap-4 text-xs text-[#8B8B9E] font-medium">
          <span className="flex items-center gap-1"><Check className="w-3 h-3" /> Cancel anytime</span>
          <span className="flex items-center gap-1"><Check className="w-3 h-3" /> Instant access</span>
        </div>
      </div>
    </div>
  );
}
