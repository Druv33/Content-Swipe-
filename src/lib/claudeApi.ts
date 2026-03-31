import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
const cache = new Map<string, any[]>();

const retryWithBackoff = async <T>(fn: () => Promise<T>, retries = 5, delay = 2000): Promise<T> => {
  try {
    return await fn();
  } catch (error: any) {
    if (retries > 0 && error?.status === 'RESOURCE_EXHAUSTED') {
      console.warn(`Rate limit hit, retrying in ${delay}ms...`);
      await new Promise(resolve => setTimeout(resolve, delay));
      return retryWithBackoff(fn, retries - 1, delay * 2);
    }
    throw error;
  }
};

export const generateIdeas = async (niche: string, platforms: string[]) => {
  const cacheKey = `${niche}-${platforms.join(',')}`;
  if (cache.has(cacheKey)) return cache.get(cacheKey);

  const systemInstruction = `You are a viral content strategist specializing in helping creators find high-performing content ideas. Generate content ideas that are specific, attention-grabbing, and optimized for virality.`;

  const userPrompt = `Generate 10 unique content ideas for a ${niche} creator posting on ${platforms.join(', ')}.`;

  try {
    const response = await retryWithBackoff(() => ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: userPrompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              title: { type: Type.STRING },
              hook: { type: Type.STRING },
              platform: { type: Type.STRING },
              format: { type: Type.STRING },
              duration: { type: Type.STRING },
              viralScore: { type: Type.INTEGER },
              competition: { type: Type.STRING },
              niche: { type: Type.STRING },
              tags: { type: Type.ARRAY, items: { type: Type.STRING } }
            },
            required: ["id", "title", "hook", "platform", "format", "duration", "viralScore", "competition", "niche", "tags"]
          }
        }
      }
    }));

    const jsonStr = response.text?.trim() || "[]";
    const ideas = JSON.parse(jsonStr);
    cache.set(cacheKey, ideas);
    return ideas;
  } catch (error) {
    console.error("Error generating ideas:", error);
    throw error; // Re-throw to handle in UI
  }
};

export const generateScript = async (idea: any) => {
  const systemInstruction = `You are an expert YouTube/social media scriptwriter. Your scripts must be highly engaging, conversational, and optimized for retention.
  - Tone: Energetic, authentic, and relatable.
  - Pacing: Fast-paced, with quick transitions and punchy sentences, tailored to a video length of ${idea.duration}.
  - Structure: Start with a powerful hook, followed by a clear value proposition, engaging main content, and a strong, actionable Call to Action (CTA).
  - Output: Provide a viral-style title, a compelling description, hashtags, and the full script.`;

  const userPrompt = `Write a complete, ready-to-record script for this content idea:
Title: "${idea.title}"
Platform: "${idea.platform}"
Niche: "${idea.niche}"
Hook: "${idea.hook}"
Target Duration: "${idea.duration}"

Please ensure the script is structured to maximize viewer retention for a ${idea.duration} video and includes a clear, compelling CTA. Also provide a viral-style title, description, and hashtags.`;

  try {
    const response = await retryWithBackoff(() => ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: userPrompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            hook: { type: Type.STRING },
            intro: { type: Type.STRING },
            mainContent: { type: Type.ARRAY, items: { type: Type.STRING } },
            cta: { type: Type.STRING },
            hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
            thumbnailIdea: { type: Type.STRING }
          },
          required: ["title", "description", "hook", "intro", "mainContent", "cta", "hashtags", "thumbnailIdea"]
        }
      }
    }));

    const jsonStr = response.text?.trim() || "{}";
    return JSON.parse(jsonStr);
  } catch (error) {
    console.error("Error generating script:", error);
    throw error; // Re-throw to handle in UI
  }
};
