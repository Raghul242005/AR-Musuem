import React, { useState } from 'react';
import { VisitorPersona } from '../types/museum';
import { audioService } from '../services/audioService';
import {
  Compass,
  GraduationCap,
  Sparkles,
  User,
  ArrowRight,
  Shield,
  Eye,
} from 'lucide-react';

interface LoginModalProps {
  isOpen: boolean;
  onLogin: (name: string, persona: VisitorPersona) => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({ isOpen, onLogin }) => {
  const [name, setName] = useState('');
  const [persona, setPersona] = useState<VisitorPersona>('explorer');
  const [error, setError] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError(true);
      return;
    }
    audioService.playSoundEffect('unlock');
    onLogin(name.trim(), persona);
  };

  const personas: Array<{
    id: VisitorPersona;
    title: string;
    description: string;
    icon: React.ElementType;
    badgeColor: string;
  }> = [
    {
      id: 'explorer',
      title: 'Museum Explorer',
      description: 'Balanced audio narration, engaging storytelling & historical highlights.',
      icon: Compass,
      badgeColor: 'text-amber-400 border-amber-500/30 bg-amber-500/10',
    },
    {
      id: 'scholar',
      title: 'Antiquities Scholar',
      description: 'In-depth metallurgical analysis, exact dates, and excavation registries.',
      icon: GraduationCap,
      badgeColor: 'text-sky-400 border-sky-500/30 bg-sky-500/10',
    },
    {
      id: 'adventurer',
      title: 'Young Adventurer',
      description: 'Lively, fun facts, legendary warrior lore, and interactive discovery quests.',
      icon: Sparkles,
      badgeColor: 'text-purple-400 border-purple-500/30 bg-purple-500/10',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-xl animate-fade-in">
      <div className="glass-panel-gold max-w-lg w-full p-6 md:p-8 rounded-3xl border border-amber-500/40 shadow-2xl relative overflow-hidden text-white">
        {/* Glow */}
        <div className="absolute -top-24 -right-24 w-60 h-60 bg-amber-500/20 rounded-full blur-3xl pointer-events-none" />

        {/* Museum Crest & Header */}
        <div className="text-center mb-6">
          <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-amber-600 via-amber-400 to-amber-200 p-0.5 mx-auto mb-3 shadow-xl shadow-amber-500/20 flex items-center justify-center">
            <div className="w-full h-full bg-slate-950 rounded-[22px] flex items-center justify-center">
              <Shield className="w-8 h-8 text-amber-400" />
            </div>
          </div>
          <span className="text-[10px] font-mono uppercase tracking-widest text-amber-400 font-semibold">
            Interactive Augmented Reality Museum Experience
          </span>
          <h2 className="text-2xl font-bold text-white mt-1">Visitor Pass Registration</h2>
          <p className="text-xs text-slate-300 mt-1">
            Personalize your AI audio guide and holographic AR experience
          </p>
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Visitor Name Input */}
          <div>
            <label className="block text-xs font-semibold text-amber-200 mb-1.5 flex items-center space-x-1.5">
              <User className="w-3.5 h-3.5" />
              <span>Enter Your Name</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(false);
              }}
              placeholder="e.g. Alex Henderson"
              autoFocus
              className={`w-full bg-slate-950/90 border rounded-2xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none transition-all ${
                error
                  ? 'border-rose-500 ring-2 ring-rose-500/30'
                  : 'border-slate-700 focus:border-amber-400'
              }`}
            />
            {error && (
              <p className="text-rose-400 text-[11px] mt-1">
                Please enter your name to issue your Museum Passport.
              </p>
            )}
          </div>

          {/* Persona Selection */}
          <div>
            <label className="block text-xs font-semibold text-amber-200 mb-2">
              Select Your Visitor Style
            </label>
            <div className="space-y-2">
              {personas.map((p) => {
                const Icon = p.icon;
                const isSelected = persona === p.id;

                return (
                  <div
                    key={p.id}
                    onClick={() => {
                      setPersona(p.id);
                      audioService.playSoundEffect('click');
                    }}
                    className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex items-center space-x-3.5 ${
                      isSelected
                        ? 'bg-amber-500/15 border-amber-400 shadow-lg shadow-amber-500/10'
                        : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className={`p-2.5 rounded-xl border ${p.badgeColor}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold text-slate-100">{p.title}</h4>
                        {isSelected && (
                          <span className="text-[10px] font-mono text-amber-400 font-bold uppercase">
                            Active
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                        {p.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Enter Museum Button */}
          <button
            type="submit"
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-extrabold text-sm shadow-xl shadow-amber-500/30 transition-all flex items-center justify-center space-x-2 active:scale-98"
          >
            <span>Enter Museum Vault</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};