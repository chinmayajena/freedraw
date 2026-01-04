'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Timer component with Web Worker support and fallback
 * Runs in worker thread if available, otherwise falls back to main thread
 */
interface TimerProps {
  initialTime: number;
  isPaused: boolean;
  onTimeUp: () => void;
  onTick?: (timeLeft: number) => void;
}

export default function Timer({ initialTime, isPaused, onTimeUp, onTick }: TimerProps) {
  const workerRef = useRef<Worker | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastTickRef = useRef<number>(-1);
  const onTickRef = useRef(onTick);
  const onTimeUpRef = useRef(onTimeUp);
  const [useWorker, setUseWorker] = useState(true);
  const startTimeRef = useRef<number>(0);
  const totalPausedTimeRef = useRef<number>(0);
  const pausedTimeRef = useRef<number>(0);
  const isPausedRef = useRef(isPaused);

  // Keep callbacks in refs
  useEffect(() => {
    onTickRef.current = onTick;
    onTimeUpRef.current = onTimeUp;
  }, [onTick, onTimeUp]);

  // Keep isPaused in ref for main thread timer
  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  // Try to initialize worker with fallback
  useEffect(() => {
    if (!useWorker) return; // Skip if worker already failed

    try {
      const workerUrl = new URL('/timerWorker.js', window.location.origin);
      const worker = new Worker(workerUrl);
      
      worker.onmessage = (e) => {
        const { type, timeLeft } = e.data;
        console.log('[Timer] Worker message:', type, timeLeft);
        
        if (type === 'tick' && timeLeft !== lastTickRef.current) {
          lastTickRef.current = timeLeft;
          console.log('[Timer] Calling onTick with:', timeLeft);
          onTickRef.current?.(timeLeft);
        } else if (type === 'timeup') {
          console.log('[Timer] Time up!');
          onTickRef.current?.(0);
          onTimeUpRef.current?.();
        }
      };
      
      worker.onerror = (error) => {
        console.error('Worker error:', error);
        console.warn('Worker failed, using main thread timer');
        try {
          worker.terminate();
        } catch (e) {
          // Ignore termination errors
        }
        setUseWorker(false);
      };
      
      workerRef.current = worker;
      console.log('[Timer] Worker initialized successfully');
    } catch (error) {
      console.warn('Worker not available, using main thread timer:', error);
      setUseWorker(false);
    }

    return () => {
      if (workerRef.current) {
        try {
          workerRef.current.postMessage({ command: 'stop' });
          workerRef.current.terminate();
        } catch (e) {
          // Ignore cleanup errors
        }
        workerRef.current = null;
      }
    };
  }, [useWorker]);


  // Start/reset timer
  useEffect(() => {
    if (initialTime <= 0) return;

    console.log('[Timer] Starting timer with initialTime:', initialTime, 'isPaused:', isPaused, 'useWorker:', useWorker);
    lastTickRef.current = -1;
    
    if (useWorker && workerRef.current) {
      // Use worker
      console.log('[Timer] Sending start command to worker');
      workerRef.current.postMessage({
        command: 'start',
        data: { initialTime, isPaused }
      });
      onTickRef.current?.(initialTime);
    } else {
      console.log('[Timer] Using main thread timer');
      // Use main thread fallback with performance.now()
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }

      startTimeRef.current = performance.now();
      totalPausedTimeRef.current = 0;
      pausedTimeRef.current = 0;

      // Use setInterval with performance.now() for accurate timing
      intervalRef.current = setInterval(() => {
        if (isPausedRef.current) {
          return;
        }

        const now = performance.now();
        const elapsed = (now - startTimeRef.current - totalPausedTimeRef.current) / 1000;
        const timeLeft = Math.max(0, Math.ceil(initialTime - elapsed));

        if (timeLeft !== lastTickRef.current) {
          lastTickRef.current = timeLeft;
          console.log('[Timer] Main thread tick:', timeLeft);
          onTickRef.current?.(timeLeft);
        }

        if (timeLeft <= 0) {
          if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
          }
          onTickRef.current?.(0);
          onTimeUpRef.current?.();
        }
      }, 100); // Check every 100ms
      
      onTickRef.current?.(initialTime);
    }
  }, [initialTime, useWorker]);

  // Handle pause/resume
  useEffect(() => {
    if (useWorker && workerRef.current) {
      if (isPaused) {
        workerRef.current.postMessage({ command: 'pause' });
      } else {
        workerRef.current.postMessage({ command: 'resume' });
      }
    } else {
      // Main thread pause handling
      if (isPaused && pausedTimeRef.current === 0) {
        pausedTimeRef.current = performance.now();
      } else if (!isPaused && pausedTimeRef.current > 0) {
        totalPausedTimeRef.current += performance.now() - pausedTimeRef.current;
        pausedTimeRef.current = 0;
      }
    }
  }, [isPaused, useWorker]);

  // Cleanup
  useEffect(() => {
    return () => {
      if (workerRef.current) {
        workerRef.current.postMessage({ command: 'stop' });
        workerRef.current.terminate();
      }
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  return null;
}

