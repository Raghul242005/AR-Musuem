import React, { useState, useEffect, useRef } from 'react';
import { Artifact, ChatMessage, VisitorPersona } from '../types/museum';
import { askCuratorAI } from '../services/aiService';
import { audioService } from '../services/audioService';
import {
  Bot,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  RotateCcw,
  User,
  MessageSquare,
  HelpCircle,
  Lightbulb,
} from 'lucide-react';

interface CuratorChatProps {
  artifact: Artifact;
  persona: VisitorPersona;
  visitorName: string;
  userApiKey?: string;
}

export const CuratorChat: React.FC<CuratorChatProps> = ({
  artifact,
  persona,
  visitorName,
  userApiKey,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Initialize docent greeting when artifact changes
  useEffect(() => {
    let greeting = '';
    if (persona === 'scholar') {
      greeting = `Greetings, ${visitorName}. I am Dr. Arthur Vance, Senior Curator of Antiquities. We are inspecting the ${artifact.name} (${artifact.period}). How may I assist your inquiry into its provenance, metallurgy, or historical context?`;
    } else if (persona === 'adventurer') {
      greeting = `Hey ${visitorName}! Welcome to the vault! You're looking at the awesome ${artifact.name}! Did you know this thing is over centuries old and has survived epic battles and excavations? Ask me anything!`;
    } else {
      greeting = `Welcome, ${visitorName}. I'm your digital museum docent. I'm here to guide you through the captivating story of the ${artifact.name}. Feel free to ask any questions about who made it, how it was used, or its hidden details!`;
    }

    setMessages([
      {
        id: 'msg_welcome',
        sender: 'curator',
        text: greeting,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        suggestedQuestions: [
          `Who made the ${artifact.name}?`,
          `What materials is it made of?`,
          `Was this used in real battles or ceremonies?`,
          `What is the most mysterious secret about it?`,
        ],
      },
    ]);
  }, [artifact, persona, visitorName]);

  // Auto-scroll chat
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const handleSendMessage = async (textToSend?: string) => {
    const query = textToSend || input;
    if (!query.trim() || isLoading) return;

    const userMsg: ChatMessage = {
      id: `user_${Date.now()}`,
      sender: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInput('');
    setIsLoading(true);
    audioService.playSoundEffect('click');

    try {
      const answer = await askCuratorAI(query, artifact, persona, messages, userApiKey);

      const curatorMsg: ChatMessage = {
        id: `curator_${Date.now()}`,
        sender: 'curator',
        text: answer,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        suggestedQuestions: [
          `Tell me more about the ${artifact.origin}.`,
          `How was it excavated or preserved?`,
          `What else is related to this in the museum?`,
        ],
      };

      setMessages((prev) => [...prev, curatorMsg]);

      // Read out answer if voice active
      if (isVoiceActive) {
        audioService.speak(answer);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleReadLatest = (text: string) => {
    if (audioService.isSpeaking()) {
      audioService.stop();
    } else {
      audioService.speak(text);
    }
  };

  return (
    <div className="glass-panel rounded-2xl border border-amber-500/30 flex flex-col h-[520px] text-white relative overflow-hidden">
      {/* Docent Header */}
      <div className="p-4 border-b border-slate-800 bg-slate-900/80 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="relative">
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-amber-600 to-amber-400 p-0.5 shadow-lg shadow-amber-500/20">
              <div className="w-full h-full bg-slate-950 rounded-full flex items-center justify-center">
                <Bot className="w-5 h-5 text-amber-400" />
              </div>
            </div>
            <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 border-2 border-slate-950 rounded-full animate-pulse" />
          </div>
          <div>
            <div className="flex items-center space-x-1.5">
              <h4 className="font-bold text-sm text-slate-100">Dr. Vance (AI Docent)</h4>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-mono">
                {persona}
              </span>
            </div>
            <p className="text-[11px] text-slate-400">Context: {artifact.name}</p>
          </div>
        </div>

        {/* Voice Autoplay Toggle */}
        <button
          onClick={() => {
            const next = !isVoiceActive;
            setIsVoiceActive(next);
            if (!next) audioService.stop();
            audioService.playSoundEffect('click');
          }}
          className={`p-2 rounded-xl text-xs transition-all border ${
            isVoiceActive
              ? 'bg-amber-500/20 border-amber-400 text-amber-300 shadow-md shadow-amber-500/20'
              : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
          }`}
          title={isVoiceActive ? 'Voice narration active on response' : 'Voice narration off'}
        >
          {isVoiceActive ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </button>
      </div>

      {/* Messages Scroll Area */}
      <div ref={scrollRef} className="flex-1 p-4 overflow-y-auto space-y-4">
        {messages.map((msg) => {
          const isUser = msg.sender === 'user';
          return (
            <div key={msg.id} className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
              <div
                className={`max-w-[85%] rounded-2xl p-3.5 text-xs leading-relaxed relative ${
                  isUser
                    ? 'bg-amber-500 text-slate-950 font-medium rounded-tr-none shadow-lg shadow-amber-500/10'
                    : 'bg-slate-900/90 text-slate-200 border border-slate-800 rounded-tl-none shadow-md'
                }`}
              >
                <div className="flex items-center justify-between mb-1 opacity-70 text-[10px]">
                  <span>{isUser ? visitorName : 'Curator AI'}</span>
                  <span>{msg.timestamp}</span>
                </div>
                <p>{msg.text}</p>

                {/* Speaker button on curator message */}
                {!isUser && (
                  <button
                    onClick={() => handleReadLatest(msg.text)}
                    className="mt-2 text-[10px] text-amber-400/80 hover:text-amber-300 flex items-center space-x-1"
                  >
                    <Volume2 className="w-3 h-3" />
                    <span>Listen</span>
                  </button>
                )}
              </div>

              {/* Suggested Questions Chips */}
              {!isUser && msg.suggestedQuestions && (
                <div className="mt-2.5 flex flex-wrap gap-1.5 max-w-[90%]">
                  {msg.suggestedQuestions.map((q, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSendMessage(q)}
                      className="text-[11px] px-2.5 py-1 rounded-full bg-slate-800/80 hover:bg-amber-500/20 hover:border-amber-400 text-slate-300 hover:text-amber-200 border border-slate-700/60 transition-all text-left flex items-center space-x-1"
                    >
                      <Sparkles className="w-3 h-3 text-amber-400 shrink-0" />
                      <span>{q}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {isLoading && (
          <div className="flex items-center space-x-2 text-xs text-amber-400/80 animate-pulse bg-slate-900/60 p-3 rounded-2xl border border-slate-800 max-w-[200px]">
            <Bot className="w-4 h-4" />
            <span>Consulting archives...</span>
          </div>
        )}
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSendMessage();
        }}
        className="p-3 border-t border-slate-800 bg-slate-900/90 flex items-center space-x-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={`Ask Dr. Vance about the ${artifact.name}...`}
          className="flex-1 bg-slate-950 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 transition-all"
        />
        <button
          type="submit"
          disabled={!input.trim() || isLoading}
          className="p-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-30 disabled:cursor-not-allowed text-slate-950 font-bold shadow-lg shadow-amber-500/20 transition-all"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};