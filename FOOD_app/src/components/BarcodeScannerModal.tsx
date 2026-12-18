'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { CameraOff, ScanBarcode, Search, X } from 'lucide-react';
import { fetchFoodByBarcode } from '@/lib/nutrition';
import type { NormalizedFoodItem } from '@/types/database';

interface BarcodeScannerModalProps {
  open: boolean;
  onClose: () => void;
  onFoodFound: (food: NormalizedFoodItem) => void;
  onNotFoundCreateCustom: (barcode: string) => void;
}

const READER_ELEMENT_ID = 'nourish-barcode-reader';

export function BarcodeScannerModal({
  open,
  onClose,
  onFoodFound,
  onNotFoundCreateCustom,
}: BarcodeScannerModalProps) {
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualBarcode, setManualBarcode] = useState('');
  const [lookingUp, setLookingUp] = useState(false);
  const [notFoundBarcode, setNotFoundBarcode] = useState<string | null>(null);

  const scannerRef = useRef<{
    stop: () => Promise<void>;
    clear: () => void;
    isScanning?: boolean;
  } | null>(null);
  const handledScanRef = useRef(false);

  const stopCameraSafely = useCallback(async () => {
    const instance = scannerRef.current;
    if (!instance) return;
    scannerRef.current = null;
    try {
      if (instance.isScanning) {
        await instance.stop();
      }
    } catch {
      // Ignore stop errors if stream was already terminated
    }
    try {
      instance.clear();
    } catch {
      // Ignore DOM clear errors on unmount
    }
  }, []);

  const lookupBarcode = useCallback(
    async (rawCode: string) => {
      const cleaned = rawCode.replace(/[^0-9a-zA-Z]/g, '').trim();
      if (!cleaned || lookingUp) return;

      setLookingUp(true);
      setNotFoundBarcode(null);
      try {
        await stopCameraSafely();
        const product = await fetchFoodByBarcode(cleaned);
        if (product) {
          onFoodFound(product);
          onClose();
        } else {
          setNotFoundBarcode(cleaned);
          handledScanRef.current = false;
        }
      } finally {
        setLookingUp(false);
      }
    },
    [lookingUp, onClose, onFoodFound, stopCameraSafely]
  );

  useEffect(() => {
    if (!open) {
      handledScanRef.current = false;
      setCameraError(null);
      setNotFoundBarcode(null);
      setManualBarcode('');
      void stopCameraSafely();
      return;
    }

    let cancelled = false;

    const startScanner = async () => {
      if (typeof window === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setCameraError('Camera access is unavailable on this browser. Enter a barcode below.');
        return;
      }

      try {
        const { Html5Qrcode } = await import('html5-qrcode');
        if (cancelled) return;

        const scanner = new Html5Qrcode(READER_ELEMENT_ID, { verbose: false });
        scannerRef.current = scanner;

        await scanner.start(
          { facingMode: 'environment' },
          {
            fps: 10,
            qrbox: { width: 240, height: 140 },
          },
          (decodedText: string) => {
            if (handledScanRef.current) return;
            handledScanRef.current = true;
            void lookupBarcode(decodedText);
          },
          () => {
            // Frame scan miss — ignore silently
          }
        );
      } catch {
        if (!cancelled) {
          setCameraError(
            'Camera permission denied or no rear camera detected. Type a barcode below instead.'
          );
        }
      }
    };

    void startScanner();

    return () => {
      cancelled = true;
      void stopCameraSafely();
    };
  }, [open, lookupBarcode, stopCameraSafely]);

  if (!open) return null;

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await lookupBarcode(manualBarcode);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Barcode scanner"
    >
      <div className="w-full max-w-lg bg-white rounded-t-2xl sm:rounded-2xl border border-neutral-200 p-5 pb-safe max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <ScanBarcode className="w-4 h-4 text-emerald-700" strokeWidth={1.75} />
            <h3 className="text-base font-semibold text-zinc-900">Scan Barcode</h3>
          </div>
          <button
            type="button"
            onClick={() => {
              void stopCameraSafely();
              onClose();
            }}
            aria-label="Close barcode scanner"
            className="h-8 w-8 rounded-full flex items-center justify-center text-neutral-500 hover:bg-neutral-100"
          >
            <X className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </div>

        {/* Camera Viewfinder */}
        <div className="relative rounded-2xl overflow-hidden bg-zinc-950 min-h-[210px] flex items-center justify-center border border-neutral-200">
          <div id={READER_ELEMENT_ID} className="w-full" />

          {!cameraError && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="w-60 h-36 rounded-xl border-2 border-emerald-400/80" />
            </div>
          )}

          {cameraError && (
            <div className="p-6 text-center text-neutral-300 space-y-2">
              <CameraOff className="w-7 h-7 mx-auto text-neutral-400" strokeWidth={1.5} />
              <p className="text-xs leading-relaxed max-w-xs mx-auto">{cameraError}</p>
            </div>
          )}
        </div>

        {/* Manual Barcode Fallback */}
        <form onSubmit={handleManualSubmit} className="mt-4 space-y-2.5">
          <label
            htmlFor="manual-barcode-input"
            className="block text-xs font-medium text-neutral-600"
          >
            Manual Barcode Lookup (UPC / EAN)
          </label>
          <div className="flex gap-2">
            <input
              id="manual-barcode-input"
              data-testid="manual-barcode-input"
              type="text"
              inputMode="numeric"
              value={manualBarcode}
              onChange={(e) => setManualBarcode(e.target.value)}
              placeholder="e.g., 3017620422003"
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-neutral-200 text-sm text-zinc-900 tabular-nums focus:outline-none focus:border-zinc-900"
            />
            <button
              type="submit"
              disabled={lookingUp || !manualBarcode.trim()}
              data-testid="manual-barcode-submit"
              className="px-4 py-2.5 rounded-xl bg-zinc-900 text-white text-xs font-semibold hover:bg-zinc-800 disabled:opacity-50 active:scale-[0.98] transition-transform inline-flex items-center gap-1.5"
            >
              <Search className="w-3.5 h-3.5" strokeWidth={2} />
              {lookingUp ? 'Finding...' : 'Look Up'}
            </button>
          </div>
        </form>

        {notFoundBarcode && (
          <div className="mt-4 p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-3">
            <p className="text-xs text-amber-900">
              Barcode <span className="font-semibold tabular-nums">{notFoundBarcode}</span> was
              not found in Open Food Facts.
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onNotFoundCreateCustom(notFoundBarcode);
              }}
              className="shrink-0 px-3 py-1.5 rounded-lg bg-zinc-900 text-white text-xs font-medium hover:bg-zinc-800"
            >
              Create Custom
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
