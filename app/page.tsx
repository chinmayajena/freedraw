'use client';

import { useState } from 'react';
import GameScreen from './components/GameScreen';
import { RoundData } from './types/game';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default function Home() {
  const [gameStarted, setGameStarted] = useState(false);
  const [gameFinished, setGameFinished] = useState(false);
  const [rounds, setRounds] = useState<RoundData[]>([]);

  const handleGameEnd = (finalRounds: RoundData[]) => {
    setRounds(finalRounds);
    setGameFinished(true);
  };

  const handlePlayAgain = () => {
    setGameStarted(false);
    setGameFinished(false);
    setRounds([]);
  };

  if (!gameStarted && !gameFinished) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-600 via-pink-500 to-orange-400 flex items-center justify-center p-4 relative overflow-hidden">
        {/* Animated background elements */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob"></div>
          <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-yellow-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-2000"></div>
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-pink-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-4000"></div>
        </div>
        
        <div className="max-w-2xl w-full bg-white/95 backdrop-blur-sm rounded-3xl shadow-2xl p-12 text-center relative z-10 transform transition-all hover:scale-105">
          <div className="mb-6">
            <div className="inline-block p-4 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl mb-4 animate-bounce">
              <svg className="w-16 h-16 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
              </svg>
            </div>
          </div>
          
          <h1 className="text-6xl font-extrabold bg-gradient-to-r from-purple-600 via-pink-500 to-orange-400 bg-clip-text text-transparent mb-4 animate-pulse">
            Quick Draw
          </h1>
          <p className="text-2xl font-semibold text-gray-700 mb-4">
            Can AI learn to recognize your doodling?
          </p>
          <p className="text-lg text-gray-600 mb-8">
            Help teach it by drawing! You'll be asked to draw 3 different things in under 20 seconds each.
          </p>
          
          <Button
            onClick={() => setGameStarted(true)}
            size="lg"
            className="group relative px-10 py-6 bg-gradient-to-r from-purple-600 via-pink-500 to-orange-400 text-white text-xl font-bold rounded-2xl hover:shadow-2xl transform hover:scale-110 transition-all duration-300"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            Let's Draw!
          </Button>
          
          <div className="mt-8 flex items-center justify-center gap-2 text-sm text-gray-500">
            <svg className="w-5 h-5 text-purple-500" fill="currentColor" viewBox="0 0 20 20">
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
            <p className="font-medium">Powered by OpenAI GPT-4 Vision</p>
          </div>
        </div>
      </div>
    );
  }

  if (gameFinished) {
    const recognizedCount = rounds.filter(r => r.result?.recognized).length;
    const totalConfidence = rounds.reduce((sum, r) => sum + (r.result?.confidence || 0), 0);
    const avgConfidence = rounds.length > 0 ? Math.round(totalConfidence / rounds.length) : 0;
    const score = Math.round((recognizedCount / rounds.length) * 100);

    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-600 via-pink-500 to-orange-400 p-4 relative overflow-hidden">
        {/* Animated background */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-0 left-0 w-96 h-96 bg-yellow-300 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob"></div>
          <div className="absolute bottom-0 right-0 w-96 h-96 bg-pink-300 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-2000"></div>
        </div>
        
        <div className="max-w-4xl mx-auto relative z-10">
          <Card className="bg-white/95 backdrop-blur-sm rounded-3xl shadow-2xl p-8 mt-8 transform transition-all border-0">
            <CardHeader className="text-center">
              <div className="inline-block p-4 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full mb-4 animate-bounce">
                <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                </svg>
              </div>
              <CardTitle className="text-5xl font-extrabold bg-gradient-to-r from-purple-600 via-pink-500 to-orange-400 bg-clip-text text-transparent mb-2">
                Game Results
              </CardTitle>
              <div className="text-6xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-600 to-pink-500 mb-4">
                {score}%
              </div>
            </CardHeader>

            <CardContent>
              <div className="grid md:grid-cols-3 gap-6 mb-8">
                <Card className="bg-gradient-to-br from-blue-400 to-blue-600 rounded-2xl p-6 text-center transform hover:scale-105 transition-all shadow-lg border-0">
                  <div className="text-5xl font-extrabold text-white mb-2">{recognizedCount}</div>
                  <p className="text-blue-100 font-semibold">Recognized</p>
                </Card>
                <Card className="bg-gradient-to-br from-green-400 to-green-600 rounded-2xl p-6 text-center transform hover:scale-105 transition-all shadow-lg border-0">
                  <div className="text-5xl font-extrabold text-white mb-2">{avgConfidence}%</div>
                  <p className="text-green-100 font-semibold">Avg Confidence</p>
                </Card>
                <Card className="bg-gradient-to-br from-purple-400 to-purple-600 rounded-2xl p-6 text-center transform hover:scale-105 transition-all shadow-lg border-0">
                  <div className="text-5xl font-extrabold text-white mb-2">{rounds.length}</div>
                  <p className="text-purple-100 font-semibold">Total Rounds</p>
                </Card>
              </div>

            <div className="space-y-6 mb-8">
              {rounds.map((round, idx) => (
                <Card key={idx} className={`border-2 rounded-2xl p-6 transform hover:scale-[1.02] transition-all ${
                  round.result?.recognized
                    ? 'bg-gradient-to-br from-green-50 to-emerald-50 border-green-300 shadow-lg'
                    : 'bg-gradient-to-br from-red-50 to-rose-50 border-red-300 shadow-lg'
                }`}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-2xl font-bold text-gray-800">
                        Round {idx + 1}: <span className="bg-gradient-to-r from-purple-600 to-pink-500 bg-clip-text text-transparent">{round.prompt}</span>
                      </CardTitle>
                      <Badge
                        variant={round.result?.recognized ? 'default' : 'destructive'}
                        className={`px-5 py-2 text-sm font-bold shadow-md ${
                          round.result?.recognized
                            ? 'bg-gradient-to-r from-green-400 to-emerald-500 text-white border-0'
                            : 'bg-gradient-to-r from-red-400 to-rose-500 text-white border-0'
                        }`}
                      >
                        {round.result?.recognized ? '✓ Recognized' : '✗ Not Recognized'}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid md:grid-cols-2 gap-4">
                      {round.drawing && (
                        <div className="bg-white rounded-xl p-4 shadow-inner">
                          <p className="text-sm font-semibold text-gray-700 mb-2">Your Drawing:</p>
                          <img
                            src={round.drawing}
                            alt={`Drawing of ${round.prompt}`}
                            className="w-full rounded-lg border-2 border-gray-200 shadow-md"
                          />
                        </div>
                      )}
                      <div className="bg-white rounded-xl p-4 shadow-inner">
                        <p className="text-sm font-semibold text-gray-700 mb-2">AI Analysis:</p>
                        <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg p-4">
                          <div className="flex items-center gap-2 mb-3">
                            <span className="text-lg font-bold text-gray-800">Confidence:</span>
                            <div className="flex-1 bg-gray-200 rounded-full h-4 overflow-hidden">
                              <div 
                                className={`h-full rounded-full transition-all ${
                                  (round.result?.confidence || 0) >= 70 
                                    ? 'bg-gradient-to-r from-green-400 to-emerald-500' 
                                    : (round.result?.confidence || 0) >= 40
                                    ? 'bg-gradient-to-r from-yellow-400 to-orange-500'
                                    : 'bg-gradient-to-r from-red-400 to-rose-500'
                                }`}
                                style={{ width: `${round.result?.confidence || 0}%` }}
                              ></div>
                            </div>
                            <span className="text-lg font-bold text-gray-800">{round.result?.confidence}%</span>
                          </div>
                          {round.result?.alternatives && round.result.alternatives.length > 0 && (
                            <div className="mt-3">
                              <p className="text-sm font-semibold text-gray-700 mb-2">Alternatives:</p>
                              <div className="flex flex-wrap gap-2">
                                {round.result.alternatives.map((alt, i) => (
                                  <span key={i} className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm font-medium">
                                    {alt}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="text-center">
              <Button
                onClick={handlePlayAgain}
                size="lg"
                className="px-10 py-6 bg-gradient-to-r from-purple-600 via-pink-500 to-orange-400 text-white text-xl font-bold rounded-2xl hover:shadow-2xl transform hover:scale-110 transition-all duration-300"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Play Again
              </Button>
            </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return <GameScreen onGameEnd={handleGameEnd} />;
}
