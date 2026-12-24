import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { Artifact, QuizQuestion } from '../types/museum';
import { audioService } from '../services/audioService';
import {
  HelpCircle,
  CheckCircle2,
  XCircle,
  Trophy,
  Sparkles,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';

interface QuizModalProps {
  artifact: Artifact;
  isOpen: boolean;
  onClose: () => void;
  onComplete: (score: number, xpEarned: number) => void;
}

export const QuizModal: React.FC<QuizModalProps> = ({
  artifact,
  isOpen,
  onClose,
  onComplete,
}) => {
  const questions: QuizQuestion[] = artifact.quiz;
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [isFinished, setIsFinished] = useState(false);

  if (!isOpen || !questions.length) return null;

  const currentQ = questions[currentIdx];

  const handleSelect = (index: number) => {
    if (isAnswered) return;
    setSelectedOption(index);
    setIsAnswered(true);

    const isCorrect = index === currentQ.correctIndex;
    if (isCorrect) {
      setScore((s) => s + 1);
      audioService.playSoundEffect('success');
      confetti({
        particleCount: 60,
        spread: 60,
        origin: { y: 0.7 },
        colors: ['#d4af37', '#f59e0b', '#38bdf8'],
      });
    } else {
      audioService.playSoundEffect('click');
    }
  };

  const handleNext = () => {
    if (currentIdx < questions.length - 1) {
      setCurrentIdx((c) => c + 1);
      setSelectedOption(null);
      setIsAnswered(false);
    } else {
      // Finished
      setIsFinished(true);
      const totalXp = (score + (selectedOption === currentQ.correctIndex ? 1 : 0)) * 75;
      onComplete(score + (selectedOption === currentQ.correctIndex ? 1 : 0), totalXp);
    }
  };

  const handleReset = () => {
    setCurrentIdx(0);
    setSelectedOption(null);
    setIsAnswered(false);
    setScore(0);
    setIsFinished(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
      <div className="glass-panel max-w-lg w-full p-6 rounded-3xl border border-amber-500/40 shadow-2xl relative overflow-hidden">
        {/* Glow */}
        <div className="absolute -top-20 -right-20 w-48 h-48 bg-amber-500/20 rounded-full blur-3xl" />

        {!isFinished ? (
          <div>
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
              <div className="flex items-center space-x-2">
                <div className="p-2 rounded-xl bg-amber-500/20 text-amber-300">
                  <HelpCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-100">Discovery Mastery Quiz</h3>
                  <p className="text-[11px] text-slate-400">
                    Question {currentIdx + 1} of {questions.length} • {artifact.name}
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="text-slate-400 hover:text-white text-xs px-2.5 py-1 rounded-lg bg-slate-800"
              >
                ✕
              </button>
            </div>

            {/* Question Text */}
            <h4 className="text-base font-semibold text-amber-100 mb-5 leading-snug">
              {currentQ.question}
            </h4>

            {/* Options */}
            <div className="space-y-2.5 mb-5">
              {currentQ.options.map((opt, idx) => {
                const isChosen = selectedOption === idx;
                const isCorrect = idx === currentQ.correctIndex;

                let btnStyle = 'bg-slate-900/80 border-slate-700/80 text-slate-200 hover:border-amber-400/60';

                if (isAnswered) {
                  if (isCorrect) {
                    btnStyle = 'bg-emerald-500/20 border-emerald-400 text-emerald-200 font-bold';
                  } else if (isChosen) {
                    btnStyle = 'bg-rose-500/20 border-rose-400 text-rose-200';
                  } else {
                    btnStyle = 'bg-slate-900/40 border-slate-800 text-slate-500 opacity-50';
                  }
                }

                return (
                  <button
                    key={idx}
                    disabled={isAnswered}
                    onClick={() => handleSelect(idx)}
                    className={`w-full text-left p-3.5 rounded-2xl border text-xs transition-all flex items-center justify-between ${btnStyle}`}
                  >
                    <span>{opt}</span>
                    {isAnswered && isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 ml-2" />}
                    {isAnswered && isChosen && !isCorrect && <XCircle className="w-4 h-4 text-rose-400 shrink-0 ml-2" />}
                  </button>
                );
              })}
            </div>

            {/* Explanation box */}
            {isAnswered && (
              <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 text-xs text-slate-300 mb-5 animate-fade-in">
                <span className="font-bold text-amber-300">Archaeological Context: </span>
                {currentQ.explanation}
              </div>
            )}

            {/* Bottom Actions */}
            <div className="flex justify-end">
              {isAnswered && (
                <button
                  onClick={handleNext}
                  className="flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-lg shadow-amber-500/30 transition-all"
                >
                  <span>{currentIdx < questions.length - 1 ? 'Next Question' : 'Complete Quiz'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ) : (
          /* Quiz Results View */
          <div className="text-center py-4">
            <div className="w-16 h-16 rounded-full bg-amber-500/20 text-amber-300 mx-auto flex items-center justify-center mb-4 border border-amber-500/40 shadow-xl">
              <Trophy className="w-8 h-8 animate-bounce" />
            </div>

            <h3 className="text-xl font-bold text-slate-100 mb-1">Knowledge Challenge Complete!</h3>
            <p className="text-xs text-slate-400 mb-5">You mastered the secrets of {artifact.name}.</p>

            <div className="bg-slate-900/80 p-4 rounded-2xl border border-slate-800 max-w-xs mx-auto mb-6">
              <div className="text-3xl font-extrabold text-amber-300 mb-1">
                {score} / {questions.length}
              </div>
              <div className="text-xs text-slate-300 flex items-center justify-center space-x-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>+{(score) * 75} Museum XP Earned!</span>
              </div>
            </div>

            <div className="flex items-center justify-center space-x-3">
              <button
                onClick={handleReset}
                className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs transition-all border border-slate-700"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Try Again</span>
              </button>
              <button
                onClick={onClose}
                className="px-6 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-lg shadow-amber-500/30 transition-all"
              >
                Claim Rewards & Return
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};