export type World = {
  id: string;
  name: string;
  tagline: string;
  icon: string;
  categories: string[];
  gradient: string;
  accent: string;
};

export const WORLDS: World[] = [
  {
    id: 'grocery',
    name: 'SpeedMall Groceries',
    tagline: 'Fresh finds at market-beating prices, every aisle.',
    icon: 'ShoppingBasket',
    categories: ['groceries', 'food'],
    gradient: 'from-emerald-400 via-emerald-500 to-teal-600',
    accent: 'emerald',
  },
  {
    id: 'cars',
    name: 'SpeedMall Motors',
    tagline: 'Showroom deals on wheels.',
    icon: 'Car',
    categories: ['cars'],
    gradient: 'from-sky-400 via-blue-500 to-indigo-600',
    accent: 'sky',
  },
  {
    id: 'fashion',
    name: 'SpeedMall Fashion District',
    tagline: 'Runway looks, outlet prices.',
    icon: 'Shirt',
    categories: ['fashion'],
    gradient: 'from-rose-400 via-pink-500 to-fuchsia-600',
    accent: 'rose',
  },
];

export const AVATARS: { id: string; emoji: string; label: string }[] = [
  { id: 'sparkle', emoji: '😄', label: 'Sunny' },
  { id: 'cool', emoji: '😎', label: 'Cool' },
  { id: 'adventure', emoji: '🤠', label: 'Adventurer' },
  { id: 'genius', emoji: '🤓', label: 'Brainy' },
  { id: 'star', emoji: '🤩', label: 'Star' },
  { id: 'chill', emoji: '😌', label: 'Chill' },
  { id: 'hustler', emoji: '😤', label: 'Hustler' },
  { id: 'unicorn', emoji: '🦄', label: 'Unicorn' },
];

export const INTERESTS: { id: string; label: string; world: string; icon: string }[] = [
  { id: 'groceries', label: 'Groceries', world: 'grocery', icon: 'ShoppingBasket' },
  { id: 'food', label: 'Snacks & Gourmet', world: 'grocery', icon: 'UtensilsCrossed' },
  { id: 'cars', label: 'Cars', world: 'cars', icon: 'Car' },
  { id: 'fashion', label: 'Fashion', world: 'fashion', icon: 'Shirt' },
];

export function worldForInterests(interests: string[]): World {
  const match = WORLDS.find((w) => interests.some((i) => w.categories.includes(i)));
  return match ?? WORLDS[0];
}
