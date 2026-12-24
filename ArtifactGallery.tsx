import React, { useState } from 'react';
import { Artifact, ArtifactCategory } from '../types/museum';
import { ARTIFACTS } from '../data/artifactsData';
import { audioService } from '../services/audioService';
import {
  Search,
  Filter,
  Sword,
  Coins,
  Shield,
  Compass,
  Sparkles,
  ArrowRight,
  Eye,
  MapPin,
  Calendar,
} from 'lucide-react';

interface ArtifactGalleryProps {
  currentArtifactId: string;
  onSelectArtifact: (artifact: Artifact) => void;
}

const CATEGORY_TABS: Array<{ id: 'all' | ArtifactCategory; label: string; icon: React.ElementType }> = [
  { id: 'all', label: 'All Artifacts', icon: Sparkles },
  { id: 'weapon', label: 'Weapons & Knives', icon: Sword },
  { id: 'coin', label: 'Coins & Currency', icon: Coins },
  { id: 'relic', label: 'Statues & Relics', icon: Shield },
  { id: 'instrument', label: 'Ancient Instruments', icon: Compass },
];

export const ArtifactGallery: React.FC<ArtifactGalleryProps> = ({
  currentArtifactId,
  onSelectArtifact,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'all' | ArtifactCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = ARTIFACTS.filter((art) => {
    const matchesCat = selectedCategory === 'all' || art.category === selectedCategory;
    const matchesQuery =
      art.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      art.period.toLowerCase().includes(searchQuery.toLowerCase()) ||
      art.origin.toLowerCase().includes(searchQuery.toLowerCase()) ||
      art.materials.some((m) => m.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCat && matchesQuery;
  });

  return (
    <div className="space-y-6">
      {/* Category Tabs & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Category Pills */}
        <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-none">
          {CATEGORY_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = selectedCategory === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setSelectedCategory(tab.id);
                  audioService.playSoundEffect('click');
                }}
                className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border ${
                  isActive
                    ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold shadow-lg shadow-amber-500/20'
                    : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Search Box */}
        <div className="relative w-full md:w-64">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search relics, materials, eras..."
            className="w-full bg-slate-900/80 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 transition-all"
          />
        </div>
      </div>

      {/* Artifact Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((artifact) => {
          const isSelected = artifact.id === currentArtifactId;

          return (
            <div
              key={artifact.id}
              onClick={() => {
                onSelectArtifact(artifact);
                audioService.playSoundEffect('click');
              }}
              className={`group glass-panel rounded-2xl overflow-hidden border cursor-pointer transition-all duration-300 flex flex-col justify-between ${
                isSelected
                  ? 'border-amber-400 shadow-xl shadow-amber-500/10 ring-2 ring-amber-400/20 scale-[1.01]'
                  : 'border-slate-800 hover:border-amber-500/40 hover:-translate-y-1'
              }`}
            >
              {/* Thumbnail Container */}
              <div className="relative h-44 w-full overflow-hidden bg-slate-950">
                <img
                  src={artifact.thumbnail}
                  alt={artifact.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-90 group-hover:opacity-100"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent" />

                {/* Category & Status Badges */}
                <div className="absolute top-3 left-3 flex items-center space-x-2">
                  <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-slate-950/80 text-amber-300 border border-amber-500/30 backdrop-blur-md">
                    {artifact.category}
                  </span>
                  {isSelected && (
                    <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 font-bold backdrop-blur-md">
                      Inspecting
                    </span>
                  )}
                </div>

                <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-[11px] text-slate-300">
                  <span className="flex items-center space-x-1 font-mono text-amber-400/90">
                    <Calendar className="w-3 h-3" />
                    <span>{artifact.exactDateRange.split(' ')[0]} {artifact.exactDateRange.split(' ')[1] || ''}</span>
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">{artifact.dimensions.split('|')[0]}</span>
                </div>
              </div>

              {/* Body */}
              <div className="p-4 flex-1 flex flex-col justify-between">
                <div>
                  <h4 className="text-sm font-bold text-white group-hover:text-amber-200 transition-colors">
                    {artifact.name}
                  </h4>
                  <p className="text-[11px] text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                    {artifact.summary}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px]">
                  <span className="text-slate-400 flex items-center space-x-1 truncate max-w-[170px]">
                    <MapPin className="w-3 h-3 text-amber-500 shrink-0" />
                    <span className="truncate">{artifact.origin.split(',')[0]}</span>
                  </span>

                  <span className="text-amber-400 font-semibold group-hover:translate-x-1 transition-transform flex items-center space-x-1">
                    <span>Inspect in 3D</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};