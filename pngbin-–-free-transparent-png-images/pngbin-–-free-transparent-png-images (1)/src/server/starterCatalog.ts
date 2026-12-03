import fs from 'fs';
import sharp from 'sharp';
import {
  CATEGORY_THUMBS_DIR,
  ORIGINALS_DIR,
  THUMBNAILS_DIR,
  VECTORS_DIR,
  VECTOR_PREVIEWS_DIR,
  ensureStorageDirs,
  resolveSafeAssetPath,
} from './imageProcessor.ts';

export interface StarterCategorySeed {
  id: string;
  name: string;
  slug: string;
  description: string;
  thumbnail: string;
  seoTitle: string;
  seoDescription: string;
  sortOrder: number;
  accentColor: string;
  svgInner: string;
}

export interface StarterImageSeed {
  id: string;
  title: string;
  slug: string;
  description: string;
  categoryId: string;
  categorySlug: string;
  categoryName: string;
  tags: string[];
  altText: string;
  seoTitle: string;
  seoDescription: string;
  isFeatured: boolean;
  downloads: number;
  imagePath: string;
  thumbnailPath: string;
  width: number;
  height: number;
  fileSize: number;
  fileType: string;
  svg: string;
}

export interface StarterVectorSeed {
  id: string;
  title: string;
  slug: string;
  description: string;
  format: 'SVG';
  filePath: string;
  previewPath: string;
  originalFilename: string;
  categoryId: string;
  categorySlug: string;
  categoryName: string;
  tags: string[];
  fileSize: number;
  softwareNote: string;
  seoTitle: string;
  seoDescription: string;
  downloads: number;
}

