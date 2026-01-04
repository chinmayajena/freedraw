'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import DrawingCanvas from './DrawingCanvas';
import Timer from './Timer';
import { GameState, RoundData, GameResult } from '../types/game';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

const DRAWING_PROMPTS = [
  'bicycle', 'airplane', 'car', 'cat', 'dog', 'bird', 'fish', 'tree', 'house',
  'sun', 'moon', 'star', 'flower', 'apple', 'banana', 'cake', 'pizza', 'hamburger',
  'book', 'laptop', 'phone', 'key', 'clock', 'umbrella', 'rainbow', 'butterfly',
  'elephant', 'lion', 'tiger', 'bear', 'rabbit', 'mouse', 'snake', 'spider',
  'guitar', 'piano', 'violin', 'drum', 'microphone', 'camera', 'television',
  'basketball', 'football', 'tennis', 'baseball', 'soccer', 'swimming',
  'mountain', 'beach', 'cloud', 'lightning', 'snowflake', 'fire', 'water',
  'crown', 'diamond', 'heart', 'star', 'circle', 'square', 'triangle',
];

interface GameScreenProps {
  onGameEnd: (rounds: RoundData[]) => void;
}

export default function GameScreen({ onGameEnd }: GameScreenProps) {
  const [gameState, setGameState] = useState<GameState>('waiting');
  const [currentPrompt, setCurrentPrompt] = useState<string>('');
  const [timeLeft, setTimeLeft] = useState<number>(20);
  const [rounds, setRounds] = useState<RoundData[]>([]);
  const [currentRound, setCurrentRound] = useState<number>(0);
  const [currentDrawing, setCurrentDrawing] = useState<string>('');
  const [currentResult, setCurrentResult] = useState<GameResult | null>(null);
  const [isRecognizing, setIsRecognizing] = useState(false);
  const [isTimerPaused, setIsTimerPaused] = useState(false);
  const [liveGuesses, setLiveGuesses] = useState<string[]>([]);
  const [isRecognized, setIsRecognized] = useState(false);
  const recognitionTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const lastSpokenGuessRef = useRef<string>('');
  const ttsCallIdRef = useRef<number>(0);

  const TOTAL_ROUNDS = 3;

  // Text-to-speech function with call tracking and worker-like parallel processing
  const speakText = useCallback(async (text: string, voice: string = 'nova') => {
    // Generate unique call ID for this TTS request
    const callId = ++ttsCallIdRef.current;
    
    try {
      // Stop any currently playing audio
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }

      // Cancel any browser TTS
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }

      // Small delay to ensure previous audio is fully stopped
      await new Promise(resolve => setTimeout(resolve, 100));

      // Check if this is still the latest call (prevent race conditions)
      if (callId !== ttsCallIdRef.current) {
        console.log('TTS call superseded, skipping');
        return;
      }

      // Use scheduler.postTask for non-blocking TTS API call
      const ttsTask = async () => {
        const response = await fetch('/api/tts', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ text, voice }),
        });

        if (!response.ok) {
          throw new Error('TTS failed');
        }

        return await response.json();
      };

      let data: any;
      if ('scheduler' in window && 'postTask' in (window as any).scheduler) {
        data = await (window as any).scheduler.postTask(ttsTask, { 
          priority: 'background' 
        });
      } else {
        // Fallback: use Promise with MessageChannel for async execution
        data = await new Promise<any>((resolve, reject) => {
          const channel = new MessageChannel();
          channel.port1.onmessage = async () => {
            try {
              const response = await fetch('/api/tts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text, voice }),
              });
              if (!response.ok) throw new Error('TTS failed');
              resolve(await response.json());
            } catch (error) {
              reject(error);
            }
          };
          channel.port2.postMessage(null);
        });
      }

      // Check again if this is still the latest call
      if (callId !== ttsCallIdRef.current) {
        console.log('TTS response received but call was superseded, skipping');
        return;
      }
      
      // Verify the text matches what we requested
      if (data.text !== text) {
        console.warn('TTS text mismatch:', { requested: text, received: data.text });
      }
      
      const audio = new Audio(data.audio);
      audioRef.current = audio;
      
      // Wait for audio to be ready (non-blocking)
      await new Promise<void>((resolve, reject) => {
        if (audio.readyState >= 3) {
          resolve();
          return;
        }
        audio.oncanplaythrough = () => resolve();
        audio.onerror = () => reject(new Error('Audio load failed'));
      });
      
      // Final check before playing
      if (callId !== ttsCallIdRef.current) {
        console.log('Audio ready but call was superseded, skipping playback');
        return;
      }
      
      await audio.play().catch((error) => {
        console.error('Audio play error:', error);
        // Fallback to browser TTS
        if ('speechSynthesis' in window && callId === ttsCallIdRef.current) {
          const utterance = new SpeechSynthesisUtterance(text);
          utterance.rate = 1.2;
          utterance.pitch = 1.1;
          utterance.volume = 0.8;
          window.speechSynthesis.speak(utterance);
        }
      });
    } catch (error) {
      console.error('TTS error:', error);
      // Fallback to browser TTS if API fails (only if this is still the latest call)
      if ('speechSynthesis' in window && callId === ttsCallIdRef.current) {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 1.2;
        utterance.pitch = 1.1;
        utterance.volume = 0.8;
        window.speechSynthesis.speak(utterance);
      }
    }
  }, []);

  const getRandomPrompt = useCallback(() => {
    const usedPrompts = rounds.map(r => r.prompt);
    const available = DRAWING_PROMPTS.filter(p => !usedPrompts.includes(p));
    return available[Math.floor(Math.random() * available.length)] || DRAWING_PROMPTS[Math.floor(Math.random() * DRAWING_PROMPTS.length)];
  }, [rounds]);

  const startRound = useCallback(() => {
    const prompt = getRandomPrompt();
    
    // Cancel any ongoing TTS first
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    
    setCurrentPrompt(prompt);
    setTimeLeft(20); // Reset timeLeft to initial value
    setCurrentDrawing('');
    setCurrentResult(null);
    setGameState('drawing');
    setIsTimerPaused(false);
    setIsRecognized(false);
    setLiveGuesses([]);
    lastSpokenGuessRef.current = '';
    if (recognitionTimeoutRef.current) {
      clearTimeout(recognitionTimeoutRef.current);
      recognitionTimeoutRef.current = null;
    }
    
    // Announce the prompt with a small delay to ensure state is set
    // Use the prompt variable directly (not from state) to avoid closure issues
    setTimeout(() => {
      speakText(`Draw a ${prompt}`, 'nova');
    }, 200);
  }, [getRandomPrompt, speakText]);

  const recognizeDrawing = useCallback(async (isRealtime = false) => {
    if (!currentDrawing) {
      if (!isRealtime) {
        // Auto-submit even if no drawing (only on final submission)
        const emptyResult: GameResult = {
          recognized: false,
          confidence: 0,
          alternatives: [],
          reasoning: 'No drawing submitted',
        };
        setCurrentResult(emptyResult);
        const newRound: RoundData = {
          prompt: currentPrompt,
          result: emptyResult,
          drawing: currentDrawing || '',
        };
        const updatedRounds = [...rounds, newRound];
        setRounds(updatedRounds);
        setGameState('result');
      }
      return;
    }

    if (!isRealtime) {
      setIsRecognizing(true);
      setGameState('recognizing');
    }

    try {
      // Use scheduler.postTask for non-blocking API call
      const recognitionTask = async () => {
        const response = await fetch('/api/recognize', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            imageData: currentDrawing,
            prompt: currentPrompt,
          }),
        });

        if (!response.ok) {
          throw new Error('Recognition failed');
        }

        return await response.json();
      };

      // Run recognition in background priority to avoid blocking
      let result: GameResult;
      if ('scheduler' in window && 'postTask' in (window as any).scheduler) {
        result = await (window as any).scheduler.postTask(recognitionTask, { 
          priority: 'background' 
        });
      } else {
        // Fallback: use Promise with setTimeout for non-blocking
        result = await new Promise<GameResult>((resolve, reject) => {
          setTimeout(async () => {
            try {
              const response = await fetch('/api/recognize', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  imageData: currentDrawing,
                  prompt: currentPrompt,
                }),
              });
              if (!response.ok) throw new Error('Recognition failed');
              resolve(await response.json());
            } catch (error) {
              reject(error);
            }
          }, 0);
        });
      }
      
      if (isRealtime) {
        // Real-time recognition - update live guesses
        const allGuesses = [currentPrompt, ...(result.alternatives || [])].slice(0, 3);
        setLiveGuesses(allGuesses);
        
        // Speak what AI thinks it sees (if different from last spoken)
        const topGuess = result.alternatives && result.alternatives.length > 0 
          ? result.alternatives[0] 
          : null;
        
        if (topGuess && topGuess !== lastSpokenGuessRef.current && result.confidence >= 30) {
          lastSpokenGuessRef.current = topGuess;
          // Only speak if it's not the correct prompt (to avoid confusion)
          if (topGuess.toLowerCase() !== currentPrompt.toLowerCase()) {
            const speechText = `I think I see a ${topGuess}`;
            speakText(speechText, 'nova');
          }
        }
        
        // If recognized, pause timer and show success (lowered threshold to 60% for better recognition)
        if (result.recognized && result.confidence >= 60) {
          setIsRecognized(true);
          setIsTimerPaused(true);
          setCurrentResult(result);
          
          // Celebration voice!
          speakText('Yayyyy! I got it!', 'nova');
          
          // Update rounds
          const newRound: RoundData = {
            prompt: currentPrompt,
            result,
            drawing: currentDrawing,
          };
          const updatedRounds = [...rounds, newRound];
          setRounds(updatedRounds);
          
          // Show result after a brief delay
          setTimeout(() => {
            setGameState('result');
          }, 2000);
        }
      } else {
        // Final recognition
        setCurrentResult(result);

        // Update rounds
        const newRound: RoundData = {
          prompt: currentPrompt,
          result,
          drawing: currentDrawing,
        };
        const updatedRounds = [...rounds, newRound];
        setRounds(updatedRounds);

        setGameState('result');
      }
    } catch (error) {
      console.error('Recognition error:', error);
      if (!isRealtime) {
        alert('Failed to recognize drawing. Please try again.');
        setGameState('drawing');
      }
    } finally {
      if (!isRealtime) {
        setIsRecognizing(false);
      }
    }
  }, [currentDrawing, currentPrompt, rounds, speakText]);

  // Handle timer tick
  const handleTimerTick = useCallback((newTime: number) => {
    console.log('[GameScreen] Timer tick received:', newTime);
    setTimeLeft(newTime);
  }, []);

  // Handle timer time up
  const handleTimeUp = useCallback(() => {
    setTimeLeft(0);
    recognizeDrawing(false);
  }, [recognizeDrawing]);

  // Real-time recognition effect - checks drawing every 3 seconds (non-blocking with worker-like approach)
  useEffect(() => {
    if (gameState === 'drawing' && currentDrawing && !isRecognized && !isTimerPaused) {
      // Clear any existing timeout
      if (recognitionTimeoutRef.current) {
        clearTimeout(recognitionTimeoutRef.current);
      }

      // Use scheduler.postTask for background processing
      const scheduleRecognition = () => {
        recognitionTimeoutRef.current = setTimeout(() => {
          // Use scheduler.postTask for background priority (like a worker thread)
          if ('scheduler' in window && 'postTask' in (window as any).scheduler) {
            (window as any).scheduler.postTask(
              () => recognizeDrawing(true),
              { priority: 'background' }
            );
          } else if ('requestIdleCallback' in window) {
            // Fallback: use requestIdleCallback
            requestIdleCallback(
              () => recognizeDrawing(true),
              { timeout: 1000 }
            );
          } else {
            // Final fallback: use setTimeout with MessageChannel for async execution
            const channel = new MessageChannel();
            channel.port1.onmessage = () => recognizeDrawing(true);
            channel.port2.postMessage(null);
          }
        }, 3000); // Check every 3 seconds
      };

      scheduleRecognition();

      return () => {
        if (recognitionTimeoutRef.current) {
          clearTimeout(recognitionTimeoutRef.current);
        }
      };
    }
  }, [currentDrawing, gameState, isRecognized, isTimerPaused, recognizeDrawing]);

  useEffect(() => {
    if (gameState === 'waiting') {
      startRound();
    }
  }, [gameState, startRound]);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleContinue = () => {
    if (currentRound + 1 >= TOTAL_ROUNDS) {
      setGameState('finished');
      onGameEnd(rounds);
    } else {
      setCurrentRound((prev) => prev + 1);
      startRound();
    }
  };

  const handleSkip = () => {
    recognizeDrawing();
  };

  if (gameState === 'waiting') {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-purple-600 via-pink-500 to-orange-400">
        <div className="text-center">
          <div className="relative">
            <div className="animate-spin rounded-full h-16 w-16 border-4 border-white/30 border-t-white mx-auto mb-4"></div>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-8 h-8 bg-white rounded-full animate-pulse"></div>
            </div>
          </div>
          <p className="text-white text-xl font-semibold">Loading...</p>
        </div>
      </div>
    );
  }

  if (gameState === 'recognizing') {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-purple-600 via-pink-500 to-orange-400">
        <div className="text-center">
          <div className="relative mb-6">
            <div className="animate-spin rounded-full h-20 w-20 border-4 border-white/30 border-t-white mx-auto"></div>
            <div className="absolute inset-0 flex items-center justify-center">
              <svg className="w-10 h-10 text-white animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
            </div>
          </div>
          <p className="text-white text-2xl font-bold mb-2">Analyzing your drawing...</p>
          <p className="text-white/80 text-lg">The AI is trying to recognize what you drew</p>
        </div>
      </div>
    );
  }

  if (gameState === 'result' && currentResult) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-600 via-pink-500 to-orange-400 p-4 relative overflow-hidden">
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-0 right-0 w-96 h-96 bg-yellow-300 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob"></div>
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-pink-300 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000"></div>
        </div>
        
        <div className="max-w-4xl mx-auto relative z-10">
          <div className="bg-white/95 backdrop-blur-sm rounded-3xl shadow-2xl p-8 mt-8 transform transition-all">
            <div className="text-center mb-8">
              <div className={`inline-block p-4 rounded-full mb-4 ${
                currentResult.recognized 
                  ? 'bg-gradient-to-br from-green-400 to-emerald-500 animate-bounce' 
                  : 'bg-gradient-to-br from-red-400 to-rose-500'
              }`}>
                {currentResult.recognized ? (
                  <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                  </svg>
                ) : (
                  <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                )}
              </div>
              <h2 className="text-4xl font-extrabold bg-gradient-to-r from-purple-600 via-pink-500 to-orange-400 bg-clip-text text-transparent mb-2">
                Round {currentRound + 1} of {TOTAL_ROUNDS}
              </h2>
              <p className="text-xl text-gray-600 mb-2">You were asked to draw:</p>
              <p className="text-4xl font-bold bg-gradient-to-r from-purple-600 to-pink-500 bg-clip-text text-transparent">{currentPrompt}</p>
            </div>

            <div className="grid md:grid-cols-2 gap-6 mb-8">
              <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl p-6 shadow-lg">
                <h3 className="font-bold text-lg mb-3 text-gray-700">Your Drawing:</h3>
                {currentDrawing && (
                  <div className="bg-white rounded-xl p-2 shadow-inner">
                    <img src={currentDrawing} alt="Your drawing" className="w-full rounded-lg border-2 border-gray-200" />
                  </div>
                )}
              </div>
              <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl p-6 shadow-lg">
                <h3 className="font-bold text-lg mb-3 text-gray-700">Result:</h3>
                <div className="space-y-4">
                  <div className={`p-4 rounded-xl shadow-md ${
                    currentResult.recognized 
                      ? 'bg-gradient-to-br from-green-100 to-emerald-100 border-2 border-green-400' 
                      : 'bg-gradient-to-br from-red-100 to-rose-100 border-2 border-red-400'
                  }`}>
                    <p className="font-bold text-lg mb-2">
                      {currentResult.recognized ? '✓ Recognized!' : '✗ Not Recognized'}
                    </p>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-gray-700">Confidence:</span>
                      <div className="flex-1 bg-gray-200 rounded-full h-3 overflow-hidden">
                        <div 
                          className={`h-full rounded-full transition-all ${
                            currentResult.confidence >= 70 
                              ? 'bg-gradient-to-r from-green-400 to-emerald-500' 
                              : currentResult.confidence >= 40
                              ? 'bg-gradient-to-r from-yellow-400 to-orange-500'
                              : 'bg-gradient-to-r from-red-400 to-rose-500'
                          }`}
                          style={{ width: `${currentResult.confidence}%` }}
                        ></div>
                      </div>
                      <span className="text-sm font-bold text-gray-800">{currentResult.confidence}%</span>
                    </div>
                  </div>
                  {currentResult.alternatives && currentResult.alternatives.length > 0 && (
                    <div className="bg-white rounded-xl p-4">
                      <p className="text-sm font-bold text-gray-700 mb-2">It also thought it looked like:</p>
                      <div className="flex flex-wrap gap-2">
                        {currentResult.alternatives.map((alt, idx) => (
                          <span key={idx} className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm font-medium">
                            {alt}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-center gap-4">
              <Button
                onClick={handleContinue}
                size="lg"
                className="px-10 py-6 bg-gradient-to-r from-purple-600 via-pink-500 to-orange-400 text-white text-xl font-bold rounded-2xl hover:shadow-2xl transform hover:scale-110 transition-all duration-300"
              >
                {currentRound + 1 >= TOTAL_ROUNDS ? (
                  <>
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                    </svg>
                    See Results
                  </>
                ) : (
                  <>
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                    </svg>
                    Continue
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (gameState === 'finished') {
    return null; // Handled by parent
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-600 via-pink-500 to-orange-400 p-4 relative overflow-hidden">
      {/* Animated background */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-purple-300 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob"></div>
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-yellow-300 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-pink-300 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-4000"></div>
      </div>
      
      <div className="max-w-4xl mx-auto relative z-10">
        <div className="bg-white/95 backdrop-blur-sm rounded-3xl shadow-2xl p-8 mt-8 transform transition-all">
          <div className="text-center mb-6">
            <h1 className="text-5xl font-extrabold bg-gradient-to-r from-purple-600 via-pink-500 to-orange-400 bg-clip-text text-transparent mb-2">
              Quick Draw
            </h1>
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-100 to-pink-100 rounded-full">
              <span className="text-purple-700 font-bold">Round {currentRound + 1}</span>
              <span className="text-gray-400">/</span>
              <span className="text-gray-600">{TOTAL_ROUNDS}</span>
            </div>
          </div>

          {/* Separate Timer Component - runs independently */}
          {gameState === 'drawing' && (
            <Timer
              initialTime={20}
              isPaused={isTimerPaused}
              onTimeUp={handleTimeUp}
              onTick={handleTimerTick}
            />
          )}

          <div className="mb-6">
            <div className="flex items-center justify-between mb-4">
              <div className="text-center flex-1">
                <p className="text-sm font-semibold text-gray-600 mb-1 uppercase tracking-wide">Draw:</p>
                <p className="text-4xl font-extrabold bg-gradient-to-r from-purple-600 to-pink-500 bg-clip-text text-transparent">
                  {currentPrompt}
                </p>
              </div>
              <div className="text-center bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl p-6 shadow-2xl transform hover:scale-105 transition-all">
                <div className={`text-5xl font-extrabold ${
                  timeLeft <= 5 && !isTimerPaused 
                    ? 'text-red-400 animate-pulse' 
                    : isTimerPaused 
                    ? 'text-green-400' 
                    : 'text-white'
                }`}>
                  {isTimerPaused ? (
                    <div className="flex items-center gap-2">
                      <svg className="w-12 h-12" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                    </div>
                  ) : (
                    timeLeft
                  )}
                </div>
                <p className="text-sm text-gray-300 mt-1 font-semibold">
                  {isTimerPaused ? 'Recognized!' : 'seconds left'}
                </p>
              </div>
            </div>

            <div className="w-full bg-gray-200 rounded-full h-4 mb-4 shadow-inner overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-1000 shadow-lg ${
                  isTimerPaused 
                    ? 'bg-gradient-to-r from-green-400 to-emerald-500' 
                    : timeLeft <= 5 
                    ? 'bg-gradient-to-r from-red-400 to-rose-500 animate-pulse' 
                    : 'bg-gradient-to-r from-blue-400 to-purple-500'
                }`}
                style={{ width: `${isTimerPaused ? 100 : (timeLeft / 20) * 100}%` }}
              ></div>
            </div>

            {/* Live recognition feedback */}
            {liveGuesses.length > 0 && !isRecognized && (
              <div className="mb-4 p-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl border-2 border-blue-200 shadow-lg animate-pulse">
                <div className="flex items-center gap-2 mb-2">
                  <svg className="w-5 h-5 text-blue-600 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                  </svg>
                  <p className="text-sm font-bold text-blue-800">AI is thinking...</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {liveGuesses.map((guess, idx) => (
                    <span
                      key={idx}
                      className={`px-4 py-2 rounded-full text-sm font-bold shadow-md transform transition-all ${
                        guess.toLowerCase() === currentPrompt.toLowerCase()
                          ? 'bg-gradient-to-r from-green-400 to-emerald-500 text-white scale-110'
                          : 'bg-white text-gray-700 border-2 border-gray-200'
                      }`}
                    >
                      {guess}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {isRecognized && (
              <div className="mb-4 p-5 bg-gradient-to-r from-green-400 to-emerald-500 rounded-xl border-2 border-green-300 shadow-2xl animate-bounce">
                <p className="text-xl font-extrabold text-white text-center flex items-center justify-center gap-2">
                  <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  Great job! The AI recognized your drawing!
                </p>
              </div>
            )}
          </div>

          <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl border-4 border-white shadow-2xl p-4 mb-6" style={{ aspectRatio: '16/9' }}>
            <DrawingCanvas
              onDrawingChange={setCurrentDrawing}
              disabled={gameState !== 'drawing' || timeLeft === 0 || isRecognized}
            />
          </div>

          <div className="flex justify-center gap-4">
            <Button
              onClick={handleSkip}
              disabled={isRecognizing || !currentDrawing}
              size="lg"
              variant="secondary"
              className="px-8 py-4 bg-gradient-to-r from-gray-600 to-gray-700 text-white rounded-xl font-bold hover:shadow-xl transform hover:scale-105 transition-all"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              I'm Done
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

