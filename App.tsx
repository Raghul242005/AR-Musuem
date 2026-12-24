import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Artifact, UserProfile, Quest, VisitorPersona, Hotspot } from './types/museum';
import { ARTIFACTS, INITIAL_QUESTS } from './data/artifactsData';
import { audioService } from './services/audioService';
import { Navbar } from './components/Navbar';
import { LoginModal } from './components/LoginModal';
import { CameraScanner } from './components/CameraScanner';
import { ThreeDViewer } from './components/ThreeDViewer';
import { HistoricalReenactment } from './components/HistoricalReenactment';
import { CuratorChat } from './components/CuratorChat';
import { QuizModal } from './components/QuizModal';
import { MuseumPassport } from './components/MuseumPassport';
import { ArtifactGallery } from './components/ArtifactGallery';
import {
  Sparkles,
  Volume2,
  VolumeX,
  Layers,
  HelpCircle,
  Award,
  Calendar,
  MapPin,
  Hammer,
  Shield,
  Info,
  ChevronDown,
  BookOpen,
  Camera,
  Share2,
} from 'lucide-react';

const STORAGE_KEY_USER = 'museum_ar_user_profile';
const STORAGE_KEY_API_KEY = 'museum_ar_gemini_api_key';

export const App: React.FC = () => {
  // User State
  const [userProfile, setUserProfile] = useState<UserProfile | null>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_USER);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return null;
      }
    }
    return null;
  });

  const [geminiApiKey, setGeminiApiKey] = useState<string>(() => {
    return localStorage.getItem(STORAGE_KEY_API_KEY) || '';
  });

  // Current Artifact
  const [currentArtifact, setCurrentArtifact] = useState<Artifact>(ARTIFACTS[0]);
  const [activeHotspot, setActiveHotspot] = useState<Hotspot | null>(null);

  // Audio Guide State for Main Header
  const [isPlayingAudioScript, setIsPlayingAudioScript] = useState(false);

  // Modals State
  const [isLoginOpen, setIsLoginOpen] = useState(!userProfile);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isPassportOpen, setIsPassportOpen] = useState(false);
  const [isQuizOpen, setIsQuizOpen] = useState(false);

  // Quests State
  const [quests, setQuests] = useState<Quest[]>(INITIAL_QUESTS);

  // Active Tab in Detail Section
  const [detailTab, setDetailTab] = useState<'reenactment' | 'docent' | 'specs' | 'catalog'>('reenactment');

  // Save profile changes
  useEffect(() => {
    if (userProfile) {
      localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(userProfile));
    }
  }, [userProfile]);

  const handleUpdateApiKey = (key: string) => {
    setGeminiApiKey(key);
    localStorage.setItem(STORAGE_KEY_API_KEY, key);
  };

  // Login handler
  const handleLogin = (name: string, persona: VisitorPersona) => {
    const newProfile: UserProfile = {
      name,
      persona,
      xp: 100,
      unlockedBadges: ['Museum Explorer Welcome Pass'],
      scannedArtifactIds: [currentArtifact.id],
      completedQuests: [],
      quizScores: {},
      joinedAt: new Date().toISOString(),
    };
    setUserProfile(newProfile);
    setIsLoginOpen(false);

    // Initial Welcome Narration
    audioService.speak(
      `Welcome to the Imperial Museum, ${name}. You are exploring as an ${persona}. Point your camera at any exhibit or select from the vault to begin.`
    );
  };

  // Artifact Scan or Select Handler
  const handleSelectArtifact = (artifact: Artifact) => {
    setCurrentArtifact(artifact);
    setActiveHotspot(null);
    audioService.stop();
    setIsPlayingAudioScript(false);

    if (userProfile) {
      // Add to scanned list if new
      if (!userProfile.scannedArtifactIds.includes(artifact.id)) {
        const updatedScanned = [...userProfile.scannedArtifactIds, artifact.id];
        const newBadges = [...userProfile.unlockedBadges];
        let xpGained = 50;

        if (artifact.badgeUnlockedOnScan && !newBadges.includes(artifact.badgeUnlockedOnScan.name)) {
          newBadges.push(artifact.badgeUnlockedOnScan.name);
          xpGained += 100;
        }

        // Check quest progress
        const updatedQuests = [...userProfile.completedQuests];
        quests.forEach((q) => {
          if (!updatedQuests.includes(q.id)) {
            const count =
              q.category === 'all'
                ? updatedScanned.length
                : updatedScanned.filter((id) => {
                    const a = ARTIFACTS.find((art) => art.id === id);
                    return a?.category === q.category;
                  }).length;
            if (count >= q.targetCount) {
              updatedQuests.push(q.id);
              newBadges.push(q.rewardBadge);
              xpGained += q.rewardXp;
              audioService.playSoundEffect('unlock');
              confetti({
                particleCount: 80,
                spread: 70,
                origin: { y: 0.6 },
                colors: ['#d4af37', '#f59e0b', '#38bdf8', '#10b981'],
              });
            }
          }
        });

        setUserProfile({
          ...userProfile,
          scannedArtifactIds: updatedScanned,
          unlockedBadges: newBadges,
          completedQuests: updatedQuests,
          xp: userProfile.xp + xpGained,
        });
      }
    }
  };

  // Audio Guide Script playback
  const toggleAudioScript = () => {
    if (isPlayingAudioScript) {
      audioService.stop();
      setIsPlayingAudioScript(false);
    } else {
      const persona = userProfile?.persona || 'explorer';
      const script = currentArtifact.audioGuideScript[persona];
      audioService.speak(script, {
        onStart: () => setIsPlayingAudioScript(true),
        onEnd: () => setIsPlayingAudioScript(false),
      });
    }
  };

  // Quiz completion handler
  const handleQuizComplete = (score: number, xpEarned: number) => {
    if (userProfile) {
      setUserProfile({
        ...userProfile,
        xp: userProfile.xp + xpEarned,
        quizScores: {
          ...userProfile.quizScores,
          [currentArtifact.id]: score,
        },
      });
    }
  };

  const persona = userProfile?.persona || 'explorer';

  return (
    <div className="min-h-screen bg-[#0b0f19] text-slate-100 flex flex-col selection:bg-amber-500 selection:text-slate-950">
      {/* Top Navbar */}
      {userProfile && (
        <Navbar
          userProfile={userProfile}
          onOpenScanner={() => setIsScannerOpen(true)}
          onOpenPassport={() => setIsPassportOpen(true)}
          onSwitchProfile={() => setIsLoginOpen(true)}
        />
      )}

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 md:px-8 py-6 space-y-8">
        {/* Top Hero Banner & Active Artifact Info */}
        <section className="glass-panel p-6 md:p-8 rounded-3xl border border-amber-500/30 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
            {/* Artifact Identification Header */}
            <div className="space-y-3 max-w-2xl">
              {/* Category & Location Badges */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] uppercase tracking-widest font-mono px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold">
                  {currentArtifact.category}
                </span>
                <span className="text-[11px] font-mono text-slate-400 flex items-center space-x-1">
                  <MapPin className="w-3.5 h-3.5 text-amber-400" />
                  <span>{currentArtifact.locationInMuseum}</span>
                </span>
              </div>

              {/* Title & Original Name */}
              <div>
                <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white m-0">
                  {currentArtifact.name}
                </h1>
                {currentArtifact.originalName && (
                  <p className="text-sm font-serif italic text-amber-300/80 mt-1">
                    {currentArtifact.originalName}
                  </p>
                )}
              </div>

              {/* Era & Origin & Creator Quick Specs */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <div className="bg-slate-900/80 p-3 rounded-2xl border border-slate-800">
                  <div className="text-[10px] text-slate-400 uppercase font-mono flex items-center space-x-1">
                    <Calendar className="w-3 h-3 text-amber-400" />
                    <span>Period & Era</span>
                  </div>
                  <div className="text-xs font-bold text-slate-200 mt-1">{currentArtifact.period}</div>
                  <div className="text-[10px] text-amber-300/80 font-mono mt-0.5">{currentArtifact.exactDateRange}</div>
                </div>

                <div className="bg-slate-900/80 p-3 rounded-2xl border border-slate-800">
                  <div className="text-[10px] text-slate-400 uppercase font-mono flex items-center space-x-1">
                    <MapPin className="w-3 h-3 text-amber-400" />
                    <span>Geographic Origin</span>
                  </div>
                  <div className="text-xs font-bold text-slate-200 mt-1 truncate">{currentArtifact.origin}</div>
                </div>

                <div className="bg-slate-900/80 p-3 rounded-2xl border border-slate-800">
                  <div className="text-[10px] text-slate-400 uppercase font-mono flex items-center space-x-1">
                    <Hammer className="w-3 h-3 text-amber-400" />
                    <span>Master Creator</span>
                  </div>
                  <div className="text-xs font-bold text-slate-200 mt-1 truncate">{currentArtifact.creator}</div>
                </div>
              </div>
            </div>

            {/* Right Action Bar */}
            <div className="flex flex-wrap lg:flex-col items-center lg:items-end gap-3 shrink-0">
              {/* Personalized Audio Guide Play Button */}
              <button
                onClick={toggleAudioScript}
                className={`flex items-center space-x-2.5 px-5 py-3 rounded-2xl font-bold text-xs shadow-xl transition-all ${
                  isPlayingAudioScript
                    ? 'bg-amber-500 text-slate-950 ring-4 ring-amber-500/30 animate-pulse'
                    : 'bg-slate-800 hover:bg-slate-700 text-white border border-slate-700'
                }`}
              >
                {isPlayingAudioScript ? (
                  <>
                    <VolumeX className="w-4 h-4" />
                    <span>Stop Audio Narration</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-4 h-4 text-amber-400" />
                    <span>Play {persona.toUpperCase()} Audio Guide</span>
                  </>
                )}
              </button>

              {/* Start Quiz Button */}
              <button
                onClick={() => setIsQuizOpen(true)}
                className="flex items-center space-x-2 px-4 py-2.5 rounded-2xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-semibold transition-all"
              >
                <HelpCircle className="w-4 h-4" />
                <span>Test Knowledge (+150 XP)</span>
              </button>

              {/* Scan Another Artifact */}
              <button
                onClick={() => setIsScannerOpen(true)}
                className="flex items-center space-x-2 px-4 py-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 text-xs font-medium transition-all"
              >
                <Camera className="w-4 h-4 text-amber-400" />
                <span>Scan New Artifact</span>
              </button>
            </div>
          </div>
        </section>

        {/* 3D AR Holographic Viewer & Micro-Inspection Section */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Main 3D Canvas (Takes 2 Columns on Desktop) */}
          <div className="lg:col-span-2 space-y-4">
            <ThreeDViewer
              artifact={currentArtifact}
              activeHotspotId={activeHotspot?.id}
              onHotspotClick={(hs) => setActiveHotspot(hs)}
            />

            {/* Materials & Micro-Crafting Chips */}
            <div className="glass-panel p-4 rounded-2xl border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center space-x-2">
                <span className="font-bold text-amber-300 uppercase tracking-wider text-[10px]">
                  Analyzed Materials:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {currentArtifact.materials.map((mat, i) => (
                    <span
                      key={i}
                      className="px-2.5 py-0.5 rounded-lg bg-slate-900 text-slate-200 border border-slate-700 font-mono text-[11px]"
                    >
                      {mat}
                    </span>
                  ))}
                </div>
              </div>

              <div className="text-[11px] text-slate-400 font-mono">
                Dim: {currentArtifact.dimensions}
              </div>
            </div>
          </div>

          {/* Interactive Curator Docent AI Companion (Right Column) */}
          <div className="lg:col-span-1">
            <CuratorChat
              artifact={currentArtifact}
              persona={persona}
              visitorName={userProfile?.name || 'Visitor'}
              userApiKey={geminiApiKey}
            />
          </div>
        </section>

        {/* Navigation Tabs for Deep Dive Experience */}
        <section className="space-y-6">
          <div className="flex items-center space-x-2 border-b border-slate-800 pb-3 overflow-x-auto scrollbar-none">
            <button
              onClick={() => {
                setDetailTab('reenactment');
                audioService.playSoundEffect('click');
              }}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                detailTab === 'reenactment'
                  ? 'bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/20'
                  : 'text-slate-400 hover:text-white bg-slate-900/60 border border-slate-800'
              }`}
            >
              Historical Reenactment
            </button>

            <button
              onClick={() => {
                setDetailTab('specs');
                audioService.playSoundEffect('click');
              }}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                detailTab === 'specs'
                  ? 'bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/20'
                  : 'text-slate-400 hover:text-white bg-slate-900/60 border border-slate-800'
              }`}
            >
              Curator Insights & Secrets
            </button>

            <button
              onClick={() => {
                setDetailTab('catalog');
                audioService.playSoundEffect('click');
              }}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                detailTab === 'catalog'
                  ? 'bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/20'
                  : 'text-slate-400 hover:text-white bg-slate-900/60 border border-slate-800'
              }`}
            >
              Museum Vault Catalog
            </button>
          </div>

          {/* Tab 1: Historical Reenactment Component */}
          {detailTab === 'reenactment' && (
            <HistoricalReenactment artifact={currentArtifact} />
          )}

          {/* Tab 2: Curator Insights & Deep Archaeological Notes */}
          {detailTab === 'specs' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="glass-panel p-5 rounded-2xl border border-amber-500/30">
                <div className="flex items-center space-x-2 text-amber-400 text-xs font-bold uppercase mb-2">
                  <Sparkles className="w-4 h-4" />
                  <span>The Lost Secret</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {currentArtifact.curatorInsights.mysteryFact}
                </p>
              </div>

              <div className="glass-panel p-5 rounded-2xl border border-amber-500/30">
                <div className="flex items-center space-x-2 text-amber-400 text-xs font-bold uppercase mb-2">
                  <Hammer className="w-4 h-4" />
                  <span>Master Crafting Technique</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {currentArtifact.curatorInsights.craftingSecret}
                </p>
              </div>

              <div className="glass-panel p-5 rounded-2xl border border-amber-500/30">
                <div className="flex items-center space-x-2 text-amber-400 text-xs font-bold uppercase mb-2">
                  <Shield className="w-4 h-4" />
                  <span>World Historical Impact</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {currentArtifact.curatorInsights.historicalImpact}
                </p>
              </div>

              {/* Full Deep History Card */}
              <div className="md:col-span-3 bg-slate-900/90 p-6 rounded-2xl border border-slate-800 mt-2">
                <h4 className="text-sm font-bold text-amber-200 mb-2">
                  Complete Archaeological Record & Provenance
                </h4>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {currentArtifact.deepHistory}
                </p>
              </div>
            </div>
          )}

          {/* Tab 3: Museum Catalog Explorer */}
          {detailTab === 'catalog' && (
            <ArtifactGallery
              currentArtifactId={currentArtifact.id}
              onSelectArtifact={handleSelectArtifact}
            />
          )}
        </section>
      </main>

      {/* Footer */}
      <footer className="w-full border-t border-slate-800/80 py-6 px-4 text-center text-xs text-slate-500">
        <p>
          Interactive Augmented Reality System for Personalized Museum Experiences • Built for WebAR & WebXR
        </p>
      </footer>

      {/* Modals */}
      <LoginModal
        isOpen={isLoginOpen}
        onLogin={handleLogin}
      />

      <CameraScanner
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onArtifactIdentified={handleSelectArtifact}
        userApiKey={geminiApiKey}
        onUpdateApiKey={handleUpdateApiKey}
      />

      {userProfile && (
        <MuseumPassport
          userProfile={userProfile}
          quests={quests}
          isOpen={isPassportOpen}
          onClose={() => setIsPassportOpen(false)}
          onSelectArtifact={handleSelectArtifact}
        />
      )}

      <QuizModal
        artifact={currentArtifact}
        isOpen={isQuizOpen}
        onClose={() => setIsQuizOpen(false)}
        onComplete={handleQuizComplete}
      />
    </div>
  );
};

export default App;
