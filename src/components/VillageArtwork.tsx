import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

interface VillageCollagePhoto {
  id: string;
  src: string;
  title: string;
  location: string;
  alt: string;
  credit: string;
  sourceUrl: string;
  license: string;
  spanClass: string;
  heightClass: string;
  objectPosition?: string;
}

const VILLAGE_COLLAGE_PHOTOS: VillageCollagePhoto[] = [
  {
    id: 'village-road',
    src: '/assets/indian-village-hero.jpg',
    title: 'Village Main Road & Homes',
    location: 'Majuli, Assam, India',
    alt: 'Real daylight photograph of a paved Indian village road lined with brick homes, trees, and tropical greenery',
    credit: 'Rohit Dey',
    sourceUrl:
      'https://unsplash.com/photos/a-paved-road-leads-through-a-lush-tropical-village-1759738102800-0af1fc5cca5e',
    license: 'Unsplash License',
    spanClass: 'col-span-12 sm:col-span-7',
    heightClass: 'h-48 sm:h-52 lg:h-[224px]',
    objectPosition: 'object-center',
  },
  {
    id: 'gram-panchayat',
    src: '/assets/village-gram-panchayat.jpg',
    title: 'Gram Panchayat Office',
    location: 'Maravanthe, Udupi, Karnataka',
    alt: 'Real daylight photograph of Maravanthe Gram Panchayat Office in Karnataka surrounded by coconut palms',
    credit: 'Rohan Pinto',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Maravanthe_Gram_Panchayat_Office.jpg',
    license: 'CC BY-SA 4.0',
    spanClass: 'col-span-12 sm:col-span-5',
    heightClass: 'h-44 sm:h-52 lg:h-[224px]',
    objectPosition: 'object-center',
  },
  {
    id: 'aerial-village',
    src: '/assets/village-aerial-homes.jpg',
    title: 'Village Homes & Coconut Groves',
    location: 'Koothagal, Ramanagara, Karnataka',
    alt: 'Sunlit aerial photograph of traditional village houses along a central street surrounded by coconut groves in Karnataka',
    credit: 'KshitizBathwal',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Koothagal_village_in_Ramnagara.jpg',
    license: 'CC BY-SA 4.0',
    spanClass: 'col-span-6 sm:col-span-4',
    heightClass: 'h-32 sm:h-36 lg:h-[158px]',
    objectPosition: 'object-center',
  },
  {
    id: 'paddy-fields',
    src: '/assets/village-paddy-fields.jpg',
    title: 'Green Paddy Fields',
    location: 'Rural Karnataka, India',
    alt: 'Lush green paddy fields framed by tall coconut palms in natural daylight in Karnataka, India',
    credit: 'Pramodv1993',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Paddy_field_in_Karnataka,_India_2014.jpg',
    license: 'CC BY-SA 4.0',
    spanClass: 'col-span-6 sm:col-span-4',
    heightClass: 'h-32 sm:h-36 lg:h-[158px]',
    objectPosition: 'object-center',
  },
  {
    id: 'rural-road',
    src: '/assets/village-rural-life.jpg',
    title: 'Everyday Rural Community',
    location: 'Raichur, Karnataka, India',
    alt: 'Villagers walking along a rural country road with cattle against green hills in Raichur, Karnataka',
    credit: 'Vraj Acharya, WELL Labs',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Rural_women_and_cattle_on_a_village_road_in_Raichur.jpg',
    license: 'CC BY-SA 4.0',
    spanClass: 'col-span-12 sm:col-span-4',
    heightClass: 'h-36 sm:h-36 lg:h-[158px]',
    objectPosition: 'object-center',
  },
];

