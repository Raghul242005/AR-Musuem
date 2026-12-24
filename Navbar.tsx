import React, { useState } from 'react';
import { UserProfile } from '../types/museum';
import { audioService } from '../services/audioService';
import {
  Shield,
  Camera,
  BookOpen,
  Trophy,
  Volume2,
  VolumeX,
  User,
  Sparkles,
} from 'lucide-react';

interface NavbarProps {
  userProfile: UserProfile;
  onOpenScanner: () => void;
  onOpenPassport: () => void;
  onSwitchProfile: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  userProfile,
  onOpenScanner,
  onOpenPassport,
  onSwitchProfile,
}) => {
  const [isMuted, setIsMuted] = useState(audioService.getMuted());

  const handleToggleMute = () => {
    const next = audioService.toggleMute();
    setIsMuted(next);
  };

  return (
    <header className="sticky top-0 z-40 w-full glass-panel border-b border-amber-500/20 px-4 md:px-8 py-3 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        {/* Museum Identity */}
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-600 via-amber-400 to-amber-200 p-0.5 shadow-md shadow-amber-500/20 flex items-center justify-center">
            <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center">
              <Shield className="w-5 h-5 text-amber-400" />
            </div>
          </div>
          <div>
            <div className="flex items-center space-x-1.5">
              <h1 className="text-base font-extrabold tracking-tight text-white m-0 p-0">
                Aethelgard Imperial
              </h1>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold border border-amber-500/30">
                AR & VR
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-medium">
              Interactive Heritage & Archaeological Companion
            </p>
          </div>
        </div>

        {/* Right Navigation & Status Actions */}
        <div className="flex items-center space-x-2.5 md:space-x-4">
          {/* XP & Badges Counter */}
          <button
            onClick={onOpenPassport}
            className="hidden sm:flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-slate-900/80 border border-slate-700/80 hover:border-amber-500/50 text-xs transition-all text-slate-200"
            title="Open Museum Passport & Quests"
          >
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            <span className="font-bold text-amber-300">{userProfile.xp} XP</span>
            <span className="text-slate-500">•</span>
            <span className="text-slate-400">{userProfile.unlockedBadges.length} Badges</span>
          </button>

          {/* Audio Mute Toggle */}
          <button
            onClick={handleToggleMute}
            className="p-2 rounded-xl bg-slate-900/80 border border-slate-700 text-slate-300 hover:text-white transition-all"
            title={isMuted ? 'Unmute Audio Guides' : 'Mute Audio Guides'}
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-amber-300" />}
          </button>

          {/* Museum Passport */}
          <button
            onClick={onOpenPassport}
            className="flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 transition-all shadow-md"
          >
            <BookOpen className="w-4 h-4 text-amber-400" />
            <span className="hidden md:inline">Passport</span>
          </button>

          {/* Primary Action: Camera Scan Artifact */}
          <button
            onClick={onOpenScanner}
            className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-bold text-xs shadow-lg shadow-amber-500/30 transition-all active:scale-95 animate-pulse"
          >
            <Camera className="w-4 h-4" />
            <span>Scan Exhibit</span>
          </button>

          {/* Visitor Persona profile tag */}
          <button
            onClick={onSwitchProfile}
            className="hidden lg:flex items-center space-x-1.5 pl-2 pr-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300 hover:border-slate-700"
            title="Click to switch persona or name"
          >
            <div className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-300 flex items-center justify-center text-[10px] font-bold">
              {userProfile.name.charAt(0).toUpperCase()}
            </div>
            <span className="font-medium max-w-[90px] truncate">{userProfile.name}</span>
          </button>
        </div>
      </div>
    </header>
  );
};