const RAW_CATEGORIES: Array<Omit<StarterCategorySeed, 'thumbnail'>> = [
  {
    id: 'cat-islamic',
    name: 'Islamic PNG',
    slug: 'islamic',
    description: 'High-resolution transparent Islamic architecture, crescent moons, calligraphy, and lanterns.',
    seoTitle: 'Free Islamic Transparent PNG Images | PNGbin',
    seoDescription: 'Download free transparent Islamic PNG images including mosques, lanterns, crescents, and geometric ornaments.',
    sortOrder: 1,
    accentColor: '#2563EB',
    svgInner: `<g transform="translate(512,512)">
      <defs><linearGradient id="g1" x1="0" y1="-1" x2="0" y2="1"><stop offset="0%" stop-color="#F59E0B"/><stop offset="100%" stop-color="#D97706"/></linearGradient></defs>
      <path d="M-210 190 H210 V240 H-210 Z" fill="#0F172A"/>
      <path d="M-160 190 V40 C-160 -90 160 -90 160 40 V190 Z" fill="#1E3A8A"/>
      <path d="M-110 190 V75 C-110 -15 110 -15 110 75 V190 Z" fill="#2563EB"/>
      <path d="M-40 190 V110 C-40 68 40 68 40 110 V190 Z" fill="#F8FAFC"/>
      <rect x="-200" y="-40" width="32" height="230" rx="6" fill="#0F172A"/>
      <rect x="168" y="-40" width="32" height="230" rx="6" fill="#0F172A"/>
      <path d="M-208 -40 L-184 -105 L-160 -40 Z" fill="url(#g1)"/>
      <path d="M160 -40 L184 -105 L208 -40 Z" fill="url(#g1)"/>
      <path d="M0 -180 A64 64 0 1 0 58 -92 A48 48 0 1 1 0 -180 Z" fill="url(#g1)"/>
      <circle cx="0" cy="-220" r="14" fill="#F59E0B"/>
    </g>`,
  },
  {
    id: 'cat-nature',
    name: 'Nature PNG',
    slug: 'nature',
    description: 'Botanical leaves, forests, mountain peaks, clouds, and natural elements with clean cutouts.',
    seoTitle: 'Free Nature Transparent PNG Images | PNGbin',
    seoDescription: 'Browse transparent Nature PNG cutouts including botanical leaves, trees, mountains, and skies.',
    sortOrder: 2,
    accentColor: '#16A34A',
    svgInner: `<g transform="translate(512,512)">
      <path d="M0 240 C-180 180 -240 -40 -60 -230 C110 -190 240 10 150 180 C110 235 45 250 0 240 Z" fill="#16A34A"/>
      <path d="M0 240 C-95 160 -120 -30 -35 -195 C60 -155 130 10 90 175 Z" fill="#22C55E" fill-opacity="0.55"/>
      <path d="M-8 270 C-6 120 -12 -60 -50 -205" stroke="#DCFCE7" stroke-width="14" stroke-linecap="round" fill="none"/>
      <path d="M-12 110 L-120 35 M-14 20 L-115 -65 M-10 70 L105 -5 M-14 -25 L85 -105" stroke="#DCFCE7" stroke-width="10" stroke-linecap="round" fill="none"/>
    </g>`,
  },
  {
    id: 'cat-animals',
    name: 'Animals PNG',
    slug: 'animals',
    description: 'Cleanly isolated wildlife, pets, and geometric animal illustrations ready for design layouts.',
    seoTitle: 'Free Animals Transparent PNG Images | PNGbin',
    seoDescription: 'Download high-resolution transparent Animal PNGs for posters, presentations, and creative artwork.',
    sortOrder: 3,
    accentColor: '#EA580C',
    svgInner: `<g transform="translate(512,512)">
      <polygon points="-170,-210 -65,-90 -185,-30" fill="#EA580C"/>
      <polygon points="170,-210 65,-90 185,-30" fill="#C2410C"/>
      <polygon points="-185,-30 0,-110 185,-30 0,210" fill="#F97316"/>
      <polygon points="-185,-30 0,40 0,210" fill="#FB923C"/>
      <polygon points="185,-30 0,40 0,210" fill="#EA580C"/>
      <polygon points="-75,110 0,210 75,110 0,145" fill="#FFF7ED"/>
      <circle cx="-68" cy="-15" r="16" fill="#0F172A"/>
      <circle cx="68" cy="-15" r="16" fill="#0F172A"/>
      <polygon points="-24,185 24,185 0,218" fill="#0F172A"/>
    </g>`,
  },
  {
    id: 'cat-birds',
    name: 'Birds PNG',
    slug: 'birds',
    description: 'Flying doves, kingfishers, eagles, and songbirds with feather-clean transparent backgrounds.',
    seoTitle: 'Free Birds Transparent PNG Images | PNGbin',
    seoDescription: 'Free transparent Bird PNG images for flyers, invitations, and editorial illustrations.',
    sortOrder: 4,
    accentColor: '#0284C7',
    svgInner: `<g transform="translate(512,512)">
      <path d="M-210 140 C-140 10 -10 -120 140 -140 C80 -20 60 80 -40 150 C-100 185 -165 180 -210 140 Z" fill="#0284C7"/>
      <path d="M-120 -60 C-240 -170 -200 -250 -40 -170 C20 -140 70 -90 100 -45 Z" fill="#38BDF8"/>
      <path d="M120 -135 C175 -140 220 -115 240 -85 L155 -75 Z" fill="#F59E0B"/>
      <path d="M-70 70 C-20 115 45 95 75 35 C20 50 -35 55 -70 70 Z" fill="#F97316"/>
      <circle cx="135" cy="-102" r="11" fill="#0F172A"/>
    </g>`,
  },
  {
    id: 'cat-flowers',
    name: 'Flowers PNG',
    slug: 'flowers',
    description: 'Lotus blossoms, roses, floral wreaths, and botanical bouquets isolated on alpha backgrounds.',
    seoTitle: 'Free Flowers Transparent PNG Images | PNGbin',
    seoDescription: 'Download transparent Flower PNG cutouts including roses, lotus blossoms, and floral frames.',
    sortOrder: 5,
    accentColor: '#E11D48',
    svgInner: `<g transform="translate(512,512)">
      <path d="M0 -230 C75 -130 75 10 0 90 C-75 10 -75 -130 0 -230 Z" fill="#E11D48"/>
      <path d="M-190 -90 C-95 -140 10 -65 10 75 C-90 70 -175 10 -190 -90 Z" fill="#FB7185"/>
      <path d="M190 -90 C95 -140 -10 -65 -10 75 C90 70 175 10 190 -90 Z" fill="#FB7185"/>
      <path d="M-230 60 C-125 0 -20 30 0 130 C-105 155 -195 125 -230 60 Z" fill="#FDA4AF"/>
      <path d="M230 60 C125 0 20 30 0 130 C105 155 195 125 230 60 Z" fill="#FDA4AF"/>
      <ellipse cx="0" cy="145" rx="140" ry="38" fill="#16A34A"/>
      <circle cx="0" cy="35" r="28" fill="#F59E0B"/>
    </g>`,
  },
  {
    id: 'cat-people',
    name: 'People PNG',
    slug: 'people',
    description: 'Modern character silhouettes, avatar cutouts, and team illustrations for presentations.',
    seoTitle: 'Free People Transparent PNG Images | PNGbin',
    seoDescription: 'Free transparent People PNG figures and modern character cutouts for websites and slide decks.',
    sortOrder: 6,
    accentColor: '#2563EB',
    svgInner: `<g transform="translate(512,512)">
      <circle cx="0" cy="-120" r="78" fill="#0F172A"/>
      <circle cx="0" cy="-115" r="62" fill="#FDE68A"/>
      <path d="M-155 210 C-155 75 -95 15 0 15 C95 15 155 75 155 210 Z" fill="#2563EB"/>
      <path d="M-45 15 L0 85 L45 15 Z" fill="#FFFFFF"/>
      <path d="M-62 -132 C-45 -188 55 -192 64 -128 C35 -148 -30 -150 -62 -132 Z" fill="#0F172A"/>
    </g>`,
  },
  {
    id: 'cat-business',
    name: 'Business PNG',
    slug: 'business',
    description: 'Growth charts, briefcases, handshakes, and corporate presentation graphics.',
    seoTitle: 'Free Business Transparent PNG Images | PNGbin',
    seoDescription: 'Download clean Business PNG icons, charts, and corporate graphics with transparent backgrounds.',
    sortOrder: 7,
    accentColor: '#0F172A',
    svgInner: `<g transform="translate(512,512)">
      <rect x="-195" y="130" width="65" height="90" rx="12" fill="#94A3B8"/>
      <rect x="-100" y="60" width="65" height="160" rx="12" fill="#3B82F6"/>
      <rect x="-5" y="-20" width="65" height="240" rx="12" fill="#2563EB"/>
      <rect x="90" y="-120" width="65" height="340" rx="12" fill="#0F172A"/>
      <path d="M-175 65 L-55 -20 L35 -90 L165 -190" stroke="#F59E0B" stroke-width="20" stroke-linecap="round" fill="none"/>
      <polygon points="180,-215 120,-195 170,-145" fill="#F59E0B"/>
    </g>`,
  },
  {
    id: 'cat-technology',
    name: 'Technology PNG',
    slug: 'technology',
    description: 'Devices, laptops, smartphones, microchips, and sleek isometric tech assets.',
    seoTitle: 'Free Technology Transparent PNG Images | PNGbin',
    seoDescription: 'Free transparent Technology PNG mockups, laptops, phones, and UI hardware graphics.',
    sortOrder: 8,
    accentColor: '#2563EB',
    svgInner: `<g transform="translate(512,512)">
      <rect x="-210" y="-155" width="420" height="260" rx="24" fill="#0F172A"/>
      <rect x="-188" y="-133" width="376" height="216" rx="12" fill="#1E293B"/>
      <rect x="-150" y="-95" width="160" height="24" rx="6" fill="#2563EB"/>
      <rect x="-150" y="-50" width="290" height="16" rx="6" fill="#64748B"/>
      <rect x="-150" y="-18" width="230" height="16" rx="6" fill="#475569"/>
      <circle cx="120" cy="35" r="36" fill="#F59E0B"/>
      <path d="M-250 118 H250 L225 162 H-225 Z" fill="#CBD5E1"/>
    </g>`,
  },
  {
    id: 'cat-food',
    name: 'Food PNG',
    slug: 'food',
    description: 'Artisan coffee, pastries, fresh fruit, and culinary plates with crisp transparent edges.',
    seoTitle: 'Free Food Transparent PNG Images | PNGbin',
    seoDescription: 'Download transparent Food PNG images for restaurant menus, flyers, and recipe blogs.',
    sortOrder: 9,
    accentColor: '#D97706',
    svgInner: `<g transform="translate(512,512)">
      <ellipse cx="0" cy="140" rx="220" ry="52" fill="#E2E8F0"/>
      <ellipse cx="0" cy="128" rx="175" ry="38" fill="#FFFFFF"/>
      <path d="M-135 -45 H135 V55 C135 125 75 155 0 155 C-75 155 -135 125 -135 55 Z" fill="#0F172A"/>
      <path d="M135 -15 C195 -15 200 75 128 85" stroke="#0F172A" stroke-width="26" fill="none" stroke-linecap="round"/>
      <ellipse cx="0" cy="-45" rx="135" ry="34" fill="#92400E"/>
      <ellipse cx="0" cy="-45" rx="95" ry="20" fill="#FDE68A" fill-opacity="0.75"/>
      <path d="M-45 -110 C-65 -155 -15 -175 -35 -215 M15 -115 C-5 -160 45 -180 25 -220" stroke="#94A3B8" stroke-width="12" stroke-linecap="round" fill="none"/>
    </g>`,
  },
  {
    id: 'cat-objects',
    name: 'Objects PNG',
    slug: 'objects',
    description: 'Everyday studio objects, cameras, clocks, headphones, and stationery cutouts.',
    seoTitle: 'Free Objects Transparent PNG Images | PNGbin',
    seoDescription: 'Browse transparent Object PNGs including cameras, headphones, books, and studio props.',
    sortOrder: 10,
    accentColor: '#334155',
    svgInner: `<g transform="translate(512,512)">
      <rect x="-95" y="-170" width="190" height="55" rx="16" fill="#334155"/>
      <rect x="-220" y="-120" width="440" height="280" rx="34" fill="#0F172A"/>
      <circle cx="145" cy="-65" r="20" fill="#F59E0B"/>
      <circle cx="-10" cy="20" r="105" fill="#1E293B" stroke="#CBD5E1" stroke-width="18"/>
      <circle cx="-10" cy="20" r="64" fill="#2563EB"/>
      <circle cx="15" cy="-5" r="20" fill="#93C5FD"/>
    </g>`,
  },
  {
    id: 'cat-vehicles',
    name: 'Vehicles PNG',
    slug: 'vehicles',
    description: 'Sleek automobiles, bicycles, planes, and transport vectors with transparent backgrounds.',
    seoTitle: 'Free Vehicles Transparent PNG Images | PNGbin',
    seoDescription: 'Download transparent Vehicle PNG graphics including cars, planes, and modern transport.',
    sortOrder: 11,
    accentColor: '#2563EB',
    svgInner: `<g transform="translate(512,512)">
      <path d="M-230 60 L-190 -45 C-170 -95 -110 -120 -35 -120 H85 C145 -120 190 -70 225 15 L250 55 V105 H-240 V60 Z" fill="#2563EB"/>
      <path d="M-145 -35 L-110 -95 H70 L130 -35 Z" fill="#DBEAFE"/>
      <circle cx="-135" cy="110" r="56" fill="#0F172A"/>
      <circle cx="-135" cy="110" r="24" fill="#CBD5E1"/>
      <circle cx="145" cy="110" r="56" fill="#0F172A"/>
      <circle cx="145" cy="110" r="24" fill="#CBD5E1"/>
      <rect x="200" y="32" width="38" height="22" rx="8" fill="#F59E0B"/>
    </g>`,
  },
  {
    id: 'cat-sports',
    name: 'Sports PNG',
    slug: 'sports',
    description: 'Gold trophies, medals, athletic gear, and championship badges with clean transparency.',
    seoTitle: 'Free Sports Transparent PNG Images | PNGbin',
    seoDescription: 'Free transparent Sports PNG assets including gold trophies, balls, and awards.',
    sortOrder: 12,
    accentColor: '#F59E0B',
    svgInner: `<g transform="translate(512,512)">
      <path d="M-140 -170 H140 V-30 C140 70 75 130 0 130 C-75 130 -140 70 -140 -30 Z" fill="#F59E0B"/>
      <path d="M-140 -135 C-215 -135 -225 -20 -135 -10 M140 -135 C215 -135 225 -20 135 -10" stroke="#D97706" stroke-width="24" fill="none"/>
      <rect x="-26" y="125" width="52" height="80" fill="#D97706"/>
      <rect x="-110" y="195" width="220" height="44" rx="10" fill="#0F172A"/>
      <polygon points="0,-115 18,-65 70,-65 28,-32 44,18 0,-12 -44,18 -28,-32 -70,-65 -18,-65" fill="#FEF3C7"/>
    </g>`,
  },
  {
    id: 'cat-festival',
    name: 'Festival PNG',
    slug: 'festival',
    description: 'Celebration lanterns, fireworks, confetti bursts, and seasonal holiday decorations.',
    seoTitle: 'Free Festival Transparent PNG Images | PNGbin',
    seoDescription: 'Download transparent Festival PNGs including lanterns, banners, and holiday ornaments.',
    sortOrder: 13,
    accentColor: '#F59E0B',
    svgInner: `<g transform="translate(512,512)">
      <line x1="0" y1="-255" x2="0" y2="-180" stroke="#0F172A" stroke-width="10"/>
      <polygon points="0,-185 95,-110 75,115 0,170 -75,115 -95,-110" fill="#F59E0B"/>
      <polygon points="0,-155 60,-95 48,95 0,138 -48,95 -60,-95" fill="#FEF3C7"/>
      <circle cx="0" cy="-10" r="34" fill="#F97316"/>
      <rect x="-35" y="168" width="70" height="28" rx="8" fill="#0F172A"/>
      <line x1="0" y1="196" x2="0" y2="248" stroke="#D97706" stroke-width="10"/>
    </g>`,
  },
  {
    id: 'cat-education',
    name: 'Education PNG',
    slug: 'education',
    description: 'Graduation caps, stacked books, globes, and academic graphics for learning platforms.',
    seoTitle: 'Free Education Transparent PNG Images | PNGbin',
    seoDescription: 'Free transparent Education PNG images including books, graduation caps, and school icons.',
    sortOrder: 14,
    accentColor: '#2563EB',
    svgInner: `<g transform="translate(512,512)">
      <polygon points="0,-175 235,-75 0,25 -235,-75" fill="#0F172A"/>
      <path d="M-125 -25 V80 C-125 130 125 130 125 80 V-25 L0 28 Z" fill="#1E293B"/>
      <line x1="185" y1="-55" x2="185" y2="90" stroke="#F59E0B" stroke-width="14"/>
      <circle cx="185" cy="102" r="20" fill="#F59E0B"/>
      <rect x="-155" y="145" width="310" height="58" rx="12" fill="#2563EB"/>
      <rect x="-135" y="160" width="270" height="28" rx="6" fill="#FFFFFF"/>
    </g>`,
  },
  {
    id: 'cat-logo',
    name: 'Logo PNG',
    slug: 'logo',
    description: 'Abstract geometric emblems, monograms, and modern brand marks on transparent backgrounds.',
    seoTitle: 'Free Logo Transparent PNG Images | PNGbin',
    seoDescription: 'Download clean geometric Logo PNG marks, shields, and vector-crisp badges for free.',
    sortOrder: 15,
    accentColor: '#2563EB',
    svgInner: `<g transform="translate(512,512)">
      <polygon points="0,-220 190,-110 190,110 0,220 -190,110 -190,-110" fill="#0F172A"/>
      <polygon points="0,-150 130,-75 130,75 0,150 -130,75 -130,-75" fill="#2563EB"/>
      <polygon points="0,-82 72,-40 72,40 0,82 -72,40 -72,-40" fill="#FFFFFF"/>
      <circle cx="0" cy="0" r="26" fill="#F59E0B"/>
    </g>`,
  },
  {
    id: 'cat-cartoon',
    name: 'Cartoon PNG',
    slug: 'cartoon',
    description: 'Playful character mascots, stickers, and expressive comic elements with crisp outlines.',
    seoTitle: 'Free Cartoon Transparent PNG Images | PNGbin',
    seoDescription: 'Free transparent Cartoon PNG stickers, mascots, and playful illustrations.',
    sortOrder: 16,
    accentColor: '#8B5CF6',
    svgInner: `<g transform="translate(512,512)">
      <circle cx="0" cy="0" r="195" fill="#FACC15" stroke="#0F172A" stroke-width="16"/>
      <circle cx="-68" cy="-42" r="26" fill="#0F172A"/>
      <circle cx="68" cy="-42" r="26" fill="#0F172A"/>
      <circle cx="-58" cy="-50" r="9" fill="#FFFFFF"/>
      <circle cx="78" cy="-50" r="9" fill="#FFFFFF"/>
      <path d="M-85 38 C-55 120 55 120 85 38 Z" fill="#EF4444" stroke="#0F172A" stroke-width="14"/>
    </g>`,
  },
  {
    id: 'cat-decorative',
    name: 'Decorative PNG',
    slug: 'decorative',
    description: 'Ornamental frames, dividers, ribbons, and golden borders ready for invitations and print.',
    seoTitle: 'Free Decorative Transparent PNG Images | PNGbin',
    seoDescription: 'Download transparent Decorative PNG borders, ribbons, and corner flourishes.',
    sortOrder: 17,
    accentColor: '#D97706',
    svgInner: `<g transform="translate(512,512)">
      <rect x="-195" y="-195" width="390" height="390" rx="28" fill="none" stroke="#D97706" stroke-width="22"/>
      <rect x="-155" y="-155" width="310" height="310" rx="16" fill="none" stroke="#0F172A" stroke-width="10"/>
      <circle cx="-195" cy="-195" r="34" fill="#F59E0B"/>
      <circle cx="195" cy="-195" r="34" fill="#F59E0B"/>
      <circle cx="-195" cy="195" r="34" fill="#F59E0B"/>
      <circle cx="195" cy="195" r="34" fill="#F59E0B"/>
      <polygon points="0,-90 90,0 0,90 -90,0" fill="#2563EB" fill-opacity="0.16" stroke="#2563EB" stroke-width="10"/>
    </g>`,
  },
  {
    id: 'cat-background',
    name: 'Background PNG',
    slug: 'background',
    description: 'Layered transparent abstract waves, light streaks, and overlay textures for compositions.',
    seoTitle: 'Free Background Transparent PNG Overlays | PNGbin',
    seoDescription: 'Free transparent Background PNG overlays, abstract waves, and gradient ribbons.',
    sortOrder: 18,
    accentColor: '#2563EB',
    svgInner: `<g transform="translate(512,512)">
      <path d="M-240 120 C-140 -90 -20 -90 60 30 C130 135 200 100 240 -80 L240 175 C140 230 -90 220 -240 120 Z" fill="#2563EB" fill-opacity="0.82"/>
      <path d="M-220 20 C-110 -150 20 -120 110 10 C175 100 225 65 245 -130 L245 -20 C165 140 45 120 -45 25 C-120 -55 -175 -15 -220 20 Z" fill="#38BDF8" fill-opacity="0.72"/>
      <circle cx="-135" cy="-135" r="46" fill="#F59E0B" fill-opacity="0.85"/>
    </g>`,
  },
  {
    id: 'cat-3d',
    name: '3D PNG',
    slug: '3d',
    description: 'Crisp isometric 3D cubes, spheres, UI blocks, and dimensional renders with transparent backgrounds.',
    seoTitle: 'Free 3D Transparent PNG Images | PNGbin',
    seoDescription: 'Download high-resolution 3D Transparent PNG shapes, cubes, and isometric renders.',
    sortOrder: 19,
    accentColor: '#2563EB',
    svgInner: `<g transform="translate(512,512)">
      <polygon points="0,-225 195,-112 0,0 -195,-112" fill="#60A5FA"/>
      <polygon points="-195,-112 0,0 0,225 -195,112" fill="#2563EB"/>
      <polygon points="195,-112 0,0 0,225 195,112" fill="#1E3A8A"/>
      <circle cx="0" cy="-112" r="42" fill="#F59E0B"/>
    </g>`,
  },
  {
    id: 'cat-other',
    name: 'Other PNG',
    slug: 'other',
    description: 'Miscellaneous transparent PNG utilities, stamps, arrows, and UI callout graphics.',
    seoTitle: 'Free Miscellaneous Transparent PNG Images | PNGbin',
    seoDescription: 'Explore stamps, seals, arrows, and utility transparent PNG graphics on PNGbin.',
    sortOrder: 20,
    accentColor: '#0F172A',
    svgInner: `<g transform="translate(512,512)">
      <circle cx="0" cy="0" r="195" fill="none" stroke="#0F172A" stroke-width="20" stroke-dasharray="28 16"/>
      <circle cx="0" cy="0" r="145" fill="#EFF6FF" stroke="#2563EB" stroke-width="12"/>
      <path d="M-55 8 L-12 52 L75 -45" stroke="#2563EB" stroke-width="26" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    </g>`,
  },
];

