import React, { useState, useRef, useEffect } from 'react';
import { Artifact } from '../types/museum';
import { ARTIFACTS } from '../data/artifactsData';
import { identifyArtifact } from '../services/aiService';
import { audioService } from '../services/audioService';
import {
  Camera,
  Upload,
  Sparkles,
  Zap,
  CheckCircle,
  AlertCircle,
  Key,
  X,
  Scan,
  RefreshCw,
} from 'lucide-react';

interface CameraScannerProps {
  isOpen: boolean;
  onClose: () => void;
  onArtifactIdentified: (artifact: Artifact) => void;
  userApiKey?: string;
  onUpdateApiKey?: (key: string) => void;
}

export const CameraScanner: React.FC<CameraScannerProps> = ({
  isOpen,
  onClose,
  onArtifactIdentified,
  userApiKey = '',
  onUpdateApiKey,
}) => {
  const [streamActive, setStreamActive] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showKeyInput, setShowKeyInput] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState(userApiKey);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Initialize camera stream
  useEffect(() => {
    let stream: MediaStream | null = null;

    if (isOpen && !capturedImage) {
      navigator.mediaDevices
        ?.getUserMedia({
          video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
        })
        .then((s) => {
          stream = s;
          if (videoRef.current) {
            videoRef.current.srcObject = s;
            videoRef.current.play();
            setStreamActive(true);
          }
        })
        .catch((err) => {
          console.warn('Camera access could not be initialized:', err);
          setErrorMsg('Camera access is unavailable on this device. You can upload an image or choose a demo artifact below.');
          setStreamActive(false);
        });
    }

    return () => {
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [isOpen, capturedImage]);

  if (!isOpen) return null;

  const handleCapture = async () => {
    if (!videoRef.current) return;
    audioService.playSoundEffect('scan');

    const video = videoRef.current;
    const canvas = canvasRef.current || document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    setCapturedImage(dataUrl);

    await processImage(dataUrl);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const dataUrl = event.target?.result as string;
      setCapturedImage(dataUrl);
      audioService.playSoundEffect('scan');
      await processImage(dataUrl);
    };
    reader.readAsDataURL(file);
  };

  const handleSelectDemo = async (artifact: Artifact) => {
    setCapturedImage(artifact.thumbnail);
    audioService.playSoundEffect('scan');
    setIsScanning(true);
    await new Promise((r) => setTimeout(r, 1200));
    audioService.playSoundEffect('success');
    setIsScanning(false);
    onArtifactIdentified(artifact);
    onClose();
  };

  const processImage = async (dataUrl: string) => {
    setIsScanning(true);
    setErrorMsg(null);

    try {
      const result = await identifyArtifact(dataUrl, undefined, userApiKey);
      audioService.playSoundEffect('success');
      onArtifactIdentified(result);
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to identify artifact. Please try another angle.');
    } finally {
      setIsScanning(false);
    }
  };

  const handleResetCamera = () => {
    setCapturedImage(null);
    setIsScanning(false);
    setErrorMsg(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-lg animate-fade-in">
      <div className="glass-panel max-w-xl w-full p-6 rounded-3xl border border-amber-500/40 shadow-2xl relative overflow-hidden text-white flex flex-col max-h-[95vh]">
        {/* Glow */}
        <div className="absolute -top-20 -right-20 w-52 h-52 bg-amber-500/20 rounded-full blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-2xl bg-amber-500/20 text-amber-300 border border-amber-500/30">
              <Scan className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-100">AI Visual Artifact Scanner</h3>
              <p className="text-[11px] text-slate-400">Point at weapons, coins, statues, tools, or relics</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white text-xs px-2.5 py-1.5 rounded-xl bg-slate-800 border border-slate-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Viewfinder Area */}
        <div className="relative w-full h-64 md:h-72 rounded-2xl overflow-hidden bg-slate-900 border border-slate-700 flex items-center justify-center mb-4">
          {!capturedImage ? (
            <>
              {streamActive ? (
                <video
                  ref={videoRef}
                  className="w-full h-full object-cover"
                  playsInline
                  muted
                  autoPlay
                />
              ) : (
                <div className="text-center p-6 text-slate-500 text-xs">
                  <Camera className="w-10 h-10 mx-auto mb-2 opacity-40 text-amber-400" />
                  <p>Camera feed standby or unavailable.</p>
                  <p className="text-[10px] text-slate-400 mt-1">
                    Upload an image or pick a demo artifact below!
                  </p>
                </div>
              )}

              {/* Viewfinder Target Reticle & Scan Line */}
              {streamActive && (
                <>
                  <div className="animate-scan" />
                  <div className="absolute inset-8 border border-amber-400/40 rounded-xl pointer-events-none flex flex-col justify-between p-2">
                    <div className="flex justify-between">
                      <div className="w-4 h-4 border-t-2 border-l-2 border-amber-400" />
                      <div className="w-4 h-4 border-t-2 border-r-2 border-amber-400" />
                    </div>
                    <div className="text-center">
                      <span className="text-[10px] font-mono uppercase tracking-widest text-amber-300 bg-slate-950/70 px-2 py-0.5 rounded">
                        Align Artifact Inside Frame
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <div className="w-4 h-4 border-b-2 border-l-2 border-amber-400" />
                      <div className="w-4 h-4 border-b-2 border-r-2 border-amber-400" />
                    </div>
                  </div>
                </>
              )}
            </>
          ) : (
            <div className="relative w-full h-full">
              <img
                src={capturedImage}
                alt="Captured Exhibit"
                className="w-full h-full object-cover"
              />
              {isScanning && (
                <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-sm flex flex-col items-center justify-center p-4 text-center">
                  <div className="w-12 h-12 rounded-full border-4 border-amber-400 border-t-transparent animate-spin mb-3" />
                  <h4 className="text-sm font-bold text-amber-200">Analyzing Micro-Metallurgy & Era...</h4>
                  <p className="text-[11px] text-slate-400 mt-1 max-w-xs">
                    Cross-referencing global museum archives and material databases
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Error message */}
        {errorMsg && (
          <div className="mb-3 p-3 rounded-xl bg-rose-950/50 border border-rose-500/40 text-rose-200 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Capture / Upload Controls */}
        <div className="flex items-center justify-center space-x-3 mb-5">
          {!capturedImage ? (
            <>
              {streamActive && (
                <button
                  onClick={handleCapture}
                  className="flex items-center space-x-2 px-6 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-lg shadow-amber-500/30 transition-all active:scale-95"
                >
                  <Camera className="w-4 h-4" />
                  <span>Capture Photo</span>
                </button>
              )}
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center space-x-2 px-4 py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs border border-slate-700 transition-all"
              >
                <Upload className="w-4 h-4" />
                <span>Upload Photo</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileUpload}
              />
            </>
          ) : (
            <button
              onClick={handleResetCamera}
              className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs border border-slate-700 transition-all"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Retake Image</span>
            </button>
          )}
        </div>

        {/* Quick Test Gallery (Instant Specimen Click) */}
        <div className="border-t border-slate-800 pt-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-amber-300 uppercase tracking-wider">
              Instant Demo Specimens
            </span>
            <span className="text-[10px] text-slate-500">Tap to simulate live scan</span>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {ARTIFACTS.map((art) => (
              <button
                key={art.id}
                onClick={() => handleSelectDemo(art)}
                className="group relative rounded-xl overflow-hidden border border-slate-800 hover:border-amber-400 transition-all flex flex-col items-center bg-slate-900/60 p-1 text-center"
              >
                <img
                  src={art.thumbnail}
                  alt={art.name}
                  className="w-full h-12 object-cover rounded-lg group-hover:scale-105 transition-transform"
                />
                <span className="text-[9px] font-semibold text-slate-300 group-hover:text-amber-200 mt-1 line-clamp-1">
                  {art.name.split(' ')[0]} {art.name.split(' ')[1] || ''}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Optional Gemini API Key config */}
        <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
          <button
            onClick={() => setShowKeyInput(!showKeyInput)}
            className="flex items-center space-x-1 text-amber-400/80 hover:text-amber-300"
          >
            <Key className="w-3 h-3" />
            <span>{userApiKey ? 'Gemini Vision AI: Connected' : 'Connect Gemini API Key (Optional)'}</span>
          </button>
          <span className="text-[10px] text-slate-500 font-mono">Multimodal Vision v2.5</span>
        </div>

        {showKeyInput && (
          <div className="mt-2 p-3 rounded-xl bg-slate-900 border border-slate-700 flex items-center space-x-2 animate-fade-in">
            <input
              type="password"
              value={apiKeyInput}
              onChange={(e) => setApiKeyInput(e.target.value)}
              placeholder="Paste your Google Gemini API Key here..."
              className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-amber-400"
            />
            <button
              onClick={() => {
                onUpdateApiKey?.(apiKeyInput);
                setShowKeyInput(false);
              }}
              className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-bold text-xs hover:bg-amber-400"
            >
              Save Key
            </button>
          </div>
        )}
      </div>
    </div>
  );
};