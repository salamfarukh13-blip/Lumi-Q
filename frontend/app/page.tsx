"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useAuth } from "../context/AuthContext";
import type { User } from "../lib/auth";
import CameraScanner, { type CapturedScanPayload } from "../components/Scanner/CameraScanner";
import {
  analyzeScanImage,
  getApiBase,
  type FacialRegionAnalysis,
  type KeyObservation,
  type RecommendedProduct,
  type RoutineStep as ApiRoutineStep,
  type ScanAnalysisResponse,
  type SkinCategoryScore,
} from "../lib/scanApi";

type Product = {
  id: number;
  name: string;
  brand: string;
  kind: string;
  price: number;
  tag: string;
  desc: string;
  ingredients: string[];
  reason?: string;
  safetyBadges?: string[];
};

type RoutineItem = {
  id: number;
  time: "AM" | "PM";
  name: string;
  detail: string;
  done: boolean;
};

type SavedScan = {
  id: string;
  date: string;
  quality: string;
  brightness: number;
  sharpness: number;
  redness: number;
  note: string;
  disclaimer: string;
  appearance: string;
  imageQualityScore: number;
  facesDetected: number;
  detectionMethod: string;
  landmarksUsed: boolean;
  shineIndex: number;
  toneVariation: number;
  textureVariation: number;
  categories: SkinCategoryScore[];
  facialRegions: FacialRegionAnalysis[];
  keyObservations: KeyObservation[];
  routine: ApiRoutineStep[];
  products: RecommendedProduct[];
  aiExplanation: string;
};

const defaultProducts: Product[] = [
  {
    id: 1,
    name: "Barrier Repair Moisturizer",
    brand: "Dew Theory",
    kind: "Moisturizer",
    price: 549,
    tag: "Barrier support",
    desc: "A simple daily moisturizer concept with ceramides, glycerin and panthenol for barrier comfort.",
    ingredients: ["Ceramides", "Glycerin", "Panthenol"],
    safetyBadges: ["Sample Prototype Listing", "Barrier Focus"],
  },
  {
    id: 2,
    name: "Daily Gel Cleanser",
    brand: "PureKind",
    kind: "Cleanser",
    price: 399,
    tag: "Gentle cleanse",
    desc: "A gentle amino-acid cleanser concept for a fresh, non-stripping cleanse.",
    ingredients: ["Glycerin", "Amino-acid surfactants", "Panthenol"],
    safetyBadges: ["Sample Prototype Listing", "Low-Foam Gentle"],
  },
  {
    id: 3,
    name: "Niacinamide Serum 5%",
    brand: "Botaniq Lab",
    kind: "Serum",
    price: 699,
    tag: "Tone + oil balance",
    desc: "A moderate-strength niacinamide serum concept to help balance surface shine and uneven tone appearance.",
    ingredients: ["Niacinamide 5%", "Zinc PCA", "Panthenol"],
    safetyBadges: ["Sample Prototype Listing", "Patch Test Advised"],
  },
  {
    id: 4,
    name: "Daily SPF 50 Sunscreen",
    brand: "Sunveil",
    kind: "Sunscreen",
    price: 599,
    tag: "Daily UV protection",
    desc: "Broad-spectrum daytime sun protection concept to support even tone and daily skin health.",
    ingredients: ["Broad-Spectrum UV Filters", "Glycerin", "Vitamin E"],
    safetyBadges: ["Sample Prototype Listing", "SPF 50 PA++++"],
  },
  {
    id: 5,
    name: "Oil Control Gel Cleanser",
    brand: "Lumi Q Essentials",
    kind: "Cleanser",
    price: 429,
    tag: "T-zone clarity",
    desc: "A balancing cleanser concept with mild salicylic acid and green tea extract for shine-prone T-zones.",
    ingredients: ["Salicylic Acid 0.5%", "Green Tea", "Glycerin"],
    safetyBadges: ["Sample Prototype Listing", "T-Zone Friendly"],
  },
  {
    id: 6,
    name: "Oil-Free Water Gel",
    brand: "Lumi Q Pure",
    kind: "Moisturizer",
    price: 499,
    tag: "Lightweight hydration",
    desc: "Breathable water-gel hydration concept with hyaluronic acid and panthenol without heavy residue.",
    ingredients: ["Hyaluronic Acid", "Panthenol", "Allantoin"],
    safetyBadges: ["Sample Prototype Listing", "Lightweight Gel"],
  },
  {
    id: 7,
    name: "Calm Centella Soothing Serum",
    brand: "Lumi Q SkinLab",
    kind: "Serum",
    price: 649,
    tag: "Calming support",
    desc: "Gentle soothing serum concept featuring centella asiatica and azelaic derivative for redness-prone appearance.",
    ingredients: ["Centella Asiatica", "Azelaic Derivative", "Allantoin"],
    safetyBadges: ["Sample Prototype Listing", "Fragrance-Free Concept"],
  },
  {
    id: 8,
    name: "Multi-Weight Hyaluronic Serum",
    brand: "Lumi Q Daily",
    kind: "Serum",
    price: 599,
    tag: "Deep hydration",
    desc: "Humectant-rich hydration serum concept for skin that feels tight or looks matte/dehydrated.",
    ingredients: ["Hyaluronic Acid", "Glycerin", "Beta-Glucan"],
    safetyBadges: ["Sample Prototype Listing", "Humectant Rich"],
  },
  {
    id: 9,
    name: "Tranexamic Tone & Glow Serum",
    brand: "Lumi Q SkinLab",
    kind: "Serum",
    price: 729,
    tag: "Uneven tone + glow",
    desc: "Gentle brightening serum concept with tranexamic acid and niacinamide to support uneven tone appearance.",
    ingredients: ["Tranexamic Acid 3%", "Niacinamide 2%", "Licorice Root"],
    safetyBadges: ["Sample Prototype Listing", "Tone Support"],
  },
  {
    id: 10,
    name: "PHA 5% Gentle Texture Serum",
    brand: "Lumi Q Pure",
    kind: "Treatment",
    price: 649,
    tag: "Texture + pore care",
    desc: "Mild polyhydroxy acid resurfacing concept to smooth surface texture contrast without harsh stinging.",
    ingredients: ["Gluconolactone (PHA 5%)", "Panthenol", "Glycerin"],
    safetyBadges: ["Sample Prototype Listing", "Gentle Exfoliation"],
  },
  {
    id: 11,
    name: "Caffeine & Peptide Eye Serum",
    brand: "Lumi Q Daily",
    kind: "Treatment",
    price: 599,
    tag: "Under-eye care",
    desc: "Lightweight under-eye serum concept with caffeine and peptides for tired or shadowed under-eye appearance.",
    ingredients: ["Caffeine", "Peptides", "Hyaluronic Acid"],
    safetyBadges: ["Sample Prototype Listing", "Under-Eye Care"],
  },
];