const IMAGE_TITLES: Record<string, { title: string; slug: string; tags: string[]; featured: boolean; downloads: number }> = {
  'cat-islamic': {
    title: 'Golden Crescent Mosque Silhouette Transparent PNG',
    slug: 'mosque-transparent-png',
    tags: ['mosque', 'islamic', 'crescent', 'ramadan', 'eid', 'architecture'],
    featured: true,
    downloads: 1840,
  },
  'cat-nature': {
    title: 'Emerald Botanical Monstera Leaf PNG',
    slug: 'emerald-botanical-leaf-png',
    tags: ['leaf', 'botanical', 'nature', 'green', 'foliage'],
    featured: true,
    downloads: 1290,
  },
  'cat-animals': {
    title: 'Geometric Origami Fox Illustration PNG',
    slug: 'geometric-origami-fox-png',
    tags: ['fox', 'animal', 'origami', 'wildlife', 'geometric'],
    featured: false,
    downloads: 940,
  },
  'cat-birds': {
    title: 'Flying Blue Kingfisher Bird Cutout PNG',
    slug: 'flying-blue-kingfisher-bird-png',
    tags: ['bird', 'kingfisher', 'flying', 'wings', 'feather'],
    featured: false,
    downloads: 785,
  },
  'cat-flowers': {
    title: 'Blooming Crimson Lotus Blossom PNG',
    slug: 'crimson-lotus-blossom-png',
    tags: ['lotus', 'flower', 'blossom', 'floral', 'petal'],
    featured: true,
    downloads: 1520,
  },
  'cat-people': {
    title: 'Modern Studio Designer Avatar Cutout PNG',
    slug: 'studio-designer-avatar-png',
    tags: ['avatar', 'person', 'profile', 'character', 'team'],
    featured: false,
    downloads: 640,
  },
  'cat-business': {
    title: 'Corporate Growth Bar Chart & Arrow PNG',
    slug: 'corporate-growth-bar-chart-png',
    tags: ['chart', 'growth', 'business', 'finance', 'analytics'],
    featured: false,
    downloads: 1120,
  },
  'cat-technology': {
    title: 'Minimal Dark Studio Laptop Mockup PNG',
    slug: 'studio-laptop-mockup-png',
    tags: ['laptop', 'device', 'technology', 'computer', 'mockup'],
    featured: true,
    downloads: 1630,
  },
  'cat-food': {
    title: 'Artisan Espresso Cup & Saucer PNG',
    slug: 'artisan-espresso-cup-png',
    tags: ['coffee', 'espresso', 'cup', 'cafe', 'drink'],
    featured: false,
    downloads: 870,
  },
  'cat-objects': {
    title: 'Classic Studio Mirrorless Camera PNG',
    slug: 'studio-mirrorless-camera-png',
    tags: ['camera', 'photography', 'lens', 'object', 'studio'],
    featured: false,
    downloads: 910,
  },
  'cat-vehicles': {
    title: 'Cobalt Electric Sedan Profile Cutout PNG',
    slug: 'cobalt-electric-sedan-png',
    tags: ['car', 'vehicle', 'electric', 'sedan', 'transport'],
    featured: false,
    downloads: 720,
  },
  'cat-sports': {
    title: 'Championship Gold Trophy Cup PNG',
    slug: 'championship-gold-trophy-png',
    tags: ['trophy', 'award', 'gold', 'sports', 'winner'],
    featured: true,
    downloads: 1410,
  },
  'cat-festival': {
    title: 'Glowing Golden Festive Lantern PNG',
    slug: 'golden-festive-lantern-png',
    tags: ['lantern', 'festival', 'celebration', 'lamp', 'holiday'],
    featured: true,
    downloads: 1350,
  },
  'cat-education': {
    title: 'Graduation Cap & Academic Book PNG',
    slug: 'graduation-cap-book-png',
    tags: ['graduation', 'education', 'book', 'school', 'academic'],
    featured: false,
    downloads: 830,
  },
  'cat-logo': {
    title: 'Hexagonal Cobalt Brand Emblem PNG',
    slug: 'hexagonal-cobalt-emblem-png',
    tags: ['logo', 'emblem', 'badge', 'hexagon', 'brand'],
    featured: false,
    downloads: 690,
  },
  'cat-cartoon': {
    title: 'Cheerful Comic Smiley Sticker PNG',
    slug: 'comic-smiley-sticker-png',
    tags: ['cartoon', 'smiley', 'sticker', 'emoji', 'comic'],
    featured: false,
    downloads: 760,
  },
  'cat-decorative': {
    title: 'Golden Ornamental Corner Frame PNG',
    slug: 'golden-ornamental-frame-png',
    tags: ['frame', 'border', 'ornament', 'gold', 'decorative'],
    featured: false,
    downloads: 1050,
  },
  'cat-background': {
    title: 'Translucent Cobalt Abstract Wave Overlay PNG',
    slug: 'cobalt-abstract-wave-overlay-png',
    tags: ['wave', 'abstract', 'overlay', 'gradient', 'background'],
    featured: false,
    downloads: 980,
  },
  'cat-3d': {
    title: 'Isometric Blue 3D Cube Render PNG',
    slug: 'isometric-blue-3d-cube-png',
    tags: ['3d', 'cube', 'isometric', 'render', 'geometry'],
    featured: true,
    downloads: 1480,
  },
  'cat-other': {
    title: 'Verified Approval Stamp Seal PNG',
    slug: 'verified-approval-stamp-png',
    tags: ['stamp', 'verified', 'checkmark', 'badge', 'seal'],
    featured: false,
    downloads: 615,
  },
};

