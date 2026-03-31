import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';

export default function SharePage() {
  const { scriptId } = useParams();
  const [script, setScript] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchScript = async () => {
      if (!scriptId) return;
      const scriptDoc = await getDoc(doc(db, 'scripts', scriptId));
      if (scriptDoc.exists()) {
        setScript(scriptDoc.data());
      }
      setLoading(false);
    };
    fetchScript();
  }, [scriptId]);

  if (loading) return <div className="text-white">Loading...</div>;
  if (!script) return <div className="text-white">Script not found.</div>;

  return (
    <div className="p-6 text-white max-w-2xl mx-auto">
      <h1 className="text-3xl font-bold mb-4">{script.title}</h1>
      <div className="space-y-4">
        <p><strong>Hook:</strong> {script.hook}</p>
        <p><strong>Intro:</strong> {script.intro}</p>
        <p><strong>Main Content:</strong></p>
        <ul>
          {script.mainContent?.map((beat: string, i: number) => <li key={i}>{beat}</li>)}
        </ul>
        <p><strong>CTA:</strong> {script.cta}</p>
      </div>
    </div>
  );
}
