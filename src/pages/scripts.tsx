import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../hooks/useAuth';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, query, where, getDocs, orderBy, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import BottomNav from '../components/UI/BottomNav';
import { FileText, Search, Copy, Lock, X, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { cn } from '../lib/utils';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { generateScript } from '../lib/claudeApi';

export default function Scripts() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [scripts, setScripts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedScript, setSelectedScript] = useState<any>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    if (!user) return;

    const fetchScripts = async () => {
      try {
        const q = query(collection(db, 'scripts'), where('userId', '==', user.uid), orderBy('createdAt', 'desc'));
        const querySnapshot = await getDocs(q);
        const fetchedScripts = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setScripts(fetchedScripts);
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, 'scripts');
      } finally {
        setLoading(false);
      }
    };

    fetchScripts();
  }, [user]);

  const filteredScripts = scripts.filter(s => 
    s.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
    s.platform.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleCopy = (script: any) => {
    navigator.clipboard.writeText(JSON.stringify(script, null, 2));
    toast.success('Script copied to clipboard!');
  };

  const handleDeleteScript = async (scriptId: string) => {
    try {
      await deleteDoc(doc(db, 'scripts', scriptId));
      setScripts(scripts.filter(s => s.id !== scriptId));
      toast.success('Script deleted!');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `scripts/${scriptId}`);
    }
  };

  const handleGenerateScript = async (script: any) => {
    setIsGenerating(true);
    toast('Generating your script...', { style: { background: '#FFD166', color: '#000' } });
    
    try {
      const generated = await generateScript(script);
      if (generated) {
        const updatedScript = {
          ...script,
          hook: generated.hook || '',
          intro: generated.intro || '',
          mainContent: Array.isArray(generated.mainContent) ? generated.mainContent : [generated.mainContent || ''],
          cta: generated.cta || '',
          hashtags: Array.isArray(generated.hashtags) ? generated.hashtags : [generated.hashtags || ''],
          thumbnailIdea: generated.thumbnailIdea || ''
        };
        
        await updateDoc(doc(db, 'scripts', script.id), {
          hook: updatedScript.hook,
          intro: updatedScript.intro,
          mainContent: updatedScript.mainContent,
          cta: updatedScript.cta,
          hashtags: updatedScript.hashtags,
          thumbnailIdea: updatedScript.thumbnailIdea
        });
        
        setScripts(scripts.map(s => s.id === script.id ? updatedScript : s));
        setSelectedScript(updatedScript);
        toast.success('Script generated successfully!', { style: { background: '#9B5DE5', color: '#fff' } });
      }
    } catch (error: any) {
      console.error(error);
      if (error?.status === 'RESOURCE_EXHAUSTED') {
        toast.error('Rate limit exceeded. Please wait a moment and try again.');
      } else {
        toast.error('Failed to generate script.');
      }
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0F] text-white pb-24">
      {/* Header */}
      <div className="p-6 pb-4 sticky top-0 bg-[#0A0A0F]/80 backdrop-blur-xl z-20 border-b border-white/10">
        <h1 className="font-display text-3xl font-bold flex items-center gap-2 mb-6">
          <FileText className="w-8 h-8 text-[#FFD166]" />
          Scripts
        </h1>

        <div className="relative">
          <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-[#8B8B9E]" />
          <input 
            type="text" 
            placeholder="Search scripts..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-xl pl-12 pr-4 py-3 text-white placeholder-[#8B8B9E] focus:outline-none focus:border-[#FFD166] transition-colors"
          />
        </div>
      </div>

      {/* Script List */}
      <div className="p-6 flex flex-col gap-4">
        {loading ? (
          <div className="flex justify-center py-20">
            <div className="w-10 h-10 border-4 border-[#FFD166] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filteredScripts.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-[#8B8B9E] text-lg">No scripts found.</p>
            <p className="text-white/60 mt-2">Super-swipe (⭐) an idea to generate a script!</p>
          </div>
        ) : (
          filteredScripts.map((script, index) => {
            const plan = profile?.plan || 'free';
            const limit = plan === 'pro' ? Infinity : plan === 'creator' ? 5 : 3;
            const isLocked = index >= limit;

            return (
              <motion.div
                key={script.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className={cn(
                  "glass-card rounded-2xl p-5 border border-white/10 relative overflow-hidden",
                  isLocked && "opacity-80"
                )}
              >
                {isLocked && (
                  <div className="absolute inset-0 bg-black/60 backdrop-blur-sm z-10 flex flex-col items-center justify-center p-6 text-center">
                    <Lock className="w-8 h-8 text-[#9B5DE5] mb-2" />
                    <h3 className="font-display text-lg font-bold mb-1">Pro Feature</h3>
                    <p className="text-sm text-white/80 mb-4">
                      {plan === 'free' ? 'Free users can only view 3 scripts.' : 'Creator plan users can view 5 scripts.'}
                    </p>
                    <button 
                      onClick={() => navigate('/upgrade')}
                      className="px-6 py-2 rounded-xl bg-gradient-to-r from-[#9B5DE5] to-[#B5179E] text-white font-bold text-sm shadow-[0_0_20px_rgba(155,93,229,0.4)]"
                    >
                      Upgrade to Pro →
                    </button>
                  </div>
                )}

                <div className={cn(isLocked && "blur-sm")}>
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex flex-wrap gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-white/60 bg-white/5 px-2 py-1 rounded">
                        {script.platform}
                      </span>
                      {script.duration && (
                        <span className="text-xs font-bold uppercase tracking-wider text-[#06D6A0] bg-[#06D6A0]/10 px-2 py-1 rounded">
                          {script.duration}
                        </span>
                      )}
                      {script.format && (
                        <span className="text-xs font-bold uppercase tracking-wider text-[#9B5DE5] bg-[#9B5DE5]/10 px-2 py-1 rounded">
                          {script.format}
                        </span>
                      )}
                      {script.niche && (
                        <span className="text-xs font-bold uppercase tracking-wider text-[#FFD166] bg-[#FFD166]/10 px-2 py-1 rounded">
                          {script.niche}
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-[#8B8B9E]">
                      {script.createdAt ? format(new Date(script.createdAt.seconds ? script.createdAt.seconds * 1000 : script.createdAt), 'MMM d, yyyy') : 'Recently'}
                    </span>
                  </div>

                  <h3 className="font-display text-xl font-bold leading-tight mb-4 line-clamp-2">
                    {script.title}
                  </h3>

                  <div className="bg-white/5 rounded-xl p-3 mb-4">
                    <p className={cn("text-sm italic line-clamp-2", script.hook ? "text-white/80" : "text-[#8B8B9E]")}>
                      {script.hook ? `"${script.hook}"` : "Script not generated yet. Click to generate."}
                    </p>
                  </div>

                  <div className="flex justify-between items-center mt-auto">
                    <button 
                      onClick={() => !isLocked && setSelectedScript(script)}
                      className="text-[#FFD166] text-sm font-bold hover:underline"
                    >
                      View Full Script →
                    </button>
                    <div className="flex items-center gap-2">
                      {script.hook || (script.mainContent && script.mainContent.length > 0) ? (
                        <button 
                          onClick={() => !isLocked && handleCopy(script)}
                          className="p-2 bg-white/5 rounded-lg hover:bg-white/10 transition-colors"
                          title="Copy Script"
                        >
                          <Copy className="w-4 h-4 text-white/80" />
                        </button>
                      ) : null}
                      <button 
                        onClick={() => !isLocked && handleDeleteScript(script.id)}
                        className="p-2 bg-white/5 rounded-lg hover:bg-[#FF4D6D]/20 transition-colors group"
                        title="Delete Script"
                      >
                        <Trash2 className="w-4 h-4 text-white/80 group-hover:text-[#FF4D6D]" />
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })
        )}
      </div>

      <BottomNav />

      {/* Script Modal */}
      <AnimatePresence>
        {selectedScript && (
          <motion.div 
            initial={{ opacity: 0, y: '100%' }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed inset-0 z-50 bg-[#0A0A0F] flex flex-col"
          >
            <div className="flex items-center justify-between p-6 border-b border-white/10 bg-[#13131A]">
              <h2 className="font-display text-xl font-bold flex items-center gap-2">
                ✨ Your Script
              </h2>
              <button onClick={() => setSelectedScript(null)} className="p-2 bg-white/10 rounded-full">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 pb-32">
              <div className="max-w-2xl mx-auto space-y-8">
                <div>
                  <h1 className="font-display text-3xl font-bold mb-2">{selectedScript.title}</h1>
                  <div className="flex flex-wrap gap-2">
                    <span className="text-xs bg-white/10 px-2 py-1 rounded text-[#8B8B9E]">{selectedScript.platform}</span>
                    {selectedScript.duration && (
                      <span className="text-xs bg-[#06D6A0]/10 px-2 py-1 rounded text-[#06D6A0]">{selectedScript.duration}</span>
                    )}
                    {selectedScript.format && (
                      <span className="text-xs bg-[#9B5DE5]/10 px-2 py-1 rounded text-[#9B5DE5]">{selectedScript.format}</span>
                    )}
                    {selectedScript.niche && (
                      <span className="text-xs bg-[#FFD166]/10 px-2 py-1 rounded text-[#FFD166]">{selectedScript.niche}</span>
                    )}
                  </div>
                </div>

                <div className="space-y-6">
                  {!selectedScript.hook && (!selectedScript.mainContent || selectedScript.mainContent.length === 0) ? (
                    <div className="flex flex-col items-center justify-center py-12 text-center">
                      <div className="w-16 h-16 bg-[#FFD166]/10 rounded-full flex items-center justify-center mb-4">
                        <FileText className="w-8 h-8 text-[#FFD166]" />
                      </div>
                      <h3 className="font-display text-xl font-bold mb-2">Script Not Generated Yet</h3>
                      <p className="text-[#8B8B9E] mb-8 max-w-md">
                        This idea has been saved, but the full script hasn't been generated. Click below to generate it now.
                      </p>
                      <button
                        onClick={() => handleGenerateScript(selectedScript)}
                        disabled={isGenerating}
                        className="px-8 py-4 rounded-xl bg-gradient-to-r from-[#FFD166] to-[#FF9F1C] text-black font-bold shadow-[0_0_20px_rgba(255,209,102,0.3)] hover:shadow-[0_0_30px_rgba(255,209,102,0.5)] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                      >
                        {isGenerating ? (
                          <>
                            <div className="w-5 h-5 border-2 border-black border-t-transparent rounded-full animate-spin" />
                            Generating...
                          </>
                        ) : (
                          <>
                            ✨ Generate Script
                          </>
                        )}
                      </button>
                    </div>
                  ) : (
                    <>
                      <section>
                        <h3 className="text-xs font-bold text-[#FF4D6D] uppercase tracking-widest mb-3">🎣 Hook (First 3s)</h3>
                        <p className="text-xl font-medium leading-relaxed bg-[#FF4D6D]/10 p-4 rounded-xl border border-[#FF4D6D]/20">
                          {selectedScript.hook}
                        </p>
                      </section>

                      <section>
                        <h3 className="text-xs font-bold text-[#8B8B9E] uppercase tracking-widest mb-3">📖 Intro (0-30s)</h3>
                        <p className="text-white/90 leading-relaxed">{selectedScript.intro}</p>
                      </section>

                      <section>
                        <h3 className="text-xs font-bold text-[#8B8B9E] uppercase tracking-widest mb-3">🎯 Main Content</h3>
                        <ul className="space-y-4">
                          {selectedScript.mainContent?.map((beat: string, i: number) => (
                            <li key={i} className="flex gap-4 bg-white/5 p-4 rounded-xl">
                              <span className="text-[#06D6A0] font-bold">{i+1}.</span>
                              <span className="text-white/90 leading-relaxed">{beat}</span>
                            </li>
                          ))}
                        </ul>
                      </section>

                      <section>
                        <h3 className="text-xs font-bold text-[#8B8B9E] uppercase tracking-widest mb-3">🔚 CTA + Outro</h3>
                        <p className="text-white/90 leading-relaxed bg-white/5 p-4 rounded-xl">{selectedScript.cta}</p>
                      </section>

                      {selectedScript.thumbnailIdea && (
                        <section>
                          <h3 className="text-xs font-bold text-[#8B8B9E] uppercase tracking-widest mb-3">🖼️ Thumbnail Idea</h3>
                          <p className="text-white/90 leading-relaxed italic border-l-2 border-[#FFD166] pl-4">{selectedScript.thumbnailIdea}</p>
                        </section>
                      )}

                      {selectedScript.hashtags && (
                        <section>
                          <div className="flex flex-wrap gap-2">
                            {selectedScript.hashtags?.map((tag: string) => (
                              <span key={tag} className="text-sm text-[#9B5DE5]">{tag}</span>
                            ))}
                          </div>
                        </section>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="fixed bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-[#0A0A0F] via-[#0A0A0F] to-transparent z-20">
              <div className="max-w-2xl mx-auto flex gap-4">
                {selectedScript.hook || (selectedScript.mainContent && selectedScript.mainContent.length > 0) ? (
                  <button 
                    onClick={() => handleCopy(selectedScript)}
                    className="flex-1 py-4 rounded-xl bg-white/10 text-white font-bold hover:bg-white/20 transition-colors"
                  >
                    Copy Script
                  </button>
                ) : null}
                <button 
                  onClick={() => setSelectedScript(null)}
                  className="flex-1 py-4 rounded-xl bg-[#06D6A0] text-black font-bold shadow-[0_0_20px_rgba(6,214,160,0.3)] hover:shadow-[0_0_30px_rgba(6,214,160,0.5)] transition-all"
                >
                  Done
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