const RAW_STARTER_VECTORS: Array<{
  id: string;
  title: string;
  slug: string;
  description: string;
  categoryId: string;
  categorySlug: string;
  categoryName: string;
  tags: string[];
  softwareNote: string;
  downloads: number;
  svgInner: string;
}> = [
  {
    id: 'vec-islamic-arch-01',
    title: 'Islamic Geometric Arch Mandala Vector',
    slug: 'islamic-geometric-arch-mandala-vector',
    description:
      'Editable geometric Islamic arch and golden star mandala vector. Scalable to any print dimension and ready for CorelDRAW, Adobe Illustrator, and laser-cutting templates.',
    categoryId: 'cat-islamic',
    categorySlug: 'islamic',
    categoryName: 'Islamic PNG',
    tags: ['islamic', 'arch', 'mandala', 'geometric', 'vector', 'coreldraw'],
    softwareNote: 'Scalable SVG · Compatible with CorelDRAW X7+, Illustrator CC, Inkscape',
    downloads: 920,
    svgInner: `<g transform="translate(512,512)">
      <path d="M-240 280 V-20 C-240 -195 -120 -295 0 -330 C120 -295 240 -195 240 -20 V280 Z" fill="#0F172A"/>
      <path d="M-196 280 V-5 C-196 -152 -96 -238 0 -268 C96 -238 196 -152 196 -5 V280 Z" fill="#1E3A8A" stroke="#F59E0B" stroke-width="10"/>
      <circle cx="0" cy="-30" r="96" fill="none" stroke="#F59E0B" stroke-width="10"/>
      <polygon points="0,-116 26,-45 100,-45 40,2 62,74 0,30 -62,74 -40,2 -100,-45 -26,-45" fill="#FBBF24"/>
      <rect x="-260" y="278" width="520" height="36" rx="8" fill="#D97706"/>
    </g>`,
  },
  {
    id: 'vec-ornate-certificate-02',
    title: 'Golden Ornamental Certificate Border Vector',
    slug: 'golden-ornamental-certificate-border-vector',
    description:
      'Clean layered vector certificate border with corner medallions and classic ribbon seal for awards, invitations, and diplomas.',
    categoryId: 'cat-decorative',
    categorySlug: 'decorative',
    categoryName: 'Decorative PNG',
    tags: ['certificate', 'border', 'frame', 'gold', 'award', 'vector'],
    softwareNote: 'Editable Vector Paths · Ready for CorelDRAW & Print Press',
    downloads: 780,
    svgInner: `<g transform="translate(512,512)">
      <rect x="-320" y="-230" width="640" height="460" rx="22" fill="#FFFBEB" stroke="#B45309" stroke-width="18"/>
      <rect x="-284" y="-194" width="568" height="388" rx="12" fill="none" stroke="#0F172A" stroke-width="6" stroke-dasharray="16 10"/>
      <circle cx="-284" cy="-194" r="34" fill="#D97706"/>
      <circle cx="284" cy="-194" r="34" fill="#D97706"/>
      <circle cx="-284" cy="194" r="34" fill="#D97706"/>
      <circle cx="284" cy="194" r="34" fill="#D97706"/>
      <circle cx="0" cy="110" r="56" fill="#1E3A8A" stroke="#F59E0B" stroke-width="10"/>
      <polygon points="0,72 12,102 44,102 18,120 28,150 0,132 -28,150 -18,120 -44,102 -12,102" fill="#FBBF24"/>
    </g>`,
  },
  {
    id: 'vec-infographic-flow-03',
    title: 'Modern Business Infographic Steps Vector',
    slug: 'modern-business-infographic-steps-vector',
    description:
      'Crisp 3-stage corporate infographic arrow flow diagram for pitch decks, brochures, and annual reports.',
    categoryId: 'cat-business',
    categorySlug: 'business',
    categoryName: 'Business PNG',
    tags: ['infographic', 'diagram', 'business', 'presentation', 'steps', 'vector'],
    softwareNote: '100% Vector Curves · Scale infinitely with zero pixelation',
    downloads: 645,
    svgInner: `<g transform="translate(512,512)">
      <path d="M-320 -95 H-115 L-55 0 L-115 95 H-320 L-260 0 Z" fill="#1E3A8A"/>
      <path d="M-95 -95 H110 L170 0 L110 95 H-95 L-35 0 Z" fill="#2563EB"/>
      <path d="M130 -95 H310 L370 0 L310 95 H130 L190 0 Z" fill="#0EA5E9"/>
      <circle cx="-185" cy="0" r="34" fill="#FFFFFF"/>
      <circle cx="40" cy="0" r="34" fill="#FFFFFF"/>
      <circle cx="265" cy="0" r="34" fill="#FFFFFF"/>
    </g>`,
  },
  {
    id: 'vec-botanical-wreath-04',
    title: 'Botanical Laurel Wreath & Flourish Vector',
    slug: 'botanical-laurel-wreath-flourish-vector',
    description:
      'Symmetrical botanical laurel wreath vector emblem designed for wedding cards, monograms, packaging, and vinyl cutting.',
    categoryId: 'cat-flowers',
    categorySlug: 'flowers',
    categoryName: 'Flowers PNG',
    tags: ['laurel', 'wreath', 'floral', 'botanical', 'wedding', 'vector'],
    softwareNote: 'Clean Closed Paths · Ready for Vinyl Plotter & CorelDRAW',
    downloads: 830,
    svgInner: `<g transform="translate(512,512)">
      <circle cx="0" cy="0" r="225" fill="none" stroke="#15803D" stroke-width="14" stroke-dasharray="6 18"/>
      <path d="M-190 120 C-240 10 -210 -140 -90 -210 C-150 -100 -140 30 -85 150 Z" fill="#16A34A"/>
      <path d="M190 120 C240 10 210 -140 90 -210 C150 -100 140 30 85 150 Z" fill="#16A34A"/>
      <path d="M-120 185 C-70 155 -25 170 0 215 C25 170 70 155 120 185 C65 235 -65 235 -120 185 Z" fill="#15803D"/>
      <circle cx="0" cy="-10" r="64" fill="#FFFBEB" stroke="#D97706" stroke-width="12"/>
    </g>`,
  },
];