const initialRoutine: RoutineItem[] = [
  { id: 1, time: "AM", name: "Gentle cleanser", detail: "Cleanse without scrubbing", done: false },
  { id: 2, time: "AM", name: "Moisturizer", detail: "Apply a comfortable layer", done: false },
  { id: 3, time: "AM", name: "Broad-spectrum sunscreen", detail: "Use as directed; reapply outdoors", done: false },
  { id: 4, time: "PM", name: "Gentle cleanser", detail: "Remove daily buildup", done: false },
  { id: 5, time: "PM", name: "Moisturizer", detail: "Support skin comfort overnight", done: false },
];

const EMPTY_HISTORY: SavedScan[] = [];
const EMPTY_SAVED: number[] = [];
const storageCache = new Map<string, { raw: string | null; value: unknown }>();

function clearStorageKey(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {
    // Ignore storage access errors
  }
  storageCache.delete(key);
  window.dispatchEvent(new Event(`lumi-storage:${key}`));
}

function useLocalStorageState<T>(key: string, fallback: T): [T, (next: T) => void] {
  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      const handler = (event: Event) => {
        if (event instanceof StorageEvent && event.key !== null && event.key !== key) return;
        onStoreChange();
      };
      window.addEventListener("storage", handler);
      window.addEventListener(`lumi-storage:${key}`, handler);
      return () => {
        window.removeEventListener("storage", handler);
        window.removeEventListener(`lumi-storage:${key}`, handler);
      };
    },
    [key]
  );

  const getSnapshot = useCallback((): T => {
    try {
      const raw = localStorage.getItem(key);
      const cached = storageCache.get(key);
      if (cached && cached.raw === raw) {
        return cached.value as T;
      }
      const value = raw ? (JSON.parse(raw) as T) : fallback;
      storageCache.set(key, { raw, value });
      return value;
    } catch {
      return fallback;
    }
  }, [key, fallback]);

  const getServerSnapshot = useCallback((): T => fallback, [fallback]);
  const value = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const setValue = useCallback(
    (next: T) => {
      try {
        const raw = JSON.stringify(next);
        localStorage.setItem(key, raw);
        storageCache.set(key, { raw, value: next });
      } catch {
        // Ignore storage quota / privacy mode errors
      }
      window.dispatchEvent(new Event(`lumi-storage:${key}`));
    },
    [key]
  );

  return [value, setValue];
}

function toSavedScan(data: ScanAnalysisResponse): SavedScan {
  return {
    id: String(data.scan_id),
    date: new Date().toLocaleString(),
    quality: String(data.quality.label ?? "Usable lighting"),
    brightness: Number(data.quality.brightness ?? 0),
    sharpness: Number(data.quality.sharpness ?? 0),
    redness: Number(data.visual_signals.red_channel_share ?? 0),
    note: String(data.note ?? "Image check completed."),
    disclaimer: String(data.disclaimer ?? "Experimental image observations only."),
    appearance: String(data.appearance_summary ?? data.skin_type ?? "Balanced Appearance"),
    imageQualityScore: Number(data.image_quality_score ?? data.confidence_score ?? 0),
    facesDetected: Number(data.face_detection?.faces_detected ?? 1),
    detectionMethod: String(data.face_detection?.method ?? "opencv"),
    landmarksUsed: Boolean(data.face_detection?.landmarks_used),
    shineIndex: Number(data.visual_signals.shine_index ?? 0),
    toneVariation: Number(data.visual_signals.tone_variation ?? 0),
    textureVariation: Number(data.visual_signals.texture_variation ?? 0),
    categories: data.categories ?? [],
    facialRegions: data.facial_regions ?? [],
    keyObservations: data.key_observations ?? [],
    routine: data.routine ?? [],
    products: data.products ?? [],
    aiExplanation: String(data.ai_explanation ?? ""),
  };
}

