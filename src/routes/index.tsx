import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BrandMark } from "@/components/BrandMark";
import {
  ArrowUpRight,
  Cast,
  ChevronDown,
  Gauge,
  KeyRound,
  Lock,
  Mic,
  MonitorSmartphone,
  Palette,
  Play,
  Radio,
  RefreshCw,
  ShieldCheck,
  Smartphone,
} from "lucide-react";

const PORTAL_URL = "https://panel.entec.store/portal";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ENTEC Player — Smart Media Player and Playlist Manager" },
      {
        name: "description",
        content:
          "ENTEC Player plays and organizes your personal playlists on smart TVs, phones and computers, with instant cloud sync from the control panel.",
      },
      {
        property: "og:title",
        content: "ENTEC Player — Smart Media Player",
      },
      {
        property: "og:description",
        content:
          "One cinematic interface to play your own playlists and manage them easily from the cloud control panel.",
      },
    ],
  }),
  component: LandingPage,
});

interface ShowcaseTab {
  id: string;
  label: string;
  eyebrow: string;
  title: string;
  description: string;
  image: string;
  alt: string;
  specs: string[];
}

const SHOWCASE_TABS: ShowcaseTab[] = [
  {
    id: "home",
    label: "Home screen",
    eyebrow: "One experience on every screen",
    title: "All your playlists and favorites on one organized screen",
    description:
      "Browse what you watched last and resume right where you stopped, with fast navigation designed for remotes, touch and mouse.",
    image: "/screenshots/tv-home-en.png",
    alt: "ENTEC Player home screen on TV and computer",
    specs: ["Remote and touch support", "Automatic resume", "Arabic and English interface"],
  },
  {
    id: "live",
    label: "Live TV & EPG",
    eyebrow: "Live program guide",
    title: "Switch categories instantly with Now and Next on screen",
    description:
      "Clear ordering of categories and live lists, with an electronic program guide showing the current and next program, a progress bar and catch-up.",
    image: "/screenshots/tv-live-epg-en.png",
    alt: "Live TV and EPG program guide in ENTEC Player",
    specs: ["Now / Next guide", "Catch-up support", "Quick in-list preview"],
  },
  {
    id: "catalog",
    label: "Library & search",
    eyebrow: "Browse movies and series",
    title: "An organized library with smart filters and search from your phone",
    description:
      "Find any title in seconds with voice search or by typing from your phone, and sort, hide categories and save favorites.",
    image: "/screenshots/tv-vod-catalog-en.png",
    alt: "Movies and series library in ENTEC Player",
    specs: ["Seasons and episodes organized", "Voice and phone search", "Hide and reorder categories"],
  },
  {
    id: "player",
    label: "Player & Cast",
    eyebrow: "Reliable playback",
    title: "Precise control of audio, subtitles and casting",
    description:
      "A built-in player that handles high-definition streams efficiently, with aspect-ratio options, audio and subtitle track selection, and Google Cast.",
    image: "/screenshots/tv-player-cast-en.png",
    alt: "ENTEC Player video player with casting",
    specs: ["4K HDR support", "Subtitle and aspect-ratio control", "Google Cast"],
  },
  {
    id: "settings",
    label: "Network & themes",
    eyebrow: "Personalization and protection",
    title: "Built-in speed test, 5 themes and PIN protection",
    description:
      "Check your connection speed and latency inside the app, choose from 5 color themes, and lock sensitive categories with a PIN.",
    image: "/screenshots/tv-settings-en.png",
    alt: "Settings, themes and speed test in ENTEC Player",
    specs: ["Speed and ping test", "5 built-in themes", "Parental PIN lock"],
  },
];

const FAQ_ITEMS = [
  {
    q: "Does the app include channels or movies?",
    a: "No. ENTEC Player is an independent media and playlist player. It does not provide, sell or host any content. It plays the personal playlists and sources that users add and have the right to access, and includes an openly licensed demo library so you can test the player right after installing.",
  },
  {
    q: "How do I add my playlists to my TV or the app?",
    a: "The app shows your device details (MAC identifier and device key). Click \"Control Panel\" at the top of this page to open the portal, sign in with those details, and add your playlist links or provider details. They appear in the app automatically.",
  },
  {
    q: "Can I protect my playlists with a PIN and hide provider details?",
    a: "Yes. When you add a playlist or source in the control panel (Portal), you can enable a 4 to 8 digit PIN to hide the playlist link and login details. The app also has separate parental controls to lock categories on screen.",
  },
  {
    q: "What is typing from a phone for?",
    a: "On smart TVs, you can start a typing session from the search screen and scan it with your phone to enter text quickly with your phone keyboard instead of the remote arrows. The session ends automatically when closed or after five minutes.",
  },
];