export const HeroVillageIllustration: React.FC = () => {
  return (
    <svg
      viewBox="0 0 720 480"
      className="h-full w-full object-cover"
      role="img"
      aria-label="Illustration of a modern Indian smart village with solar streetlights, green fields, houses, and Gram Panchayat center"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id="nightSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#071122" />
          <stop offset="55%" stopColor="#0F213B" />
          <stop offset="100%" stopColor="#163253" />
        </linearGradient>
        <linearGradient id="hillNightFar" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#17304F" />
          <stop offset="100%" stopColor="#0E2038" />
        </linearGradient>
        <linearGradient id="hillNightMid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#12383A" />
          <stop offset="100%" stopColor="#0C242C" />
        </linearGradient>
        <linearGradient id="fieldNight" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0E2831" />
          <stop offset="100%" stopColor="#0A1B2A" />
        </linearGradient>
        <linearGradient id="lampGlow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FCD34D" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#FCD34D" stopOpacity="0" />
        </linearGradient>
      </defs>

      <rect width="720" height="480" fill="url(#nightSky)" />
      {/* Subtle stars */}
      <circle cx="92" cy="54" r="1.4" fill="#E2E8F0" opacity="0.65" />
      <circle cx="188" cy="36" r="1.2" fill="#E2E8F0" opacity="0.55" />
      <circle cx="340" cy="64" r="1.5" fill="#38BDF8" opacity="0.65" />
      <circle cx="482" cy="42" r="1.3" fill="#E2E8F0" opacity="0.6" />
      <circle cx="628" cy="70" r="1.6" fill="#E2E8F0" opacity="0.7" />
      <circle cx="578" cy="88" r="22" fill="#38BDF8" opacity="0.14" />
      <circle cx="578" cy="88" r="14" fill="#DBEAFE" opacity="0.9" />

      <path
        d="M0 245 Q110 175 230 212 T470 190 T720 220 L720 310 L0 310 Z"
        fill="url(#hillNightFar)"
      />
      <path
        d="M0 272 Q155 218 310 252 T610 230 L720 245 L720 330 L0 330 Z"
        fill="url(#hillNightMid)"
      />
      <path d="M0 295 L720 280 L720 480 L0 480 Z" fill="url(#fieldNight)" />

      {/* Paved road */}
      <path d="M0 480 L238 345 L345 345 L252 480 Z" fill="#1B2A42" />
      <path d="M132 480 L288 345" stroke="#38BDF8" strokeWidth="2" strokeDasharray="10 10" opacity="0.55" />

      {/* Smart Gram Panchayat Civic Center */}
      <g transform="translate(310, 212)">
        <rect x="24" y="48" width="280" height="96" rx="4" fill="#152238" stroke="#2D466B" strokeWidth="1.5" />
        <rect x="18" y="38" width="292" height="12" fill="#1E3250" stroke="#38547D" strokeWidth="1.25" />
        {/* Rooftop Solar Array */}
        <g transform="translate(64, 10)">
          <polygon points="0,28 24,0 198,0 182,28" fill="#0B192E" stroke="#38BDF8" strokeWidth="1.2" />
          <line x1="60" y1="0" x2="46" y2="28" stroke="#38BDF8" strokeWidth="0.9" opacity="0.55" />
          <line x1="120" y1="0" x2="106" y2="28" stroke="#38BDF8" strokeWidth="0.9" opacity="0.55" />
          <line x1="12" y1="14" x2="190" y2="14" stroke="#38BDF8" strokeWidth="0.9" opacity="0.55" />
        </g>
        {/* Emerald architectural band */}
        <rect x="86" y="54" width="156" height="18" rx="2" fill="#19C37D" />
        {/* Warm lit windows */}
        <rect x="44" y="84" width="44" height="32" rx="2" fill="#FDE68A" opacity="0.82" />
        <rect x="240" y="84" width="44" height="32" rx="2" fill="#FDE68A" opacity="0.82" />
        <rect x="148" y="92" width="32" height="52" rx="2" fill="#19C37D" opacity="0.3" stroke="#19C37D" />
      </g>

      {/* Solar Streetlights with warm glow cones */}
      <g transform="translate(226, 255)">
        <line x1="12" y1="14" x2="12" y2="118" stroke="#64748B" strokeWidth="3" />
        <line x1="12" y1="20" x2="34" y2="14" stroke="#64748B" strokeWidth="2.5" />
        <circle cx="34" cy="16" r="4.5" fill="#FDE68A" />
        <polygon points="24,20 44,20 62,118 6,118" fill="url(#lampGlow)" />
      </g>

      {/* Greenery */}
      <g transform="translate(24, 294)">
        <rect x="28" y="42" width="10" height="44" fill="#3B2E2A" />
        <circle cx="33" cy="34" r="30" fill="#14533C" />
        <circle cx="16" cy="42" r="22" fill="#197251" />
        <circle cx="50" cy="40" r="23" fill="#0F3E2D" />
      </g>
      <g transform="translate(612, 286)">
        <rect x="36" y="48" width="10" height="52" fill="#3B2E2A" />
        <circle cx="41" cy="36" r="34" fill="#14533C" />
        <circle cx="20" cy="46" r="24" fill="#197251" />
        <circle cx="62" cy="46" r="25" fill="#0F3E2D" />
      </g>
    </svg>
  );
};

