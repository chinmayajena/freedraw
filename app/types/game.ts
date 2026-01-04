export interface GameResult {
  recognized: boolean;
  confidence: number;
  alternatives: string[];
  reasoning: string;
}

export type GameState = 'waiting' | 'drawing' | 'recognizing' | 'result' | 'finished';

export interface RoundData {
  prompt: string;
  result?: GameResult;
  drawing?: string;
}

