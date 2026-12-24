import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Artifact, Hotspot } from '../types/museum';
import { audioService } from '../services/audioService';
import {
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Sparkles,
  Layers,
  Sun,
  Camera,
  Eye,
  Info,
  Maximize2,
  Minimize2,
  Flame,
} from 'lucide-react';

interface ThreeDViewerProps {
  artifact: Artifact;
  onHotspotClick?: (hotspot: Hotspot) => void;
  activeHotspotId?: string | null;
}

export const ThreeDViewer: React.FC<ThreeDViewerProps> = ({
  artifact,
  onHotspotClick,
  activeHotspotId,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Viewer state
  const [isWireframe, setIsWireframe] = useState(false);
  const [lightingMode, setLightingMode] = useState<'gallery' | 'dramatic' | 'uv'>('gallery');
  const [isARActive, setIsARActive] = useState(false);
  const [selectedHotspot, setSelectedHotspot] = useState<Hotspot | null>(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const modelGroupRef = useRef<THREE.Group | null>(null);
  const hotspotsGroupRef = useRef<THREE.Group | null>(null);
  const materialsRef = useRef<THREE.Material[]>([]);

  // Camera stream for WebAR
  useEffect(() => {
    let stream: MediaStream | null = null;
    if (isARActive && videoRef.current) {
      navigator.mediaDevices
        ?.getUserMedia({ video: { facingMode: 'environment' } })
        .then((s) => {
          stream = s;
          if (videoRef.current) {
            videoRef.current.srcObject = s;
            videoRef.current.play();
          }
        })
        .catch((err) => {
          console.warn('Camera access denied for AR mode', err);
          setIsARActive(false);
        });
    }

    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [isARActive]);

  // Three.js Scene Setup & Geometry Construction
  useEffect(() => {
    if (!mountRef.current) return;

    const container = mountRef.current;
    const width = container.clientWidth;
    const height = container.clientHeight;

    // 1. Scene
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // 2. Camera
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 0, 3.5);
    cameraRef.current = camera;

    // 3. Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    rendererRef.current = renderer;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // 4. Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
    ambientLight.name = 'ambientLight';
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xfff3d6, 2.2);
    keyLight.position.set(3, 4, 3);
    keyLight.castShadow = true;
    keyLight.name = 'keyLight';
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xd4af37, 1.8);
    rimLight.position.set(-3, -2, -2);
    rimLight.name = 'rimLight';
    scene.add(rimLight);

    const fillLight = new THREE.PointLight(0x60a5fa, 1.2, 10);
    fillLight.position.set(0, -3, 2);
    fillLight.name = 'fillLight';
    scene.add(fillLight);

    // 5. Build Artifact 3D Model Group
    const modelGroup = new THREE.Group();
    modelGroupRef.current = modelGroup;
    materialsRef.current = [];

    buildArtifactGeometry(artifact, modelGroup, materialsRef.current);
    scene.add(modelGroup);

    // 6. Build Interactive 3D Hotspots
    const hotspotsGroup = new THREE.Group();
    hotspotsGroupRef.current = hotspotsGroup;

    artifact.hotspots.forEach((hs) => {
      // Hotspot outer pulsing ring
      const ringGeo = new THREE.RingGeometry(0.04, 0.055, 32);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xd4af37,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);

      // Hotspot center core
      const coreGeo = new THREE.SphereGeometry(0.03, 16, 16);
      const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const coreMesh = new THREE.Mesh(coreGeo, coreMat);

      const hsGroup = new THREE.Group();
      hsGroup.position.set(...hs.position);
      hsGroup.add(ringMesh);
      hsGroup.add(coreMesh);
      hsGroup.userData = { hotspot: hs };

      hotspotsGroup.add(hsGroup);
    });

    modelGroup.add(hotspotsGroup);

    // 7. Mouse/Touch Orbit & Pan Controls
    let isDragging = false;
    let previousMousePosition = { x: 0, y: 0 };
    let spherical = { radius: 3.5, theta: 0, phi: Math.PI / 2 };

    const updateCameraFromSpherical = () => {
      spherical.phi = Math.max(0.1, Math.min(Math.PI - 0.1, spherical.phi));
      spherical.radius = Math.max(1.2, Math.min(8, spherical.radius));

      camera.position.x = spherical.radius * Math.sin(spherical.phi) * Math.sin(spherical.theta);
      camera.position.y = spherical.radius * Math.cos(spherical.phi);
      camera.position.z = spherical.radius * Math.sin(spherical.phi) * Math.cos(spherical.theta);
      camera.lookAt(0, 0, 0);
    };

    const handlePointerDown = (e: PointerEvent) => {
      isDragging = true;
      setAutoRotate(false);
      previousMousePosition = { x: e.clientX, y: e.clientY };

      // Raycast to check for hotspot click
      const rect = renderer.domElement.getBoundingClientRect();
      const mouse = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(mouse, camera);

      const intersects = raycaster.intersectObjects(hotspotsGroup.children, true);
      if (intersects.length > 0) {
        let parent: THREE.Object3D | null = intersects[0].object;
        while (parent && !parent.userData?.hotspot && parent !== hotspotsGroup) {
          parent = parent.parent;
        }
        if (parent && parent.userData?.hotspot) {
          const clickedHs = parent.userData.hotspot as Hotspot;
          setSelectedHotspot(clickedHs);
          audioService.playSoundEffect('hotspot');
          onHotspotClick?.(clickedHs);
        }
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const deltaX = e.clientX - previousMousePosition.x;
      const deltaY = e.clientY - previousMousePosition.y;

      spherical.theta -= deltaX * 0.008;
      spherical.phi -= deltaY * 0.008;
      updateCameraFromSpherical();

      previousMousePosition = { x: e.clientX, y: e.clientY };
    };

    const handlePointerUp = () => {
      isDragging = false;
    };

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      spherical.radius += e.deltaY * 0.003;
      updateCameraFromSpherical();
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    dom.addEventListener('wheel', handleWheel, { passive: false });

    // 8. Animation Loop
    let animationFrameId: number;
    let clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();

      if (autoRotate && modelGroup) {
        modelGroup.rotation.y += 0.004;
      }

      // Animate pulsing hotspot rings
      hotspotsGroup.children.forEach((hsObj, idx) => {
        const ring = hsObj.children[0] as THREE.Mesh;
        if (ring) {
          const scale = 1 + Math.sin(elapsedTime * 3 + idx) * 0.2;
          ring.scale.set(scale, scale, scale);
        }
      });

      renderer.render(scene, camera);
    };

    animate();

    // 9. Resize handler
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      dom.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      dom.removeEventListener('wheel', handleWheel);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
    };
  }, [artifact]);

  // Handle Wireframe Toggle
  useEffect(() => {
    materialsRef.current.forEach((mat) => {
      if ('wireframe' in mat) {
        (mat as any).wireframe = isWireframe;
      }
    });
  }, [isWireframe]);

  // Handle Lighting Modes
  useEffect(() => {
    if (!sceneRef.current) return;
    const scene = sceneRef.current;
    const keyLight = scene.getObjectByName('keyLight') as THREE.DirectionalLight;
    const ambientLight = scene.getObjectByName('ambientLight') as THREE.AmbientLight;
    const rimLight = scene.getObjectByName('rimLight') as THREE.DirectionalLight;

    if (lightingMode === 'gallery') {
      if (keyLight) {
        keyLight.color.setHex(0xfff3d6);
        keyLight.intensity = 2.2;
      }
      if (ambientLight) ambientLight.intensity = 0.8;
      if (rimLight) rimLight.color.setHex(0xd4af37);
    } else if (lightingMode === 'dramatic') {
      if (keyLight) {
        keyLight.color.setHex(0xffaa44);
        keyLight.intensity = 3.5;
      }
      if (ambientLight) ambientLight.intensity = 0.2;
      if (rimLight) rimLight.color.setHex(0xff2200);
    } else if (lightingMode === 'uv') {
      if (keyLight) {
        keyLight.color.setHex(0x9333ea);
        keyLight.intensity = 3.0;
      }
      if (ambientLight) ambientLight.intensity = 0.3;
      if (rimLight) rimLight.color.setHex(0x38bdf8);
    }
  }, [lightingMode]);

  // Focus on active hotspot if triggered externally
  useEffect(() => {
    if (activeHotspotId) {
      const hs = artifact.hotspots.find((h) => h.id === activeHotspotId);
      if (hs) setSelectedHotspot(hs);
    }
  }, [activeHotspotId, artifact]);

  // Zoom controls
  const handleZoom = (direction: 'in' | 'out') => {
    if (!cameraRef.current) return;
    const cam = cameraRef.current;
    const factor = direction === 'in' ? 0.85 : 1.15;
    cam.position.multiplyScalar(factor);
    cam.position.clampLength(1.2, 7.5);
  };

  const handleResetCamera = () => {
    if (!cameraRef.current || !modelGroupRef.current) return;
    cameraRef.current.position.set(0, 0, 3.5);
    cameraRef.current.lookAt(0, 0, 0);
    modelGroupRef.current.rotation.set(0, 0, 0);
    setAutoRotate(true);
  };

  return (
    <div
      className={`relative w-full rounded-2xl overflow-hidden glass-panel border border-amber-500/30 transition-all duration-300 ${
        isFullscreen ? 'fixed inset-0 z-50 rounded-none h-screen' : 'h-[440px] md:h-[520px]'
      }`}
    >
      {/* Background Camera Video Stream for WebAR mode */}
      {isARActive && (
        <video
          ref={videoRef}
          className="absolute inset-0 w-full h-full object-cover z-0"
          playsInline
          muted
          autoPlay
        />
      )}

      {/* 3D WebGL Canvas */}
      <div
        ref={mountRef}
        className="canvas-container relative z-10 w-full h-full cursor-grab active:cursor-grabbing"
      />

      {/* Top Floating Control Bar */}
      <div className="absolute top-4 left-4 right-4 z-20 flex items-center justify-between pointer-events-none">
        {/* Artifact Badge */}
        <div className="pointer-events-auto flex items-center space-x-2 bg-slate-900/80 backdrop-blur-md px-3 py-1.5 rounded-xl border border-amber-500/30 shadow-lg">
          <Sparkles className="w-4 h-4 text-amber-400 animate-pulse" />
          <span className="text-xs font-semibold text-amber-200 tracking-wide uppercase">
            3D Holographic Vault
          </span>
        </div>

        {/* Viewport Action Buttons */}
        <div className="pointer-events-auto flex items-center space-x-2 bg-slate-900/80 backdrop-blur-md p-1 rounded-xl border border-slate-700/60 shadow-lg">
          {/* WebAR Toggle */}
          <button
            onClick={() => {
              setIsARActive(!isARActive);
              audioService.playSoundEffect('scan');
            }}
            className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
              isARActive
                ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/30'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
            title="Toggle Live WebAR Overlay Mode"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>{isARActive ? 'Exit AR' : 'AR Mode'}</span>
          </button>

          {/* X-Ray / Wireframe Mode */}
          <button
            onClick={() => {
              setIsWireframe(!isWireframe);
              audioService.playSoundEffect('click');
            }}
            className={`p-1.5 rounded-lg text-xs transition-all ${
              isWireframe
                ? 'bg-amber-500 text-slate-950 font-bold'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
            title="Toggle X-Ray / Metallurgy Internal Inspection"
          >
            <Layers className="w-4 h-4" />
          </button>

          {/* Lighting Rig Cycle */}
          <button
            onClick={() => {
              const modes: Array<'gallery' | 'dramatic' | 'uv'> = ['gallery', 'dramatic', 'uv'];
              const next = modes[(modes.indexOf(lightingMode) + 1) % modes.length];
              setLightingMode(next);
              audioService.playSoundEffect('click');
            }}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-all text-xs"
            title={`Lighting: ${lightingMode.toUpperCase()}`}
          >
            {lightingMode === 'gallery' && <Sun className="w-4 h-4 text-amber-300" />}
            {lightingMode === 'dramatic' && <Flame className="w-4 h-4 text-orange-400" />}
            {lightingMode === 'uv' && <Eye className="w-4 h-4 text-purple-400" />}
          </button>

          {/* Fullscreen toggle */}
          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-all"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Floating Bottom Quick Zoom & Orbit Bar */}
      <div className="absolute bottom-4 left-4 z-20 flex items-center space-x-2 bg-slate-900/85 backdrop-blur-md p-1.5 rounded-xl border border-slate-700/60 shadow-lg">
        <button
          onClick={() => handleZoom('in')}
          className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-all"
          title="Zoom In"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          onClick={() => handleZoom('out')}
          className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-all"
          title="Zoom Out"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <button
          onClick={handleResetCamera}
          className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-all"
          title="Reset Orbit & Rotation"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>

      {/* Interactive 3D Hotspot Inspection Modal / Card */}
      {selectedHotspot && (
        <div className="absolute bottom-4 right-4 left-24 md:left-auto md:w-80 z-20 bg-slate-900/95 backdrop-blur-xl p-4 rounded-2xl border border-amber-500/40 shadow-2xl animate-fade-in">
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-2">
              <span className="flex h-2 w-2 rounded-full bg-amber-400 animate-ping" />
              <h4 className="text-sm font-bold text-amber-200">{selectedHotspot.title}</h4>
            </div>
            <button
              onClick={() => setSelectedHotspot(null)}
              className="text-slate-400 hover:text-white text-xs px-1.5 py-0.5 rounded bg-slate-800"
            >
              ✕
            </button>
          </div>
          <p className="mt-2 text-xs text-slate-300 leading-relaxed">
            {selectedHotspot.description}
          </p>
          <div className="mt-3 flex items-center justify-between text-[11px] text-amber-400/80">
            <span className="flex items-center space-x-1">
              <Info className="w-3 h-3" />
              <span>Micro-Inspection Area</span>
            </span>
            <button
              onClick={() => {
                audioService.speak(selectedHotspot.description);
              }}
              className="px-2 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30 transition-all"
            >
              Listen 🔊
            </button>
          </div>
        </div>
      )}

      {/* AR Status Hint */}
      {isARActive && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-20 bg-emerald-900/90 border border-emerald-400/40 px-3 py-1.5 rounded-full text-xs text-emerald-200 flex items-center space-x-2 shadow-xl animate-bounce">
          <span className="w-2 h-2 rounded-full bg-emerald-400" />
          <span>Point device camera at flat surface to inspect artifact in AR</span>
        </div>
      )}
    </div>
  );
};

// ==========================================
// Procedural High-Fidelity 3D Geometries
// ==========================================
function buildArtifactGeometry(
  artifact: Artifact,
  group: THREE.Group,
  materialsList: THREE.Material[]
) {
  const type = artifact.modelType;

  if (type === 'knife') {
    // Damascus Dagger (Khanjar)
    // 1. Curved Damascus Steel Blade
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0, -0.2);
    bladeShape.quadraticCurveTo(0.12, 0.4, 0.22, 0.95); // Curved tip
    bladeShape.lineTo(0.19, 0.96);
    bladeShape.quadraticCurveTo(0.04, 0.5, -0.06, -0.2);
    bladeShape.closePath();

    const extrudeSettings = {
      steps: 2,
      depth: 0.03,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.01,
      bevelSegments: 3,
    };
    const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, extrudeSettings);
    bladeGeo.center();

    // Procedural Damascus Steel Shader/Material
    const damascusCanvas = createDamascusTextureCanvas();
    const damascusTexture = new THREE.CanvasTexture(damascusCanvas);
    damascusTexture.wrapS = THREE.RepeatWrapping;
    damascusTexture.wrapT = THREE.RepeatWrapping;
    damascusTexture.repeat.set(2, 4);

    const bladeMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      map: damascusTexture,
      metalness: 0.95,
      roughness: 0.2,
      bumpMap: damascusTexture,
      bumpScale: 0.008,
    });
    materialsList.push(bladeMat);
    const bladeMesh = new THREE.Mesh(bladeGeo, bladeMat);
    bladeMesh.position.y = 0.35;
    bladeMesh.castShadow = true;
    group.add(bladeMesh);

    // 2. Gold Koftgari Collar (Habaki)
    const collarGeo = new THREE.BoxGeometry(0.24, 0.08, 0.08);
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      metalness: 0.9,
      roughness: 0.25,
    });
    materialsList.push(goldMat);
    const collarMesh = new THREE.Mesh(collarGeo, goldMat);
    collarMesh.position.y = -0.18;
    group.add(collarMesh);

    // 3. Ivory Ergonomic Pistol-Grip Hilt
    const hiltGeo = new THREE.CylinderGeometry(0.07, 0.09, 0.55, 16);
    const ivoryMat = new THREE.MeshStandardMaterial({
      color: 0xfbf8ee,
      metalness: 0.05,
      roughness: 0.4,
    });
    materialsList.push(ivoryMat);
    const hiltMesh = new THREE.Mesh(hiltGeo, ivoryMat);
    hiltMesh.position.set(-0.02, -0.48, 0);
    hiltMesh.rotation.z = 0.08;
    group.add(hiltMesh);

    // 4. Pommel Crown with Ruby Inset
    const pommelGeo = new THREE.SphereGeometry(0.1, 16, 16);
    pommelGeo.scale(1.2, 0.7, 1);
    const pommelMesh = new THREE.Mesh(pommelGeo, goldMat);
    pommelMesh.position.set(-0.04, -0.78, 0);
    group.add(pommelMesh);

    const rubyGeo = new THREE.SphereGeometry(0.04, 16, 16);
    const rubyMat = new THREE.MeshPhysicalMaterial({
      color: 0x990022,
      roughness: 0.1,
      transmission: 0.8,
      thickness: 0.5,
      emissive: 0x440000,
    });
    materialsList.push(rubyMat);
    const rubyMesh = new THREE.Mesh(rubyGeo, rubyMat);
    rubyMesh.position.set(-0.04, -0.78, 0.08);
    group.add(rubyMesh);
  } else if (type === 'coin') {
    // Roman Silver Denarius
    const coinGeo = new THREE.CylinderGeometry(0.85, 0.85, 0.06, 48);
    const silverMat = new THREE.MeshStandardMaterial({
      color: 0xcfd8dc,
      metalness: 0.92,
      roughness: 0.28,
      bumpScale: 0.02,
    });
    materialsList.push(silverMat);
    const coinMesh = new THREE.Mesh(coinGeo, silverMat);
    coinMesh.rotation.x = Math.PI / 2;

    // Relief Caesar Silhouette ring
    const laurelRingGeo = new THREE.TorusGeometry(0.65, 0.03, 16, 32);
    const laurelMesh = new THREE.Mesh(laurelRingGeo, silverMat);
    laurelMesh.position.z = 0.035;
    coinMesh.add(laurelMesh);

    group.add(coinMesh);
  } else if (type === 'helmet') {
    // Corinthian Bronze Helmet
    const domeGeo = new THREE.SphereGeometry(0.75, 32, 32, 0, Math.PI * 2, 0, Math.PI / 2);
    const bronzeMat = new THREE.MeshStandardMaterial({
      color: 0xc27803,
      metalness: 0.85,
      roughness: 0.35,
    });
    materialsList.push(bronzeMat);
    const domeMesh = new THREE.Mesh(domeGeo, bronzeMat);

    // Cheek guards
    const cheekLGeo = new THREE.BoxGeometry(0.1, 0.7, 0.5);
    const cheekL = new THREE.Mesh(cheekLGeo, bronzeMat);
    cheekL.position.set(0.55, -0.3, 0.1);
    group.add(cheekL);

    const cheekR = new THREE.Mesh(cheekLGeo, bronzeMat);
    cheekR.position.set(-0.55, -0.3, 0.1);
    group.add(cheekR);

    // Nasal Guard
    const nasalGeo = new THREE.BoxGeometry(0.12, 0.5, 0.08);
    const nasalMesh = new THREE.Mesh(nasalGeo, bronzeMat);
    nasalMesh.position.set(0, -0.15, 0.65);
    group.add(nasalMesh);

    // Horsehair Crest
    const crestGeo = new THREE.TorusGeometry(0.78, 0.08, 16, 32, Math.PI);
    const crestMat = new THREE.MeshStandardMaterial({
      color: 0x8b0000,
      roughness: 0.9,
    });
    materialsList.push(crestMat);
    const crestMesh = new THREE.Mesh(crestGeo, crestMat);
    crestMesh.rotation.z = -Math.PI / 2;
    crestMesh.position.y = 0.2;
    group.add(crestMesh);

    group.add(domeMesh);
  } else if (type === 'statue') {
    // Egyptian Golden Ankh Scepter
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      metalness: 0.95,
      roughness: 0.2,
    });
    materialsList.push(goldMat);

    // Ankh Top Loop
    const loopGeo = new THREE.TorusGeometry(0.4, 0.07, 16, 32);
    const loopMesh = new THREE.Mesh(loopGeo, goldMat);
    loopMesh.position.y = 0.45;
    group.add(loopMesh);

    // Horizontal Arms
    const armsGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.8, 16);
    const armsMesh = new THREE.Mesh(armsGeo, goldMat);
    armsMesh.rotation.z = Math.PI / 2;
    armsMesh.position.y = 0.05;
    group.add(armsMesh);

    // Lower Staff Stem
    const stemGeo = new THREE.CylinderGeometry(0.06, 0.05, 1.1, 16);
    const stemMesh = new THREE.Mesh(stemGeo, goldMat);
    stemMesh.position.y = -0.5;
    group.add(stemMesh);

    // Lapis Lazuli Core
    const lapisGeo = new THREE.SphereGeometry(0.12, 16, 16);
    const lapisMat = new THREE.MeshStandardMaterial({
      color: 0x1e3a8a,
      metalness: 0.1,
      roughness: 0.3,
    });
    materialsList.push(lapisMat);
    const lapisMesh = new THREE.Mesh(lapisGeo, lapisMat);
    lapisMesh.position.set(0, 0.05, 0.04);
    group.add(lapisMesh);
  } else if (type === 'astrolabe') {
    // Planispheric Astrolabe (Brass disk + pierced Rete web + Alidade pointer)
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      metalness: 0.9,
      roughness: 0.3,
    });
    materialsList.push(brassMat);

    // Mater Base Ring
    const baseGeo = new THREE.CylinderGeometry(0.85, 0.85, 0.05, 32);
    const baseMesh = new THREE.Mesh(baseGeo, brassMat);
    baseMesh.rotation.x = Math.PI / 2;
    group.add(baseMesh);

    // Rete Filigree Web Ring
    const reteGeo = new THREE.TorusGeometry(0.65, 0.04, 16, 32);
    const reteMesh = new THREE.Mesh(reteGeo, brassMat);
    reteMesh.position.z = 0.04;
    group.add(reteMesh);

    // Rotating Alidade Pointer
    const alidadeGeo = new THREE.BoxGeometry(1.6, 0.08, 0.02);
    const alidadeMesh = new THREE.Mesh(alidadeGeo, brassMat);
    alidadeMesh.position.z = 0.06;
    alidadeMesh.rotation.z = Math.PI / 4;
    group.add(alidadeMesh);

    // Top Suspension Ring
    const ringGeo = new THREE.TorusGeometry(0.2, 0.03, 16, 24);
    const ringMesh = new THREE.Mesh(ringGeo, brassMat);
    ringMesh.position.y = 0.95;
    group.add(ringMesh);
  } else {
    // Aztec Obsidian Blade
    const obsMat = new THREE.MeshPhysicalMaterial({
      color: 0x111827,
      roughness: 0.05,
      metalness: 0.1,
      transmission: 0.3,
      thickness: 0.4,
      reflectivity: 0.9,
    });
    materialsList.push(obsMat);

    const bladeGeo = new THREE.ConeGeometry(0.3, 1.2, 4);
    bladeGeo.scale(0.3, 1, 1);
    const bladeMesh = new THREE.Mesh(bladeGeo, obsMat);
    bladeMesh.position.y = 0.4;
    group.add(bladeMesh);

    // Turquoise Mosaic Handle
    const handleGeo = new THREE.CylinderGeometry(0.12, 0.14, 0.6, 16);
    const turquoiseMat = new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      roughness: 0.4,
    });
    materialsList.push(turquoiseMat);
    const handleMesh = new THREE.Mesh(handleGeo, turquoiseMat);
    handleMesh.position.y = -0.4;
    group.add(handleMesh);
  }
}

// Procedural Canvas generator for Damascus "Watered Steel" wavy pattern
function createDamascusTextureCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.fillStyle = '#64748b';
  ctx.fillRect(0, 0, 512, 512);

  ctx.lineWidth = 2.5;
  for (let y = 0; y < 512; y += 8) {
    ctx.beginPath();
    ctx.strokeStyle = y % 16 === 0 ? 'rgba(30, 41, 59, 0.85)' : 'rgba(241, 245, 249, 0.4)';
    for (let x = 0; x < 512; x += 10) {
      const wave = Math.sin(x * 0.05 + y * 0.1) * 6 + Math.cos(x * 0.02) * 4;
      if (x === 0) ctx.moveTo(x, y + wave);
      else ctx.lineTo(x, y + wave);
    }
    ctx.stroke();
  }

  return canvas;
}