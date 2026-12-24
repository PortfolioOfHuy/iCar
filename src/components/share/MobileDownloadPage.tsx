import { useState } from 'react';
import { ArrowLeft, CheckCircle2, Download, Loader2 } from 'lucide-react';
import { triggerDownloadFromUrl } from '../../services/shareService';
import { IcaurWordmark } from '../common/IcaurWordmark';

interface MobileDownloadPageProps {
  imageUrl: string;
  model: string;
  fileName: string;
  onGoToStudio: () => void;
}

export function MobileDownloadPage({ imageUrl, model, fileName, onGoToStudio }: MobileDownloadPageProps) {
  const [downloading, setDownloading] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgError, setImgError] = useState(false);

  const handleDownload = async () => {
    setDownloading(true);
    await triggerDownloadFromUrl(imageUrl, fileName);
    setDownloading(false);
    setDownloaded(true);
  };

  return (
    <div
      id="qrMobileDownloadLanding"
      className="min-h-screen bg-[#0a0807] flex flex-col items-center justify-center p-4 sm:p-6"
    >
      <div className="bg-[#120f0e] border border-[#e4d6cd]/18 rounded-2xl max-w-md w-full p-6 text-center space-y-5 shadow-2xl">
        <div className="flex items-center justify-center">
          <IcaurWordmark header className="!h-[18px]" />
        </div>

        <div className="space-y-1.5">
          <p className="eyebrow">BẢN CUSTOM 3D ĐỘC BẢN</p>
          <h1 className="text-xl font-semibold text-white">Ảnh iCAUR {model} đã sẵn sàng</h1>
          <p className="text-[13.5px] text-[#e4d6cd]/85">
            Nhấn nút bên dưới để lưu ảnh PNG nền trong suốt Full HD về điện thoại.
          </p>
        </div>

        <div className="preview-alpha-grid rounded-xl border border-[#e4d6cd]/18 p-3 min-h-[240px] flex items-center justify-center relative overflow-hidden">
          {!imgLoaded && !imgError && (
            <Loader2 className="w-6 h-6 text-[#c49f70] animate-spin absolute" strokeWidth={2} />
          )}
          {!imgError ? (
            <img
              src={imageUrl}
              alt={`iCAUR ${model} Custom PNG`}
              onLoad={() => setImgLoaded(true)}
              onError={() => setImgError(true)}
              className={`max-h-[280px] w-auto object-contain transition-opacity duration-300 ${
                imgLoaded ? 'opacity-100' : 'opacity-0'
              }`}
            />
          ) : (
            <p className="text-xs text-[#f87171] px-4">
              Không thể tải ảnh từ đường dẫn này. Vui lòng kiểm tra kết nối mạng hoặc quét lại mã QR mới.
            </p>
          )}
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            disabled={downloading || imgError}
            onClick={handleDownload}
            className="w-full cta-primary h-[50px] px-5 rounded-xl text-[13px] inline-flex items-center justify-center gap-2"
          >
            {downloading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" strokeWidth={2} />
                <span>Đang tải ảnh...</span>
              </>
            ) : downloaded ? (
              <>
                <CheckCircle2 className="w-4 h-4" strokeWidth={2} />
                <span>Tải lại ảnh PNG</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" strokeWidth={2} />
                <span>Tải ảnh PNG về điện thoại</span>
              </>
            )}
          </button>

          <p className="text-[11.5px] text-[#e4d6cd]/60">
            Trên iPhone: bạn cũng có thể nhấn giữ vào ảnh xe và chọn Lưu vào Ảnh.
          </p>

          <button
            type="button"
            onClick={onGoToStudio}
            className="w-full h-[42px] px-4 rounded-lg border border-[#c49f70]/45 hover:bg-[#c49f70] hover:text-[#231815] text-[12.5px] font-medium text-[#c49f70] transition-colors inline-flex items-center justify-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={1.8} />
            <span>Mở Studio 3D tự thiết kế xe</span>
          </button>
        </div>
      </div>
    </div>
  );
}
