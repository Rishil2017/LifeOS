import type { Sticker } from '@/types';

export const STICKERS: Sticker[] = [
  { id: 'locked-in',  label: 'LOCKED IN',   color: '#a855f7', emoji: '🔒' },
  { id: 'win',        label: 'WIN',         color: '#22c55e', emoji: '🏆' },
  { id: 'loss',       label: 'LOSS',        color: '#ef4444', emoji: '💔' },
  { id: 'discipline', label: 'DISCIPLINE',  color: '#0ea5e9', emoji: '⚔️' },
  { id: 'focused',    label: 'FOCUSED',     color: '#8b5cf6', emoji: '🎯' },
  { id: 'gym',        label: 'GYM',         color: '#f97316', emoji: '🏋️' },
  { id: 'content',    label: 'CONTENT',     color: '#ec4899', emoji: '🎬' },
  { id: 'no-trade',   label: 'NO TRADE',    color: '#64748b', emoji: '🚫' },
  { id: 'tired',      label: 'TIRED',       color: '#475569', emoji: '😴' },
  { id: 'success',    label: 'SUCCESS',     color: '#eab308', emoji: '⭐' },
  { id: 'reading',    label: 'READING',     color: '#10b981', emoji: '📚' },
  { id: 'study',      label: 'STUDY',       color: '#06b6d4', emoji: '🧠' },
  { id: 'family',     label: 'FAMILY',      color: '#f43f5e', emoji: '❤️' },
  { id: 'travel',     label: 'TRAVEL',      color: '#14b8a6', emoji: '✈️' },
];

export const stickerById = (id: string) => STICKERS.find((s) => s.id === id);
