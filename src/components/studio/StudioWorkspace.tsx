import { useCallback, useEffect, useRef, useState } from 'react';
import { useStudioStore } from '../../store/useStudioStore';
import { Studio3DEngine } from '../../engine/Studio3DEngine';
import { PAINT_ZONE_LABELS } from '../../domain/paints';
import { SIGNATURE_PLACEMENT_LABELS } from '../../domain/cameras';
import type { CameraPresetId, PaintZone, SignaturePlacement, SignatureState } from '../../domain/types';
import { Viewport3D } from './Viewport3D';
import { ControlPanel } from './ControlPanel';
import { ErrorBoundary } from '../common/ErrorBoundary';

interface StudioWorkspaceProps {
  engineRef: React.MutableRefObject<Studio3DEngine | null>;
  onOpenExport: () => void;
  onModelLoaded?: (model: string) => void;
}

export function StudioWorkspace({ engineRef, onOpenExport, onModelLoaded }: StudioWorkspaceProps) {
  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const [draggingSig, setDraggingSig] = useState(false);
  const [draggingPlacement, setDraggingPlacement] = useState<SignaturePlacement | undefined>(undefined);
  const [panMode, setPanMode] = useState(false);

  const model = useStudioStore((s) => s.model);
  const activeTab = useStudioStore((s) => s.activeTab);
  const dragSignatureLock = useStudioStore((s) => s.dragSignatureLock);
  const selectedStickerId = useStudioStore((s) => s.selectedStickerId);
  const snowEnabled = useStudioStore((s) => s.snowEnabled);
  const finish = useStudioStore((s) => s.finish);
  const carPaint = useStudioStore((s) => s.cars[s.model]);
  const sig = useStudioStore((s) => s.sig);
  const autoRotate = useStudioStore((s) => s.autoRotate);
  const cameraRequest = useStudioStore((s) => s.cameraRequest);

  const setActiveZone = useStudioStore((s) => s.setActiveZone);
  const setActiveTab = useStudioStore((s) => s.setActiveTab);
  const setSigPlacement = useStudioStore((s) => s.setSigPlacement);
  const setDecorFocus = useStudioStore((s) => s.setDecorFocus);
  const setDragSignatureLock = useStudioStore((s) => s.setDragSignatureLock);
  const setLoadingState = useStudioStore((s) => s.setLoadingState);
  const setModelBadge = useStudioStore((s) => s.setModelBadge);
  const setWebglContextLost = useStudioStore((s) => s.setWebglContextLost);
  const requestCameraView = useStudioStore((s) => s.requestCameraView);
  const notifyToast = useStudioStore((s) => s.notifyToast);

  useEffect(() => {
    const el = stageContainerRef.current;
    if (!el) return;

    const engine = new Studio3DEngine(el, {
      onZonePicked: (zone) => {
        useStudioStore.getState().setActiveZone(zone, true);
        useStudioStore.getState().notifyToast(`Đã chọn: ${PAINT_ZONE_LABELS[zone].title}`, 'info');
      },
      onLoadingChange: (loading, text, progress) => {
        setLoadingState(loading, text, progress);
      },
      onModelReady: (loadedModel, fileName, isFallback) => {
        setModelBadge(isFallback ? fileName : `${fileName} · CAD Showroom`, isFallback);
        onModelLoaded?.(loadedModel);
        if (!isFallback) {
          notifyToast(`Đã nạp mô hình 3D iCAUR ${loadedModel}`, 'success');
        }
      },
      onContextLostChange: (lost) => {
        setWebglContextLost(lost);
      },
      onSignatureDrag: (placement, x, y) => {
        const st = useStudioStore.getState();
        if (st.sig.placement !== placement) {
          st.setSigPlacement(placement);
        }
        st.setSigTransform({ x, y }, placement);
      },
      onStickerDrag: (placement, stickerId, x, y) => {
        const st = useStudioStore.getState();
        if (st.decorFocus !== placement) {
          st.setDecorFocus(placement);
        }
        if (st.selectedStickerId !== stickerId) {
          st.selectSticker(stickerId);
        }
        st.updateSticker(stickerId, { x, y }, placement);
      },
      onRoofPropDrag: (propId, x, z) => {
        const st = useStudioStore.getState();
        if (st.decorFocus !== 'roof') {
          st.setDecorFocus('roof');
        }
        if (st.selectedRoofPropId !== propId) {
          st.selectRoofProp(propId);
        }
        st.updateRoofProp(propId, { x, z });
      },
      onSignatureDraggingChange: (dragging, placement) => {
        setDraggingSig(dragging);
        setDraggingPlacement(dragging ? placement : undefined);
      },
    });

    engineRef.current = engine;

    const st = useStudioStore.getState();
    engine.setInteractionMode(st.activeTab, st.dragSignatureLock, st.selectedStickerId);
    engine.setSnowEnabled(st.snowEnabled);
    engine.loadModel(st.model, st.cars[st.model], st.finish, st.sig);

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [engineRef, notifyToast, onModelLoaded, setLoadingState, setModelBadge, setWebglContextLost]);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const st = useStudioStore.getState();
    engine.loadModel(model, st.cars[model], st.finish, st.sig);
  }, [model, engineRef]);

  useEffect(() => {
    engineRef.current?.setInteractionMode(activeTab, dragSignatureLock, selectedStickerId);
  }, [activeTab, dragSignatureLock, selectedStickerId, engineRef]);

  useEffect(() => {
    engineRef.current?.setSnowEnabled(snowEnabled);
  }, [snowEnabled, engineRef]);

  useEffect(() => {
    engineRef.current?.setPanMode(panMode);
  }, [panMode, engineRef]);

  useEffect(() => {
    engineRef.current?.updatePaint(model, carPaint, finish);
  }, [model, carPaint, finish, engineRef]);

  useEffect(() => {
    engineRef.current?.updateSignature(sig);
  }, [sig, engineRef]);

  useEffect(() => {
    engineRef.current?.setAutoRotate(autoRotate);
  }, [autoRotate, engineRef]);

  useEffect(() => {
    if (!cameraRequest) return;
    engineRef.current?.setCameraPreset(cameraRequest.view, model);
  }, [cameraRequest, model, engineRef]);

  const handleSelectZone = useCallback(
    (zone: PaintZone, moveCamera: boolean) => {
      setActiveZone(zone, true);
      setDragSignatureLock(false);
      if (moveCamera && (zone === 'hood' || zone === 'body')) requestCameraView('front34');
      if (moveCamera && zone === 'doors') requestCameraView('side');
    },
    [setActiveZone, setDragSignatureLock, requestCameraView]
  );

  const handleCameraPreset = useCallback(
    (view: CameraPresetId) => {
      requestCameraView(view);
    },
    [requestCameraView]
  );

  const handleFocusPaint = useCallback(() => {
    const st = useStudioStore.getState();
    const closeupPresets: CameraPresetId[] = ['hood', 'doorLeft', 'doorRight', 'rear', 'roof'];
    const shouldZoomOut =
      st.activeTab === 'sign' || st.activeTab === 'decor' || closeupPresets.includes(st.activeCameraPreset);
    setActiveTab('paint');
    setDragSignatureLock(false);
    if (shouldZoomOut) {
      requestCameraView('front34');
    }
  }, [setActiveTab, setDragSignatureLock, requestCameraView]);

  const handleFocusSignature = useCallback(() => {
    const st = useStudioStore.getState();
    setActiveTab('sign');
    requestCameraView(SIGNATURE_PLACEMENT_LABELS[st.sig.placement].cameraView);
  }, [setActiveTab, requestCameraView]);

  const handleFocusDecor = useCallback(() => {
    const st = useStudioStore.getState();
    setActiveTab('decor');
    const view =
      st.decorFocus === 'roof' ? 'roof' : SIGNATURE_PLACEMENT_LABELS[st.decorFocus].cameraView;
    requestCameraView(view);
  }, [setActiveTab, requestCameraView]);

  const handleSelectSignaturePlacement = useCallback(
    (placement: SignaturePlacement) => {
      setSigPlacement(placement);
      requestCameraView(SIGNATURE_PLACEMENT_LABELS[placement].cameraView);
    },
    [setSigPlacement, requestCameraView]
  );

  const handleSelectDecorFocus = useCallback(
    (focus: 'roof' | SignaturePlacement) => {
      setDecorFocus(focus);
      requestCameraView(focus === 'roof' ? 'roof' : SIGNATURE_PLACEMENT_LABELS[focus].cameraView);
    },
    [setDecorFocus, requestCameraView]
  );

  const handleFocusActivePlacementCamera = useCallback(() => {
    const st = useStudioStore.getState();
    requestCameraView(SIGNATURE_PLACEMENT_LABELS[st.sig.placement].cameraView);
  }, [requestCameraView]);

  const handleFocusCurrentDecorCamera = useCallback(() => {
    const st = useStudioStore.getState();
    requestCameraView(
      st.decorFocus === 'roof' ? 'roof' : SIGNATURE_PLACEMENT_LABELS[st.decorFocus].cameraView
    );
  }, [requestCameraView]);

  const handleLiveSignatureChange = useCallback(
    (draftSig: SignatureState) => {
      engineRef.current?.updateLiveZoneSignature(draftSig.placement || 'hood', draftSig);
    },
    [engineRef]
  );

  return (
    <section id="s-3d" className="w-full bg-[#0a0807] border-b border-[#e4d6cd]/15 scroll-mt-[56px] sm:scroll-mt-[60px]">
      <div className="flex flex-col lg:flex-row w-full items-stretch lg:items-start">
        <ErrorBoundary fallbackTitle="Sân khấu 3D cần khởi động lại">
          <Viewport3D
            stageContainerRef={stageContainerRef}
            onCameraPreset={handleCameraPreset}
            draggingSig={draggingSig}
            draggingPlacement={draggingPlacement}
            panMode={panMode}
            onTogglePanMode={() => setPanMode((v) => !v)}
          />
        </ErrorBoundary>

        <ControlPanel
          onSelectZone={handleSelectZone}
          onFocusPaint={handleFocusPaint}
          onFocusPlacementCamera={handleFocusActivePlacementCamera}
          onSelectSignaturePlacement={handleSelectSignaturePlacement}
          onFocusCurrentDecorCamera={handleFocusCurrentDecorCamera}
          onSelectDecorFocus={handleSelectDecorFocus}
          onFocusSignature={handleFocusSignature}
          onFocusDecor={handleFocusDecor}
          onLiveSignatureChange={handleLiveSignatureChange}
          onOpenExport={onOpenExport}
        />
      </div>
    </section>
  );
}
