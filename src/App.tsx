import { useCallback, useEffect, useRef, useState } from 'react';
import { soundscape } from './audio/soundscape';
import { ControlDock } from './components/ControlDock';
import { LoadingCurtain } from './components/LoadingCurtain';
import { SceneOverlay } from './components/SceneOverlay';
import { WebGLFallback } from './components/WebGLFallback';
import { GARDEN_POETRY } from './data/poetry';
import { ExperienceEngine } from './three/ExperienceEngine';
import { isWebGLAvailable } from './three/utils';
import { FeelingItem, HeartPhase, SceneId } from './types/experience';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<ExperienceEngine | null>(null);

  const [webglSupported, setWebglSupported] = useState<boolean>(() => isWebGLAvailable());
  const [loadProgress, setLoadProgress] = useState(0);
  const [curtainVisible, setCurtainVisible] = useState(true);

  const [activeScene, setActiveScene] = useState<SceneId>('cosmic');
  const [sceneVeil, setSceneVeil] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);

  // Scene-specific interactive states
  const [cosmicStage, setCosmicStage] = useState(0);
  const [gardenLineIndex, setGardenLineIndex] = useState(0);
  const [selectedFeelingId, setSelectedFeelingId] = useState<FeelingItem['id'] | null>(null);
  const [bridgeCrossed, setBridgeCrossed] = useState(false);
  const [heartPhase, setHeartPhase] = useState<HeartPhase>('approaching');

  // Keep latest handlers in refs so Three.js mount effect runs strictly once
  const activeSceneRef = useRef<SceneId>('cosmic');
  activeSceneRef.current = activeScene;

  // Timed staging for Scene 1 & Scene 5
  const timersRef = useRef<number[]>([]);
  const clearTimers = useCallback(() => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  }, []);

  const scheduleCosmicStages = useCallback(() => {
    clearTimers();
    setCosmicStage(0);
    timersRef.current.push(
      window.setTimeout(() => setCosmicStage(1), 1600),
      window.setTimeout(() => setCosmicStage(2), 3400),
    );
  }, [clearTimers]);

  const scheduleHeartFinaleSequence = useCallback(() => {
    clearTimers();
    setHeartPhase('dissolving');
    soundscape.playTransitionSwell();
    timersRef.current.push(
      window.setTimeout(() => setHeartPhase('revealed'), 3600),
      window.setTimeout(() => setHeartPhase('dedication'), 8600),
    );
  }, [clearTimers]);

  useEffect(() => {
    if (!webglSupported || !canvasMountRef.current) return;

    const engine = new ExperienceEngine(canvasMountRef.current, {
      onLoadProgress: (p) => setLoadProgress(p),
      onReady: () => {
        window.setTimeout(() => setCurtainVisible(false), 650);
        scheduleCosmicStages();
      },
      onSceneChanged: (scene) => {
        setActiveScene(scene);
        setSceneVeil(false);
        soundscape.setSceneMood(scene);
        if (scene === 'cosmic') {
          scheduleCosmicStages();
        } else if (scene === 'garden') {
          setGardenLineIndex(0);
        } else if (scene === 'feelings') {
          setSelectedFeelingId(null);
        } else if (scene === 'dream') {
          setBridgeCrossed(false);
        } else if (scene === 'heart') {
          setHeartPhase('approaching');
          clearTimers();
          timersRef.current.push(window.setTimeout(() => setHeartPhase('beating'), 2400));
        }
      },
      onFlowerClicked: (idx) => {
        soundscape.playChime(idx);
        setGardenLineIndex((prev) => (prev < GARDEN_POETRY.length - 1 ? prev + 1 : prev));
      },
      onFeelingSelected: (id) => {
        if (id) soundscape.playChime(id.length);
        setSelectedFeelingId(id);
      },
      onBridgeCrossed: () => {
        setBridgeCrossed(true);
        soundscape.playTransitionSwell();
      },
      onHeartTransformed: () => {
        scheduleHeartFinaleSequence();
      },
      onContextLost: () => {
        setWebglSupported(false);
      },
    });

    engineRef.current = engine;

    return () => {
      clearTimers();
      engine.dispose();
      engineRef.current = null;
      soundscape.dispose();
    };
  }, [webglSupported, clearTimers, scheduleCosmicStages, scheduleHeartFinaleSequence]);

  const handleToggleSound = useCallback(async () => {
    const next = !soundEnabled;
    const ok = await soundscape.setEnabled(next);
    setSoundEnabled(ok);
  }, [soundEnabled]);

  const handleStartJourney = useCallback(async () => {
    if (!soundEnabled) {
      const ok = await soundscape.setEnabled(true);
      setSoundEnabled(ok);
    }
    soundscape.playTransitionSwell();
    engineRef.current?.openPortalAndAdvance();
  }, [soundEnabled]);

  const handleSelectScene = useCallback((scene: SceneId) => {
    soundscape.playTransitionSwell();
    setSceneVeil(true);
    window.setTimeout(() => {
      engineRef.current?.goToScene(scene);
    }, 280);
  }, []);

  const handleNextGardenLine = useCallback(() => {
    soundscape.playChime(gardenLineIndex + 1);
    setGardenLineIndex((prev) => Math.min(GARDEN_POETRY.length - 1, prev + 1));
  }, [gardenLineIndex]);

  const handleSelectFeeling = useCallback((id: FeelingItem['id'] | null) => {
    if (id) soundscape.playChime(id.length);
    engineRef.current?.selectFeeling(id);
  }, []);

  const handleCrossBridge = useCallback(() => {
    engineRef.current?.crossLightBridge();
  }, []);

  const handleTransformHeart = useCallback(() => {
    engineRef.current?.triggerHeartTransformation();
  }, []);

  const handleRestart = useCallback(() => {
    handleSelectScene('cosmic');
  }, [handleSelectScene]);

  // Keyboard accessibility
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      } else if (e.key === 'Escape' && activeSceneRef.current === 'feelings') {
        engineRef.current?.selectFeeling(null);
      } else if (e.key === '1') {
        handleSelectScene('cosmic');
      } else if (e.key === '2') {
        handleSelectScene('garden');
      } else if (e.key === '3') {
        handleSelectScene('feelings');
      } else if (e.key === '4') {
        handleSelectScene('dream');
      } else if (e.key === '5') {
        handleSelectScene('heart');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSelectScene]);

  if (!webglSupported) {
    return <WebGLFallback />;
  }

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#04040a]">
      {/* Isolated WebGL mount container */}
      <div ref={canvasMountRef} className="fixed inset-0 z-0" aria-hidden="true" />

      {/* Silky cinematic crossfade veil between chapters */}
      <div
        className="fixed inset-0 z-10 pointer-events-none bg-[#04040a] transition-opacity duration-500 ease-out"
        style={{ opacity: sceneVeil ? 0.85 : 0 }}
        aria-hidden="true"
      />

      {/* Semantic Arabic Cinematic Overlays */}
      <SceneOverlay
        activeScene={activeScene}
        cosmicStage={cosmicStage}
        gardenLineIndex={gardenLineIndex}
        selectedFeelingId={selectedFeelingId}
        bridgeCrossed={bridgeCrossed}
        heartPhase={heartPhase}
        onStartJourney={handleStartJourney}
        onNextGardenLine={handleNextGardenLine}
        onAdvanceFromGarden={() => handleSelectScene('feelings')}
        onSelectFeeling={handleSelectFeeling}
        onAdvanceFromFeelings={() => handleSelectScene('dream')}
        onCrossBridge={handleCrossBridge}
        onTransformHeart={handleTransformHeart}
        onReplayJourney={handleRestart}
      />

      {/* Compact Collapsible Bottom Control Dock */}
      <ControlDock
        activeScene={activeScene}
        soundEnabled={soundEnabled}
        collapsed={dockCollapsed}
        onToggleCollapse={() => setDockCollapsed((c) => !c)}
        onSelectScene={handleSelectScene}
        onToggleSound={handleToggleSound}
        onRestart={handleRestart}
      />

      {/* Smooth Progress Loading Screen */}
      <LoadingCurtain progress={loadProgress} visible={curtainVisible} />
    </div>
  );
}
