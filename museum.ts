export type VisitorPersona = "explorer" | "scholar" | "adventurer";

export interface UserProfile {
  name: string;
  persona: VisitorPersona;
  xp: number;
  unlockedBadges: string[];
  scannedArtifactIds: string[];
  completedQuests: string[];
  quizScores: Record<string, number>;
  joinedAt: string;
}

export type ArtifactCategory = 
  | "weapon" 
  | "statue" 
  | "coin" 
  | "instrument" 
  | "tool" 
  | "currency" 
  | "relic";

export interface Hotspot {
  id: string;
  title: string;
  description: string;
  position: [number, number, number];
  color?: string;
}

export interface ReenactmentStep {
  stepNumber: number;
  year: string;
  title: string;
  location: string;
  description: string;
  iconName: string;
  narrativeText: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface Artifact {
  id: string;
  name: string;
  originalName?: string;
  category: ArtifactCategory;
  period: string;
  exactDateRange: string;
  origin: string;
  creator: string;
  materials: string[];
  dimensions: string;
  locationInMuseum: string;
  summary: string;
  deepHistory: string;
  modelType: "knife" | "coin" | "statue" | "helmet" | "vase" | "astrolabe" | "obsidian";
  modelColor?: string;
  hotspots: Hotspot[];
  historicalReenactment: {
    title: string;
    subtitle: string;
    steps: ReenactmentStep[];
  };
  audioGuideScript: {
    explorer: string;
    scholar: string;
    adventurer: string;
  };
  curatorInsights: {
    mysteryFact: string;
    craftingSecret: string;
    historicalImpact: string;
  };
  quiz: QuizQuestion[];
  tags: string[];
  badgeUnlockedOnScan: {
    id: string;
    name: string;
    icon: string;
    description: string;
  };
  thumbnail: string;
}

export interface Quest {
  id: string;
  title: string;
  description: string;
  category: ArtifactCategory | "all";
  targetCount: number;
  rewardBadge: string;
  rewardXp: number;
  icon: string;
}

export interface ChatMessage {
  id: string;
  sender: "user" | "curator";
  text: string;
  timestamp: string;
  suggestedQuestions?: string[];
}
