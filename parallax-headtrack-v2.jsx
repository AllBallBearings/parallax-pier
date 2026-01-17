import React, { useState, useEffect, useRef } from 'react';
import { Camera, Play, Pause, RefreshCw, AlertCircle } from 'lucide-react';

const ParallaxHeadTracker = () => {
  const [isTracking, setIsTracking] = useState(false);
  const [headPosition, setHeadPosition] = useState({ x: 0, y: 0 });
  const [isCalibrating, setIsCalibrating] = useState(false);
  const [modelLoaded, setModelLoaded] = useState(false);
  const [error, setError] = useState(null);
  const [faceDetected, setFaceDetected] = useState(false);
  const [showDebug, setShowDebug] = useState(true);
  
  const videoRef = useRef(null);
  const debugCanvasRef = useRef(null);
  const animationFrameRef = useRef(null);
  const centerPositionRef = useRef({ x: 0.5, y: 0.5 });
  const modelRef = useRef(null);
  const streamRef = useRef(null);

  // Load TensorFlow.js and Face Landmarks Detection model
  useEffect(() => {
    const loadModel = async () => {
      try {
        const tf = window.tf;
        const faceLandmarksDetection = window.faceLandmarksDetection;
        
        if (!tf || !faceLandmarksDetection) {
          setError('Loading face detection library...');
          return;
        }

        // Load the MediaPipe FaceMesh model
        const model = await faceLandmarksDetection.createDetector(
          faceLandmarksDetection.SupportedModels.MediaPipeFaceMesh,
          {
            runtime: 'tfjs',
            refineLandmarks: false,
            maxFaces: 1
          }
        );
        
        modelRef.current = model;
        setModelLoaded(true);
        setError(null);
      } catch (err) {
        console.error('Error loading model:', err);
        setError('Failed to load face detection model');
      }
    };

    loadModel();
  }, []);

  // Webcam setup
  useEffect(() => {
    const startCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: { 
            width: { ideal: 640 },
            height: { ideal: 480 },
            facingMode: 'user'
          } 
        });
        
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          streamRef.current = stream;
          
          // Wait for video to be ready
          videoRef.current.onloadedmetadata = () => {
            videoRef.current.play();
            if (modelLoaded) {
              detectFace();
            }
          };
        }
      } catch (err) {
        console.error('Camera access error:', err);
        setError('Camera access denied. Please allow camera permissions.');
      }
    };

    if (isTracking && modelLoaded) {
      startCamera();
    }

    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isTracking, modelLoaded]);

  // Face detection loop
  const detectFace = async () => {
    if (!videoRef.current || !modelRef.current || !isTracking) return;

    const video = videoRef.current;
    
    // Check if video is ready
    if (video.readyState !== 4) {
      animationFrameRef.current = requestAnimationFrame(detectFace);
      return;
    }

    try {
      // Detect faces
      const predictions = await modelRef.current.estimateFaces(video);
      
      // Draw debug view
      if (debugCanvasRef.current && showDebug) {
        const canvas = debugCanvasRef.current;
        const ctx = canvas.getContext('2d');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        
        // Draw video frame
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        // Draw face landmarks
        if (predictions.length > 0) {
          const face = predictions[0];
          const keypoints = face.keypoints;
          
          // Draw all landmarks as small dots
          ctx.fillStyle = '#00d4ff';
          keypoints.forEach(point => {
            ctx.beginPath();
            ctx.arc(point.x, point.y, 1, 0, 2 * Math.PI);
            ctx.fill();
          });
          
          // Draw face mesh connections
          ctx.strokeStyle = 'rgba(0, 212, 255, 0.3)';
          ctx.lineWidth = 1;
          
          // Get nose tip (landmark 1)
          const noseTip = keypoints[1];
          
          // Draw crosshair on nose
          ctx.strokeStyle = '#7b2ff7';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(noseTip.x - 10, noseTip.y);
          ctx.lineTo(noseTip.x + 10, noseTip.y);
          ctx.moveTo(noseTip.x, noseTip.y - 10);
          ctx.lineTo(noseTip.x, noseTip.y + 10);
          ctx.stroke();
          
          // Draw center reference
          ctx.strokeStyle = 'rgba(123, 47, 247, 0.5)';
          ctx.lineWidth = 1;
          const centerX = canvas.width * centerPositionRef.current.x;
          const centerY = canvas.height * centerPositionRef.current.y;
          ctx.beginPath();
          ctx.arc(centerX, centerY, 5, 0, 2 * Math.PI);
          ctx.stroke();
        }
      }
      
      if (predictions.length > 0) {
        setFaceDetected(true);
        const face = predictions[0];
        
        // Use nose tip for tracking (landmark index 1)
        const noseTip = face.keypoints[1];
        
        // Normalize position (0 to 1)
        const normalizedX = noseTip.x / video.videoWidth;
        const normalizedY = noseTip.y / video.videoHeight;
        
        // Calculate offset from center
        const offsetX = normalizedX - centerPositionRef.current.x;
        const offsetY = normalizedY - centerPositionRef.current.y;
        
        // Scale for parallax effect (invert X for mirror effect)
        setHeadPosition({ 
          x: -offsetX * 100, // Negative for natural mirror movement
          y: offsetY * 100 
        });
      } else {
        setFaceDetected(false);
      }
    } catch (err) {
      console.error('Detection error:', err);
    }

    animationFrameRef.current = requestAnimationFrame(detectFace);
  };

  const handleCalibrate = () => {
    setIsCalibrating(true);
    setTimeout(() => {
      // Set current position as center
      if (videoRef.current && faceDetected) {
        // The current head position becomes the new center
        const currentX = centerPositionRef.current.x - (headPosition.x / 100);
        const currentY = centerPositionRef.current.y + (headPosition.y / 100);
        centerPositionRef.current = { x: currentX, y: currentY };
        setHeadPosition({ x: 0, y: 0 });
      }
      setIsCalibrating(false);
    }, 500);
  };

  const toggleTracking = () => {
    if (!modelLoaded) {
      setError('Please wait for the model to load...');
      return;
    }
    setIsTracking(!isTracking);
  };

  // Calculate parallax transforms
  const getParallaxStyle = (depth) => {
    const moveX = headPosition.x * depth;
    const moveY = headPosition.y * depth;
    return {
      transform: `translate(${moveX}px, ${moveY}px)`,
      transition: 'transform 0.1s ease-out'
    };
  };

  const getBackgroundStyle = () => {
    const tiltX = headPosition.x * 0.02;
    const tiltY = headPosition.y * 0.02;
    return {
      transform: `perspective(1200px) rotateY(${tiltX}deg) rotateX(${-tiltY}deg) scale(1.05)`,
      transition: 'transform 0.1s ease-out'
    };
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0a0a0a 0%, #1a1a2e 50%, #16213e 100%)',
      fontFamily: '"Space Mono", monospace',
      color: '#e0e0e0',
      overflow: 'hidden',
      position: 'relative'
    }}>
      {/* Header */}
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        padding: '32px 48px',
        zIndex: 100,
        background: 'linear-gradient(180deg, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0) 100%)',
      }}>
        <h1 style={{
          margin: 0,
          fontSize: '2.5rem',
          fontWeight: 700,
          letterSpacing: '-0.02em',
          background: 'linear-gradient(135deg, #00d4ff 0%, #7b2ff7 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
          textShadow: '0 0 40px rgba(0,212,255,0.3)'
        }}>
          PARALLAX VISION
        </h1>
        <p style={{
          margin: '8px 0 0 0',
          fontSize: '0.9rem',
          color: '#888',
          letterSpacing: '0.05em',
          textTransform: 'uppercase'
        }}>
          Head-Tracking 3D Depth Perception
        </p>
      </div>

      {/* Debug Camera View */}
      {isTracking && showDebug && (
        <div style={{
          position: 'fixed',
          top: '140px',
          right: '32px',
          width: '280px',
          zIndex: 101,
          background: 'rgba(10,10,10,0.95)',
          backdropFilter: 'blur(20px)',
          borderRadius: '16px',
          border: '1px solid rgba(0,212,255,0.3)',
          overflow: 'hidden',
          boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
        }}>
          <div style={{
            padding: '12px 16px',
            background: 'rgba(0,212,255,0.1)',
            borderBottom: '1px solid rgba(0,212,255,0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '0.75rem',
              fontWeight: 600,
              color: '#00d4ff',
              letterSpacing: '0.05em',
              textTransform: 'uppercase'
            }}>
              <Camera size={14} />
              Face Tracking
            </div>
            <div style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: faceDetected ? '#00ff88' : '#ff4444',
              boxShadow: faceDetected ? '0 0 10px #00ff88' : '0 0 10px #ff4444',
              animation: 'pulse 2s ease-in-out infinite'
            }} />
          </div>
          <canvas 
            ref={debugCanvasRef}
            style={{
              width: '100%',
              height: 'auto',
              display: 'block',
              transform: 'scaleX(-1)' // Mirror the video
            }}
          />
          <div style={{
            padding: '8px 12px',
            fontSize: '0.7rem',
            color: '#888',
            borderTop: '1px solid rgba(255,255,255,0.1)'
          }}>
            {faceDetected ? '✓ Face detected' : '⚠ No face detected'}
          </div>
        </div>
      )}

      {/* Main Scene */}
      <div style={{
        position: 'relative',
        width: '100%',
        height: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        perspective: '1200px',
        overflow: 'hidden'
      }}>
        {/* Background Layer */}
        <div style={{
          position: 'absolute',
          inset: 0,
          ...getBackgroundStyle()
        }}>
          {/* Gradient Background */}
          <div style={{
            position: 'absolute',
            inset: '-10%',
            background: 'radial-gradient(circle at 30% 40%, rgba(123,47,247,0.15) 0%, transparent 50%), radial-gradient(circle at 70% 60%, rgba(0,212,255,0.15) 0%, transparent 50%)',
          }} />
          
          {/* Grid Pattern */}
          <div style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `
              linear-gradient(rgba(0,212,255,0.05) 1px, transparent 1px),
              linear-gradient(90deg, rgba(0,212,255,0.05) 1px, transparent 1px)
            `,
            backgroundSize: '60px 60px',
            opacity: 0.3
          }} />

          {/* Floating Orbs (far background) */}
          {[...Array(8)].map((_, i) => (
            <div key={i} style={{
              position: 'absolute',
              width: `${120 + i * 30}px`,
              height: `${120 + i * 30}px`,
              borderRadius: '50%',
              background: `radial-gradient(circle at 30% 30%, ${i % 2 === 0 ? 'rgba(0,212,255,0.1)' : 'rgba(123,47,247,0.1)'}, transparent)`,
              border: `1px solid ${i % 2 === 0 ? 'rgba(0,212,255,0.2)' : 'rgba(123,47,247,0.2)'}`,
              left: `${15 + i * 12}%`,
              top: `${20 + (i % 3) * 25}%`,
              filter: 'blur(1px)',
              animation: `float${i} ${8 + i * 2}s ease-in-out infinite`,
              ...getParallaxStyle(0.3 + i * 0.05)
            }} />
          ))}
        </div>

        {/* Middle Layer - Geometric Shapes */}
        <div style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none'
        }}>
          {/* Hexagons */}
          {[...Array(6)].map((_, i) => (
            <div key={i} style={{
              position: 'absolute',
              width: '100px',
              height: '100px',
              left: `${20 + i * 15}%`,
              top: `${30 + (i % 2) * 30}%`,
              ...getParallaxStyle(0.8 + i * 0.1)
            }}>
              <svg viewBox="0 0 100 100" style={{ width: '100%', height: '100%' }}>
                <polygon 
                  points="50,5 95,27.5 95,72.5 50,95 5,72.5 5,27.5" 
                  fill="none" 
                  stroke={i % 2 === 0 ? 'rgba(0,212,255,0.3)' : 'rgba(123,47,247,0.3)'}
                  strokeWidth="2"
                  style={{
                    filter: 'drop-shadow(0 0 10px rgba(0,212,255,0.5))',
                    animation: `rotate ${15 + i * 3}s linear infinite`
                  }}
                />
              </svg>
            </div>
          ))}
        </div>

        {/* Foreground Layer - Main 3D Object */}
        <div style={{
          position: 'relative',
          zIndex: 10,
          ...getParallaxStyle(2.5)
        }}>
          <div style={{
            width: '400px',
            height: '400px',
            position: 'relative',
            transformStyle: 'preserve-3d',
            animation: 'rotate3d 20s linear infinite'
          }}>
            {/* Central Cube */}
            <div style={{
              width: '200px',
              height: '200px',
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              transformStyle: 'preserve-3d'
            }}>
              {/* Cube Faces */}
              {[
                { transform: 'translateZ(100px)', bg: 'rgba(0,212,255,0.15)' },
                { transform: 'translateZ(-100px) rotateY(180deg)', bg: 'rgba(123,47,247,0.15)' },
                { transform: 'rotateY(90deg) translateZ(100px)', bg: 'rgba(0,212,255,0.2)' },
                { transform: 'rotateY(-90deg) translateZ(100px)', bg: 'rgba(123,47,247,0.2)' },
                { transform: 'rotateX(90deg) translateZ(100px)', bg: 'rgba(0,212,255,0.12)' },
                { transform: 'rotateX(-90deg) translateZ(100px)', bg: 'rgba(123,47,247,0.12)' }
              ].map((face, i) => (
                <div key={i} style={{
                  position: 'absolute',
                  width: '200px',
                  height: '200px',
                  background: face.bg,
                  border: '2px solid rgba(0,212,255,0.5)',
                  transform: face.transform,
                  backdropFilter: 'blur(10px)',
                  boxShadow: `inset 0 0 60px rgba(0,212,255,0.2), 0 0 40px rgba(0,212,255,0.3)`
                }} />
              ))}
            </div>

            {/* Orbiting Elements */}
            {[...Array(3)].map((_, i) => (
              <div key={i} style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                width: '40px',
                height: '40px',
                marginLeft: '-20px',
                marginTop: '-20px',
                animation: `orbit${i} ${5 + i * 2}s linear infinite`,
                transformStyle: 'preserve-3d'
              }}>
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  background: 'radial-gradient(circle at 30% 30%, rgba(0,212,255,0.8), rgba(123,47,247,0.4))',
                  boxShadow: '0 0 30px rgba(0,212,255,0.8), inset 0 0 20px rgba(255,255,255,0.3)',
                  border: '2px solid rgba(255,255,255,0.5)'
                }} />
              </div>
            ))}
          </div>
        </div>

        {/* Super Foreground - Floating Particles */}
        <div style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none'
        }}>
          {[...Array(15)].map((_, i) => (
            <div key={i} style={{
              position: 'absolute',
              width: `${4 + i % 4}px`,
              height: `${4 + i % 4}px`,
              borderRadius: '50%',
              background: i % 3 === 0 ? '#00d4ff' : i % 3 === 1 ? '#7b2ff7' : '#ffffff',
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              boxShadow: `0 0 ${10 + i % 5}px currentColor`,
              animation: `twinkle ${2 + (i % 5)}s ease-in-out infinite`,
              opacity: 0.6,
              ...getParallaxStyle(3 + i * 0.05)
            }} />
          ))}
        </div>
      </div>

      {/* Control Panel */}
      <div style={{
        position: 'fixed',
        bottom: '32px',
        left: '50%',
        transform: 'translateX(-50%)',
        display: 'flex',
        gap: '16px',
        alignItems: 'center',
        background: 'rgba(10,10,10,0.9)',
        backdropFilter: 'blur(20px)',
        padding: '20px 32px',
        borderRadius: '50px',
        border: '1px solid rgba(0,212,255,0.3)',
        boxShadow: '0 8px 32px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.1)',
        zIndex: 100
      }}>
        {error && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '8px 16px',
            background: 'rgba(255,68,68,0.2)',
            borderRadius: '20px',
            fontSize: '0.75rem',
            color: '#ff4444'
          }}>
            <AlertCircle size={14} />
            {error}
          </div>
        )}
        
        <button
          onClick={toggleTracking}
          disabled={!modelLoaded}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: '12px 24px',
            background: isTracking 
              ? 'linear-gradient(135deg, #00d4ff 0%, #0099cc 100%)'
              : modelLoaded 
                ? 'linear-gradient(135deg, #7b2ff7 0%, #5a1fb0 100%)'
                : 'rgba(255,255,255,0.1)',
            border: 'none',
            borderRadius: '25px',
            color: '#ffffff',
            fontSize: '0.9rem',
            fontWeight: 600,
            fontFamily: '"Space Mono", monospace',
            cursor: modelLoaded ? 'pointer' : 'not-allowed',
            transition: 'all 0.3s ease',
            boxShadow: isTracking 
              ? '0 4px 20px rgba(0,212,255,0.4)'
              : '0 4px 20px rgba(123,47,247,0.4)',
            letterSpacing: '0.05em',
            textTransform: 'uppercase',
            opacity: modelLoaded ? 1 : 0.5
          }}
          onMouseEnter={(e) => {
            if (modelLoaded) {
              e.currentTarget.style.transform = 'scale(1.05)';
              e.currentTarget.style.boxShadow = isTracking 
                ? '0 6px 30px rgba(0,212,255,0.6)'
                : '0 6px 30px rgba(123,47,247,0.6)';
            }
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'scale(1)';
            e.currentTarget.style.boxShadow = isTracking 
              ? '0 4px 20px rgba(0,212,255,0.4)'
              : '0 4px 20px rgba(123,47,247,0.4)';
          }}
        >
          {isTracking ? <Pause size={18} /> : <Play size={18} />}
          {!modelLoaded ? 'Loading Model...' : isTracking ? 'Stop Tracking' : 'Start Tracking'}
        </button>

        {isTracking && (
          <button
            onClick={handleCalibrate}
            disabled={isCalibrating || !faceDetected}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '12px 20px',
              background: isCalibrating || !faceDetected
                ? 'rgba(255,255,255,0.1)'
                : 'rgba(255,255,255,0.05)',
              border: '1px solid rgba(255,255,255,0.2)',
              borderRadius: '25px',
              color: isCalibrating || !faceDetected ? '#888' : '#e0e0e0',
              fontSize: '0.9rem',
              fontWeight: 500,
              fontFamily: '"Space Mono", monospace',
              cursor: isCalibrating || !faceDetected ? 'not-allowed' : 'pointer',
              transition: 'all 0.3s ease',
              letterSpacing: '0.05em',
              textTransform: 'uppercase',
              opacity: faceDetected ? 1 : 0.5
            }}
            onMouseEnter={(e) => {
              if (!isCalibrating && faceDetected) {
                e.currentTarget.style.background = 'rgba(255,255,255,0.1)';
                e.currentTarget.style.borderColor = 'rgba(255,255,255,0.4)';
              }
            }}
            onMouseLeave={(e) => {
              if (!isCalibrating && faceDetected) {
                e.currentTarget.style.background = 'rgba(255,255,255,0.05)';
                e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)';
              }
            }}
          >
            <RefreshCw size={16} style={{
              animation: isCalibrating ? 'spin 1s linear infinite' : 'none'
            }} />
            {isCalibrating ? 'Calibrating...' : 'Calibrate Center'}
          </button>
        )}

        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          marginLeft: '8px',
          paddingLeft: '20px',
          borderLeft: '1px solid rgba(255,255,255,0.2)'
        }}>
          <Camera size={18} style={{ color: '#00d4ff' }} />
          <div style={{ fontSize: '0.75rem', color: '#888' }}>
            <div>X: {headPosition.x.toFixed(1)}</div>
            <div>Y: {headPosition.y.toFixed(1)}</div>
          </div>
        </div>
      </div>

      {/* Hidden video for face tracking */}
      <video 
        ref={videoRef} 
        autoPlay 
        playsInline 
        muted
        style={{ display: 'none' }}
      />

      {/* CSS Animations */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&display=swap');
        
        @keyframes rotate {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        
        @keyframes rotate3d {
          from { transform: rotateX(0deg) rotateY(0deg); }
          to { transform: rotateX(360deg) rotateY(360deg); }
        }
        
        @keyframes orbit0 {
          from { transform: rotateY(0deg) translateX(150px) rotateY(0deg); }
          to { transform: rotateY(360deg) translateX(150px) rotateY(-360deg); }
        }
        
        @keyframes orbit1 {
          from { transform: rotateX(0deg) translateY(150px) rotateX(0deg); }
          to { transform: rotateX(360deg) translateY(150px) rotateX(-360deg); }
        }
        
        @keyframes orbit2 {
          from { transform: rotate(0deg) translateX(150px) rotate(0deg); }
          to { transform: rotate(360deg) translateX(150px) rotate(-360deg); }
        }
        
        @keyframes float0 {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-20px); }
        }
        
        @keyframes float1 {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-30px); }
        }
        
        @keyframes float2 {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-15px); }
        }
        
        @keyframes float3 {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-25px); }
        }
        
        @keyframes float4 {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-18px); }
        }
        
        @keyframes float5 {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-22px); }
        }
        
        @keyframes float6 {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-28px); }
        }
        
        @keyframes float7 {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-12px); }
        }
        
        @keyframes twinkle {
          0%, 100% { opacity: 0.3; }
          50% { opacity: 1; }
        }
        
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
      `}</style>

      {/* Load TensorFlow.js and Face Landmarks Detection */}
      <script src="https://cdn.jsdelivr.net/npm/@tensorflow/tfjs-core"></script>
      <script src="https://cdn.jsdelivr.net/npm/@tensorflow/tfjs-converter"></script>
      <script src="https://cdn.jsdelivr.net/npm/@tensorflow/tfjs-backend-webgl"></script>
      <script src="https://cdn.jsdelivr.net/npm/@tensorflow-models/face-landmarks-detection"></script>
    </div>
  );
};

export default ParallaxHeadTracker;
