import React from 'react';
import { UserProfile, Quest, Artifact } from '../types/museum';
import { ARTIFACTS } from '../data/artifactsData';
import { audioService } from '../services/audioService';
import {
  BookOpen,
  Award,
  Trophy,
  Sparkles,
  Sword,
  Coins,
  Compass,
  Shield,
  Sun,
  Flame,
  CheckCircle,
  Camera,
  Download,
  Share2,
} from 'lucide-react';

interface MuseumPassportProps {
  userProfile: UserProfile;
  quests: Quest[];
  isOpen: boolean;
  onClose: () => void;
  onSelectArtifact: (artifact: Artifact) => void;
}

const BADGE_ICONS: Record<string, React.ElementType> = {
  Sword,
  Coins,
  Compass,
  Shield,
  Sun,
  Flame,
  Sparkles,
  Trophy,
};

export const MuseumPassport: React.FC<MuseumPassportProps> = ({
  userProfile,
  quests,
  isOpen,
  onClose,
  onSelectArtifact,
}) => {
  if (!isOpen) return null;

  const scannedArtifacts = ARTIFACTS.filter((a) =>
    userProfile.scannedArtifactIds.includes(a.id)
  );

  // Determine Level Rank
  const level = Math.floor(userProfile.xp / 300) + 1;
  const rankTitle =
    level === 1
      ? 'Novice Explorer'
      : level === 2
      ? 'Junior Archaeologist'
      : level === 3
      ? 'Senior Antiquities Scholar'
      : 'Grand Museum Curator';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in">
      <div className="glass-panel max-w-2xl w-full max-h-[90vh] flex flex-col p-6 rounded-3xl border border-amber-500/40 shadow-2xl relative overflow-hidden text-white">
        {/* Glow */}
        <div className="absolute -top-24 -left-24 w-60 h-60 bg-amber-500/20 rounded-full blur-3xl" />

        {/* Top Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
          <div className="flex items-center space-x-3">
            <div className="p-3 rounded-2xl bg-amber-500/20 text-amber-300 border border-amber-500/30">
              <BookOpen className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="font-bold text-lg text-slate-100">Museum Passport</h3>
                <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  XR Edition
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Bearer: <span className="text-amber-200 font-semibold">{userProfile.name}</span> ({userProfile.persona})
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white text-xs px-3 py-1.5 rounded-xl bg-slate-800 border border-slate-700 transition-all"
          >
            ✕ Close
          </button>
        </div>

        {/* Scrollable Passport Content */}
        <div className="flex-1 overflow-y-auto space-y-6 pr-1">
          {/* Level & XP Card */}
          <div className="bg-gradient-to-r from-amber-950/50 via-slate-900 to-slate-900 p-4 rounded-2xl border border-amber-500/30 flex items-center justify-between">
            <div>
              <div className="text-[10px] text-amber-400 uppercase tracking-widest font-mono">
                Curator Level {level}
              </div>
              <div className="text-lg font-extrabold text-white mt-0.5">{rankTitle}</div>
              <div className="text-xs text-slate-400 mt-1">
                {userProfile.xp} Total XP • {userProfile.unlockedBadges.length} Badges Unlocked
              </div>
            </div>
            <div className="w-14 h-14 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex flex-col items-center justify-center text-amber-300">
              <Trophy className="w-6 h-6" />
              <span className="text-[10px] font-bold mt-0.5">Lv.{level}</span>
            </div>
          </div>

          {/* Active Quests */}
          <div>
            <div className="flex items-center space-x-2 text-xs font-bold text-amber-300 uppercase tracking-wider mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Scavenger Hunt Quests</span>
            </div>
            <div className="space-y-2.5">
              {quests.map((quest) => {
                const isComplete = userProfile.completedQuests.includes(quest.id);
                const count =
                  quest.category === 'all'
                    ? userProfile.scannedArtifactIds.length
                    : userProfile.scannedArtifactIds.filter((id) => {
                        const art = ARTIFACTS.find((a) => a.id === id);
                        return art?.category === quest.category;
                      }).length;
                const progressPct = Math.min(100, Math.round((count / quest.targetCount) * 100));

                return (
                  <div
                    key={quest.id}
                    className={`p-3.5 rounded-2xl border transition-all ${
                      isComplete
                        ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200'
                        : 'bg-slate-900/80 border-slate-800 text-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center space-x-2">
                        {isComplete ? (
                          <CheckCircle className="w-4 h-4 text-emerald-400" />
                        ) : (
                          <div className="w-4 h-4 rounded-full border-2 border-slate-600" />
                        )}
                        <span className="text-xs font-bold text-slate-100">{quest.title}</span>
                      </div>
                      <span className="text-[11px] font-mono text-amber-400">+{quest.rewardXp} XP</span>
                    </div>
                    <p className="text-[11px] text-slate-400 mb-2">{quest.description}</p>

                    {/* Progress Bar */}
                    <div className="w-full bg-slate-950 rounded-full h-1.5 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-500 ${
                          isComplete ? 'bg-emerald-400' : 'bg-amber-500'
                        }`}
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[10px] text-slate-500 mt-1 font-mono">
                      <span>
                        Progress: {Math.min(count, quest.targetCount)} / {quest.targetCount}
                      </span>
                      <span>Reward: {quest.rewardBadge}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Unlocked Badges Gallery */}
          <div>
            <div className="flex items-center space-x-2 text-xs font-bold text-amber-300 uppercase tracking-wider mb-3">
              <Award className="w-3.5 h-3.5" />
              <span>Vault Badges & Medals ({userProfile.unlockedBadges.length})</span>
            </div>
            {userProfile.unlockedBadges.length === 0 ? (
              <div className="p-6 rounded-2xl bg-slate-900/40 border border-dashed border-slate-800 text-center text-xs text-slate-500">
                Scan your first museum artifact to unlock your inaugural badge!
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {userProfile.unlockedBadges.map((bName, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-2xl bg-slate-900/90 border border-amber-500/30 flex flex-col items-center text-center shadow-lg hover:border-amber-400 transition-all group"
                  >
                    <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-amber-600 to-amber-300 p-0.5 mb-2 group-hover:scale-110 transition-transform">
                      <div className="w-full h-full bg-slate-950 rounded-full flex items-center justify-center text-amber-300">
                        <Award className="w-5 h-5" />
                      </div>
                    </div>
                    <div className="text-[11px] font-bold text-amber-200 line-clamp-1">{bName}</div>
                    <div className="text-[9px] text-slate-400 uppercase font-mono mt-0.5">Verified</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Scanned Artifacts Collection */}
          <div>
            <div className="flex items-center space-x-2 text-xs font-bold text-amber-300 uppercase tracking-wider mb-3">
              <Camera className="w-3.5 h-3.5" />
              <span>Scanned Collection Journal ({scannedArtifacts.length})</span>
            </div>
            {scannedArtifacts.length === 0 ? (
              <div className="p-6 rounded-2xl bg-slate-900/40 border border-dashed border-slate-800 text-center text-xs text-slate-500">
                No items scanned yet. Use the camera scanner to discover museum artifacts!
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {scannedArtifacts.map((art) => (
                  <div
                    key={art.id}
                    onClick={() => {
                      onSelectArtifact(art);
                      onClose();
                    }}
                    className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-amber-500/50 cursor-pointer transition-all flex items-center space-x-3 group"
                  >
                    <img
                      src={art.thumbnail}
                      alt={art.name}
                      className="w-12 h-12 rounded-xl object-cover border border-slate-700 group-hover:border-amber-400 shrink-0"
                    />
                    <div className="overflow-hidden">
                      <h5 className="text-xs font-bold text-white group-hover:text-amber-300 truncate">
                        {art.name}
                      </h5>
                      <p className="text-[10px] text-slate-400 truncate">{art.period}</p>
                      <span className="text-[9px] text-amber-400 font-mono">3D Model Ready →</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};