function LandingPage() {
  const [scrolled, setScrolled] = useState(false);
  const [activeTabId, setActiveTabId] = useState<string>(SHOWCASE_TABS[1].id);
  const [openFaq, setOpenFaq] = useState<number>(0);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // The admin and portal pages are Arabic (RTL); the public landing page is English (LTR).
  useEffect(() => {
    const root = document.documentElement;
    const previous = { lang: root.lang, dir: root.dir };
    root.lang = "en";
    root.dir = "ltr";
    return () => {
      root.lang = previous.lang;
      root.dir = previous.dir;
    };
  }, []);

  const activeTab = SHOWCASE_TABS.find((t) => t.id === activeTabId) ?? SHOWCASE_TABS[0];

  return (
    <div lang="en" className="min-h-screen bg-[#0C0F14] text-slate-100 antialiased selection:bg-[#00CC99]/25 selection:text-white" dir="ltr">
      {/* Subtle architectural top backdrop */}
      <div className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-[560px] overflow-hidden" aria-hidden="true">
        <div className="mx-auto h-full max-w-6xl bg-[radial-gradient(ellipse_65%_55%_at_50%_-10%,rgba(0,204,153,0.13),transparent_72%)]" />
      </div>

      {/* 1. Sticky Top Bar */}
      <header
        className={`sticky top-0 z-50 transition-colors duration-200 ${
          scrolled
            ? "border-b border-white/[0.08] bg-[#0C0F14]/88 backdrop-blur-xl"
            : "border-b border-transparent bg-[#0C0F14]/50 backdrop-blur-md"
        }`}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-6">
          <a href="#" className="flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00CC99] rounded-lg">
            <BrandMark className="size-8 shrink-0" />
            <div className="flex flex-col leading-none">
              <span className="text-base font-black tracking-tight text-white">
                <span className="text-[#00CC99]">EN</span> TEC
              </span>
              <span className="mt-0.5 text-[11px] font-medium text-slate-400">Smart media player</span>
            </div>
          </a>

          <nav aria-label="Main navigation" className="hidden items-center gap-7 text-sm font-medium text-slate-400 md:flex">
            <a href="#showcase" className="transition-colors hover:text-white">
              App tour
            </a>
            <a href="#capabilities" className="transition-colors hover:text-white">
              Features
            </a>
            <a href="#onboarding" className="transition-colors hover:text-white">
              How to connect
            </a>
            <a href="#faq" className="transition-colors hover:text-white">
              FAQ
            </a>
          </nav>

          <a
            href={PORTAL_URL}
            className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-[#00CC99] px-4 py-2 text-sm font-extrabold text-[#081016] transition-colors hover:bg-[#19DBA9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00CC99] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0C0F14]"
          >
            <span>Control Panel</span>
            <span className="hidden rounded bg-black/15 px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-wider uppercase sm:inline">
              Portal
            </span>
            <ArrowUpRight className="size-4" />
          </a>
        </div>
      </header>

      <main>
        {/* 2. Hero + Dual Device Stage */}
        <section className="mx-auto max-w-6xl px-5 pb-16 pt-14 sm:px-6 sm:pt-20">
          <div className="mx-auto max-w-4xl text-center">
            <div className="mb-6 inline-flex items-center gap-2.5 rounded-full border border-white/[0.1] bg-white/[0.03] px-3.5 py-1.5 text-xs font-semibold text-slate-300">
              <span className="size-2 rounded-full bg-[#00CC99]" />
              <span>Designed for smart TVs, phones and desktop computers</span>
            </div>

            <h1 className="text-4xl font-black leading-[1.15] tracking-tight text-white sm:text-5xl lg:text-6xl">
              One cinematic experience
              <span className="block text-slate-400">for your personal playlists.</span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-400 sm:text-lg">
              <span className="font-bold text-slate-200">ENTEC Player</span> gives you a fast, precise interface for playing your own streams and video libraries — connected directly to the cloud control panel so you can update your playlists and protect them with a PIN in seconds.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <a
                href={PORTAL_URL}
                className="inline-flex items-center gap-2.5 rounded-xl bg-[#00CC99] px-6 py-3 text-sm font-extrabold text-[#081016] transition-colors hover:bg-[#19DBA9] sm:text-base"
              >
                <span>Open the Control Panel</span>
                <ArrowUpRight className="size-4" />
              </a>
              <a
                href="#showcase"
                className="inline-flex items-center gap-2 rounded-xl border border-white/[0.12] bg-white/[0.03] px-6 py-3 text-sm font-bold text-slate-200 transition-colors hover:border-white/[0.22] hover:bg-white/[0.06] sm:text-base"
              >
                <Play className="size-4 fill-current text-[#00CC99]" />
                <span>See the app screens</span>
              </a>
            </div>
          </div>

          {/* Real Store-Grade Dual Device Showcase */}
          <div className="relative mt-14 sm:mt-16">
            <div className="overflow-hidden rounded-2xl border border-white/[0.1] bg-[#131720] p-2 shadow-[0_32px_90px_-24px_rgba(0,0,0,0.85)] sm:rounded-3xl sm:p-3">
              <div className="overflow-hidden rounded-xl border border-white/[0.06] bg-[#0E1219] sm:rounded-2xl">
                <img
                  src="/screenshots/tv-home-en.png"
                  alt="ENTEC Player home screen on a smart TV and desktop"
                  className="aspect-video w-full object-cover"
                />
              </div>
            </div>

            {/* Mobile Companion Overlay */}
            <div className="mt-6 flex justify-center lg:absolute lg:-bottom-8 lg:right-6 lg:mt-0 lg:block lg:w-[230px]">
              <div className="w-[220px] overflow-hidden rounded-[2rem] border-[6px] border-[#1F2633] bg-[#141922] shadow-[0_28px_60px_rgba(0,0,0,0.85)] ring-1 ring-white/15 sm:w-[240px] lg:w-full">
                <img
                  src="/screenshots/mobile-home-en.png"
                  alt="ENTEC Player on a smartphone"
                  className="w-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* 3. Platform Compatibility Strip */}
        <section className="mt-8 border-y border-white/[0.07] bg-[#10141B]">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-6">
            <span className="text-xs font-bold tracking-wide text-slate-400">Supported platforms</span>
            <div className="flex flex-wrap items-center gap-x-7 gap-y-2 text-xs font-semibold text-slate-300 sm:text-sm">
              <span>Android TV</span>
              <span className="text-slate-600">/</span>
              <span>Google TV</span>
              <span className="text-slate-600">/</span>
              <span>Windows 10 &amp; 11</span>
              <span className="text-slate-600">/</span>
              <span>Android Mobile</span>
              <span className="text-slate-600">/</span>
              <span>iPhone &amp; iPad</span>
              <span className="text-slate-600">/</span>
              <span>Web</span>
            </div>
          </div>
        </section>

        {/* 4. Interactive Store-Style App Showcase */}
        <section id="showcase" className="mx-auto max-w-6xl px-5 py-20 sm:px-6 sm:py-24">
          <div className="flex flex-col justify-between gap-6 border-b border-white/[0.08] pb-8 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-bold tracking-wide text-[#00CC99]">Screens from the app</p>
              <h2 className="mt-2 text-3xl font-black tracking-tight text-white sm:text-4xl">
                An interface built for clarity and speed
              </h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-slate-400">
              Browse the real app screens on TV, computer and phone, and see how it organizes your playlists and gets you to your content directly.
            </p>
          </div>

          {/* Tab Switcher */}
          <div
            role="tablist"
            aria-label="App screens"
            className="mt-8 flex gap-2 overflow-x-auto pb-2"
          >
            {SHOWCASE_TABS.map((tab) => {
              const active = tab.id === activeTab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTabId(tab.id)}
                  className={`shrink-0 rounded-lg border px-4 py-2 text-xs font-bold transition-colors sm:text-sm ${
                    active
                      ? "border-[#00CC99]/50 bg-[#00CC99]/12 text-[#2CE0B2]"
                      : "border-white/[0.08] bg-[#131720] text-slate-400 hover:border-white/[0.16] hover:text-white"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Active Screen Stage */}
          <div className="mt-6 overflow-hidden rounded-2xl border border-white/[0.09] bg-[#131720]">
            <div className="aspect-video w-full overflow-hidden border-b border-white/[0.07] bg-[#0E1219]">
              <img
                key={activeTab.image}
                src={activeTab.image}
                alt={activeTab.alt}
                className="h-full w-full object-cover"
              />
            </div>

            <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7">
                <p className="text-xs font-bold text-[#00CC99]">{activeTab.eyebrow}</p>
                <h3 className="mt-1.5 text-xl font-extrabold text-white sm:text-2xl">{activeTab.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{activeTab.description}</p>
              </div>
              <div className="flex flex-wrap gap-2 lg:col-span-5 lg:justify-end">
                {activeTab.specs.map((spec) => (
                  <span
                    key={spec}
                    className="rounded-lg border border-white/[0.08] bg-[#0C0F14] px-3 py-1.5 text-xs font-semibold text-slate-300"
                  >
                    {spec}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Mobile Showcase Pair */}
          <div className="mt-12 grid items-center gap-8 rounded-2xl border border-white/[0.08] bg-[#12161F] p-6 sm:p-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="inline-flex items-center gap-2 rounded-md border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-xs font-bold text-slate-300">
                <Smartphone className="size-3.5 text-[#00CC99]" />
                <span>Phones and tablets</span>
              </div>
              <h3 className="mt-4 text-2xl font-black text-white">The same power in your hand, wherever you are</h3>
              <p className="mt-3 text-sm leading-relaxed text-slate-400">
                On phones and tablets, the app gives you fast browsing of your live lists and video library, with a built-in tool to measure connection speed and latency before you watch.
              </p>
              <ul className="mt-6 space-y-2.5 text-sm text-slate-300">
                <li className="flex items-center gap-2.5">
                  <span className="size-1.5 rounded-full bg-[#00CC99]" />
                  <span>Instant download speed and latency (Ping) test</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="size-1.5 rounded-full bg-[#00CC99]" />
                  <span>Cast to your TV with Google Cast</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="size-1.5 rounded-full bg-[#00CC99]" />
                  <span>Switch instantly between 5 themes and Arabic or English</span>
                </li>
              </ul>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:col-span-7">
              <div className="mx-auto w-full max-w-[240px] overflow-hidden rounded-[1.8rem] border-[5px] border-[#1F2633] bg-[#141922] shadow-2xl ring-1 ring-white/10">
                <img
                  src="/screenshots/mobile-home-en.png"
                  alt="ENTEC Player home screen on a phone"
                  className="w-full object-cover"
                />
              </div>
              <div className="mx-auto w-full max-w-[240px] translate-y-4 overflow-hidden rounded-[1.8rem] border-[5px] border-[#1F2633] bg-[#141922] shadow-2xl ring-1 ring-white/10">
                <img
                  src="/screenshots/mobile-tools-en.png"
                  alt="Speed test and themes screen on a phone in ENTEC Player"
                  className="w-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* 5. Asymmetric Bento Capabilities Grid */}
        <section id="capabilities" className="border-t border-white/[0.07] bg-[#0F131A] py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-5 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-bold text-[#00CC99]">Features</p>
              <h2 className="mt-2 text-3xl font-black tracking-tight text-white sm:text-4xl">
                Practical details that make a daily difference
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-400">
                Every feature in ENTEC Player is built to solve a real problem users face on TV or phone.
              </p>
            </div>

            <div className="mt-10 grid gap-4 lg:grid-cols-12">
              {/* Wide Bento Card: Cloud Portal Sync */}
              <div className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#141923] p-7 lg:col-span-7">
                <div>
                  <div className="flex items-center justify-between gap-4">
                    <div className="inline-flex size-10 items-center justify-center rounded-xl border border-[#00CC99]/30 bg-[#00CC99]/10 text-[#00CC99]">
                      <RefreshCw className="size-5" />
                    </div>
                    <span className="rounded-md border border-white/[0.08] bg-[#0C0F14] px-2.5 py-1 font-mono text-[11px] text-slate-400">
                      Portal Cloud Sync
                    </span>
                  </div>
                  <h3 className="mt-5 text-xl font-extrabold text-white">
                    Manage your playlists in the browser and sync them instantly
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">
                    Stop typing long links with a TV remote. Open the control panel on your phone or computer, add M3U links or your provider details, and protect each playlist with a PIN — the update reaches your device right away.
                  </p>
                </div>

                <div className="mt-6 grid gap-2.5 rounded-xl border border-white/[0.06] bg-[#0C0F14] p-4 sm:grid-cols-3">
                  <div className="rounded-lg border border-white/[0.06] bg-[#131720] p-3">
                    <div className="text-[11px] text-slate-400">1. Device identity</div>
                    <div className="mt-1 font-mono text-xs font-bold text-white">MAC + Key</div>
                  </div>
                  <div className="rounded-lg border border-white/[0.06] bg-[#131720] p-3">
                    <div className="text-[11px] text-slate-400">2. Privacy lock</div>
                    <div className="mt-1 font-mono text-xs font-bold text-[#00CC99]">PIN · 4-8 Digits</div>
                  </div>
                  <div className="rounded-lg border border-white/[0.06] bg-[#131720] p-3">
                    <div className="text-[11px] text-slate-400">3. Live update</div>
                    <div className="mt-1 text-xs font-bold text-slate-200">Automatic instant sync</div>
                  </div>
                </div>
              </div>

              {/* Tall Bento Card: Voice & Phone Keyboard */}
              <div className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#141923] p-7 lg:col-span-5">
                <div>
                  <div className="inline-flex size-10 items-center justify-center rounded-xl border border-white/[0.1] bg-white/[0.04] text-slate-200">
                    <Mic className="size-5 text-[#00CC99]" />
                  </div>
                  <h3 className="mt-5 text-xl font-extrabold text-white">Voice search and typing from your phone</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">
                    Search with your voice, or start a temporary typing session from the search screen and type on your TV with your phone keyboard — smoothly and securely, with the session expiring automatically.
                  </p>
                </div>
                <div className="mt-6 flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#0C0F14] px-4 py-3 text-xs text-slate-300">
                  <span>Secure phone-to-TV typing session</span>
                  <span className="font-mono font-bold text-[#00CC99]">5m TTL</span>
                </div>
              </div>

              {/* Bottom 3 Bento Cards */}
              <div className="rounded-2xl border border-white/[0.08] bg-[#141923] p-6 lg:col-span-4">
                <div className="inline-flex size-10 items-center justify-center rounded-xl border border-white/[0.1] bg-white/[0.04] text-[#00CC99]">
                  <Radio className="size-5" />
                </div>
                <h3 className="mt-4 text-lg font-extrabold text-white">Program guide and catch-up</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  Follow the schedule (Now / Next EPG) and use Catch-up to go back to earlier programs when your provider offers it.
                </p>
              </div>

              <div className="rounded-2xl border border-white/[0.08] bg-[#141923] p-6 lg:col-span-4">
                <div className="inline-flex size-10 items-center justify-center rounded-xl border border-white/[0.1] bg-white/[0.04] text-[#00CC99]">
                  <Gauge className="size-5" />
                </div>
                <h3 className="mt-4 text-lg font-extrabold text-white">Speed and network test</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  A built-in tool measures download speed, latency and connection status so you know your network is ready before playing high-definition streams.
                </p>
              </div>

              <div className="rounded-2xl border border-white/[0.08] bg-[#141923] p-6 lg:col-span-4">
                <div className="inline-flex size-10 items-center justify-center rounded-xl border border-white/[0.1] bg-white/[0.04] text-[#00CC99]">
                  <Palette className="size-5" />
                </div>
                <h3 className="mt-4 text-lg font-extrabold text-white">5 themes and parental controls</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  Switch between 5 color themes, with full Arabic and English support and a PIN lock to protect selected categories.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 6. App-to-Portal Connection Guide */}
        <section id="onboarding" className="mx-auto max-w-6xl px-5 py-20 sm:px-6 sm:py-24">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-bold text-[#00CC99]">Quick start</p>
              <h2 className="mt-2 text-3xl font-black tracking-tight text-white sm:text-4xl">
                From the app screen to the control panel in 3 steps
              </h2>
            </div>
            <a
              href={PORTAL_URL}
              className="inline-flex w-fit items-center gap-2 text-sm font-bold text-[#00CC99] transition-colors hover:text-[#2CE0B2]"
            >
              <span>Go to the portal now</span>
              <ArrowUpRight className="size-4" />
            </a>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {[
              {
                num: "01",
                icon: MonitorSmartphone,
                title: "Copy your device ID and key",
                body: "When you open the app, your installation ID (MAC) and Device Key appear on the activation or settings screen.",
              },
              {
                num: "02",
                icon: KeyRound,
                title: "Open the Control Panel (Portal)",
                body: "Click \"Control Panel\" at the top of this page to sign in to the portal with your device ID and key in seconds.",
              },
              {
                num: "03",
                icon: Cast,
                title: "Add your playlists and watch",
                body: "Add playlist links or source details, with an optional PIN lock, and the app on your screen updates automatically.",
              },
            ].map(({ num, icon: Icon, title, body }) => (
              <div key={num} className="rounded-2xl border border-white/[0.08] bg-[#131720] p-7">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold tracking-widest text-[#00CC99]">{num}</span>
                  <Icon className="size-5 text-slate-400" />
                </div>
                <h3 className="mt-5 text-lg font-extrabold text-white">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 7. FAQ + Legal Transparency */}
        <section id="faq" className="border-t border-white/[0.07] bg-[#0F131A] py-20 sm:py-24">
          <div className="mx-auto max-w-4xl px-5 sm:px-6">
            <div className="text-center">
              <p className="text-xs font-bold text-[#00CC99]">FAQ</p>
              <h2 className="mt-2 text-3xl font-black tracking-tight text-white">Everything you need to know before you start</h2>
            </div>

            <div className="mt-10 divide-y divide-white/[0.08] rounded-2xl border border-white/[0.08] bg-[#131720]">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                      className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left transition-colors hover:bg-white/[0.02]"
                    >
                      <span className="text-sm font-bold text-white sm:text-base">{item.q}</span>
                      <ChevronDown
                        className={`size-4 shrink-0 text-slate-400 transition-transform duration-200 ${isOpen ? "rotate-180 text-[#00CC99]" : ""}`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-6 pb-5 text-sm leading-relaxed text-slate-400">{item.a}</div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Store-Compliant Legal Notice */}
            <div className="mt-8 flex items-start gap-3.5 rounded-xl border border-white/[0.08] bg-[#131720] p-5 text-xs leading-relaxed text-slate-400 sm:text-sm">
              <ShieldCheck className="mt-0.5 size-5 shrink-0 text-[#00CC99]" />
              <div>
                <span className="font-bold text-slate-200">Use and responsibility notice: </span>
                ENTEC Player is an independent media and playlist player. It does not provide, sell or host any TV channels, movies or series. Users alone are responsible for adding playlists and sources they have the legal right to access.
              </div>
            </div>
          </div>
        </section>

        {/* 8. Closing Portal CTA */}
        <section className="mx-auto max-w-6xl px-5 py-16 sm:px-6 sm:py-20">
          <div className="flex flex-col items-start justify-between gap-8 rounded-2xl border border-[#00CC99]/25 bg-gradient-to-r from-[#00CC99]/10 via-[#131720] to-[#131720] p-8 sm:p-12 md:flex-row md:items-center">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-[#00CC99]">
                <Lock className="size-3.5" />
                <span>Encrypted HTTPS connection · PIN data protection</span>
              </div>
              <h2 className="mt-3 text-2xl font-black tracking-tight text-white sm:text-3xl">
                Ready to add your playlists and manage your device?
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Go to the user control panel now, sign in with your device details and organize your playlists.
              </p>
            </div>

            <a
              href={PORTAL_URL}
              className="inline-flex shrink-0 items-center gap-2.5 rounded-xl bg-[#00CC99] px-7 py-3.5 text-sm font-extrabold text-[#081016] transition-colors hover:bg-[#19DBA9] sm:text-base"
            >
              <span>Open the Control Panel</span>
              <ArrowUpRight className="size-4" />
            </a>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/[0.08] bg-[#090B0F] py-10">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-6 px-5 sm:px-6 md:flex-row md:items-center">
          <div className="flex items-center gap-3">
            <BrandMark className="size-7" />
            <div>
              <p className="text-sm font-black text-white">
                <span className="text-[#00CC99]">ENTEC</span> Player
              </p>
              <p className="text-xs text-slate-500">
                © {new Date().getFullYear()} EN TEC · All rights reserved
              </p>
              <p className="mt-1 text-xs text-slate-500">
                No ads, no tracking · The app provides no channels or content
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-400">
            <a href="/app-policies/privacy.html" className="transition-colors hover:text-white">
              Privacy Policy
            </a>
            <a href="/app-policies/terms.html" className="transition-colors hover:text-white">
              Terms of Use
            </a>
            <a href="/app-policies/deletion.html" className="transition-colors hover:text-white">
              Data Deletion
            </a>
            <a href="/app-policies/credits.html" className="transition-colors hover:text-white">
              Demo Media Credits
            </a>
            <a href="/app-policies/licenses.html" className="transition-colors hover:text-white">
              Open-Source Licenses
            </a>
            <a href="/app-policies/legal.html" className="transition-colors hover:text-white">
              Legal Notice
            </a>
            <a href="/app-policies/security.html" className="transition-colors hover:text-white">
              Report a Vulnerability
            </a>
            <a href="/app-policies/help.html" className="transition-colors hover:text-white">
              User Guide
            </a>
            <a href="mailto:info@entec.store" className="font-mono transition-colors hover:text-[#00CC99]">
              info@entec.store
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
