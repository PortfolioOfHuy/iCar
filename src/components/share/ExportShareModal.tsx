import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  CloudUpload,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  Mail,
  Phone,
  Share2,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import type { CameraPose, CustomerProfile } from '../../domain/types';
import {
  saveLeadAndExportRecord,
  uploadExportedPngToHost,
  validateCustomerForm,
  type LeadValidationErrors,
} from '../../services/dataHostService';
import { buildQrDownloadTargetUrl, generateQrDataUrl } from '../../services/qrService';
import {
  copyPngToClipboardWithFallback,
  nativeWebSharePng,
  triggerDownloadFromDataUrl,
} from '../../services/shareService';

export interface CapturedSnapshot {
  dataUrl: string;
  blob: Blob;
  capturedAt: string;
  cameraPose: CameraPose | null;
}

interface ExportShareModalProps {
  open: boolean;
  snapshot: CapturedSnapshot | null;
  onClose: () => void;
}

export function ExportShareModal({ open, snapshot, onClose }: ExportShareModalProps) {
  const model = useStudioStore((s) => s.model);
  const paint = useStudioStore((s) => s.cars[s.model]);
  const finish = useStudioStore((s) => s.finish);
  const sig = useStudioStore((s) => s.sig);
  const customerProfile = useStudioStore((s) => s.customerProfile);
  const setCustomerProfile = useStudioStore((s) => s.setCustomerProfile);
  const notifyToast = useStudioStore((s) => s.notifyToast);

  const [fullName, setFullName] = useState(customerProfile?.fullName || '');
  const [phone, setPhone] = useState(customerProfile?.phone || '');
  const [email, setEmail] = useState(customerProfile?.email || '');
  const [errors, setErrors] = useState<LeadValidationErrors>({});
  const [editingLead, setEditingLead] = useState(!customerProfile);

  const [uploading, setUploading] = useState(false);
  const [hostedUrl, setHostedUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState(`iCAUR-${model}-3D-Custom.png`);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [qrTargetUrl, setQrTargetUrl] = useState<string>('');
  const [hasCompletedFlow, setHasCompletedFlow] = useState(false);
  const requestSeqRef = useRef(0);
  const submittingRef = useRef(false);

  const generateQrForUrl = useCallback(
    async (resolvedHostedUrl: string | null, resolvedFileName: string) => {
      const target = buildQrDownloadTargetUrl({
        hostedUrl: resolvedHostedUrl,
        fileName: resolvedFileName,
        model,
        paint,
        finish,
        sig,
        camera: snapshot?.cameraPose,
      });
      setQrTargetUrl(target);
      try {
        const qrImg = await generateQrDataUrl(target);
        setQrDataUrl(qrImg);
      } catch {
        setQrDataUrl('');
      }
    },
    [model, paint, finish, sig, snapshot]
  );

  const runUploadAndSave = useCallback(
    async (profile: CustomerProfile) => {
      if (!snapshot) return;
      const seq = ++requestSeqRef.current;
      setUploading(true);
      try {
        const upRes = await uploadExportedPngToHost(snapshot.blob, model);
        if (seq !== requestSeqRef.current) return;
        setHostedUrl(upRes.hostedUrl);
        setFileName(upRes.fileName);

        const saved = await saveLeadAndExportRecord({
          profile,
          model,
          paint,
          finish,
          sig,
          blob: snapshot.blob,
          hostedUrl: upRes.hostedUrl,
          fileName: upRes.fileName,
        });
        if (seq !== requestSeqRef.current) return;

        const updatedProfile: CustomerProfile = { ...profile, leadId: saved.leadId };
        setCustomerProfile(updatedProfile);
        await generateQrForUrl(upRes.hostedUrl, upRes.fileName);
        if (seq !== requestSeqRef.current) return;
        setHasCompletedFlow(true);
        setEditingLead(false);

        notifyToast('Ảnh & mã QR đã sẵn sàng tải xuống!', 'success');
      } catch {
        if (seq !== requestSeqRef.current) return;
        notifyToast('Ảnh đã sẵn sàng tải trực tiếp về thiết bị.', 'info');
        setHasCompletedFlow(true);
        await generateQrForUrl(null, `iCAUR-${model}-3D-Custom.png`);
      } finally {
        if (seq === requestSeqRef.current) setUploading(false);
      }
    },
    [snapshot, model, paint, finish, sig, setCustomerProfile, generateQrForUrl, notifyToast]
  );

  useEffect(() => {
    if (!open || !snapshot) {
      requestSeqRef.current += 1;
      setUploading(false);
      return;
    }
    setHostedUrl(null);
    setQrDataUrl('');
    setQrTargetUrl('');
    setErrors({});
    setHasCompletedFlow(false);

    if (customerProfile) {
      setFullName(customerProfile.fullName);
      setPhone(customerProfile.phone);
      setEmail(customerProfile.email);
      setEditingLead(false);
      void runUploadAndSave(customerProfile);
    } else {
      setEditingLead(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, snapshot]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open || !snapshot) return null;

  const handleSubmitLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current || uploading) return;
    const validation = validateCustomerForm({ fullName, phone, email });
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    submittingRef.current = true;
    try {
      const profile: CustomerProfile = {
        leadId:
          customerProfile &&
          customerProfile.phone.replace(/\s/g, '') === phone.replace(/\s/g, '')
            ? customerProfile.leadId
            : undefined,
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim(),
      };
      await runUploadAndSave(profile);
    } finally {
      submittingRef.current = false;
    }
  };

  const handleSwitchNewGuest = () => {
    setCustomerProfile(null);
    setFullName('');
    setPhone('');
    setEmail('');
    setErrors({});
    setHasCompletedFlow(false);
    setEditingLead(true);
  };

  const handleDownloadDirect = () => {
    triggerDownloadFromDataUrl(snapshot.dataUrl, fileName);
    notifyToast(`Đã tải xuống ${fileName}`, 'success');
  };

  const handleCopyImage = async () => {
    const res = await copyPngToClipboardWithFallback(snapshot.blob, snapshot.dataUrl, fileName);
    notifyToast(
      res === 'copied'
        ? 'Đã sao chép ảnh PNG nền trong suốt'
        : 'Trình duyệt hạn chế Clipboard — đã tự động tải tệp PNG',
      res === 'copied' ? 'success' : 'info'
    );
  };

  const handleNativeShare = async () => {
    await nativeWebSharePng(snapshot.blob, snapshot.dataUrl, model, paint, fileName);
  };

  const handleCopyQrLink = async () => {
    if (!qrTargetUrl) return;
    try {
      await navigator.clipboard.writeText(qrTargetUrl);
      notifyToast('Đã sao chép đường dẫn tải ảnh', 'success');
    } catch {
      notifyToast('Vui lòng chọn ô đường dẫn để sao chép thủ công', 'warning');
    }
  };

  return (
    <div
      id="shareModal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shareModalTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0a0807]/80 backdrop-blur-md"
    >
      <div className="bg-[#120f0e] border border-[#e4d6cd]/20 rounded-t-2xl sm:rounded-xl max-w-4xl w-full overflow-hidden shadow-2xl max-h-[92dvh] flex flex-col">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 bg-[#231815]/85 border-b border-[#e4d6cd]/18 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h3 id="shareModalTitle" className="text-[15.5px] sm:text-base font-semibold text-white truncate">
              {editingLead ? 'Điền thông tin để nhận ảnh & mã QR' : 'Ảnh bản thiết kế đã sẵn sàng'}
            </h3>
            <p className="text-[12.5px] sm:text-[13px] text-[#e4d6cd]/80 truncate mt-0.5">
              iCAUR {model} · Ảnh PNG nền trong suốt Full HD (1920×1080) chụp lúc {snapshot.capturedAt}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="w-9 h-9 rounded-lg hover:bg-white/10 text-[#e4d6cd]/75 hover:text-white flex items-center justify-center transition-colors shrink-0"
          >
            <X className="w-5 h-5" strokeWidth={1.8} />
          </button>
        </div>

        {/* Body */}
        <div className="grid grid-cols-1 lg:grid-cols-12 p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-6 gap-4 sm:gap-6 overflow-y-auto items-stretch">
          {/* LEFT: Snapshot Preview */}
          <div className="lg:col-span-6 flex flex-col justify-between space-y-3 sm:space-y-4">
            <div className="preview-alpha-grid relative rounded-xl overflow-hidden border border-[#e4d6cd]/18 flex items-center justify-center min-h-[140px] sm:min-h-[280px] p-2.5 sm:p-3">
              <img
                src={snapshot.dataUrl}
                alt={`iCAUR ${model} Custom Snapshot PNG`}
                className="w-full h-auto max-h-[160px] sm:max-h-[330px] object-contain block"
              />
            </div>

            <div className="p-3.5 sm:p-4 rounded-xl bg-[#1a1411] border border-[#e4d6cd]/18 space-y-2 text-[13px]">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-white">iCAUR {model}</span>
                <span className="text-[12px] uppercase tracking-wider text-[#c49f70] font-semibold">{finish}</span>
              </div>
              <p className="text-[#e4d6cd]/85">
                Capo: {paint.hood.name} · Cửa: {paint.doors.name} · Thân: {paint.body.name}
              </p>

              {hasCompletedFlow && customerProfile && (
                <div className="pt-2.5 border-t border-white/12 flex items-center justify-between gap-2">
                  <span className="text-[#e4d6cd]/85 truncate">
                    Khách: <strong className="text-white">{customerProfile.fullName}</strong> ·{' '}
                    <span className="tabular-nums text-[#c49f70]">{customerProfile.phone}</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleSwitchNewGuest}
                    className="text-[#f37021] hover:underline font-medium inline-flex items-center gap-1 shrink-0"
                  >
                    <UserPlus className="w-3.5 h-3.5" strokeWidth={1.8} />
                    <span>Khách mới</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: Lead Form OR Hosted QR */}
          <div className="lg:col-span-6 flex flex-col justify-between bg-[#1a1411] border border-[#e4d6cd]/18 rounded-xl p-3.5 sm:p-5 space-y-4 min-w-0">
            {editingLead ? (
              <form onSubmit={handleSubmitLead} noValidate className="flex flex-col justify-between h-full space-y-4">
                <div className="space-y-1">
                  <h4 className="text-base font-semibold text-white">Thông tin nhận ảnh bản thiết kế</h4>
                  <p className="text-[13px] text-[#e4d6cd]/80 leading-relaxed">
                    Hoàn tất 3 thông tin bên dưới để lưu ảnh PNG chất lượng cao và mở mã QR tải về điện thoại.
                  </p>
                </div>

                <div className="space-y-3.5">
                  <div>
                    <label htmlFor="leadFullName" className="block text-[13px] font-medium text-[#e4d6cd] mb-1.5">
                      Họ và tên <span className="text-[#f37021]">*</span>
                    </label>
                    <div className="relative">
                      <User
                        className="w-4 h-4 text-[#c49f70]/85 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        strokeWidth={1.8}
                      />
                      <input
                        id="leadFullName"
                        type="text"
                        autoComplete="name"
                        required
                        value={fullName}
                        onChange={(e) => {
                          setFullName(e.target.value);
                          if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: undefined }));
                        }}
                        placeholder="Nguyễn Minh Hoàng"
                        className={`w-full h-[46px] pl-9 pr-3 rounded-lg bg-[#120f0e] border text-[16px] sm:text-[14px] text-white placeholder:text-[#e4d6cd]/50 focus:outline-none ${
                          errors.fullName ? 'border-[#f87171]' : 'border-[#e4d6cd]/25 focus:border-[#c49f70]'
                        }`}
                      />
                    </div>
                    {errors.fullName && <p className="text-[12px] text-[#f87171] mt-1">{errors.fullName}</p>}
                  </div>

                  <div>
                    <label htmlFor="leadPhone" className="block text-[13px] font-medium text-[#e4d6cd] mb-1.5">
                      Số điện thoại <span className="text-[#f37021]">*</span>
                    </label>
                    <div className="relative">
                      <Phone
                        className="w-4 h-4 text-[#c49f70]/85 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        strokeWidth={1.8}
                      />
                      <input
                        id="leadPhone"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        required
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
                        }}
                        placeholder="0912 345 678"
                        className={`w-full h-[46px] pl-9 pr-3 rounded-lg bg-[#120f0e] border text-[16px] sm:text-[14px] text-white placeholder:text-[#e4d6cd]/50 focus:outline-none tabular-nums ${
                          errors.phone ? 'border-[#f87171]' : 'border-[#e4d6cd]/25 focus:border-[#c49f70]'
                        }`}
                      />
                    </div>
                    {errors.phone && <p className="text-[12px] text-[#f87171] mt-1">{errors.phone}</p>}
                  </div>

                  <div>
                    <label htmlFor="leadEmail" className="block text-[13px] font-medium text-[#e4d6cd] mb-1.5">
                      Email <span className="text-[#f37021]">*</span>
                    </label>
                    <div className="relative">
                      <Mail
                        className="w-4 h-4 text-[#c49f70]/85 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        strokeWidth={1.8}
                      />
                      <input
                        id="leadEmail"
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                        }}
                        placeholder="minhhoang@gmail.com"
                        className={`w-full h-[46px] pl-9 pr-3 rounded-lg bg-[#120f0e] border text-[16px] sm:text-[14px] text-white placeholder:text-[#e4d6cd]/50 focus:outline-none ${
                          errors.email ? 'border-[#f87171]' : 'border-[#e4d6cd]/25 focus:border-[#c49f70]'
                        }`}
                      />
                    </div>
                    {errors.email && <p className="text-[12px] text-[#f87171] mt-1">{errors.email}</p>}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={uploading}
                  className="w-full cta-primary h-[50px] px-5 rounded-xl text-[13px] inline-flex items-center justify-center gap-2"
                >
                  {uploading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" strokeWidth={2} />
                      <span>Đang tạo ảnh &amp; mã QR...</span>
                    </>
                  ) : (
                    <>
                      <CloudUpload className="w-4 h-4" strokeWidth={1.9} />
                      <span>Xác nhận &amp; Tạo mã QR tải ảnh</span>
                    </>
                  )}
                </button>
              </form>
            ) : (
              <div className="flex flex-col justify-between h-full space-y-4">
                <div className="text-center space-y-1">
                  <h4 className="text-[14px] font-semibold text-white">Quét mã QR để tải ảnh về điện thoại</h4>
                  <p className="text-[12px] text-[#e4d6cd]/70">Mở Camera hoặc Zalo hướng vào mã bên dưới</p>
                </div>

                <div className="flex flex-col items-center justify-center">
                  {/* Keep crisp white quiet-zone strictly for QR scannability */}
                  <div className="p-2.5 sm:p-3 rounded-xl bg-white border-2 border-[#c49f70]/60 shadow-lg">
                    <div className="w-[184px] h-[184px] sm:w-[208px] sm:h-[208px] flex items-center justify-center">
                      {qrDataUrl && !uploading ? (
                        <img
                          src={qrDataUrl}
                          alt="Mã QR tải ảnh bản Custom iCAUR"
                          className="w-[184px] h-[184px] sm:w-[208px] sm:h-[208px]"
                        />
                      ) : (
                        <div className="flex flex-col items-center gap-2 text-[#231815] text-center px-3">
                          <Loader2 className="w-6 h-6 text-[#f37021] animate-spin" strokeWidth={2} />
                          <span className="text-[11.5px] font-medium">Đang chuẩn bị ảnh &amp; mã QR...</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <p className="text-[11.5px] font-medium mt-3 text-center inline-flex items-center gap-1.5">
                    {uploading ? (
                      <span className="text-[#e4d6cd]/75">Đang xử lý ảnh và tạo mã QR...</span>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-[#34d399] shrink-0" strokeWidth={2} />
                        <span className="text-[#34d399]">Mã QR sẵn sàng — Quét để xem và tải ảnh ngay</span>
                      </>
                    )}
                  </p>
                </div>

                <div className="space-y-2.5 pt-2 border-t border-white/10">
                  <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                    <input
                      type="text"
                      readOnly
                      value={qrTargetUrl}
                      aria-label="Đường dẫn tải ảnh"
                      className="flex-1 min-w-0 h-[38px] px-2.5 sm:px-3 rounded-lg bg-[#120f0e] border border-[#e4d6cd]/18 text-[11.5px] text-[#e4d6cd]/80 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleCopyQrLink}
                      className="h-[38px] px-2.5 sm:px-3 rounded-lg bg-[#120f0e] hover:bg-[#c49f70] hover:text-[#231815] border border-[#c49f70]/45 text-[11.5px] sm:text-[12px] font-medium text-[#c49f70] transition-colors whitespace-nowrap shrink-0"
                    >
                      Copy Link
                    </button>
                    {hostedUrl && (
                      <a
                        href={hostedUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Mở ảnh gốc"
                        className="h-[38px] w-[38px] shrink-0 rounded-lg bg-[#120f0e] hover:bg-[#c49f70] hover:text-[#231815] border border-[#c49f70]/45 text-[#c49f70] flex items-center justify-center transition-colors"
                      >
                        <ExternalLink className="w-4 h-4" strokeWidth={1.8} />
                      </a>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                    <button
                      type="button"
                      onClick={handleCopyImage}
                      className="h-[44px] px-1.5 sm:px-2 rounded-xl bg-[#120f0e] hover:border-[#c49f70] hover:text-[#c49f70] border border-[#e4d6cd]/20 text-[#e4d6cd] text-[11.5px] sm:text-[12px] font-medium transition-colors inline-flex items-center justify-center gap-1 sm:gap-1.5"
                    >
                      <Copy className="w-3.5 h-3.5 shrink-0" strokeWidth={1.8} />
                      <span className="truncate">Copy Ảnh</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleNativeShare}
                      className="h-[44px] px-1.5 sm:px-2 rounded-xl bg-[#120f0e] hover:border-[#c49f70] hover:text-[#c49f70] border border-[#e4d6cd]/20 text-[#e4d6cd] text-[11.5px] sm:text-[12px] font-medium transition-colors inline-flex items-center justify-center gap-1 sm:gap-1.5"
                    >
                      <Share2 className="w-3.5 h-3.5 shrink-0" strokeWidth={1.8} />
                      <span className="truncate">Chia sẻ</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleDownloadDirect}
                      className="cta-primary h-[44px] px-1.5 sm:px-2 rounded-xl text-[11px] sm:text-[12px] inline-flex items-center justify-center gap-1 sm:gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                      <span className="truncate">Tải Ảnh</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
