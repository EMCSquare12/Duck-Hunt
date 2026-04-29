export interface DuckData {
  id: number;
  position: [number, number, number];
  velocity: [number, number, number];
  isHit: boolean;
  hitTime?: number;
}

export interface GameState {
  score: number;
  ducks: DuckData[];
  crosshair: { x: number; y: number };
  isShooting: boolean;
  isGameOver: boolean;
  isStarted: boolean;
}
