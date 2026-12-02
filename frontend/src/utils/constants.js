export const BRAND_NAME = import.meta.env.VITE_APP_NAME || 'LAAVIYA';
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

export const NAV_LINKS = [
  { label: 'Home', path: '/' },
  { label: 'Shop', path: '/shop' },
  { label: 'Kurtis', path: '/shop?category=kurtis' },
  { label: 'Co-ord Sets', path: '/shop?category=co-ord-sets' },
  { label: 'Maxi Dresses', path: '/shop?category=maxi-dresses' },
  { label: 'About', path: '/about' },
  { label: 'Contact', path: '/contact' },
];

export const SIGNATURE_CATEGORIES = [
  {
    id: 'kurtis',
    slug: 'kurtis',
    title: 'Kurtis',
    subtitle: 'Hand-finished silhouettes',
    description: 'Breathable cottons, chanderi blends, and delicate tonal embroidery crafted for effortless daily grace.',
    image: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=800&q=80',
  },
  {
    id: 'coord-sets',
    slug: 'co-ord-sets',
    title: 'Co-ord Sets',
    subtitle: 'Tailored modern pairings',
    description: 'Structured yet fluid two-piece ensembles designed for warm afternoons, travel, and intimate gatherings.',
    image: 'https://images.unsplash.com/photo-1485968579580-b6d095142e6e?w=800&q=80',
  },
  {
    id: 'maxi-dresses',
    slug: 'maxi-dresses',
    title: 'Maxi Dresses',
    subtitle: 'Flowing heritage drapes',
    description: 'Floor-grazing silhouettes in muted earth palettes with understated pleating and artisanal detailing.',
    image: 'https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?w=800&q=80',
  },
];

export const SIZES_ORDER = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL'];

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'featured', label: 'Featured' },
  { value: 'name_asc', label: 'Name: A–Z' },
];

export const TESTIMONIALS = [
  {
    id: 1,
    initials: 'P.S.',
    name: 'Priya S.',
    location: 'Bengaluru',
    rating: 5,
    text: 'The fabric quality is absolutely stunning. The Chanderi kurti drapes beautifully and the earth tones are exactly as shown.',
  },
  {
    id: 2,
    initials: 'A.M.',
    name: 'Ananya M.',
    location: 'Mumbai',
    rating: 5,
    text: 'LAAVIYA pieces feel truly thoughtful. Wore the co-ord set to a family lunch and received so many compliments on the subtle details.',
  },
  {
    id: 3,
    initials: 'R.K.',
    name: 'Ritu K.',
    location: 'Delhi',
    rating: 5,
    text: 'Finally a brand that understands refined Indian dressing. The packaging, the fabric notes, everything speaks of genuine care.',
  },
];

export const WHY_LAAVIYA = [
  {
    icon: '◈',
    title: 'Artisanal Craft',
    description: 'Each piece is finished by skilled artisans using hand-selected fabrics sourced from trusted Indian weavers.',
  },
  {
    icon: '◇',
    title: 'Conscious Materials',
    description: 'Natural fibres, low-impact dyes, and responsible sourcing practices across every collection.',
  },
  {
    icon: '◉',
    title: 'Precision Fit',
    description: 'Tailored for the Indian silhouette with size-inclusive measurements and detailed garment specifications.',
  },
  {
    icon: '◈',
    title: 'Effortless Returns',
    description: '15-day hassle-free returns with door pickup across India and no questions asked.',
  },
];

export const CONTACT_INFO = {
  email: 'hello@laaviya.com',
  phone: '+91 98765 43210',
  address: 'LAAVIYA Atelier, Bengaluru, Karnataka – 560001',
  hours: 'Mon–Sat, 10 AM – 6 PM IST',
  instagram: 'https://instagram.com/laaviya',
};

export const BRAND_PALETTE = [
  { name: 'Deep Chocolate Brown', hex: '#301A0D' },
  { name: 'Champagne Beige', hex: '#CDB295' },
  { name: 'Warm Ivory', hex: '#F7F1E8' },
  { name: 'Soft Sand', hex: '#E7D8C6' },
  { name: 'Muted Mocha', hex: '#76513A' },
  { name: 'Warm Charcoal', hex: '#29221D' },
];
