export interface GameSpec {
  name: string;
  theme: string;

  assets: {
    background?: string;
    foreground?: string;
    logo?: string;
  };

  symbols: SymbolSpec[];
  reelSets: ReelSetSpec[];
  scenes: SceneSpec[];
  winChecks: WinCheckSpec[];
}

export interface SymbolSpec {
  id: string;
  name: string;
  category: "low" | "high" | "special";
  image?: string;
  idleAnimation?: string;
  winAnimation?: string;
}

export interface ReelSetSpec {
  id: string;
  name: string;
  layout: {
    reels: number;
    rows: number;
  };
  symbols: ReelSymbolSpec[];
}

export interface ReelSymbolSpec {
  symbolId: string;
  weight: number;
}

export interface SceneSpec {
  id: string;
  name: string;
  type: "base-game" | "feature";
  reelSetId: string;
}

export interface WinCheckSpec {
  id: string;
  sceneId: string;
  name: string;
  pattern: "payline" | "ways" | "scatter";
  minimumMatch: number;
  payout: number;
}