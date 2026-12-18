export type SceneId = 'cosmic' | 'garden' | 'feelings' | 'dream' | 'heart';

export interface SceneMeta {
  id: SceneId;
  order: number;
  titleAr: string;
  subtitleAr: string;
}

export interface FeelingItem {
  id: 'rose' | 'star' | 'crystal' | 'heart' | 'moon' | 'orb';
  nameAr: string;
  feelingTitleAr: string;
  messageAr: string;
  accentHex: string;
}

export interface GardenPoemLine {
  id: number;
  verseAr: string;
  whisperAr: string;
}

export type HeartPhase = 'approaching' | 'beating' | 'dissolving' | 'revealed' | 'dedication';
