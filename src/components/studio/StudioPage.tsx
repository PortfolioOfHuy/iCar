import { useCallback, useEffect, useRef, useState } from 'react';
import { Download, X } from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import type { Studio3DEngine } from '../../engine/Studio3DEngine';
import type { CameraPose, ModelId } from '../../domain/types';
import { decodeDesignFromParams } from '../../domain/urlHashCodec';
import { triggerDownloadFromDataUrl } from '../../services/shareService';
import { Header } from './Header';
import { ModelSelectorHero } from './ModelSelectorHero';
import { StudioWorkspace } from './StudioWorkspace';
import { SpecComparisonTable } from './SpecComparisonTable';
import { Footer } from './Footer';
import { ExportShareModal, type CapturedSnapshot } from '../share/ExportShareModal';
import { ToastNotification } from '../common/ToastNotification';

export function StudioPage() {
  const [snapshot, setSnapshot] = useState<CapturedSnapshot | null>(null);
  const [qrRestoredBanner, setQrRestoredBanner] = useState(false);
  const engineRef = useRef<Studio3DEngine | null>(null);
  const pendingQrPoseRef = useRef<CameraPose | null>(null);
  const prevSnapshotUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (prevSnapshotUrlRef.current?.startsWith('blob:')) {
        URL.revokeObjectURL(prevSnapshotUrlRef.current);
      }
    };
  }, []);

  const model = useStudioStore((s) => s.model);
  const setModel = useStudioStore((s) => s.setModel);
  const shareModalOpen = useStudioStore((s) => s.shareModalOpen);
  const setShareModalOpen = useStudioStore((s) => s.setShareModalOpen);
  const notifyToast = useStudioStore((s) => s.notifyToast);

  useEffect(() => {
    const rawHash = window.location.hash ? window.location.hash.substring(1) : '';
    if (!rawHash.includes('qr_dl=1')) return;

    const decoded = decodeDesignFromParams(new URLSearchParams(rawHash));
    if (!decoded) return;

    const store = useStudioStore.getState();
    store.setModel(decoded.model);
    if (decoded.paint) {
      const current = store.cars[decoded.model];
      useStudioStore.setState({
        cars: {
          ...store.cars,
          [decoded.model]: {
            hood: decoded.paint.hood || current.hood,
            doors: decoded.paint.doors || current.doors,
            body: decoded.paint.body || current.body,
          },
        },
      });
    }
    if (decoded.finish) store.setFinish(decoded.finish);
    if (decoded.sig) {
      const curState = useStudioStore.getState();
      const targetPlacement = decoded.sig.placement || 'hood';
      const baseLayer = curState.sig.zones[targetPlacement];
      const mergedLayer = {
        ...baseLayer,
        ...(decoded.sig.mode ? { mode: decoded.sig.mode } : {}),
        ...(decoded.sig.strokes ? { strokes: decoded.sig.strokes } : {}),
        ...(decoded.sig.text !== undefined ? { text: decoded.sig.text } : {}),
        ...(decoded.sig.fontFamily ? { fontFamily: decoded.sig.fontFamily } : {}),
        ...(decoded.sig.color ? { color: decoded.sig.color } : {}),
        ...(decoded.sig.width !== undefined ? { width: decoded.sig.width } : {}),
        ...(decoded.sig.x !== undefined ? { x: decoded.sig.x } : {}),
        ...(decoded.sig.y !== undefined ? { y: decoded.sig.y } : {}),
        ...(decoded.sig.scale !== undefined ? { scale: decoded.sig.scale } : {}),
        ...(decoded.sig.rot !== undefined ? { rot: decoded.sig.rot } : {}),
      };
      const nextZones = { ...curState.sig.zones, [targetPlacement]: mergedLayer };
      const nextSig = {
        placement: targetPlacement,
        ...mergedLayer,
        zones: nextZones,
        roofProps: curState.sig.roofProps || [],
      };
      useStudioStore.setState({
        sig: nextSig,
        sigsByModel: { ...curState.sigsByModel, [decoded.model]: nextSig },
      });
    }
    if (decoded.camera) {
      pendingQrPoseRef.current = decoded.camera;
    }
    setQrRestoredBanner(true);
    window.setTimeout(() => {
      document.getElementById('s-3d')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 120);
  }, []);

  const handleModelLoaded = useCallback(() => {
    if (pendingQrPoseRef.current && engineRef.current) {
      engineRef.current.setCameraPoseImmediate(pendingQrPoseRef.current);
      pendingQrPoseRef.current = null;
    }
  }, []);

  const handleSelectModel = useCallback(
    (modelCode: ModelId, shouldScroll: boolean) => {
      setModel(modelCode);
      if (shouldScroll) {
        document.getElementById('s-3d')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    [setModel]
  );

  const handleQuickDownloadFromQrBanner = useCallback(async () => {
    const engine = engineRef.current;
    const st = useStudioStore.getState();
    if (!engine || st.loadingModel || !engine.hasActiveModel()) {
      notifyToast('Đang hoàn tất dựng hình 3D, vui lòng đợi giây lát...', 'info');
      return;
    }
    try {
      const { dataUrl } = await engine.capturePureTransparentCarPNG(
        st.model,
        st.cars[st.model],
        st.finish,
        st.sig
      );
      triggerDownloadFromDataUrl(dataUrl, `iCAUR-${st.model}-3D-Custom.png`);
      if (dataUrl.startsWith('blob:')) {
        window.setTimeout(() => URL.revokeObjectURL(dataUrl), 4000);
      }
      notifyToast(`Đã tải xuống iCAUR-${st.model}-3D-Custom.png`, 'success');
      setQrRestoredBanner(false);
    } catch {
      notifyToast('Không thể chụp ảnh lúc này, vui lòng thử lại.', 'error');
    }
  }, [notifyToast]);

  const handleOpenExport = useCallback(async () => {
    const engine = engineRef.current;
    const st = useStudioStore.getState();
    if (!engine || st.loadingModel || !engine.hasActiveModel()) {
      notifyToast('Mô hình 3D đang nạp, vui lòng đợi giây lát...', 'info');
      return;
    }

    try {
      const { dataUrl, blob } = await engine.capturePureTransparentCarPNG(
        st.model,
        st.cars[st.model],
        st.finish,
        st.sig
      );
      const capturedAt = new Date().toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
      if (prevSnapshotUrlRef.current?.startsWith('blob:')) {
        URL.revokeObjectURL(prevSnapshotUrlRef.current);
      }
      prevSnapshotUrlRef.current = dataUrl;
      setSnapshot({
        dataUrl,
        blob,
        capturedAt,
        cameraPose: engine.getCameraPose(),
      });
      setShareModalOpen(true);
    } catch {
      notifyToast('Không thể chụp ảnh 3D lúc này, vui lòng thử lại.', 'error');
    }
  }, [notifyToast, setShareModalOpen]);

  return (
    <div className="min-h-screen bg-[#0a0807] text-[#e4d6cd]">
      <Header onSelectModel={handleSelectModel} onOpenExport={() => void handleOpenExport()} />

      <main>
        <ModelSelectorHero onSelectModel={handleSelectModel} />
        <StudioWorkspace
          engineRef={engineRef}
          onOpenExport={() => void handleOpenExport()}
          onModelLoaded={handleModelLoaded}
        />
        <SpecComparisonTable />
      </main>

      <Footer onSelectModel={handleSelectModel} />

      {/* 1-tap Download Banner when guest opens a #qr_dl=1 restored link */}
      {qrRestoredBanner && (
        <div className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] lg:bottom-6 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-md bg-[#1a1411] border border-[#c49f70]/45 text-[#e4d6cd] rounded-lg px-4 py-3 shadow-2xl flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[12.5px] font-semibold text-white truncate">Bản Custom iCAUR {model} đã khôi phục</p>
            <p className="text-[11px] text-[#e4d6cd]/70 truncate">Nhấn tải ngay ảnh PNG nền trong suốt về máy</p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => void handleQuickDownloadFromQrBanner()}
              className="cta-primary h-[36px] px-3 rounded-md text-[12px] inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" strokeWidth={2} />
              <span>Tải PNG</span>
            </button>
            <button
              type="button"
              onClick={() => setQrRestoredBanner(false)}
              aria-label="Đóng"
              className="w-8 h-8 rounded-md text-[#e4d6cd]/65 hover:text-white flex items-center justify-center"
            >
              <X className="w-4 h-4" strokeWidth={2} />
            </button>
          </div>
        </div>
      )}

      <ExportShareModal
        open={shareModalOpen}
        snapshot={snapshot}
        onClose={() => setShareModalOpen(false)}
      />

      <ToastNotification />
    </div>
  );
}
