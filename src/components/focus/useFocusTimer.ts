import { useCallback, useEffect, useRef, useState } from 'react';
import { useDayStore } from '@/store/DayStore';
import { dkey } from '@/lib/date';

export type FocusPhase = 'idle' | 'focus' | 'break';

interface State {
  phase: FocusPhase;
  remaining: number; // seconds
  duration: number;  // seconds
  cyclesDone: number;
}

const FOCUS_LEN = 25 * 60;
const BREAK_LEN = 5 * 60;

// Lifted to module scope so the timer survives component re-mounts while the
// fullscreen Focus mode opens/closes.
let listeners: Set<(s: State) => void> = new Set();
let state: State = { phase: 'idle', remaining: FOCUS_LEN, duration: FOCUS_LEN, cyclesDone: 0 };
let intervalId: number | null = null;
let onCompleteSession: (() => void) | null = null;

function emit() {
  listeners.forEach((l) => l({ ...state }));
}

function tick() {
  if (state.phase === 'idle') return;
  state.remaining -= 1;
  if (state.remaining <= 0) {
    // Session ended.
    if (state.phase === 'focus') {
      state.cyclesDone += 1;
      onCompleteSession?.();
      state.phase = 'break';
      state.duration = BREAK_LEN;
      state.remaining = BREAK_LEN;
    } else {
      state.phase = 'focus';
      state.duration = FOCUS_LEN;
      state.remaining = FOCUS_LEN;
    }
  }
  emit();
}

function start() {
  if (state.phase === 'idle') {
    state.phase = 'focus';
    state.duration = FOCUS_LEN;
    state.remaining = FOCUS_LEN;
  }
  if (intervalId == null) {
    intervalId = window.setInterval(tick, 1000);
  }
  emit();
}

function pause() {
  if (intervalId != null) {
    window.clearInterval(intervalId);
    intervalId = null;
  }
  if (state.phase !== 'idle') state.phase = state.phase; // keep
  emit();
}

function reset() {
  if (intervalId != null) {
    window.clearInterval(intervalId);
    intervalId = null;
  }
  state = { phase: 'idle', remaining: FOCUS_LEN, duration: FOCUS_LEN, cyclesDone: 0 };
  emit();
}

function skip() {
  state.remaining = 0;
  tick();
}

export function useFocusTimer() {
  const [snap, setSnap] = useState<State>(state);
  const { addFocusMinutes } = useDayStore();
  const isRunningRef = useRef(intervalId != null);

  useEffect(() => {
    // Always register the latest callback; never null it on unmount because
    // multiple components consume this hook simultaneously.
    onCompleteSession = () => {
      addFocusMinutes(dkey(new Date()), 25);
    };
  }, [addFocusMinutes]);

  useEffect(() => {
    listeners.add(setSnap);
    return () => { listeners.delete(setSnap); };
  }, []);

  isRunningRef.current = intervalId != null;

  const running = intervalId != null;

  const toggle = useCallback(() => {
    if (running) pause();
    else start();
  }, [running]);

  return {
    phase: snap.phase,
    remaining: snap.remaining,
    duration: snap.duration,
    cyclesDone: snap.cyclesDone,
    running,
    start,
    pause,
    reset,
    skip,
    toggle,
  };
}

export function formatTime(s: number) {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
}
