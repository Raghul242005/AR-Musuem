import React, { useState } from 'react';
import { Artifact, ReenactmentStep } from '../types/museum';
import { audioService } from '../services/audioService';
import {
  Flame,
  Shield,
  ShieldAlert,
  Archive,
  Sparkles,
  Sun,
  Coins,
  Compass,
  Trophy,
  Ship,
  Crown,
  Play,
  Pause,
  ChevronRight,
  ChevronLeft,
  Volume2,
  Clock,
  MapPin,
} from 'lucide-react';

interface HistoricalReenactmentProps {
  artifact: Artifact;
}

const ICON_MAP: Record<string, React.ElementType> = {
  Flame,
  Shield,
  ShieldAlert,
  Archive,
  Sparkles,
  Sun,
  Coins,
  Compass,
  Trophy,
  Ship,
  Crown,
};

export const HistoricalReenactment: React.FC<HistoricalReenactmentProps> = ({ artifact }) => {
  const { steps, title, subtitle } = artifact.historicalReenactment;
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [isPlayingAuto, setIsPlayingAuto] = useState(false);
  const [isNarrating, setIsNarrating] = useState(false);

  const currentStep: ReenactmentStep = steps[activeStepIndex] || steps[0];
  const StepIcon = ICON_MAP[currentStep.iconName] || Sparkles;

  const handleStepChange = (index: number) => {
    setActiveStepIndex(index);
    audioService.playSoundEffect('click');
    if (isNarrating) {
      audioService.speak(steps[index].narrativeText, {
        onStart: () => setIsNarrating(true),
        onEnd: () => setIsNarrating(false),
      });
    }
  };

  const toggleNarration = () => {
    if (isNarrating) {
      audioService.stop();
      setIsNarrating(false);
    } else {
      audioService.speak(currentStep.narrativeText, {
        onStart: () => setIsNarrating(true),
        onEnd: () => setIsNarrating(false),
      });
    }
  };

  return (
    <div className="glass-panel p-6 rounded-2xl border border-amber-500/30 text-white relative overflow-hidden">
      {/* Ambient background glow */}
      <div className="absolute -top-24 -right-24 w-72 h-72 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4 mb-6">
        <div>
          <div className="flex items-center space-x-2 text-amber-400 text-xs font-semibold uppercase tracking-wider mb-1">
            <Clock className="w-3.5 h-3.5" />
            <span>Time-Travel Reenactment & Provenance</span>
          </div>
          <h3 className="text-xl font-bold text-slate-100">{title}</h3>
          <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center space-x-3">
          <button
            onClick={toggleNarration}
            className={`flex items-center space-x-2 px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
              isNarrating
                ? 'bg-amber-500 text-slate-950 font-bold shadow-lg shadow-amber-500/30 animate-pulse'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
            }`}
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>{isNarrating ? 'Stop Voice' : 'Narrate Scene'}</span>
          </button>
        </div>
      </div>

      {/* Timeline Steps Pills */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-6">
        {steps.map((step, idx) => {
          const IconComponent = ICON_MAP[step.iconName] || Sparkles;
          const isActive = idx === activeStepIndex;
          const isPassed = idx < activeStepIndex;

          return (
            <button
              key={step.stepNumber}
              onClick={() => handleStepChange(idx)}
              className={`text-left p-3 rounded-xl transition-all border relative flex flex-col justify-between ${
                isActive
                  ? 'bg-amber-500/15 border-amber-400 text-amber-200 shadow-lg shadow-amber-500/10 scale-[1.02]'
                  : isPassed
                  ? 'bg-slate-800/40 border-slate-700/60 text-slate-400 hover:border-slate-600'
                  : 'bg-slate-900/40 border-slate-800 text-slate-500 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between w-full mb-1">
                <span className="text-[10px] font-mono uppercase tracking-wider text-amber-400/80">
                  Era {step.stepNumber}
                </span>
                <IconComponent className={`w-4 h-4 ${isActive ? 'text-amber-400' : 'text-slate-500'}`} />
              </div>
              <div className="font-bold text-xs truncate text-slate-200">{step.year}</div>
              <div className="text-[11px] truncate text-slate-400 mt-0.5">{step.title}</div>
            </button>
          );
        })}
      </div>

      {/* Active Scene Cinematic Card */}
      <div className="bg-slate-900/90 rounded-2xl p-6 border border-slate-800 relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
          <div className="flex items-center space-x-3">
            <div className="p-3 rounded-2xl bg-amber-500/20 text-amber-300 border border-amber-500/30">
              <StepIcon className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2 text-amber-400 font-mono text-xs">
                <span>{currentStep.year}</span>
                <span>•</span>
                <span className="flex items-center space-x-1 text-slate-400">
                  <MapPin className="w-3 h-3" />
                  <span>{currentStep.location}</span>
                </span>
              </div>
              <h4 className="text-lg font-bold text-white mt-0.5">{currentStep.title}</h4>
            </div>
          </div>

          {/* Prev / Next buttons */}
          <div className="flex items-center space-x-2 self-end md:self-auto">
            <button
              disabled={activeStepIndex === 0}
              onClick={() => handleStepChange(activeStepIndex - 1)}
              className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed border border-slate-700 transition-all"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-mono text-slate-400 px-2">
              {activeStepIndex + 1} / {steps.length}
            </span>
            <button
              disabled={activeStepIndex === steps.length - 1}
              onClick={() => handleStepChange(activeStepIndex + 1)}
              className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed border border-slate-700 transition-all"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Description & Narrative quote */}
        <p className="text-sm text-slate-300 leading-relaxed mb-4">
          {currentStep.description}
        </p>

        <div className="bg-slate-950/80 p-4 rounded-xl border-l-4 border-amber-500 text-amber-100/90 text-xs italic leading-relaxed">
          "{currentStep.narrativeText}"
        </div>
      </div>
    </div>
  );
};