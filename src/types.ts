export type Pid = string;
export interface Player { id: Pid; name: string; emoji: string; /** plays «Som joves» every day */ app: boolean; /** has a phone in the game (false = only a name) */ phone: boolean; team: number; pts: number; /** version of the face, if there is one */ fv?: number }
export interface Team { /** the team chose it */ named?: boolean; name: string; emoji: string; color: string; pts: number }
export type GameId = 'majoria' | 'bomba' | 'duels' | 'reves' | 'excusa' | 'impostor' | 'porra' | 'propos' | 'cancons' | 'pixels' | 'whats' | 'mida' | 'milio' | 'aposta';
export interface Game {
  k: GameId; /** round, from 0 */ r: number; n: number;
  /** step inside the round; every game has its own */ st: string;
  /** changes at every step: answers sent for an older step are dropped */ x: number;
  /** host clock: when the step ends by itself */ end?: number;
  ans: Record<Pid, any>; d: any; /** part of the contest */ show?: boolean; /** what a perfect round is worth to a team */ u: number;
  /** points of this round, per team */ gain: number[];
}
/** What every phone sees. */
/** The contest: which tests are done, and which can come next. */
export interface Show { on: boolean; done: { k: GameId; win: number | null; pts: number[] }[]; opts: GameId[]; /** team that chooses */ by: number | null; sel: GameId | null }
export interface S {
  show?: Show; /** Milionari with one person per team; the rest are the audience */ solo?: boolean; /** name of the night, if the group has its own */ title?: string;
  code: string; players: Player[]; teams: Team[]; pres: Pid | null; phase: 'lobby' | 'names' | 'menu' | 'game' | 'final';
  g: Game | null; log: { k: GameId; pts: number[] }[]; /** connected phones */ on: Pid[]; /** names to pick when joining */ guests?: string[]; /** guests with a face → version of it */ gfv?: Record<string, number>; /** teams are made: they can choose their name */ mixed?: boolean; /** what there is to play with: messages, pictures */ cnt?: { whats: number; pixels: number; /** pixels are pictures, not the players' faces */ pics?: boolean; /** there are predictions to look at */ porra?: boolean };
}
export interface Own { title?: string; words: string; questions: string; situations: string; /** «Name (nickname in Som joves)», one per line */ guests?: string; /** «Name: message», one per line */ whats?: string; /** phrases about the group for «Al revés», one per line */ frases?: string }
export interface Porra { at: number; code: string; q: string[]; by: { name: string; a: (string | string[])[] }[] }
/** What stays on the host device. */
export interface H { /** version of the private content already loaded */ nit?: string; used: Record<string, string[]>; own: Own; porra: Porra | null; /** by player */ faces?: Record<Pid, string>; /** by nickname in Som joves */ app?: Record<string, string>; /** by guest name, from the guests file */ gf?: Record<string, string>; /** pictures for Pixelats (the images are in IndexedDB) */ pics?: { id: string; n: string; /** one of the group, even if not a guest */ g?: number }[] }
export interface Full { s: S; h: H }