export const SmartVillageHeroArtwork: React.FC<{
  captionTitle: string;
  captionMeta: string;
}> = ({ captionTitle, captionMeta }) => {
  const [failedIds, setFailedIds] = useState<Record<string, boolean>>({});
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const activePhoto = activeIndex !== null ? VILLAGE_COLLAGE_PHOTOS[activeIndex] : null;

  useEffect(() => {
    if (activeIndex === null) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveIndex(null);
      } else if (event.key === 'ArrowRight') {
        setActiveIndex((prev) =>
          prev === null ? null : (prev + 1) % VILLAGE_COLLAGE_PHOTOS.length,
        );
      } else if (event.key === 'ArrowLeft') {
        setActiveIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + VILLAGE_COLLAGE_PHOTOS.length) % VILLAGE_COLLAGE_PHOTOS.length,
        );
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeIndex]);

  return (
    <>
      <figure className="relative flex h-full flex-col overflow-hidden rounded-2xl border border-[#D8E2EE] bg-white shadow-xl dark:border-[#1E3250] dark:bg-[#101C30] dark:shadow-[0_24px_60px_-20px_rgba(0,0,0,0.65)]">
        {/* 5-Photo Authentic Indian Village Collage */}
        <div className="grid grid-cols-12 gap-2 bg-[#EEF3F9] p-2 sm:gap-2.5 sm:p-2.5 dark:bg-[#0B1526]">
          {VILLAGE_COLLAGE_PHOTOS.map((photo, index) => {
            const hasFailed = Boolean(failedIds[photo.id]);
            return (
              <button
                key={photo.id}
                type="button"
                onClick={() => setActiveIndex(index)}
                aria-label={`View full photograph: ${photo.title}, ${photo.location}`}
                className={`group relative overflow-hidden rounded-xl bg-[#0F1D33] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E9F6E] focus-visible:ring-offset-2 focus-visible:ring-offset-[#EEF3F9] dark:focus-visible:ring-[#19C37D] dark:focus-visible:ring-offset-[#0B1526] cursor-pointer ${photo.spanClass} ${photo.heightClass}`}
              >
                {!hasFailed ? (
                  <img
                    src={photo.src}
                    alt={photo.alt}
                    loading={index < 2 ? 'eager' : 'lazy'}
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedIds((prev) => ({
                        ...prev,
                        [photo.id]: true,
                      }))
                    }
                    className={`h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03] ${photo.objectPosition || 'object-center'}`}
                  />
                ) : (
                  <HeroVillageIllustration />
                )}

                {/* Subtle bottom scrim + location label revealed smoothly on hover/focus */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#080F1C]/85 via-[#080F1C]/35 to-transparent opacity-80 transition-opacity duration-200 group-hover:opacity-100"
                />
                <span className="pointer-events-none absolute inset-x-2.5 bottom-2 block truncate text-[11px] font-medium text-[#F8FAFC] drop-shadow-xs">
                  {photo.title}
                </span>
              </button>
            );
          })}
        </div>

        {/* Clean Integrated Caption & Photo Attribution Bar */}
        <figcaption className="flex flex-col gap-1 border-t border-[#E2E8F0] bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between dark:border-[#1E3250] dark:bg-[#101C30]">
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
              {captionTitle}
            </div>
            <div className="mt-0.5 truncate text-xs text-[#475569] dark:text-[#A7B3C5]">
              {captionMeta}
            </div>
          </div>
          <div className="shrink-0 text-[11px] text-[#64748B] dark:text-[#8A9BB2]">
            Photos: Unsplash &amp; Wikimedia Commons (CC BY-SA 4.0)
          </div>
        </figcaption>
      </figure>

      {/* Accessible Full-Size Lightbox for Inspecting Any Collage Photograph */}
      {activePhoto && activeIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activePhoto.title}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#040914]/88 p-4 backdrop-blur-xs"
          onClick={() => setActiveIndex(null)}
        >
          <div
            className="relative w-full max-w-4xl overflow-hidden rounded-2xl border border-[#243958] bg-[#0B1526] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative bg-[#070E1B]">
              <img
                src={activePhoto.src}
                alt={activePhoto.alt}
                referrerPolicy="no-referrer"
                className="max-h-[72vh] w-full object-contain"
              />

              <button
                type="button"
                onClick={() => setActiveIndex(null)}
                aria-label="Close photo viewer"
                className="absolute top-3 right-3 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#080F1C]/80 text-white transition-colors hover:bg-[#080F1C] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={() =>
                  setActiveIndex(
                    (activeIndex - 1 + VILLAGE_COLLAGE_PHOTOS.length) %
                      VILLAGE_COLLAGE_PHOTOS.length,
                  )
                }
                aria-label="Previous village photograph"
                className="absolute top-1/2 left-3 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg bg-[#080F1C]/80 text-white transition-colors hover:bg-[#080F1C] cursor-pointer"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={() =>
                  setActiveIndex((activeIndex + 1) % VILLAGE_COLLAGE_PHOTOS.length)
                }
                aria-label="Next village photograph"
                className="absolute top-1/2 right-3 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg bg-[#080F1C]/80 text-white transition-colors hover:bg-[#080F1C] cursor-pointer"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>

            <div className="flex flex-col gap-2 border-t border-[#1E3250] bg-[#0E1A2E] px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="text-sm font-semibold text-white">{activePhoto.title}</div>
                <div className="text-xs text-[#AAB6C8]">
                  {activePhoto.location} · Photo {activeIndex + 1} of {VILLAGE_COLLAGE_PHOTOS.length}
                </div>
              </div>
              <a
                href={activePhoto.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-medium text-[#38BDF8] hover:underline whitespace-nowrap"
              >
                Photo: {activePhoto.credit} ({activePhoto.license})
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export const ProjectDiagram: React.FC<{ variant: 'water' | 'solar' | 'school' | 'road' }> = ({
  variant,
}) => {
  if (variant === 'water') {
    return (
      <svg viewBox="0 0 360 150" className="h-full w-full" aria-hidden="true">
        <rect width="360" height="150" className="fill-[#EBF3F9] dark:fill-[#0C1729]" />
        <path
          d="M0 116 L360 116 L360 150 L0 150 Z"
          className="fill-[#D7E6F2] dark:fill-[#12233B]"
        />
        <rect x="150" y="54" width="6" height="62" className="fill-[#64748B] dark:fill-[#475F80]" />
        <rect x="204" y="54" width="6" height="62" className="fill-[#64748B] dark:fill-[#475F80]" />
        <line x1="153" y1="78" x2="207" y2="78" stroke="#475F80" strokeWidth="2.5" />
        <line x1="153" y1="98" x2="207" y2="98" stroke="#475F80" strokeWidth="2.5" />
        <rect
          x="136"
          y="18"
          width="88"
          height="38"
          rx="4"
          className="fill-white stroke-[#0E9F6E] dark:fill-[#152238] dark:stroke-[#19C37D]"
          strokeWidth="1.5"
        />
        <rect x="136" y="38" width="88" height="10" fill="#19C37D" opacity="0.85" />
        <path
          d="M180 56 L180 128 L292 128"
          fill="none"
          stroke="#38BDF8"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path
          d="M180 128 L72 128"
          fill="none"
          stroke="#38BDF8"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <circle cx="72" cy="128" r="5" fill="#19C37D" />
        <circle cx="292" cy="128" r="5" fill="#19C37D" />
      </svg>
    );
  }

  if (variant === 'solar') {
    return (
      <svg viewBox="0 0 360 150" className="h-full w-full" aria-hidden="true">
        <rect width="360" height="150" className="fill-[#EBF2F7] dark:fill-[#0C1729]" />
        <path
          d="M0 116 L360 116 L360 150 L0 150 Z"
          className="fill-[#D6E2EE] dark:fill-[#12233B]"
        />
        {[82, 180, 278].map((x) => (
          <g key={x} transform={`translate(${x}, 24)`}>
            <line x1="0" y1="14" x2="0" y2="92" stroke="#64748B" strokeWidth="3" />
            <line x1="0" y1="22" x2="20" y2="16" stroke="#64748B" strokeWidth="2" />
            <polygon points="-14,12 10,4 16,10 -8,18" fill="#38BDF8" opacity="0.9" />
            <circle cx="22" cy="18" r="4.5" fill="#FBBF24" />
            <path d="M14 24 L30 24 L40 92 L4 92 Z" fill="#FDE68A" opacity="0.2" />
          </g>
        ))}
      </svg>
    );
  }

  if (variant === 'school') {
    return (
      <svg viewBox="0 0 360 150" className="h-full w-full" aria-hidden="true">
        <rect width="360" height="150" className="fill-[#EDF3F8] dark:fill-[#0C1729]" />
        <path
          d="M0 120 L360 120 L360 150 L0 150 Z"
          className="fill-[#D6E3EE] dark:fill-[#12233B]"
        />
        <rect
          x="76"
          y="54"
          width="208"
          height="66"
          rx="2"
          className="fill-white stroke-[#64748B] dark:fill-[#152238] dark:stroke-[#2F4B73]"
          strokeWidth="1.5"
        />
        <polygon points="66,54 180,22 294,54" fill="#0284C7" opacity="0.82" />
        <rect x="164" y="82" width="32" height="38" fill="#19C37D" opacity="0.88" />
        <rect x="98" y="72" width="40" height="28" rx="2" fill="#38BDF8" opacity="0.35" stroke="#38BDF8" strokeWidth="1" />
        <rect x="222" y="72" width="40" height="28" rx="2" fill="#38BDF8" opacity="0.35" stroke="#38BDF8" strokeWidth="1" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 360 150" className="h-full w-full" aria-hidden="true">
      <rect width="360" height="150" className="fill-[#ECF2F7] dark:fill-[#0C1729]" />
      <path
        d="M0 105 L360 105 L360 150 L0 150 Z"
        className="fill-[#D4E2EC] dark:fill-[#12233B]"
      />
      <polygon
        points="135,44 225,44 310,150 50,150"
        className="fill-[#CBD5E1] stroke-[#64748B] dark:fill-[#1D2F4A] dark:stroke-[#38547D]"
        strokeWidth="1.5"
      />
      <line x1="180" y1="48" x2="180" y2="146" stroke="#38BDF8" strokeWidth="2.5" strokeDasharray="8 8" opacity="0.8" />
      <polygon points="124,44 135,44 50,150 32,150" fill="#19C37D" opacity="0.65" />
      <polygon points="225,44 236,44 328,150 310,150" fill="#19C37D" opacity="0.65" />
    </svg>
  );
};