function fallbackChatReply(question: string): string {
  const lower = question.toLowerCase();
  if (lower.includes("niacinamide")) {
    return "Niacinamide is commonly used to support the skin barrier and improve the appearance of uneven tone. Start with a modest concentration, introduce it gradually and stop if irritation occurs.";
  }
  if (lower.includes("retinol")) {
    return "Retinoids can irritate skin, especially when starting. Introduce slowly at night, avoid combining multiple strong actives at first, use moisturizer and wear sunscreen during the day.";
  }
  if (lower.includes("sunscreen") || lower.includes("spf")) {
    return "Choose a broad-spectrum SPF 30 or higher sunscreen that you can apply generously and reapply as directed, especially outdoors.";
  }
  if (lower.includes("dry")) {
    return "For dry-feeling skin, try a gentle cleanser and a moisturizer with humectants such as glycerin plus barrier-supporting ingredients. Avoid harsh scrubs and very hot water.";
  }
  if (lower.includes("acne") || lower.includes("pimple")) {
    return "For blemish-prone skin, keep the routine gentle and consistent. Avoid picking or harsh scrubbing. Persistent, painful or scarring acne deserves advice from a dermatologist.";
  }
  return "For a simple routine, focus on gentle cleansing, moisturizer and daily broad-spectrum sunscreen. Introduce one new product at a time and patch test. If you have persistent irritation or a medical concern, consult a dermatologist.";
}

// Wait for AuthContext to restore the session before reading dashboard data.
export default function Home() {
  const { user, isAuthenticated, isLoading, logout } = useAuth();

  if (isLoading) {
    return (
      <main
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          padding: "24px",
          background: "var(--background)",
        }}
        aria-busy="true"
      >
        <div className="profile-card" style={{ maxWidth: "420px", margin: 0 }} role="status">
          <div className="brand-mark">lq</div>
          <div>
            <h2>Welcome to Lumi Q</h2>
            <p>Getting your skincare space ready…</p>
          </div>
        </div>
      </main>
    );
  }

  const account = isAuthenticated ? user : null;

  // A different key gives each session its own dashboard state.
  return (
    <Dashboard
      key={account ? `user:${account.id}` : "guest"}
      user={account}
      logout={logout}
    />
  );
}

