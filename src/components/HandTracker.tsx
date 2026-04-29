import React, { useRef, useEffect, useState } from 'react';
import { Hands, Results } from '@mediapipe/hands';
import { Camera } from '@mediapipe/camera_utils';

interface HandTrackerProps {
  onUpdate: (x: number, y: number, isClosed: boolean) => void;
}

const HandTracker: React.FC<HandTrackerProps> = ({ onUpdate }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!videoRef.current) return;

    // Create a hidden canvas for preprocessing
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 480;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    canvasRef.current = canvas;

    const hands = new Hands({
      locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
    });

    hands.setOptions({
      maxNumHands: 1,
      modelComplexity: 1,
      minDetectionConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });

    hands.onResults((results: Results) => {
      if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        const landmarks = results.multiHandLandmarks[0];
        
        // Palm center (approximate using landmark 9 - middle finger base)
        const palmX = 1 - landmarks[9].x; // Mirror for selfie camera
        const palmY = landmarks[9].y;

        // Detect if fist is closed
        // Normalize distance by palm size to make it robust to distance from camera
        const base = landmarks[0];
        const middleBase = landmarks[9];
        const palmSize = Math.sqrt(
          Math.pow(middleBase.x - base.x, 2) + 
          Math.pow(middleBase.y - base.y, 2)
        );

        const fingertips = [8, 12, 16, 20];
        let totalDist = 0;
        fingertips.forEach(idx => {
          const tip = landmarks[idx];
          const dist = Math.sqrt(
            Math.pow(tip.x - base.x, 2) + 
            Math.pow(tip.y - base.y, 2)
          );
          totalDist += dist;
        });

        // Threshold for closed fist (normalized)
        // If fingertips are close to the base relative to palm size, it's a fist
        const isClosed = (totalDist / palmSize) < 2.5; 

        onUpdate(palmX, palmY, isClosed);
      }
    });

    const camera = new Camera(videoRef.current, {
      onFrame: async () => {
        if (!videoRef.current || !ctx) return;

        try {
          // IMPROVED LOW LIGHT DETECTION:
          // We draw the video frame to a hidden canvas with brightness and contrast filters
          // before passing it to the MediaPipe detector.
          ctx.save();
          // Aggressive boost for low light environments
          ctx.filter = 'brightness(1.5) contrast(1.3) saturate(1.2)';
          ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
          ctx.restore();

          await hands.send({ image: canvas });
        } catch (e) {
          console.error("Hand tracking frame error:", e);
        }
      },
      width: 640,
      height: 480,
    });

    camera.start().then(() => setIsLoading(false));

    return () => {
      camera.stop();
      hands.close();
    };
  }, [onUpdate]);

  return (
    <div className="fixed top-0 left-0 w-1 h-1 opacity-0 pointer-events-none overflow-hidden z-[-1]">
      <video
        ref={videoRef}
        className="w-full h-full object-cover scale-x-[-1]"
        autoPlay
        playsInline
        muted
      />
    </div>
  );
};

export default HandTracker;