let cachedStarterCatalog: {
  categories: StarterCategorySeed[];
  images: StarterImageSeed[];
  vectors: StarterVectorSeed[];
} | null = null;

export async function ensureStarterAssets(): Promise<{
  categories: StarterCategorySeed[];
  images: StarterImageSeed[];
  vectors: StarterVectorSeed[];
}> {
  if (cachedStarterCatalog) {
    return cachedStarterCatalog;
  }

  ensureStorageDirs();

  const categories: StarterCategorySeed[] = [];
  const images: StarterImageSeed[] = [];
  const vectors: StarterVectorSeed[] = [];

  for (const cat of RAW_CATEGORIES) {
    const thumbFilename = `${cat.slug}-thumb.webp`;
    const thumbPath = resolveSafeAssetPath(CATEGORY_THUMBS_DIR, thumbFilename);
    const catThumbUrl = `/assets/category-thumbs/${thumbFilename}`;

    const fullSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">${cat.svgInner}</svg>`;

    if (thumbPath && !fs.existsSync(thumbPath)) {
      await sharp(Buffer.from(fullSvg))
        .resize(360, 270, { fit: 'inside' })
        .webp({ quality: 86, alphaQuality: 95 })
        .toFile(thumbPath);
    }

    categories.push({
      ...cat,
      thumbnail: catThumbUrl,
    });

    const imgMeta = IMAGE_TITLES[cat.id];
    const origFilename = `${imgMeta.slug}.png`;
    const thumbImgFilename = `${imgMeta.slug}.webp`;
    const origDiskPath = resolveSafeAssetPath(ORIGINALS_DIR, origFilename);
    const thumbDiskPath = resolveSafeAssetPath(THUMBNAILS_DIR, thumbImgFilename);

    if (origDiskPath && !fs.existsSync(origDiskPath)) {
      await sharp(Buffer.from(fullSvg))
        .png({ compressionLevel: 9 })
        .toFile(origDiskPath);
    }

    if (thumbDiskPath && !fs.existsSync(thumbDiskPath) && origDiskPath) {
      await sharp(origDiskPath)
        .resize(520, 520, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 86, alphaQuality: 95 })
        .toFile(thumbDiskPath);
    }

    let fileSize = 48200;
    let width = 1024;
    let height = 1024;

    if (origDiskPath && fs.existsSync(origDiskPath)) {
      const stats = await fs.promises.stat(origDiskPath);
      fileSize = stats.size;
      const meta = await sharp(origDiskPath).metadata();
      width = meta.width || 1024;
      height = meta.height || 1024;
    }

    images.push({
      id: `img-${cat.slug}-01`,
      title: imgMeta.title,
      slug: imgMeta.slug,
      description: `High-resolution ${imgMeta.title} with a clean alpha-transparent background. Ideal for graphic design, web layouts, presentations, and print projects.`,
      categoryId: cat.id,
      categorySlug: cat.slug,
      categoryName: cat.name,
      tags: imgMeta.tags,
      altText: imgMeta.title,
      seoTitle: `${imgMeta.title} – Free Download | PNGbin`,
      seoDescription: `Download ${imgMeta.title} (${width}x${height}px) with 100% transparent background for free on PNGbin.com.`,
      isFeatured: imgMeta.featured,
      downloads: imgMeta.downloads,
      imagePath: `/assets/originals/${origFilename}`,
      thumbnailPath: `/assets/thumbnails/${thumbImgFilename}`,
      width,
      height,
      fileSize,
      fileType: 'image/png',
      svg: fullSvg,
    });
  }

  for (const vec of RAW_STARTER_VECTORS) {
    const svgFilename = `${vec.slug}.svg`;
    const previewFilename = `${vec.slug}.webp`;
    const svgDiskPath = resolveSafeAssetPath(VECTORS_DIR, svgFilename);
    const previewDiskPath = resolveSafeAssetPath(VECTOR_PREVIEWS_DIR, previewFilename);
    const fullVectorSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">${vec.svgInner}</svg>`;

    if (svgDiskPath && !fs.existsSync(svgDiskPath)) {
      await fs.promises.writeFile(svgDiskPath, fullVectorSvg, 'utf8');
    }

    if (previewDiskPath && !fs.existsSync(previewDiskPath)) {
      await sharp(Buffer.from(fullVectorSvg))
        .resize(720, 540, { fit: 'inside' })
        .webp({ quality: 88, alphaQuality: 95 })
        .toFile(previewDiskPath);
    }

    let fileSize = Buffer.byteLength(fullVectorSvg, 'utf8');
    if (svgDiskPath && fs.existsSync(svgDiskPath)) {
      const stats = await fs.promises.stat(svgDiskPath);
      fileSize = stats.size;
    }

    vectors.push({
      id: vec.id,
      title: vec.title,
      slug: vec.slug,
      description: vec.description,
      format: 'SVG',
      filePath: `/assets/vectors/${svgFilename}`,
      previewPath: `/assets/vector-previews/${previewFilename}`,
      originalFilename: svgFilename,
      categoryId: vec.categoryId,
      categorySlug: vec.categorySlug,
      categoryName: vec.categoryName,
      tags: vec.tags,
      fileSize,
      softwareNote: vec.softwareNote,
      seoTitle: `${vec.title} – Free Download | PNGbin`,
      seoDescription: `Download free editable ${vec.title} vector file on PNGbin.com.`,
      downloads: vec.downloads,
    });
  }

  cachedStarterCatalog = { categories, images, vectors };
  return cachedStarterCatalog;
}