function Dashboard({ user, logout }: { user: User | null; logout: () => void }) {
  const displayName = user?.name.trim() || "Guest explorer";
  const firstName = displayName.split(/\s+/)[0];
  const avatarLetter = user ? Array.from(displayName)[0].toLocaleUpperCase() : "G";

  // Keep original guest keys. Signed-in users get a separate browser namespace.
  const storageKey = (key: string) =>
    user ? `${key}:user:${encodeURIComponent(user.id)}` : key;

  const [tab, setTab] = useState("Overview");
  const [routine, setRoutine] = useLocalStorageState<RoutineItem[]>(
    storageKey("lumi-routine"),
    initialRoutine
  );
  const [scan, setScan] = useLocalStorageState<SavedScan | null>(
    storageKey("lumi-scan"),
    null
  );
  const [scanHistory, setScanHistory] = useLocalStorageState<SavedScan[]>(
    storageKey("lumi-scan-history"),
    EMPTY_HISTORY
  );
  const [saved, setSaved] = useLocalStorageState<number[]>(
    storageKey("lumi-saved"),
    EMPTY_SAVED
  );

  // Prevent an unfinished scan from saving after this dashboard has unmounted.
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const [catalog, setCatalog] = useState<Product[]>(defaultProducts);
  const [busy, setBusy] = useState(false);
  const [scanError, setScanError] = useState("");
  const [notice, setNotice] = useState("");

  const [chat, setChat] = useState([
    {
      who: "Lumi",
      text: "Hi! I’m Lumi, your skincare companion. Ask me about ingredients, routines or your recent facial check.",
    },
  ]);
  const [question, setQuestion] = useState("");
  const [chatBusy, setChatBusy] = useState(false);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [activeIngredientProduct, setActiveIngredientProduct] = useState<Product | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`${getApiBase()}/api/v1/scan/products`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.products?.length) return;
        const mapped: Product[] = data.products.map((p: RecommendedProduct) => ({
          id: p.id,
          name: p.name,
          brand: p.brand,
          kind: p.category,
          price: p.price_inr,
          tag: p.tag,
          desc: p.desc,
          ingredients: p.ingredients,
          safetyBadges: p.safety_badges,
        }));
        setCatalog(mapped);
      })
      .catch(() => {
        // Keep local sample catalog if backend is offline
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(
    () =>
      catalog.filter(
        (p) =>
          (category === "All" || p.kind === category) &&
          `${p.name} ${p.brand} ${p.ingredients.join(" ")} ${p.tag}`
            .toLowerCase()
            .includes(search.toLowerCase())
      ),
    [catalog, search, category]
  );

  function toggleRoutine(id: number) {
    const next = routine.map((x) => (x.id === id ? { ...x, done: !x.done } : x));
    setRoutine(next);
  }

  function applySuggestedRoutine(steps: ApiRoutineStep[]) {
    if (!steps.length) return;
    const mapped: RoutineItem[] = steps.map((s, idx) => ({
      id: idx + 1,
      time: s.time === "PM" ? "PM" : "AM",
      name: `${s.category}: ${s.name}`,
      detail: s.description,
      done: false,
    }));
    setRoutine(mapped);
    setNotice("Suggested routine applied to your Routine checklist.");
    setTab("Routine");
  }

  function toggleSaved(productId: number) {
    const next = saved.includes(productId)
      ? saved.filter((x) => x !== productId)
      : [...saved, productId];
    setSaved(next);
  }

  async function handleAnalyze(payload: CapturedScanPayload) {
    setBusy(true);
    setScanError("");
    setNotice("");
    try {
      const data = await analyzeScanImage(payload.file, {
        faceBox: payload.faceBox,
        regionBoxes: payload.regionBoxes,
      });
      if (!mounted.current) return;
      const item = toSavedScan(data);
      const nextHistory = [item, ...scanHistory.filter((s) => s.id !== item.id)].slice(0, 10);
      setScan(item);
      setScanHistory(nextHistory);
      setTab("Results");
    } catch (e: unknown) {
      if (mounted.current) {
        setScanError(e instanceof Error ? e.message : "Unable to analyze this image.");
      }
    } finally {
      if (mounted.current) setBusy(false);
    }
  }

  async function ask() {
    const q = question.trim();
    if (!q || chatBusy) return;
    setQuestion("");
    setChat((c) => [...c, { who: "You", text: q }]);
    setChatBusy(true);

    try {
      const res = await fetch(`${getApiBase()}/api/v1/chat/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: q,
          skin_type: scan?.appearance || "Unknown",
          routine: scan?.routine || [],
        }),
      });
      if (!res.ok) throw new Error("Backend chat unavailable");
      const data = await res.json();
      setChat((c) => [
        ...c,
        { who: "Lumi", text: String(data.reply || fallbackChatReply(q)) },
      ]);
    } catch {
      setChat((c) => [...c, { who: "Lumi", text: fallbackChatReply(q) }]);
    } finally {
      setChatBusy(false);
    }
  }

  const completed = routine.filter((x) => x.done).length;
  const nav = ["Overview", "AI Scan", "Results", "Routine", "Marketplace", "Lumi AI", "Profile"];

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">lq</div>
          <div>
            <b>Lumi Q</b>
            <small>SKINCARE, MADE PERSONAL</small>
          </div>
        </div>

        <div className="workspace">
          <span className="eyebrow">WORKSPACE</span>
          {nav.map((n, i) => (
            <button
              key={n}
              type="button"
              onClick={() => {
                setNotice("");
                setScanError("");
                setTab(n);
              }}
              className={`nav-item ${tab === n ? "active" : ""}`}
            >
              <span className="nav-icon">{["⌂", "◎", "◉", "☼", "▦", "✳", "♙"][i]}</span>
              <span>{n}</span>
              {n === "AI Scan" && <i>LIVE</i>}
            </button>
          ))}
        </div>

        <div className="sidebar-bottom">
          <div className="help-card">
            <span>✦ Your skin journey</span>
            <p>Small, consistent steps make a routine easier to follow.</p>
            <button type="button" onClick={() => setTab("Routine")}>
              View my routine ↗
            </button>
          </div>
          <button
            type="button"
            className="user-mini"
            onClick={() => {
              setNotice("");
              setTab("Profile");
            }}
            aria-label="Open your profile"
            style={{ width: "100%", textAlign: "left", color: "var(--foreground)" }}
          >
            <div className="avatar">{avatarLetter}</div>
            <div style={{ minWidth: 0, overflow: "hidden", flex: 1 }}>
              <b style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {displayName}
              </b>
              <small style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {user ? user.email : "Personal skincare space"}
              </small>
            </div>
            <span aria-hidden="true">›</span>
          </button>
        </div>
      </aside>

      <section className="main-area">
        <header className="topbar" style={{ flexWrap: "wrap", gap: "8px" }}>
          <div className="crumb">
            Workspace <span>/</span> <b>{tab}</b>
          </div>
          <div className="top-actions" style={{ flexWrap: "wrap" }}>
            <span className="status-dot">{user ? "● Signed in" : "● Guest workspace"}</span>
            {!user && (
              <>
                <Link href="/login" className="secondary-button" style={{ padding: "7px 12px" }}>
                  Log in
                </Link>
                <Link href="/register" className="primary-button" style={{ padding: "7px 12px" }}>
                  Register
                </Link>
              </>
            )}
            <button
              type="button"
              className="icon-button"
              aria-label="About this prototype"
              onClick={() =>
                setNotice(
                  "Lumi Q prototype: live MediaPipe face landmarks, computer-vision image checks, and sample skincare listings."
                )
              }
            >
              ?
            </button>
            <button
              type="button"
              className="avatar small"
              style={{ border: 0 }}
              aria-label="Open your profile"
              onClick={() => {
                setNotice("");
                setTab("Profile");
              }}
            >
              {avatarLetter}
            </button>
          </div>
        </header>

        <div className="content">
          {notice && <p className="notice">{notice}</p>}

          {tab === "Overview" && (
            <>
              <div className="welcome-row">
                <div>
                  <div className="eyebrow green">YOUR PERSONAL SKINCARE SPACE</div>
                  {user && (
                    <p style={{ color: "var(--primary-dark)", fontWeight: 700, overflowWrap: "anywhere" }}>
                      Welcome back, {firstName}!
                    </p>
                  )}
                  <h1>
                    A little care goes
                    <br />a <em>long way.</em>
                  </h1>
                  <p className="subhead">
                    Understand your skin, build a routine you love, and make every step count.
                  </p>
                </div>
                <div className="welcome-art">
                  <div className="sun-orb">✳</div>
                  <div className="leaf leaf-one">⌁</div>
                  <div className="art-caption">
                    YOUR GLOW,
                    <br />
                    <b>YOUR RHYTHM.</b>
                  </div>
                </div>
              </div>

              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-top">
                    <span>LAST SKIN CHECK</span>
                    <span className="stat-icon">◎</span>
                  </div>
                  <strong>{scan ? scan.appearance : "Not yet"}</strong>
                  <small>{scan ? scan.date : "Your first scan is one step away"}</small>
                </div>
                <div className="stat-card">
                  <div className="stat-top">
                    <span>ROUTINE PROGRESS</span>
                    <span className="stat-icon">☼</span>
                  </div>
                  <strong>
                    {completed}/{routine.length} <small className="inline-muted">steps</small>
                  </strong>
                  <div className="progress">
                    <i style={{ width: `${routine.length ? (completed / routine.length) * 100 : 0}%` }} />
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-top">
                    <span>SAVED FINDS</span>
                    <span className="stat-icon">♡</span>
                  </div>
                  <strong>{saved.length}</strong>
                  <small>Sample products you want to explore</small>
                </div>
              </div>

              <div className="section-heading">
                <div>
                  <span className="eyebrow">A GOOD PLACE TO BEGIN</span>
                  <h2>Your skincare, simplified</h2>
                </div>
                <span className="soft-pill">Made for everyday care</span>
              </div>

              <div className="action-grid">
                <button
                  type="button"
                  className="action-card scan-card"
                  onClick={() => setTab("AI Scan")}
                >
                  <div className="action-icon">◎</div>
                  <span className="eyebrow">01 / DISCOVER</span>
                  <h3>Meet your skin</h3>
                  <p>Use your live camera with face-landmark alignment or upload a photo.</p>
                  <b>
                    Start a skin check <span>↗</span>
                  </b>
                </button>
                <button
                  type="button"
                  className="action-card routine-card"
                  onClick={() => setTab("Routine")}
                >
                  <div className="action-icon">☼</div>
                  <span className="eyebrow">02 / BUILD HABITS</span>
                  <h3>Find your rhythm</h3>
                  <p>Keep your morning and evening essentials in one simple place.</p>
                  <b>
                    Open my routine <span>↗</span>
                  </b>
                </button>
                <button
                  type="button"
                  className="action-card shop-card"
                  onClick={() => setTab("Marketplace")}
                >
                  <div className="action-icon">✳</div>
                  <span className="eyebrow">03 / EXPLORE</span>
                  <h3>Thoughtful finds</h3>
                  <p>Browse a curated sample catalog and learn about ingredients.</p>
                  <b>
                    Explore products <span>↗</span>
                  </b>
                </button>
              </div>

              <div className="bottom-note">
                <span>✦</span>
                <p>
                  <b>A gentle reminder</b> — skin changes with time, environment and routine. This
                  prototype offers general cosmetic guidance, not medical diagnosis.
                </p>
              </div>
            </>
          )}

          {tab === "AI Scan" && (
            <>
              <div className="page-intro">
                <span className="eyebrow green">LUMI Q / LIVE FACE CHECK</span>
                <h1>
                  Let&apos;s get to know
                  <br />
                  <em>your skin.</em>
                </h1>
                <p className="subhead">
                  Start your front camera, align your face inside the landmark guide, and capture a
                  clear frame. If camera access is unavailable, upload a photo instead.
                </p>
              </div>

              {scanError && (
                <p role="alert" className="notice error">
                  {scanError}
                </p>
              )}

              <div className="scan-layout">
                <CameraScanner busy={busy} onAnalyze={handleAnalyze} variant="botanical" />

                <div className="tips-panel">
                  <span className="eyebrow green">FOR A CLEARER CHECK</span>
                  <h3>Three little tips</h3>
                  <div className="tip">
                    <span>01</span>
                    <div>
                      <b>Face the camera</b>
                      <p>Keep one face centered inside the oval until landmarks lock green.</p>
                    </div>
                  </div>
                  <div className="tip">
                    <span>02</span>
                    <div>
                      <b>Find soft daylight</b>
                      <p>Avoid strong shadows, harsh overhead glare and backlighting.</p>
                    </div>
                  </div>
                  <div className="tip">
                    <span>03</span>
                    <div>
                      <b>Keep it natural</b>
                      <p>Use a clean frame without filters so region signals stay accurate.</p>
                    </div>
                  </div>
                  <div className="privacy-note">
                    ♧{" "}
                    <span>
                      Your live camera stream stays in this browser. Only the captured frame you
                      choose to analyze is sent to your local demo API.
                    </span>
                  </div>
                </div>
              </div>
            </>
          )}

          {tab === "Results" && (
            <>
              <div className="page-intro compact">
                <span className="eyebrow green">YOUR IMAGE CHECK</span>
                <h1>
                  Here is your <em>snapshot.</em>
                </h1>
                <p className="subhead">
                  Image-quality checks, facial region signals, and general sample product suggestions
                  based on your captured frame.
                </p>
              </div>

              {scan ? (
                <div className="results-stack">
                  <div className="results-grid">
                    <div className="result-main">
                      <span className="eyebrow">EXPERIMENTAL APPEARANCE &amp; QUALITY</span>
                      <h2>
                        {scan.appearance} · {scan.quality}
                      </h2>
                      <p>
                        Brightness: <b>{scan.brightness}/255</b> · Sharpness:{" "}
                        <b>{scan.sharpness}</b> · Quality Score: <b>{scan.imageQualityScore}%</b>
                      </p>
                      <div className="meter">
                        <i style={{ width: `${Math.min(100, (scan.brightness / 255) * 100)}%` }} />
                      </div>
                      <p className="meta-line">
                        Face detection: <b>{scan.facesDetected} face</b> ({scan.detectionMethod}
                        {scan.landmarksUsed ? " · 6 landmark regions" : ""})
                      </p>
                      {scan.aiExplanation && <div className="result-note">{scan.aiExplanation}</div>}
                      {scan.keyObservations.length > 0 && (
                        <ul className="obs-list">
                          {scan.keyObservations.map((obs, idx) => (
                            <li key={idx}>✦ {obs.text}</li>
                          ))}
                        </ul>
                      )}
                      <small>
                        Scan reference: {scan.id} · {scan.date} · {scan.disclaimer}
                      </small>
                    </div>

                    <div className="result-side">
                      <span className="eyebrow">VISUAL SIGNALS</span>
                      <strong>{scan.redness}%</strong>
                      <p>
                        Red-channel share · Shine index: <b>{scan.shineIndex}/100</b> · Tone
                        variation: <b>{scan.toneVariation}/100</b>
                      </p>
                      <p className="signal-disclaimer">
                        These are image-derived pixel statistics, not a clinical redness or
                        skin-condition diagnosis.
                      </p>
                      <button
                        type="button"
                        className="secondary-button"
                        onClick={() => setTab("AI Scan")}
                      >
                        Take another photo
                      </button>
                    </div>
                  </div>

                  {scan.categories && scan.categories.length > 0 && (
                    <div className="panel-card">
                      <div className="panel-head">
                        <div>
                          <span className="eyebrow green">10 SKIN VISUAL CATEGORIES</span>
                          <h3>Measured observations across 10 categories</h3>
                        </div>
                        <span className="soft-pill">
                          {scan.categories.length} experimental checks
                        </span>
                      </div>
                      <div className="categories-grid">
                        {scan.categories.map((cat) => (
                          <div key={cat.key} className="category-card">
                            <div className="category-top">
                              <b>{cat.name}</b>
                              <span
                                className={`level-badge ${cat.level
                                  .toLowerCase()
                                  .replace(/\s+/g, "-")}`}
                              >
                                {cat.level} · {cat.score}/100
                              </span>
                            </div>
                            <div className="meter compact-meter">
                              <i style={{ width: `${Math.max(0, Math.min(100, cat.score))}%` }} />
                            </div>
                            <p>{cat.summary}</p>
                            <small>Region: {cat.target_region}</small>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {scan.facialRegions.length > 0 && (
                    <div className="panel-card">
                      <div className="panel-head">
                        <div>
                          <span className="eyebrow green">FACIAL REGION ANALYSIS</span>
                          <h3>Measured observations by region</h3>
                        </div>
                        <span className="soft-pill">Experimental image signals</span>
                      </div>
                      <div className="regions-grid">
                        {scan.facialRegions.map((region) => (
                          <div key={region.region} className="region-card">
                            <div className="region-top">
                              <b>{region.region}</b>
                              <span className="soft-pill">{region.status}</span>
                            </div>
                            <p>{region.observation}</p>
                            <small>
                              Shine {region.shine_level}/100 · Red signal {region.redness_level}
                              /100 · Tone var {region.tone_variation}/100
                            </small>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {scan.products.length > 0 && (
                    <div className="panel-card">
                      <div className="panel-head">
                        <div>
                          <span className="eyebrow green">PERSONALIZED SAMPLE SUGGESTIONS</span>
                          <h3>Matched sample products for your scan</h3>
                        </div>
                        <div className="inline-actions">
                          {scan.routine.length > 0 && (
                            <button
                              type="button"
                              className="secondary-button"
                              onClick={() => applySuggestedRoutine(scan.routine)}
                            >
                              Apply suggested routine
                            </button>
                          )}
                          <button
                            type="button"
                            className="secondary-button"
                            onClick={() => setTab("Marketplace")}
                          >
                            Browse all sample items
                          </button>
                        </div>
                      </div>

                      <div className="recommended-grid">
                        {scan.products.map((item) => (
                          <div key={item.id} className="recommended-card">
                            <span className="eyebrow">
                              {item.brand} · {item.category} · SAMPLE
                            </span>
                            <h4>{item.name}</h4>
                            <p className="match-reason">{item.reason}</p>
                            <div className="ingredient-tags">
                              {item.ingredients.map((ing) => (
                                <span key={ing}>{ing}</span>
                              ))}
                            </div>
                            <div className="product-bottom">
                              <b>₹{item.price_inr}</b>
                              <div className="inline-actions">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setActiveIngredientProduct({
                                      id: item.id,
                                      name: item.name,
                                      brand: item.brand,
                                      kind: item.category,
                                      price: item.price_inr,
                                      tag: item.tag,
                                      desc: item.desc,
                                      ingredients: item.ingredients,
                                      reason: item.reason,
                                      safetyBadges: item.safety_badges,
                                    })
                                  }
                                >
                                  Ingredients
                                </button>
                                <button type="button" onClick={() => toggleSaved(item.id)}>
                                  {saved.includes(item.id) ? "♥ Saved" : "♡ Save"}
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                      <p className="fine-print">
                        Sample prototype catalog matched to image signals. Not medical prescriptions;
                        no checkout is enabled.
                      </p>
                    </div>
                  )}

                  {scanHistory.length > 1 && (
                    <div className="panel-card">
                      <span className="eyebrow">SCAN HISTORY</span>
                      <h3>Recent checks in this browser</h3>
                      <div className="history-list">
                        {scanHistory.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            className={`history-row ${item.id === scan.id ? "active" : ""}`}
                            onClick={() => setScan(item)}
                          >
                            <span>
                              <b>{item.appearance}</b> · {item.quality}
                            </span>
                            <small>{item.date}</small>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="empty-state">
                  <div>◎</div>
                  <h2>Your first snapshot is waiting</h2>
                  <p>Use the live face scanner or upload a photo to view facial region checks.</p>
                  <button
                    type="button"
                    className="primary-button"
                    onClick={() => setTab("AI Scan")}
                  >
                    Start image check →
                  </button>
                </div>
              )}
            </>
          )}

          {tab === "Routine" && (
            <>
              <div className="page-intro compact">
                <span className="eyebrow green">YOUR DAILY RITUAL</span>
                <h1>
                  Consistency looks <em>good on you.</em>
                </h1>
                <p className="subhead">
                  A simple routine is easier to stick with. Tick off each step as you go.
                </p>
              </div>
              <div className="routine-summary">
                <div>
                  <span className="eyebrow">TODAY&apos;S PROGRESS</span>
                  <strong>
                    {completed} <small>/ {routine.length} completed</small>
                  </strong>
                </div>
                <div className="progress big">
                  <i style={{ width: `${routine.length ? (completed / routine.length) * 100 : 0}%` }} />
                </div>
                <span className="soft-pill">
                  {routine.length ? Math.round((completed / routine.length) * 100) : 0}% done
                </span>
              </div>
              <div className="routine-columns">
                {(["AM", "PM"] as const).map((time) => (
                  <div className="routine-list" key={time}>
                    <div className="routine-title">
                      <span className="time-icon">{time === "AM" ? "☀" : "☾"}</span>
                      <div>
                        <h2>{time === "AM" ? "Morning ritual" : "Evening wind-down"}</h2>
                        <small>{time === "AM" ? "A fresh start" : "A gentle reset"}</small>
                      </div>
                    </div>
                    {routine
                      .filter((x) => x.time === time)
                      .map((x, i) => (
                        <button
                          type="button"
                          className={`routine-item ${x.done ? "checked" : ""}`}
                          key={x.id}
                          onClick={() => toggleRoutine(x.id)}
                        >
                          <span className="check">{x.done ? "✓" : ""}</span>
                          <span>
                            <b>{x.name}</b>
                            <small>{x.detail}</small>
                          </span>
                          <span className="step-num">0{i + 1}</span>
                        </button>
                      ))}
                  </div>
                ))}
              </div>
              <div className="inline-actions" style={{ marginTop: "14px" }}>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => {
                    setRoutine(initialRoutine);
                    setNotice("Routine reset to default daily essentials.");
                  }}
                >
                  Reset default routine
                </button>
              </div>
              <p className="fine-print">
                Routine steps are general examples. Choose products that suit your needs and follow
                their labels.
              </p>
            </>
          )}

          {tab === "Marketplace" && (
            <>
              <div className="page-intro compact">
                <span className="eyebrow green">THE LUMI Q EDIT · SAMPLE CATALOG</span>
                <h1>
                  Good things for <em>your shelf.</em>
                </h1>
                <p className="subhead">
                  Explore sample skincare listings and discover what goes into each formula.
                </p>
              </div>
              <div className="catalog-tools">
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search products or ingredients…"
                />
                <select value={category} onChange={(e) => setCategory(e.target.value)}>
                  {["All", "Cleanser", "Serum", "Moisturizer", "Treatment", "Sunscreen"].map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="product-grid">
                {filtered.map((p, i) => (
                  <div className="product-card" key={p.id}>
                    <div className={`product-art art-${i % 4}`}>
                      <span>{["✳", "◌", "❋", "☼"][i % 4]}</span>
                      <small>{p.kind.toUpperCase()} · SAMPLE</small>
                    </div>
                    <div className="product-info">
                      <span className="eyebrow">{p.brand}</span>
                      <h3>{p.name}</h3>
                      <p>{p.desc}</p>
                      <div className="ingredient-tags">
                        {p.ingredients.map((x) => (
                          <span key={x}>{x}</span>
                        ))}
                      </div>
                      <div className="product-bottom">
                        <b>₹{p.price}</b>
                        <div className="inline-actions">
                          <button type="button" onClick={() => setActiveIngredientProduct(p)}>
                            Details
                          </button>
                          <button type="button" onClick={() => toggleSaved(p.id)}>
                            {saved.includes(p.id) ? "♥ Saved" : "♡ Save"}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <p className="fine-print">
                Sample catalog for prototype demonstration. Products, prices and availability are
                illustrative; no checkout or payment is enabled.
              </p>
            </>
          )}

          {tab === "Lumi AI" && (
            <>
              <div className="page-intro compact">
                <span className="eyebrow green">YOUR SKINCARE COMPANION</span>
                <h1>
                  Ask away. Stay <em>curious.</em>
                </h1>
                <p className="subhead">
                  Friendly, general skincare information to help you make sense of everyday
                  ingredients and habits.
                </p>
              </div>
              <div className="chat-window">
                <div className="chat-head">
                  <div className="lumi-avatar">✳</div>
                  <div>
                    <b>Lumi AI</b>
                    <small>
                      <i /> General skincare companion
                    </small>
                  </div>
                  <span className="soft-pill">Prototype assistant</span>
                </div>
                <div className="messages">
                  {chat.map((m, i) => (
                    <div className={`message ${m.who === "You" ? "mine" : ""}`} key={i}>
                      <span>{m.who === "You" ? avatarLetter : "✳"}</span>
                      <p>{m.text}</p>
                    </div>
                  ))}
                  {chatBusy && (
                    <div className="message">
                      <span>✳</span>
                      <p>Thinking…</p>
                    </div>
                  )}
                </div>
                <div className="chat-compose">
                  <input
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && ask()}
                    placeholder="Ask about an ingredient, routine or concern…"
                  />
                  <button type="button" disabled={chatBusy || !question.trim()} onClick={ask}>
                    Send ↗
                  </button>
                </div>
                <small className="chat-disclaimer">
                  Prototype assistant only — not a doctor or diagnostic tool. For persistent,
                  severe or concerning symptoms, seek professional care.
                </small>
              </div>
            </>
          )}

          {tab === "Profile" && (
            <>
              <div className="page-intro compact">
                <span className="eyebrow green">YOUR SPACE</span>
                <h1>
                  A routine that feels <em>like you.</em>
                </h1>
                <p className="subhead">
                  {user
                    ? "Your account is connected. Your routine, scan history and saved sample products are stored locally in this browser for now."
                    : "You are exploring as a guest. Your routine, scan history and saved sample products stay in this browser."}
                </p>
              </div>
              <div className="profile-card">
                <div className="profile-avatar" style={{ flexShrink: 0 }}>{avatarLetter}</div>
                <div style={{ minWidth: 0, overflowWrap: "anywhere" }}>
                  <h2>{displayName}</h2>
                  <p>{user ? user.email : "Create an account to personalize your Lumi Q space."}</p>
                  <span className="soft-pill">{user ? "Registered account" : "Guest profile"}</span>
                </div>
              </div>
              <div className="profile-details">
                <div>
                  <span>ROUTINE STEPS COMPLETED</span>
                  <b>
                    {completed} / {routine.length}
                  </b>
                </div>
                <div>
                  <span>SAVED SAMPLE PRODUCTS</span>
                  <b>{saved.length}</b>
                </div>
                <div>
                  <span>SAVED SCAN CHECKS</span>
                  <b>{scanHistory.length}</b>
                </div>
              </div>
              <div className="inline-actions">
                {!user ? (
                  <>
                    <Link href="/login" className="primary-button">Log in</Link>
                    <Link href="/register" className="secondary-button">Create account</Link>
                  </>
                ) : (
                  <button type="button" className="secondary-button" onClick={logout}>
                    Log out
                  </button>
                )}
                <button
                  type="button"
                  className="primary-button"
                  onClick={() => setTab("AI Scan")}
                >
                  Start live face scan
                </button>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => {
                    clearStorageKey(storageKey("lumi-routine"));
                    clearStorageKey(storageKey("lumi-scan"));
                    clearStorageKey(storageKey("lumi-scan-history"));
                    clearStorageKey(storageKey("lumi-saved"));
                    setNotice("Local data for this workspace cleared.");
                  }}
                >
                  Reset local data
                </button>
              </div>
            </>
          )}

          <footer className="footer">
            <span>✳ LUMI Q</span>
            <span>Care, with a little more clarity.</span>
            <span>Prototype · 2026</span>
          </footer>
        </div>
      </section>

      {activeIngredientProduct && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveIngredientProduct(null)}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="panel-head">
              <div>
                <span className="eyebrow green">{activeIngredientProduct.brand} · SAMPLE</span>
                <h3>{activeIngredientProduct.name}</h3>
              </div>
              <button
                type="button"
                className="icon-button"
                aria-label="Close ingredient details"
                onClick={() => setActiveIngredientProduct(null)}
              >
                ✕
              </button>
            </div>
            <p className="subhead">{activeIngredientProduct.desc}</p>
            {activeIngredientProduct.reason && (
              <div className="result-note">{activeIngredientProduct.reason}</div>
            )}
            <div style={{ marginTop: "12px" }}>
              <span className="eyebrow">KEY INGREDIENTS</span>
              <div className="ingredient-tags" style={{ marginTop: "6px" }}>
                {activeIngredientProduct.ingredients.map((ing) => (
                  <span key={ing}>{ing}</span>
                ))}
              </div>
            </div>
            {activeIngredientProduct.safetyBadges && (
              <div style={{ marginTop: "12px" }}>
                <span className="eyebrow">NOTES</span>
                <div className="ingredient-tags" style={{ marginTop: "6px" }}>
                  {activeIngredientProduct.safetyBadges.map((b) => (
                    <span key={b}>{b}</span>
                  ))}
                </div>
              </div>
            )}
            <div className="product-bottom" style={{ marginTop: "18px" }}>
              <b>₹{activeIngredientProduct.price} (Sample)</b>
              <button
                type="button"
                className="primary-button"
                onClick={() => setActiveIngredientProduct(null)}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
