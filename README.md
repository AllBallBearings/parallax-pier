# Parallax Pier 🌊

A next-generation web application that creates immersive 3D parallax effects using real-time head tracking via webcam. Experience depth perception like never before as the scene responds naturally to your head movements.

![Version](https://img.shields.io/badge/version-1.0.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)
![React](https://img.shields.io/badge/react-18+-61dafb)
![TensorFlow.js](https://img.shields.io/badge/tensorflow.js-latest-ff6f00)

## ✨ Features

- **Real-Time Head Tracking**: Utilizes TensorFlow.js MediaPipe FaceMesh for accurate 468-point facial landmark detection
- **Multi-Layer Parallax**: Dynamic depth separation across background, midground, and foreground layers
- **3D Scene Rendering**: Animated 3D cube with orbiting elements and geometric patterns
- **Debug Camera View**: Live visualization of face tracking with landmark overlay
- **Calibration System**: Set custom neutral positions for personalized experience
- **Responsive Design**: Cyberpunk-inspired UI with gradient effects and smooth animations

## 🎮 How It Works

1. **Start Tracking**: Click the button to activate your webcam and load the face detection model
2. **Face Detection**: The app tracks your nose position using 468 facial landmarks
3. **Parallax Magic**: As you move your head:
   - **Left** → Foreground shifts right, creating depth
   - **Right** → Foreground shifts left
   - **Up/Down** → Vertical parallax response
   - **Center** → All layers align perfectly
4. **Calibrate**: Set your current position as the neutral center point

## 🚀 Getting Started

### Prerequisites

- Node.js 16+ and npm/yarn
- Modern web browser with WebGL support
- Webcam access

### Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/parallax-pier.git

# Navigate to project directory
cd parallax-pier

# Install dependencies
npm install

# Start the development server
npm start
```

The app will open at `http://localhost:3000`

### Camera Permissions

The app requires webcam access. When prompted, click "Allow" to enable face tracking.

## 🛠️ Technology Stack

- **React 18+**: Component-based UI framework
- **TensorFlow.js**: Machine learning library for browser-based inference
- **MediaPipe FaceMesh**: Pre-trained model for facial landmark detection
- **Lucide React**: Icon library
- **CSS3**: Advanced animations and 3D transforms

## 📁 Project Structure

```
parallax-pier/
├── src/
│   ├── components/
│   │   └── ParallaxHeadTracker.jsx    # Main component
│   ├── App.js                          # Root application
│   └── index.js                        # Entry point
├── public/
│   └── index.html
├── package.json
└── README.md
```

## 🎨 Customization

### Parallax Depth Layers

Modify the `getParallaxStyle` function to adjust layer depth:

```javascript
const getParallaxStyle = (depth) => {
  const moveX = headPosition.x * depth;
  const moveY = headPosition.y * depth;
  return {
    transform: `translate(${moveX}px, ${moveY}px)`,
    transition: 'transform 0.1s ease-out'
  };
};
```

- **Background**: depth = 0.3 - 0.5
- **Midground**: depth = 0.8 - 1.5
- **Foreground**: depth = 2.5 - 4.0

### Color Scheme

Update the gradient colors in the main container:

```javascript
background: 'linear-gradient(135deg, #0a0a0a 0%, #1a1a2e 50%, #16213e 100%)'
```

## 🔧 Configuration

### Face Detection Settings

Adjust detection parameters in the model initialization:

```javascript
const model = await faceLandmarksDetection.createDetector(
  faceLandmarksDetection.SupportedModels.MediaPipeFaceMesh,
  {
    runtime: 'tfjs',
    refineLandmarks: false,  // Set to true for more detail
    maxFaces: 1              // Increase for multi-user tracking
  }
);
```

### Performance Optimization

- Reduce canvas resolution for better performance on slower devices
- Adjust `transition` duration in `getParallaxStyle` for smoother/snappier movement
- Lower the number of background orbs and particles for improved FPS

## 🌟 Future Enhancements

- [ ] Image upload functionality for custom parallax scenes
- [ ] Multi-layer image separation using AI
- [ ] Mobile device support with rear camera
- [ ] VR/AR mode compatibility
- [ ] Export parallax animations as video
- [ ] Social sharing features
- [ ] Preset scene templates
- [ ] Advanced depth-map generation

## 📱 Browser Compatibility

| Browser | Support | Notes |
|---------|---------|-------|
| Chrome | ✅ Full | Recommended |
| Firefox | ✅ Full | Excellent performance |
| Safari | ✅ Full | iOS 14.5+ required |
| Edge | ✅ Full | Chromium-based |
| Opera | ✅ Full | Chromium-based |

## 🐛 Troubleshooting

### Camera Not Working
- Check browser permissions in settings
- Ensure no other applications are using the camera
- Try refreshing the page

### Face Not Detected
- Ensure adequate lighting
- Position your face within the camera frame
- Remove obstructions (masks, hands, etc.)

### Performance Issues
- Close other browser tabs
- Disable hardware acceleration if experiencing glitches
- Update your graphics drivers

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [TensorFlow.js](https://www.tensorflow.org/js) for machine learning capabilities
- [MediaPipe](https://google.github.io/mediapipe/) for face mesh models
- [Lucide](https://lucide.dev/) for beautiful icons
- Inspired by the depth perception techniques used in Nintendo 3DS and lenticular displays

## 📧 Contact

Project Link: [https://github.com/yourusername/parallax-pier](https://github.com/yourusername/parallax-pier)

---

Made with ❤️ and cutting-edge web technologies
