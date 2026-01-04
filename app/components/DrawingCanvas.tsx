'use client';

import { useRef, useEffect, useState, useCallback } from 'react';

interface DrawingCanvasProps {
  onDrawingChange: (imageData: string) => void;
  disabled?: boolean;
}

export default function DrawingCanvas({ onDrawingChange, disabled = false }: DrawingCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasDrawing, setHasDrawing] = useState(false);
  const updateTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set canvas size
    const resizeCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width;
      canvas.height = rect.height;
      
      // Set drawing properties for better visibility
      ctx.fillStyle = '#FFFFFF'; // White background
      ctx.fillRect(0, 0, rect.width, rect.height);
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 6; // Thicker for better recognition
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.globalCompositeOperation = 'source-over';
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      if (updateTimeoutRef.current) {
        clearTimeout(updateTimeoutRef.current);
      }
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const getCoordinates = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };

    const rect = canvas.getBoundingClientRect();
    // Coordinates are already in CSS pixels, canvas is scaled by DPR internally
    if ('touches' in e) {
      return {
        x: e.touches[0].clientX - rect.left,
        y: e.touches[0].clientY - rect.top,
      };
    }
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (disabled) return;
    e.preventDefault();
    setIsDrawing(true);
    setHasDrawing(true);
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCoordinates(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing || disabled) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCoordinates(e);
    
    // Use requestAnimationFrame for smooth drawing that doesn't block
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
    }
    
    rafRef.current = requestAnimationFrame(() => {
      ctx.lineTo(x, y);
      ctx.stroke();
      // Throttle image data updates to prevent blocking
      scheduleImageUpdate();
    });
  };

  const stopDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    // Cancel any pending updates and do immediate update
    if (updateTimeoutRef.current) {
      clearTimeout(updateTimeoutRef.current);
      updateTimeoutRef.current = null;
    }
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    updateImageData();
  };

  // Throttled image update to prevent blocking main thread
  const scheduleImageUpdate = useCallback(() => {
    if (updateTimeoutRef.current) {
      clearTimeout(updateTimeoutRef.current);
    }
    
    // Update image data every 300ms max to prevent blocking
    updateTimeoutRef.current = setTimeout(() => {
      updateImageData();
    }, 300);
  }, []);

  const updateImageData = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Use requestIdleCallback for non-blocking image encoding
    const update = () => {
      try {
        // Use full quality for better recognition, but optimize canvas size
        // Ensure minimum size for better recognition
        const minSize = 256;
        let exportCanvas = canvas;
        let exportCtx: CanvasRenderingContext2D | null = null;
        
        // If canvas is too small, scale it up for better recognition
        if (canvas.width < minSize || canvas.height < minSize) {
          const scale = Math.max(minSize / canvas.width, minSize / canvas.height);
          exportCanvas = document.createElement('canvas');
          exportCanvas.width = canvas.width * scale;
          exportCanvas.height = canvas.height * scale;
          exportCtx = exportCanvas.getContext('2d');
          if (exportCtx) {
            exportCtx.fillStyle = '#FFFFFF';
            exportCtx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
            exportCtx.drawImage(canvas, 0, 0, exportCanvas.width, exportCanvas.height);
          }
        }
        
        // Use requestIdleCallback for image encoding to avoid blocking
        // This runs when the browser is idle, keeping the main thread responsive
        const encodeImage = () => {
          try {
            const imageData = exportCanvas.toDataURL('image/png', 1.0);
            onDrawingChange(imageData);
          } catch (error) {
            console.error('Error encoding image:', error);
          }
        };

        // Use scheduler.postTask if available (better than requestIdleCallback)
        if ('scheduler' in window && 'postTask' in (window as any).scheduler) {
          (window as any).scheduler.postTask(encodeImage, { priority: 'background' });
        } else if ('requestIdleCallback' in window) {
          requestIdleCallback(encodeImage, { timeout: 300 });
        } else {
          // Fallback: use setTimeout with 0 delay (next tick)
          setTimeout(encodeImage, 0);
        }
      } catch (error) {
        console.error('Error updating image data:', error);
      }
    };

    // Schedule the update operation
    if ('requestIdleCallback' in window) {
      requestIdleCallback(update, { timeout: 200 });
    } else {
      setTimeout(update, 0);
    }
  }, [onDrawingChange]);

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear and fill with white background
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    setHasDrawing(false);
    onDrawingChange('');
  };

  return (
    <div className="relative w-full h-full bg-white rounded-xl">
      <canvas
        ref={canvasRef}
        onMouseDown={startDrawing}
        onMouseMove={draw}
        onMouseUp={stopDrawing}
        onMouseLeave={stopDrawing}
        onTouchStart={startDrawing}
        onTouchMove={draw}
        onTouchEnd={stopDrawing}
        className={`absolute inset-0 w-full h-full cursor-crosshair rounded-xl ${
          disabled ? 'opacity-50 cursor-not-allowed' : 'hover:shadow-inner'
        }`}
        style={{ touchAction: 'none' }}
      />
      {!hasDrawing && !disabled && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="text-center">
            <svg className="w-16 h-16 mx-auto mb-4 text-gray-300 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
            </svg>
            <p className="text-xl font-semibold bg-gradient-to-r from-purple-600 to-pink-500 bg-clip-text text-transparent">
              Start drawing here...
            </p>
          </div>
        </div>
      )}
      {hasDrawing && !disabled && (
        <button
          onClick={clearCanvas}
          className="absolute top-4 right-4 px-5 py-2.5 bg-gradient-to-r from-red-500 to-rose-500 text-white rounded-xl shadow-lg hover:shadow-xl hover:scale-110 transition-all font-semibold z-10 flex items-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
          Clear
        </button>
      )}
    </div>
  );
}

