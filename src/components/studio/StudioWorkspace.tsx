import { useCallback, useEffect, useRef } from 'react';
import { useStudioStore } from '../../store/useStudioStore';
import { Studio3DEngine } from '../../engine/Studio3DEngine';
import { PAINT_ZONE_LABELS } from '../../domain/paints';
import type { CameraPresetId, PaintZone, SignatureState } from '../../domain/types';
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

  const model = useStudioStore((s) => s.model);
  const finish = useStudioStore((s) => s.finish);
  const carPaint = useStudioStore((s) => s.cars[s.model]);
  const sig = useStudioStore((s) => s.sig);
  const autoRotate = useStudioStore((s) => s.autoRotate);
  const cameraRequest = useStudioStore((s) => s.cameraRequest);

  const setActiveZone = useStudioStore((s) => s.setActiveZone);
  const setActiveTab = useStudioStore((s) => s.setActiveTab);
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
    });

    engineRef.current = engine;

    const st = useStudioStore.getState();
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
      if (moveCamera && (zone === 'hood' || zone === 'body')) requestCameraView('front34');
      if (moveCamera && zone === 'doors') requestCameraView('side');
    },
    [setActiveZone, requestCameraView]
  );

  const handleCameraPreset = useCallback(
    (view: CameraPresetId) => {
      requestCameraView(view);
    },
    [requestCameraView]
  );

  const handleFocusPaint = useCallback(() => {
    const st = useStudioStore.getState();
    const shouldZoomOut = st.activeTab === 'sign' || st.activeCameraPreset === 'hood';
    setActiveTab('paint');
    if (shouldZoomOut) {
      requestCameraView('front34');
    }
  }, [setActiveTab, requestCameraView]);

  const handleFocusSignature = useCallback(() => {
    setActiveTab('sign');
    requestCameraView('hood');
  }, [setActiveTab, requestCameraView]);

  const handleLiveSignatureChange = useCallback(
    (draftSig: SignatureState) => {
      engineRef.current?.updateSignature(draftSig);
    },
    [engineRef]
  );

  return (
    <section id="s-3d" className="pt-[56px] w-full bg-white border-b border-[#e7e7e7] scroll-mt-[56px]">
      <div className="flex flex-col lg:flex-row w-full items-stretch">
        <ErrorBoundary fallbackTitle="Sân khấu 3D cần khởi động lại">
          <Viewport3D
            stageContainerRef={stageContainerRef}
            onCameraPreset={handleCameraPreset}
          />
        </ErrorBoundary>

        <ControlPanel
          onSelectZone={handleSelectZone}
          onFocusPaint={handleFocusPaint}
          onFocusHoodCamera={() => handleCameraPreset('hood')}
          onFocusSignature={handleFocusSignature}
          onLiveSignatureChange={handleLiveSignatureChange}
          onOpenExport={onOpenExport}
        />
      </div>
    </section>
  );
}
