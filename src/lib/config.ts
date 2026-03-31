export const fetchNiches = async () => {
  // Simulate fetching from a backend or config
  return new Promise<{id: string, label: string}[]>((resolve) => {
    setTimeout(() => {
      resolve([
        { id: 'finance', label: 'Finance 💰' },
        { id: 'fitness', label: 'Fitness 💪' },
        { id: 'tech', label: 'Tech ⚡' },
        { id: 'fashion', label: 'Fashion 👗' },
        { id: 'food', label: 'Food 🍕' },
        { id: 'travel', label: 'Travel ✈️' },
        { id: 'motivation', label: 'Motivation 🔥' },
        { id: 'gaming', label: 'Gaming 🎮' },
        { id: 'beauty', label: 'Beauty 💄' },
        { id: 'business', label: 'Business 📈' },
        { id: 'parenting', label: 'Parenting 👶' },
        { id: 'education', label: 'Education 📚' },
        { id: 'comedy', label: 'Comedy 😂' },
        { id: 'lifestyle', label: 'Lifestyle ✨' },
      ]);
    }, 500);
  });
};
