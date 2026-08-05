import { useState } from "react";
import DepthCarousel from "./DepthCarousel";

// ─── Data ─────────────────────────────────────────────────────────────────────

interface SocialLink {
  platform: string;
  handle:   string;
  url:      string;
  color:    string;
  gradient: string;
  gifFile:  string;   // filename under /platforms/, e.g. "instagram.gif"
}

const socialLinks: SocialLink[] = [
  {
    platform: "Instagram",
    handle:   "@_boobesh._",
    url:      "https://www.instagram.com/_boobesh._?igsh=aGFucWRzMm9ocnQ4",
    color:    "#E1306C",
    gradient: "from-purple-500 via-pink-500 to-orange-400",
    gifFile:  "instagram.gif",
  },
  {
    platform: "GitHub",
    handle:   "boobesh3112",
    url:      "https://github.com/boobesh3112",
    color:    "#6e40c9",
    gradient: "from-gray-700 to-gray-900",
    gifFile:  "github.gif",
  },
  {
    platform: "Discord",
    handle:   "boobesh J",
    url:      "https://discord.com/users/boobesh1231",
    color:    "#5865F2",
    gradient: "from-indigo-500 to-violet-700",
    gifFile:  "discord.gif",
  },
  {
    platform: "LinkedIn",
    handle:   "Boobesh J",
    url:      "https://www.linkedin.com/in/boobesh-j-a904b6380",
    color:    "#0077B5",
    gradient: "from-blue-600 to-blue-800",
    gifFile:  "linkedin.gif",
  },
  {
    platform: "Twitter / X",
    handle:   "@boobeshj_07",
    url:      "https://x.com/boobeshj_07",
    color:    "#1DA1F2",
    gradient: "from-sky-400 to-blue-600",
    gifFile:  "twitter.gif",
  },
  {
    platform: "Telegram",
    handle:   "Boobesh J",
    url:      "https://t.me/gangster_gaming_yt",
    color:    "#0088cc",
    gradient: "from-cyan-400 to-blue-500",
    gifFile:  "telegram.gif",
  },
  {
    platform: "Threads",
    handle:   "@_boobesh._",
    url:      "https://www.threads.com/@_boobesh._",
    color:    "#888",
    gradient: "from-gray-700 to-gray-950",
    gifFile:  "threads.gif",
  },
  {
    platform: "Facebook",
    handle:   "Boobesh J",
    url:      "https://www.facebook.com/share/1BRdJUjoKq/",
    color:    "#1877F2",
    gradient: "from-blue-500 to-blue-700",
    gifFile:  "facebook.gif",
  },
];

export function SocialCards() {
  const [activeIdx, setActiveIdx] = useState(0);

  return (
    <div className="w-full space-y-3">
      <p
        className="text-white/40 text-xs uppercase tracking-widest text-center"
        style={{ letterSpacing: "0.3em" }}
      >
        Connect with the Creator
      </p>

      {/* 3D Depth Carousel Container */}
      <div style={{ height: "360px", position: "relative" }} className="w-full">
        <DepthCarousel
          items={socialLinks}
          cardWidth={220}
          cardHeight={260}
          radius={24}
          depth={200}
          spread={85}
          tilt={20}
          tiltDirection="right"
          perspective={1300}
          visibleCards={4}
          falloff={0.18}
          blur={5}
          autoplay
          loop
          autoplayDelay={2800}
          onChange={(index) => setActiveIdx(index)}
          renderCard={(item, idx, isActive) => {
            const link = item as SocialLink;
            return (
              <div
                onClick={() => {
                  if (link.url) window.open(link.url, "_blank", "noopener,noreferrer");
                }}
                className={`relative w-full h-full rounded-3xl overflow-hidden bg-gradient-to-br ${link.gradient} cursor-pointer select-none flex flex-col items-center justify-center p-4 text-white shadow-2xl transition-transform duration-300 ${
                  isActive ? "ring-2 ring-white/40 scale-[1.02]" : "hover:brightness-110"
                }`}
              >
                {/* Active Ambient Glow */}
                {isActive && (
                  <div
                    className="absolute inset-0 rounded-3xl pointer-events-none"
                    style={{
                      background: `radial-gradient(circle, ${link.color}66 0%, transparent 70%)`,
                      filter: "blur(14px)",
                    }}
                  />
                )}

                {/* Glass Layer */}
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background: "linear-gradient(135deg,rgba(255,255,255,0.18) 0%,rgba(255,255,255,0.04) 100%)",
                    backdropFilter: "blur(3px)",
                  }}
                />

                {/* Card Content */}
                <div className="relative z-10 flex flex-col items-center justify-center gap-3 text-center">
                  <div
                    className="w-14 h-14 rounded-2xl overflow-hidden flex items-center justify-center shadow-lg"
                    style={{ background: "rgba(255,255,255,0.2)", backdropFilter: "blur(6px)" }}
                  >
                    <img
                      src={`/platforms/${link.gifFile}`}
                      alt={link.platform}
                      className="w-10 h-10 object-contain"
                      draggable={false}
                    />
                  </div>

                  <div>
                    <p className="font-bold text-base leading-tight text-white drop-shadow">
                      {link.platform}
                    </p>
                    <p className="text-xs mt-1 leading-snug text-white/80 max-w-[170px] truncate">
                      {link.handle}
                    </p>
                  </div>

                  <div
                    className="mt-1 px-3.5 py-1 rounded-full text-xs font-semibold bg-white/20 hover:bg-white/35 backdrop-blur-md transition-all flex items-center gap-1 shadow-sm"
                  >
                    Visit →
                  </div>
                </div>
              </div>
            );
          }}
        />
      </div>
    </div>
  );
}

