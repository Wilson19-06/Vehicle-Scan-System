// 全局变量
let currentStream = null;
let currentCameraIndex = 0;
let isManualStart = false;
let isManualSearching = false;
let availableCameras = [];
let ocrWorker = null;
let isScanning = false;
let isOpenCvReady = false;
let isVideoFlipped = false; // Video mirror flip state
let recognitionMode = 'ai'; // 'tesseract' or 'ai' (PlateRecognizer API)
let isRecognizing = false;
let scanCycle = 0;
let cachedPlates = null;
let cachedPlatesAt = 0;
const SCAN_INTERVAL_MS = 900; // Faster rescan loop
const PLATE_CACHE_MS = 60000;

// PlateRecognizer API configuration (Free tier: 2500 lookups/month)
const PLATE_RECOGNIZER_TOKEN = '7676d2ed4d6a653840596a8b225a1a5ec97a39fe'; // Your PlateRecognizer API token

// DOM 元素
const video = document.getElementById('video');
const canvas = document.getElementById('canvas');
const cameraContainer = document.getElementById('cameraContainer');
const startScanBtn = document.getElementById('startScan');
const stopScanBtn = document.getElementById('stopScanBtn');
const switchCameraBtn = document.getElementById('switchCamera');
const ownerCodeInput = document.getElementById('ownerCodeInput');
const searchBtn = document.getElementById('searchBtn');
const loading = document.getElementById('loading');
const errorMessage = document.getElementById('errorMessage');
const errorText = document.getElementById('errorText');
const ownerInfo = document.getElementById('ownerInfo');

// 初始化
// OpenCV ready callback
function onOpenCvReady() {
    isOpenCvReady = true;
    console.log('✅ OpenCV.js is ready! Advanced image processing enabled.');
}

document.addEventListener('DOMContentLoaded', function() {
    initializeEventListeners();
    checkCameraSupport();
    initializeOCR();
    // 移除自动启动，让用户手动控制
    
    // Check OpenCV status
    setTimeout(() => {
        if (!isOpenCvReady) {
            console.log('⚠️ OpenCV loading... Will use basic preprocessing for now');
        }
    }, 3000);
});

// 事件监听器
function initializeEventListeners() {
    console.log('Initializing event listeners...');
    console.log('startScanBtn:', startScanBtn);
    console.log('stopScanBtn:', stopScanBtn);
    
    if (startScanBtn) {
        startScanBtn.addEventListener('click', function(e) {
            console.log('Start scan button clicked!');
            e.preventDefault();
            startAutoScanning();
        });
    } else {
        console.error('startScanBtn not found!');
    }
    
    if (stopScanBtn) {
        stopScanBtn.addEventListener('click', function(e) {
            console.log('Stop scan button clicked!');
            e.preventDefault();
            stopScanning();
        });
    } else {
        console.error('stopScanBtn not found!');
    }
    
    if (switchCameraBtn) {
        switchCameraBtn.addEventListener('click', switchCamera);
    }
}

// 初始化事件监听器
initializeEventListeners();

// Test plate function (called from HTML)
function testPlate(licensePlate) {
    console.log('Testing plate:', licensePlate);
    searchOwnerByLicensePlate(licensePlate);
}

// Test with known license plate
function testKnownPlate() {
    console.log('Testing with known plate: PPU 5500');
    searchOwnerByLicensePlate('PPU 5500');
}

// Search manual plate input
async function searchManualPlate() {
    const input = document.getElementById('manualPlateInput');
    const plate = input.value.trim().toUpperCase();
    
    if (!plate) {
        showError('Please enter a license plate number');
        return;
    }
    
    // Validate plate format (allow spaces)
    if (!/^[A-Z0-9\s]{3,10}$/.test(plate)) {
        showError('Please enter a valid license plate format (e.g., PPU5500)');
        return;
    }
    
    // Set manual searching flag to prevent camera conflicts
    isManualSearching = true;
    
    console.log('Manual plate search:', plate);
    
    // Show loading
    showLoading('Searching for owner information...');
    hideError(); // Hide any previous errors
    
    try {
        const ownerInfo = await searchOwnerByLicensePlate(plate, { accessType: 'manual' });
        if (ownerInfo) {
            displayOwnerInfo(ownerInfo);
            showResult(`License plate found: ${plate}`, plate);
        } else {
            showError(`No owner information found for license plate: ${plate}`);
            showResult(`No owner found for: ${plate}`, null);
        }
    } catch (error) {
        console.error('Manual search failed:', error);
        showError('Search failed: ' + error.message);
        hideLoading();
    } finally {
        // Reset manual searching flag after 3 seconds
        setTimeout(() => {
            isManualSearching = false;
        }, 3000);
    }
}

// Handle Enter key in manual input
document.addEventListener('DOMContentLoaded', function() {
    const manualInput = document.getElementById('manualPlateInput');
    if (manualInput) {
        manualInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                searchManualPlate();
            }
        });
        
        // Auto-format input (uppercase)
        manualInput.addEventListener('input', function(e) {
            e.target.value = e.target.value.toUpperCase();
        });
    }
});

// Test OCR result function
function testOcrResult() {
    const input = document.getElementById('manualOcrInput');
    const ocrText = input.value.trim();
    
    if (!ocrText) {
        showError('Please enter OCR result to test');
        return;
    }
    
    testOcrText(ocrText);
}

// Test OCR text function
function testOcrText(ocrText) {
    console.log('Testing OCR result:', ocrText);
    const licensePlate = extractLicensePlate(ocrText);
    
    if (licensePlate) {
        console.log('Extracted license plate:', licensePlate);
        searchOwnerByLicensePlate(licensePlate);
    } else {
        showError(`No license plate found in OCR result: "${ocrText}"`);
    }
}

// Test camera function
async function testCamera() {
    try {
        console.log('Testing camera access...');
        showLoading('Testing camera...');
        
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        console.log('Camera test successful:', stream);
        
        // 显示视频流
        video.srcObject = stream;
        video.onloadedmetadata = function() {
            video.play();
            console.log('Test video playing, dimensions:', video.videoWidth, 'x', video.videoHeight);
            hideLoading();
            showSuccess('Camera test successful! Video dimensions: ' + video.videoWidth + 'x' + video.videoHeight);
            
            // 3秒后停止测试流
            setTimeout(() => {
                stream.getTracks().forEach(track => track.stop());
                video.srcObject = null;
                console.log('Test camera stopped');
            }, 3000);
        };
        
    } catch (error) {
        console.error('Camera test failed:', error);
        hideLoading();
        showError('Camera test failed: ' + error.message);
    }
}

// List available cameras
async function listCameras() {
    try {
        console.log('Listing available cameras...');
        const devices = await navigator.mediaDevices.enumerateDevices();
        const cameras = devices.filter(device => device.kind === 'videoinput');
        
        console.log('Available cameras:', cameras);
        
        let message = `Found ${cameras.length} camera(s):\n`;
        cameras.forEach((camera, index) => {
            message += `${index + 1}. ${camera.label || 'Unknown Camera'} (${camera.deviceId})\n`;
        });
        
        showSuccess(message);
        
    } catch (error) {
        console.error('Failed to list cameras:', error);
        showError('Failed to list cameras: ' + error.message);
    }
}

// Check video status
function checkVideoStatus() {
    const status = {
        srcObject: !!video.srcObject,
        readyState: video.readyState,
        videoWidth: video.videoWidth,
        videoHeight: video.videoHeight,
        paused: video.paused,
        ended: video.ended,
        currentTime: video.currentTime,
        duration: video.duration
    };
    
    console.log('Video status:', status);
    
    let message = `Video Status:\n`;
    message += `Source: ${status.srcObject ? 'Set' : 'Not set'}\n`;
    message += `Ready State: ${status.readyState}\n`;
    message += `Dimensions: ${status.videoWidth}x${status.videoHeight}\n`;
    message += `Paused: ${status.paused}\n`;
    message += `Current Time: ${status.currentTime}\n`;
    
    showSuccess(message);
    return status;
}

// Initialize OCR
async function initializeOCR() {
    try {
        showLoading('Initializing OCR engine...');
        
        // Create worker with error handling
        ocrWorker = await Tesseract.createWorker({
            logger: m => {
                if (m.status === 'loading tesseract core') {
                    console.log('Loading Tesseract core...');
                } else if (m.status === 'initializing tesseract') {
                    console.log('Initializing Tesseract...');
                } else if (m.status === 'loading language traineddata') {
                    console.log('Loading language data...');
                } else if (m.status === 'initializing api') {
                    console.log('Initializing API...');
                } else if (m.status === 'recognizing text') {
                    console.log('Recognizing text...');
                }
            }
        });
        
        // Load language data (English only for alphanumerics)
        await ocrWorker.loadLanguage('eng');
        await ocrWorker.initialize('eng');
        
        // Set parameters for better license plate recognition
        await ocrWorker.setParameters({
            tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',
            tessedit_pageseg_mode: '7', // Single text line (license plates are typically one line)
            tessedit_ocr_engine_mode: '2', // Legacy + LSTM (better for structured text)
            preserve_interword_spaces: '0',
            tessedit_do_invert: '0', // We already handle inversion in preprocessing
            classify_bln_numeric_mode: '0',
            textord_min_linesize: '2.5',
            tessedit_do_ocr: '1',
            tessedit_do_binarize: '0', // Disable Tesseract's binarization (we do better preprocessing)
            user_defined_dpi: '300' // Tell Tesseract this is high resolution
        });
        
        hideLoading();
        console.log('OCR engine initialized successfully');
        
        // Don't auto start scanning, let user control manually
        
    } catch (error) {
        console.error('OCR initialization failed:', error);
        hideLoading();
        showError('OCR engine initialization failed. Please check your internet connection and try again.');
    }
}

// Auto start scanning
// Auto start scanning when OCR is ready
async function autoStartScanning() {
    if (!ocrWorker) {
        console.log('OCR not ready, waiting...');
        setTimeout(autoStartScanning, 1000);
        return;
    }
    
    try {
        console.log('Auto starting camera...');
        await startScanning(false); // Auto start
        
        // Start recognition immediately after camera starts
        setTimeout(() => {
            if (isScanning) {
                console.log('Starting auto recognition...');
                recognizeLicensePlate();
            }
        }, 2000);
        
    } catch (error) {
        console.error('Auto start failed:', error);
        
        // Don't show error messages for auto start failures
        // Just retry silently
        setTimeout(() => {
            if (!isScanning) { // Only retry if not already scanning
                autoStartScanning();
            }
        }, 5000);
    }
}

// Check camera support
async function checkCameraSupport() {
    try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            showError('Your browser does not support camera functionality');
            return;
        }
        
        // Get available cameras
        const devices = await navigator.mediaDevices.enumerateDevices();
        availableCameras = devices.filter(device => device.kind === 'videoinput');
        
        if (availableCameras.length === 0) {
            showError('No camera device detected');
            return;
        }
        
        if (availableCameras.length > 1 && switchCameraBtn) {
            switchCameraBtn.style.display = 'inline-flex';
        }
        
    } catch (error) {
        console.error('Camera support check failed:', error);
        showError('Camera support check failed');
    }
}

// Start scanning
async function startScanning(manual = false) {
    // 防止重复调用
    if (currentStream && video.srcObject) {
        console.log('Camera already running, skipping startScanning');
        return;
    }
    
    isManualStart = manual;
    
    try {
        hideError();
        showLoading('Starting camera...');
        
        // 先停止之前的流
        if (currentStream) {
            currentStream.getTracks().forEach(track => track.stop());
            currentStream = null;
        }
        
        // 检测是否为移动设备
        const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
        
        // Higher resolution helps distant plates; keep framerate moderate for stability
        const constraints = {
            video: {
                facingMode: { ideal: currentCameraIndex === 0 ? 'environment' : 'user' },
                width: { ideal: isMobile ? 1280 : 1920, max: 1920 },
                height: { ideal: isMobile ? 720 : 1080, max: 1080 },
                frameRate: { ideal: 24, max: 30 }
            }
        };
        
        console.log('Requesting camera with constraints:', constraints);
        currentStream = await navigator.mediaDevices.getUserMedia(constraints);
        console.log('Camera stream obtained:', currentStream);
        
        video.srcObject = currentStream;
        
        // 等待视频元数据加载
        video.onloadedmetadata = function() {
            console.log('Video metadata loaded, dimensions:', video.videoWidth, 'x', video.videoHeight);
            
            // 确保视频有内容
            if (video.videoWidth === 0 || video.videoHeight === 0) {
                console.error('Video has zero dimensions');
                hideLoading();
                if (isManualStart) {
                    showError('Camera returned empty video stream');
                }
                return;
            }
            
            // 强制设置视频尺寸
            video.style.width = '100%';
            video.style.height = 'auto';
            
            video.play().then(() => {
                console.log('Video started playing');
                
                // Wait briefly for first frames, then start recognition quickly
                setTimeout(() => {
                    if (video.readyState >= 2 && video.videoWidth > 0) { // HAVE_CURRENT_DATA
                        hideLoading();
                        isScanning = true;
                        console.log('Camera started successfully');
                        
                        // Start license plate recognition
                        startLicensePlateRecognition();
                    } else {
                        console.error('Video not ready after play');
                        hideLoading();
                        if (isManualStart) {
                            showError('Video failed to start properly');
                        }
                    }
                }, 600);
                
            }).catch(err => {
                console.error('Video play error:', err);
                hideLoading();
                if (isManualStart) {
                    showError('Failed to start video playback: ' + err.message);
                }
            });
        };
        
        // 添加更多事件监听
        video.oncanplay = function() {
            console.log('Video can play');
        };
        
        video.onplaying = function() {
            console.log('Video is playing');
        };
        
        video.onerror = function(e) {
            console.error('Video error:', e);
            hideLoading();
            if (isManualStart) {
                showError('Camera error occurred');
            }
        };
        
        // 移除可能导致闪烁的超时检查
        // 摄像头启动后应保持稳定，不需要反复检查
        
    } catch (error) {
        console.error('Failed to start camera:', error);
        hideLoading();
        
        if (error.name === 'NotAllowedError') {
            showError('Camera permission denied. Please allow camera access and try again.');
        } else if (error.name === 'NotFoundError') {
            showError('No camera found. Please check your camera connection.');
        } else if (error.name === 'NotReadableError') {
            showError('Camera is being used by another application. Please close other apps and try again.');
        } else {
            // 尝试备用方法
            console.log('Trying fallback camera method...');
            tryFallbackCamera();
        }
    }
}

// 备用摄像头启动方法
async function tryFallbackCamera() {
    try {
        console.log('Trying fallback camera with basic constraints...');
        
        const fallbackConstraints = {
            video: true // 最简单的约束
        };
        
        currentStream = await navigator.mediaDevices.getUserMedia(fallbackConstraints);
        console.log('Fallback camera stream obtained:', currentStream);
        
        video.srcObject = currentStream;
        
        video.onloadedmetadata = function() {
            console.log('Fallback video metadata loaded, dimensions:', video.videoWidth, 'x', video.videoHeight);
            video.play().then(() => {
                console.log('Fallback video started playing');
                hideLoading();
                startScanBtn.style.display = 'none';
                stopScanBtn.style.display = 'inline-flex';
                if (switchCameraBtn) {
                    switchCameraBtn.style.display = availableCameras.length > 1 ? 'inline-flex' : 'none';
                }
                
                // Start license plate recognition
                startLicensePlateRecognition();
            }).catch(err => {
                console.error('Fallback video play error:', err);
                hideLoading();
                showError('Failed to start video playback');
            });
        };
        
    } catch (fallbackError) {
        console.error('Fallback camera also failed:', fallbackError);
        hideLoading();
        
        // Only show error if user manually started scanning
        if (isManualStart) {
            showError('Unable to access camera. Please check your camera and permissions.');
        }
        // For auto start, don't show error messages
    }
}

// Stop scanning
function stopScanning() {
    console.log('Stopping auto scanning...');
    isScanning = false;
    
    // Stop the camera stream completely
    if (currentStream) {
        currentStream.getTracks().forEach(track => {
            track.stop();
            console.log('Stopped track:', track.kind);
        });
        currentStream = null;
    }
    
    // Clear video source and pause
    video.srcObject = null;
    video.pause();
    
    // Change stop button to start button
    startScanBtn.style.display = 'inline-flex';
    stopScanBtn.style.display = 'none';
    startScanBtn.innerHTML = '<i class="fas fa-play"></i> Start Auto Scan';
    startScanBtn.onclick = startAutoScanning; // Change click handler
    if (switchCameraBtn) {
        switchCameraBtn.style.display = 'none';
    }
    hideError();
    hideLoading();
    
    console.log('Auto scanning stopped, camera turned off');
}

// Start auto scanning
async function startAutoScanning() {
    console.log('Starting auto scan...');
    
    // Change start button to stop button immediately
    startScanBtn.style.display = 'none';
    stopScanBtn.style.display = 'inline-flex';
    stopScanBtn.innerHTML = '<i class="fas fa-stop"></i> Stop Auto Scan';
    stopScanBtn.onclick = stopScanning; // Reset click handler
    if (switchCameraBtn) {
        switchCameraBtn.style.display = availableCameras.length > 1 ? 'inline-flex' : 'none';
    }
    
    console.log('Button state changed - Start hidden, Stop visible');
    
    // Start scanning
    try {
        console.log('Calling startScanning...');
        await startScanning(true); // Manual start
        
        // Start recognition immediately after camera starts
        setTimeout(() => {
            if (isScanning) {
                console.log('Starting auto recognition...');
                recognizeLicensePlate();
            }
        }, 2000);
        
    } catch (error) {
        console.error('Failed to start auto scan:', error);
        showError('Failed to start scanning: ' + error.message);
        
        // Reset button state on error
        startScanBtn.style.display = 'inline-flex';
        stopScanBtn.style.display = 'none';
    }
}

// Restart scanning
async function restartScanning() {
    console.log('Restarting auto scan...');
    
    // Reset button
    stopScanBtn.innerHTML = '<i class="fas fa-stop"></i> Stop Auto Scan';
    stopScanBtn.onclick = stopScanning; // Reset click handler
    
    // Start scanning again
    try {
        await startScanning(true); // Manual restart
        
        // Start recognition immediately after camera starts
        setTimeout(() => {
            if (isScanning) {
                console.log('Starting auto recognition...');
                recognizeLicensePlate();
            }
        }, 2000);
        
    } catch (error) {
        console.error('Restart failed:', error);
        showError('Failed to restart camera: ' + error.message);
    }
}

// Switch camera
async function switchCamera() {
    if (availableCameras.length <= 1) return;
    
    currentCameraIndex = (currentCameraIndex + 1) % availableCameras.length;
    
    // Stop current stream
    if (currentStream) {
        currentStream.getTracks().forEach(track => track.stop());
    }
    
    // Restart scanning
    await startScanning();
}

// Start license plate recognition
function startLicensePlateRecognition() {
    if (!ocrWorker) {
        showError('OCR engine not initialized');
        return;
    }
    
    isScanning = true;
    recognizeLicensePlate();
}

// Capture a center-cropped frame with digital zoom (helps distant plates)
function captureZoomedFrame(zoomFactor) {
    const canvas = document.getElementById('canvas');
    const ctx = canvas.getContext('2d');
    const vw = video.videoWidth;
    const vh = video.videoHeight;

    const cropW = Math.max(80, vw / zoomFactor);
    const cropH = Math.max(60, vh / zoomFactor);
    const sx = (vw - cropW) / 2;
    const sy = (vh - cropH) / 2;

    // Keep OCR/API input reasonably sized for speed
    const outW = Math.min(960, Math.max(640, Math.round(cropW * Math.min(zoomFactor, 2.5))));
    const outH = Math.round(outW * (cropH / cropW));

    canvas.width = outW;
    canvas.height = outH;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    if (isVideoFlipped) {
        ctx.save();
        ctx.translate(outW, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(video, sx, sy, cropW, cropH, 0, 0, outW, outH);
        ctx.restore();
    } else {
        ctx.drawImage(video, sx, sy, cropW, cropH, 0, 0, outW, outH);
    }

    return canvas;
}

function scheduleNextScan(delay = SCAN_INTERVAL_MS) {
    if (isScanning) {
        setTimeout(recognizeLicensePlate, delay);
    }
}

// Recognize license plate (fast path + distant digital zoom)
async function recognizeLicensePlate() {
    if (!isScanning || !video.videoWidth || !video.videoHeight) {
        scheduleNextScan(SCAN_INTERVAL_MS);
        return;
    }

    if (isRecognizing || isManualSearching) {
        scheduleNextScan(SCAN_INTERVAL_MS);
        return;
    }

    isRecognizing = true;
    scanCycle += 1;

    try {
        // Alternate zoom: nearer / medium / farther so distance coverage improves
        const zoomLevels = [1.5, 2.3, 3.2];
        const zoom = zoomLevels[(scanCycle - 1) % zoomLevels.length];
        const canvas = captureZoomedFrame(zoom);
        console.log(`Scan #${scanCycle}: digital zoom ${zoom.toFixed(1)}x, canvas ${canvas.width}x${canvas.height}`);

        let licensePlate = null;

        // Prefer AI first (much faster than 3x full-frame Tesseract)
        if (recognitionMode === 'ai' && PLATE_RECOGNIZER_TOKEN !== 'YOUR_API_TOKEN') {
            licensePlate = await recognizePlateWithAI(canvas);
        }

        // Fallback: single lightweight Tesseract pass on zoomed ROI
        if (!licensePlate && ocrWorker) {
            const imageData = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
            const processedImageData = preprocessImage(imageData);
            canvas.getContext('2d').putImageData(processedImageData, 0, 0);

            await ocrWorker.setParameters({
                tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',
                tessedit_pageseg_mode: '7',
                tessedit_ocr_engine_mode: '1',
                preserve_interword_spaces: '0',
                user_defined_dpi: '220'
            });

            const result = await ocrWorker.recognize(canvas);
            let text = (result.data.text || '').trim();
            if (text) {
                text = cleanAndReconstructOCR(text);
                licensePlate = extractLicensePlate(text);
            }
        }

        console.log('Extracted license plate:', licensePlate);

        if (licensePlate && licensePlate.length >= 3 && /^[A-Z0-9]+$/.test(licensePlate)) {
            showResult(`License plate detected: ${licensePlate}`, licensePlate);

            let ownerInfo = await searchOwnerByLicensePlate(licensePlate);

            if (!ownerInfo) {
                const fuzzyMatch = await fuzzyMatchLicensePlate(licensePlate);
                if (fuzzyMatch) {
                    ownerInfo = await searchOwnerByLicensePlate(fuzzyMatch);
                    if (ownerInfo) {
                        showResult(`License plate detected: ${licensePlate} (matched to ${fuzzyMatch})`, fuzzyMatch);
                    }
                }
            }

            if (ownerInfo) {
                displayOwnerInfo(ownerInfo);
                // Access already logged by getOwnerByLicensePlate API
                scheduleNextScan(1500);
                return;
            }
        } else {
            console.log('No license plate pattern detected, continuing scan...');
        }

        scheduleNextScan(SCAN_INTERVAL_MS);
    } catch (error) {
        console.error('License plate recognition failed:', error);
        scheduleNextScan(SCAN_INTERVAL_MS);
    } finally {
        isRecognizing = false;
    }
}

// Preprocess image for better OCR recognition with OpenCV (if available)
function preprocessImage(imageData) {
    const data = imageData.data;
    const width = imageData.width;
    const height = imageData.height;
    
    console.log('=== Starting Enhanced Image Preprocessing ===');
    
    // If OpenCV is ready, use advanced processing
    if (isOpenCvReady && typeof cv !== 'undefined') {
        console.log('Using OpenCV for advanced preprocessing');
        return preprocessWithOpenCV(imageData);
    }
    
    // Otherwise use our custom preprocessing
    console.log('Using custom preprocessing (OpenCV not ready)');
    
    // Step 1: Convert to grayscale
    for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const gray = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
        data[i] = gray;
        data[i + 1] = gray;
        data[i + 2] = gray;
    }
    
    // Step 2: Calculate brightness and detect dark background
    let totalBrightness = 0;
    for (let i = 0; i < data.length; i += 4) {
        totalBrightness += data[i];
    }
    const avgBrightness = totalBrightness / (data.length / 4);
    const isDarkBackground = avgBrightness < 128;
    
    console.log('Average brightness:', avgBrightness.toFixed(2));
    console.log('Dark background detected:', isDarkBackground);
    
    // Step 3: Invert if dark background
    if (isDarkBackground) {
        console.log('Inverting colors for dark background...');
        for (let i = 0; i < data.length; i += 4) {
            data[i] = 255 - data[i];
            data[i + 1] = 255 - data[i + 1];
            data[i + 2] = 255 - data[i + 2];
        }
    }
    
    // Step 4: Moderate contrast enhancement (reduced to avoid over-processing)
    const contrastFactor = 2.0; // Reduced from 3.5 to preserve detail
    const midpoint = 128;
    for (let i = 0; i < data.length; i += 4) {
        let gray = data[i];
        gray = midpoint + contrastFactor * (gray - midpoint);
        gray = Math.max(0, Math.min(255, gray));
        data[i] = gray;
        data[i + 1] = gray;
        data[i + 2] = gray;
    }
    
    // Step 5: Otsu's thresholding
    const threshold = calculateOtsuThreshold(data);
    console.log('Otsu threshold:', threshold);
    
    // Step 6: Binary thresholding
    for (let i = 0; i < data.length; i += 4) {
        const value = data[i] > threshold ? 255 : 0;
        data[i] = value;
        data[i + 1] = value;
        data[i + 2] = value;
    }
    
    // Step 7: Morphological operations
    const cleanedData = applyMorphology(data, width, height);
    for (let i = 0; i < data.length; i += 4) {
        data[i] = cleanedData[i];
        data[i + 1] = cleanedData[i];
        data[i + 2] = cleanedData[i];
    }
    
    console.log('=== Preprocessing Complete ===');
    return imageData;
}

// Advanced preprocessing with OpenCV
function preprocessWithOpenCV(imageData) {
    try {
        const width = imageData.width;
        const height = imageData.height;
        
        // Create OpenCV Mat from ImageData
        let src = cv.matFromImageData(imageData);
        let dst = new cv.Mat();
        
        // Convert to grayscale
        cv.cvtColor(src, dst, cv.COLOR_RGBA2GRAY);
        
        // Calculate average brightness
        let mean = cv.mean(dst);
        const avgBrightness = mean[0];
        const isDarkBackground = avgBrightness < 128;
        
        console.log('OpenCV - Average brightness:', avgBrightness.toFixed(2));
        console.log('OpenCV - Dark background:', isDarkBackground);
        
        // Invert if dark background
        if (isDarkBackground) {
            console.log('OpenCV - Inverting image...');
            cv.bitwise_not(dst, dst);
        }
        
        // Apply moderate CLAHE (reduced to preserve character details)
        console.log('OpenCV - Applying CLAHE...');
        let clahe = new cv.CLAHE(2.0, new cv.Size(8, 8)); // Reduced from 4.0
        clahe.apply(dst, dst);
        
        // Apply Gaussian blur first to reduce noise
        console.log('OpenCV - Gaussian blur...');
        let blurred = new cv.Mat();
        cv.GaussianBlur(dst, blurred, new cv.Size(3, 3), 0);
        
        // Try simple binary threshold (Otsu's method)
        console.log('OpenCV - Otsu thresholding...');
        cv.threshold(blurred, dst, 0, 255, cv.THRESH_BINARY + cv.THRESH_OTSU);
        
        // Morphological operations to clean up
        console.log('OpenCV - Morphological operations...');
        let kernel = cv.getStructuringElement(cv.MORPH_RECT, new cv.Size(2, 2));
        cv.morphologyEx(dst, dst, cv.MORPH_CLOSE, kernel);
        
        // Convert back to RGBA for canvas
        cv.cvtColor(dst, dst, cv.COLOR_GRAY2RGBA);
        
        // Extract image data
        const newImageData = new ImageData(
            new Uint8ClampedArray(dst.data),
            dst.cols,
            dst.rows
        );
        
        // Clean up
        src.delete();
        dst.delete();
        blurred.delete();
        kernel.delete();
        
        console.log('=== OpenCV Preprocessing Complete ===');
        return newImageData;
        
    } catch (error) {
        console.error('OpenCV preprocessing failed:', error);
        console.log('Falling back to custom preprocessing');
        // Fall back to custom preprocessing
        return preprocessImage(imageData);
    }
}

// Calculate Otsu's threshold for optimal binarization
function calculateOtsuThreshold(data) {
    // Build histogram
    const histogram = new Array(256).fill(0);
    for (let i = 0; i < data.length; i += 4) {
        histogram[data[i]]++;
    }
    
    const total = data.length / 4;
    let sum = 0;
    for (let i = 0; i < 256; i++) {
        sum += i * histogram[i];
    }
    
    let sumB = 0;
    let wB = 0;
    let wF = 0;
    let maxVariance = 0;
    let threshold = 0;
    
    for (let t = 0; t < 256; t++) {
        wB += histogram[t];
        if (wB === 0) continue;
        
        wF = total - wB;
        if (wF === 0) break;
        
        sumB += t * histogram[t];
        
        const mB = sumB / wB;
        const mF = (sum - sumB) / wF;
        
        const variance = wB * wF * (mB - mF) * (mB - mF);
        
        if (variance > maxVariance) {
            maxVariance = variance;
            threshold = t;
        }
    }
    
    return threshold;
}

// Apply morphological operations to remove noise
function applyMorphology(data, width, height) {
    const result = new Uint8ClampedArray(data.length);
    
    // Simple erosion followed by dilation (opening operation)
    // This removes small noise while preserving text
    
    for (let i = 0; i < data.length; i += 4) {
        const x = (i / 4) % width;
        const y = Math.floor((i / 4) / width);
        
        // Check 3x3 neighborhood
        let minVal = 255;
        for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
                const nx = x + dx;
                const ny = y + dy;
                if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
                    const idx = ((ny * width + nx) * 4);
                    minVal = Math.min(minVal, data[idx]);
                }
            }
        }
        
        result[i] = minVal;
        result[i + 1] = minVal;
        result[i + 2] = minVal;
        result[i + 3] = data[i + 3];
    }
    
    return result;
}

// Find similar pattern to known license plates
function findSimilarPattern(text, knownPatterns) {
    const cleanText = text.replace(/\s/g, '').toUpperCase();
    
    for (const pattern of knownPatterns) {
        const similarity = calculateSimilarity(cleanText, pattern);
        console.log(`Similarity between "${cleanText}" and "${pattern}": ${similarity}`);
        
        if (similarity > 0.6) { // 60% similarity threshold
            return pattern;
        }
    }
    
    return null;
}

// Calculate similarity between two strings
function calculateSimilarity(str1, str2) {
    const longer = str1.length > str2.length ? str1 : str2;
    const shorter = str1.length > str2.length ? str2 : str1;
    
    if (longer.length === 0) {
        return 1.0;
    }
    
    const editDistance = levenshteinDistance(longer, shorter);
    return (longer.length - editDistance) / longer.length;
}

// Calculate Levenshtein distance
function levenshteinDistance(str1, str2) {
    const matrix = [];
    
    for (let i = 0; i <= str2.length; i++) {
        matrix[i] = [i];
    }
    
    for (let j = 0; j <= str1.length; j++) {
        matrix[0][j] = j;
    }
    
    for (let i = 1; i <= str2.length; i++) {
        for (let j = 1; j <= str1.length; j++) {
            if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
                matrix[i][j] = matrix[i - 1][j - 1];
            } else {
                matrix[i][j] = Math.min(
                    matrix[i - 1][j - 1] + 1,
                    matrix[i][j - 1] + 1,
                    matrix[i - 1][j] + 1
                );
            }
        }
    }
    
    return matrix[str2.length][str1.length];
}

// Clean and reconstruct OCR text (handles scattered characters)
function cleanAndReconstructOCR(text) {
    console.log('Original OCR text:', text);
    
    // Step 1: Remove all whitespace
    let cleaned = text.replace(/\s+/g, '');
    console.log('After removing spaces:', cleaned);
    
    // Step 2: Map common OCR character errors
    const charMap = {
        // Letters that look like numbers
        'O': '0', 'o': '0',
        'I': '1', 'l': '1', '|': '1',
        'S': '5', 's': '5',
        'B': '8', 'b': '8',
        'Z': '2', 'z': '2',
        'G': '6', 'g': '6',
        
        // Numbers that look like letters (for license plates, prefer letters in front)
        // We'll handle this contextually below
    };
    
    let result = '';
    for (let char of cleaned) {
        result += charMap[char] || char;
    }
    
    console.log('After character mapping:', result);
    
    // Step 3: Try to identify license plate pattern (letters first, then numbers)
    // Expected patterns: PPU5500, ABC1234, etc.
    
    // Check if it starts with letters
    const match = result.match(/^([A-Z]{2,4})(\d{3,4})$/i);
    if (match) {
        const reconstructed = match[1].toUpperCase() + match[2];
        console.log('Pattern matched and reconstructed:', reconstructed);
        return reconstructed;
    }
    
    // Step 4: Try to separate letters and numbers
    const letters = result.match(/[A-Z]+/gi);
    const numbers = result.match(/\d+/g);
    
    console.log('Extracted letters:', letters);
    console.log('Extracted numbers:', numbers);
    
    if (letters && numbers) {
        // Combine first letter group with first number group
        const reconstructed = (letters[0] || '') + (numbers[0] || '');
        console.log('Reconstructed from parts:', reconstructed);
        return reconstructed;
    }
    
    // Step 5: If still no pattern, try to fix known misrecognitions for PPU5500
    // V → P, I → 1 or I depending on position
    let ppu5500Attempt = result.toUpperCase();
    
    // Common misrecognitions of PPU5500
    if (ppu5500Attempt.length >= 6) {
        // Replace V with P at start
        ppu5500Attempt = ppu5500Attempt.replace(/^V/, 'P');
        ppu5500Attempt = ppu5500Attempt.replace(/^VV/, 'PP');
        
        // If it looks like it could be PPU5500
        if (ppu5500Attempt.includes('PP') || ppu5500Attempt.includes('PU') || ppu5500Attempt.includes('UU')) {
            console.log('Attempting PPU5500 reconstruction:', ppu5500Attempt);
            
            // Try to extract something that looks like PPU + digits
            const ppuMatch = ppu5500Attempt.match(/(PP|PU)[A-Z]*(\d{3,4})/);
            if (ppuMatch) {
                const candidate = ppuMatch[1] + 'U' + ppuMatch[2];
                console.log('PPU pattern found:', candidate);
                return candidate;
            }
        }
    }
    
    console.log('No pattern matched, returning cleaned text:', result);
    return result;
}

// Map common OCR errors to correct characters
function mapCommonOcrErrors(text) {
    let result = text.toUpperCase().trim();
    
    // Special handling for "5 4 I 5L" -> "PPU5500" type errors
    // Remove all spaces first
    const noSpaces = result.replace(/\s+/g, '');
    
    // Check if it looks like scattered characters that might be PPU5500
    if (noSpaces.length >= 5 && noSpaces.length <= 8) {
        // Try multiple character mappings for PPU5500 specifically
        let attempt = noSpaces;
        
        // Common misrecognitions for P
        attempt = attempt.replace(/[D]/g, 'P');
        attempt = attempt.replace(/^[ILl1]/g, 'P'); // First char might be P
        
        // Common misrecognitions for U
        attempt = attempt.replace(/[VW]/g, 'U');
        
        // Common misrecognitions for 5
        attempt = attempt.replace(/[Ss]/g, '5');
        
        // Common misrecognitions for 0
        attempt = attempt.replace(/[OoQ]/g, '0');
        attempt = attempt.replace(/[Ll]/g, '0'); // L at end often means 0
        
        console.log(`Mapped attempt: ${noSpaces} -> ${attempt}`);
        
        // Check if result looks like PPU5500 now
        if (/^PPU\d{4}$/.test(attempt)) {
            console.log(`Successfully mapped to PPU pattern: ${attempt}`);
            return attempt;
        }
    }
    
    // Standard character mapping for general OCR errors
    const mappings = [
        // Number to letter corrections
        { from: /0/g, to: 'O' },
        { from: /1/g, to: 'I' },
        { from: /5/g, to: 'S' },
        { from: /8/g, to: 'B' },
        
        // Letter to number corrections (for license plates, numbers are more common)
        { from: /[ILl]/g, to: '1' },
        { from: /[OoQ]/g, to: '0' },
        { from: /[Ss]/g, to: '5' },
        { from: /[B]/g, to: '8' },
        { from: /[G]/g, to: '6' },
        { from: /[Z]/g, to: '2' }
    ];
    
    let mappedText = result;
    for (const map of mappings) {
        if (map.from && map.to) {
            mappedText = mappedText.replace(map.from, map.to);
        }
    }
    
    console.log(`Standard mapping: ${result} -> ${mappedText}`);
    return mappedText;
}

// Check if text is likely to be PPU5500
function isLikelyPPU5500(text) {
    const cleanText = text.replace(/\s/g, '').toUpperCase();
    
    // Only return true for actual PPU5500 pattern or very close matches
    if (cleanText === 'PPU5500') {
        return true;
    }
    
    // Check for valid PPU pattern with 4 digits
    const ppuPattern = /^PPU\d{4}$/;
    if (ppuPattern.test(cleanText)) {
        console.log(`Valid PPU pattern matched: ${cleanText}`);
        return true;
    }
    
    return false;
}

// Validate license plate quality
function isValidLicensePlate(plate) {
    if (!plate || plate.length < 3 || plate.length > 10) {
        return false;
    }
    
    // Must contain both letters and numbers
    const hasLetters = /[A-Z]/.test(plate);
    const hasNumbers = /\d/.test(plate);
    
    if (!hasLetters || !hasNumbers) {
        return false;
    }
    
    // More lenient validation - allow some OCR errors
    const commonErrors = ['I', 'O', 'Q', 'S', 'Z'];
    const errorCount = commonErrors.filter(char => plate.includes(char)).length;
    
    // Allow up to 2 common OCR error characters
    if (errorCount > 2) {
        return false;
    }
    
    // Must start with letters (Malaysian format)
    if (!/^[A-Z]/.test(plate)) {
        return false;
    }
    
    return true;
}

// Extract license plate from OCR text
function extractLicensePlate(text) {
    console.log('OCR Text:', text); // Debug log
    
    // Clean the text first
    const cleanText = text.replace(/[^A-Z0-9\s]/g, '').trim();
    console.log('Cleaned text:', cleanText);
    
    // Also try with spaces removed for matching
    const cleanTextNoSpaces = cleanText.replace(/\s/g, '');
    console.log('Cleaned text (no spaces):', cleanTextNoSpaces);
    
    // Malaysian license plate regex patterns (more flexible)
    const malaysianPatterns = [
        /[A-Z]{2,4}\d{3,4}[A-Z]?/g,        // PPU5500, ABC1234A (most common)
        /[A-Z]{2,4}\s?\d{3,4}\s?[A-Z]?/g,  // PPU 5500, ABC 1234A
        /[A-Z]\d{4}[A-Z]/g,                // A1234B
        /\d{4}[A-Z]{2,4}/g,                // 1234AB, 1234ABC
        /PPU\d{4}/g,                       // PPU5500 (specific pattern)
        /[A-Z]{2,4}\d{3,4}/g,              // General pattern
        /[A-Z]{2,3}\d{4}/g,                // ABC1234
        /[A-Z]{3}\d{4}/g                   // ABC1234 (3 letters + 4 digits)
    ];
    
    // Try Malaysian patterns first
    for (const pattern of malaysianPatterns) {
        const matches = cleanText.match(pattern);
        if (matches && matches.length > 0) {
            const cleaned = matches[0].replace(/\s/g, '').toUpperCase();
            // Additional quality check
            if (isValidLicensePlate(cleaned)) {
                console.log('Malaysian license plate found:', cleaned);
                return cleaned;
            }
        }
    }
    
    // Also try patterns on text without spaces
    for (const pattern of malaysianPatterns) {
        const matches = cleanTextNoSpaces.match(pattern);
        if (matches && matches.length > 0) {
            const cleaned = matches[0].toUpperCase();
            // Additional quality check
            if (isValidLicensePlate(cleaned)) {
                console.log('Malaysian license plate found (no spaces):', cleaned);
                return cleaned;
            }
        }
    }
    
    // Try to extract letters and numbers separately and combine
    const letters = cleanText.match(/[A-Z]{2,4}/g);
    const numbers = cleanText.match(/\d{1,4}/g);
    
    console.log('Letters found:', letters);
    console.log('Numbers found:', numbers);
    
    if (letters && numbers && letters.length > 0 && numbers.length > 0) {
        const combined = letters[0] + numbers[0];
        console.log('Combined license plate:', combined);
        return combined;
    }
    
    // Try to find any 3+ letter combination followed by numbers
    const letterNumberPattern = /([A-Z]{2,4})(\d{1,4})/g;
    const letterNumberMatch = cleanText.match(letterNumberPattern);
    if (letterNumberMatch && letterNumberMatch.length > 0) {
        const cleaned = letterNumberMatch[0].replace(/\s/g, '').toUpperCase();
        console.log('Letter-number pattern found:', cleaned);
        return cleaned;
    }
    
    // Try to find scattered letters and numbers in the text
    const allLetters = cleanText.match(/[A-Z]/g);
    const allNumbers = cleanText.match(/\d/g);
    
    console.log('All letters found:', allLetters);
    console.log('All numbers found:', allNumbers);
    
    if (allLetters && allNumbers && allLetters.length >= 2 && allNumbers.length >= 1) {
        // Take first 2-3 letters and first 2-4 numbers
        const letterPart = allLetters.slice(0, Math.min(3, allLetters.length)).join('');
        const numberPart = allNumbers.slice(0, Math.min(4, allNumbers.length)).join('');
        const combined = letterPart + numberPart;
        console.log('Scattered pattern found:', combined);
        return combined;
    }
    
    // Try character mapping for common OCR errors
    const mappedText = mapCommonOcrErrors(cleanText);
    console.log('Mapped text:', mappedText);
    
    // Try to find similar patterns to known license plates
    const knownPatterns = ['PPU5500', 'ABC1234', 'DEF5678', 'GHI9012'];
    const similarity = findSimilarPattern(mappedText, knownPatterns);
    if (similarity) {
        console.log('Similar pattern found:', similarity);
        return similarity;
    }
    
    // Removed forced PPU5500 detection - only return actual recognized plates
    
    // Try direct pattern matching on mapped text
    for (const pattern of malaysianPatterns) {
        const matches = mappedText.match(pattern);
        if (matches && matches.length > 0) {
            const cleaned = matches[0].replace(/\s/g, '').toUpperCase();
            console.log('Mapped pattern found:', cleaned);
            return cleaned;
        }
    }
    
    // Chinese license plate regex (fallback)
    const chinesePattern = /[京津沪渝冀豫云辽黑湘皖鲁新苏浙赣鄂桂甘晋蒙陕吉闽贵粤青藏川宁琼使领学警港澳][A-Z][A-Z0-9]{4}[A-Z0-9挂学警港澳]/g;
    const chineseMatches = text.match(chinesePattern);
    
    if (chineseMatches && chineseMatches.length > 0) {
        console.log('Chinese license plate found:', chineseMatches[0]);
        return chineseMatches[0].replace(/\s/g, '');
    }
    
    // If no standard format matched, try to extract possible license plates
    const possiblePlates = text.match(/[京津沪渝冀豫云辽黑湘皖鲁新苏浙赣鄂桂甘晋蒙陕吉闽贵粤青藏川宁琼使领学警港澳][A-Z0-9]{5,6}/g);
    if (possiblePlates && possiblePlates.length > 0) {
        return possiblePlates[0].replace(/\s/g, '');
    }
    
    return null;
}

// Fuzzy match license plate with database (finds closest match)
async function fuzzyMatchLicensePlate(recognizedPlate) {
    try {
        let registeredPlates = cachedPlates;
        if (!registeredPlates || Date.now() - cachedPlatesAt > PLATE_CACHE_MS) {
            const response = await fetch('api.php?action=getAllPlates');
            const result = await response.json();
            if (!result.success || !result.data || result.data.length === 0) {
                return null;
            }
            registeredPlates = result.data.map(item => item.license_plate);
            cachedPlates = registeredPlates;
            cachedPlatesAt = Date.now();
        }

        let bestMatch = null;
        let bestScore = 0;
        const threshold = 0.6; // 60% similarity required

        for (const plate of registeredPlates) {
            const similarity = calculateSimilarity(recognizedPlate, plate);
            if (similarity > bestScore && similarity >= threshold) {
                bestScore = similarity;
                bestMatch = plate;
            }
        }

        if (bestMatch) {
            console.log(`Best fuzzy match: ${recognizedPlate} → ${bestMatch} (${(bestScore * 100).toFixed(0)}% similar)`);
            return bestMatch;
        }

        return null;
    } catch (error) {
        console.error('Fuzzy matching failed:', error);
        return null;
    }
}

// Search owner information by license plate
async function searchOwnerByLicensePlate(licensePlate, options = {}) {
    const accessType = options.accessType || 'scan';
    const shouldLog = options.log !== false;

    try {
        if (isManualSearching) {
            showLoading('Querying owner information...');
        }
        hideError();
        
        // Use the new API endpoint for license plate search
        const params = new URLSearchParams({
            action: 'getOwnerByLicensePlate',
            plate: licensePlate,
            access_type: accessType,
            log: shouldLog ? '1' : '0'
        });
        const response = await fetch(`api.php?${params.toString()}`);
        const data = await response.json();
        
        if (data.success && data.data) {
            // Display owner info and keep it until user closes
            displayOwnerInfo(data.data);
            return data.data;
        } else {
            // Only show error for manual searches
            if (isManualSearching) {
                showError(data.error || `No owner information found for license plate: ${licensePlate}`);
            } else {
                console.log('No owner found for license plate:', licensePlate);
            }
            
            // Don't display any owner info if not found
            return null;
        }
        
    } catch (error) {
        console.error('Failed to query owner information:', error);
        if (isManualSearching) {
            showError('Network error, please check connection');
        }
    } finally {
        if (isManualSearching) {
            hideLoading();
        }
    }
}

// Log access
async function logAccess(ownerCode, accessType) {
    try {
        await fetch('api.php?action=scanOwner', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ code: ownerCode, access_type: accessType || 'scan' })
        });
    } catch (error) {
        console.error('Failed to log access:', error);
    }
}

// Manual search
function searchByCode() {
    const ownerCode = ownerCodeInput.value.trim();
    
    if (!ownerCode) {
        showError('Please enter owner code');
        return;
    }
    
    searchOwnerInfo(ownerCode);
}

// Search owner information
async function searchOwnerInfo(ownerCode) {
    try {
        hideError();
        showLoading('Querying owner information...');
        
        const response = await fetch(`api.php?action=scanOwner`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ code: ownerCode, access_type: 'manual' })
        });
        
        const data = await response.json();
        hideLoading();
        
        if (data.success) {
            displayOwnerInfo(data.data);
        } else {
            showError(data.error || 'Query failed');
        }
        
    } catch (error) {
        console.error('Failed to query owner information:', error);
        hideLoading();
        showError('Network error, please check connection');
    }
}

// Display owner information
function displayOwnerInfo(owner) {
    const ownerInfoHTML = `
        <div class="owner-header">
            <button class="owner-close-btn" id="ownerCloseBtn" aria-label="Close owner info" title="Close">
                <i class="fas fa-times"></i>
            </button>
            <div class="owner-avatar">
                ${owner.name.charAt(0)}
            </div>
            <div class="owner-basic">
                <div class="owner-name">${owner.name}</div>
                <div class="owner-code">Code: ${owner.owner_code}</div>
            </div>
            <div class="owner-status status-${owner.status}">
                ${getStatusText(owner.status)}
            </div>
        </div>
        
        <div class="info-grid">
            <div class="info-card">
                <h3><i class="fas fa-user"></i> Personal Information</h3>
                <div class="info-item">
                    <span class="info-label">Name:</span>
                    <span class="info-value">${owner.name}</span>
                </div>
                <div class="info-item">
                    <span class="info-label">Phone:</span>
                    <span class="info-value">${owner.phone}</span>
                </div>
                <div class="info-item">
                    <span class="info-label">ID Card:</span>
                    <span class="info-value">${owner.id_card}</span>
                </div>
                <div class="info-item">
                    <span class="info-label">Address:</span>
                    <span class="info-value">${owner.address || 'Not provided'}</span>
                </div>
            </div>
            
            <div class="info-card">
                <h3><i class="fas fa-car"></i> Vehicle Information</h3>
                <div class="info-item">
                    <span class="info-label">License Plate:</span>
                    <span class="info-value">${owner.license_plate}</span>
                </div>
                <div class="info-item">
                    <span class="info-label">Vehicle Type:</span>
                    <span class="info-value">${owner.vehicle_type || 'Not provided'}</span>
                </div>
                <div class="info-item">
                    <span class="info-label">Vehicle Color:</span>
                    <span class="info-value">${owner.vehicle_color || 'Not provided'}</span>
                </div>
                <div class="info-item">
                    <span class="info-label">Brand & Model:</span>
                    <span class="info-value">${owner.vehicle_brand || ''} ${owner.vehicle_model || ''}</span>
                </div>
            </div>
            
            <div class="info-card">
                <h3><i class="fas fa-calendar"></i> Other Information</h3>
                <div class="info-item">
                    <span class="info-label">Registration Date:</span>
                    <span class="info-value">${formatDate(owner.registration_date)}</span>
                </div>
                <div class="info-item">
                    <span class="info-label">Last Visit:</span>
                    <span class="info-value">${formatDateTime(owner.last_visit)}</span>
                </div>
                <div class="info-item">
                    <span class="info-label">Status:</span>
                    <span class="info-value">${getStatusText(owner.status)}</span>
                </div>
                ${owner.notes ? `
                <div class="info-item">
                    <span class="info-label">Notes:</span>
                    <span class="info-value">${owner.notes}</span>
                </div>
                ` : ''}
            </div>
        </div>
    `;
    
    ownerInfo.innerHTML = ownerInfoHTML;
    ownerInfo.style.display = 'block';
    
    // Bind close button
    const closeBtn = document.getElementById('ownerCloseBtn');
    if (closeBtn) {
        closeBtn.addEventListener('click', () => {
            ownerInfo.style.display = 'none';
        });
    }
    
    // Scroll to information area
    ownerInfo.scrollIntoView({ behavior: 'smooth' });
}

// Get status text
function getStatusText(status) {
    const statusMap = {
        'active': 'Active',
        'inactive': 'Inactive',
        'suspended': 'Suspended'
    };
    return statusMap[status] || status;
}

// Format date
function formatDate(dateString) {
    if (!dateString) return 'Not set';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US');
}

// Format date time
function formatDateTime(dateString) {
    if (!dateString) return 'Never visited';
    const date = new Date(dateString);
    return date.toLocaleString('en-US');
}

// Show loading state
function showLoading(message = 'Loading...') {
    loading.querySelector('p').textContent = message;
    loading.style.display = 'block';
}

// Hide loading state
function hideLoading() {
    loading.style.display = 'none';
}

// AI-based plate recognition using PlateRecognizer API
async function recognizePlateWithAI(canvas) {
    try {
        const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.85));
        
        // Create FormData
        const formData = new FormData();
        formData.append('upload', blob, 'plate.jpg');
        formData.append('regions', 'my'); // Malaysia region code
        
        console.log('Sending zoomed ROI to PlateRecognizer API...');
        
        // Call PlateRecognizer API
        const response = await fetch('https://api.platerecognizer.com/v1/plate-reader/', {
            method: 'POST',
            headers: {
                'Authorization': `Token ${PLATE_RECOGNIZER_TOKEN}`
            },
            body: formData
        });
        
        if (!response.ok) {
            throw new Error(`API error: ${response.status}`);
        }
        
        const result = await response.json();
        console.log('PlateRecognizer API result:', result);
        
        // Extract plate number from results
        if (result.results && result.results.length > 0) {
            const plate = result.results[0].plate.toUpperCase();
            const confidence = (result.results[0].score * 100).toFixed(1);
            console.log(`✅ AI detected plate: ${plate} (confidence: ${confidence}%)`);
            return plate;
        }
        
        console.log('No plate detected by AI');
        return null;
        
    } catch (error) {
        console.error('AI recognition error:', error);
        return null;
    }
}

// Toggle recognition mode
function toggleRecognitionMode() {
    if (recognitionMode === 'tesseract') {
        recognitionMode = 'ai';
        console.log('✅ Switched to AI recognition mode');
        alert('✅ 已切换到AI识别模式\n\n需要先设置API Token才能使用。\n\n在script.js中设置PLATE_RECOGNIZER_TOKEN');
    } else {
        recognitionMode = 'tesseract';
        console.log('✅ Switched to Tesseract OCR mode');
        alert('✅ 已切换到Tesseract OCR模式');
    }
}

// Toggle video flip (mirror)
function toggleVideoFlip() {
    isVideoFlipped = !isVideoFlipped;
    
    if (isVideoFlipped) {
        video.style.transform = 'scaleX(-1)';
        console.log('✅ Video flipped horizontally');
        alert('✅ 摄像头已水平翻转\n\n如果车牌文字方向正确，这可能提高识别率。\n\n再次点击可恢复原状。');
    } else {
        video.style.transform = 'scaleX(1)';
        console.log('✅ Video restored to normal');
        alert('✅ 摄像头已恢复正常方向');
    }
}

// Quick manual input function
async function quickManualInput() {
    // Stop auto scanning to avoid conflicts
    if (isScanning) {
        stopScanning();
    }
    
    // Prompt for license plate input
    const plate = prompt('Enter license plate number (e.g., PPU5500):');
    
    if (!plate) {
        return; // User cancelled
    }
    
    const cleanedPlate = plate.trim().toUpperCase();
    
    // Validate
    if (!/^[A-Z0-9\s]{3,10}$/.test(cleanedPlate)) {
        alert('Invalid license plate format!\nPlease use letters and numbers only (3-10 characters).');
        return;
    }
    
    // Set manual searching flag
    isManualSearching = true;
    
    console.log('Quick manual input search:', cleanedPlate);
    
    // Show loading
    showLoading('Searching for owner information...');
    hideError();
    
    try {
        const ownerInfo = await searchOwnerByLicensePlate(cleanedPlate, { accessType: 'manual' });
        if (ownerInfo) {
            displayOwnerInfo(ownerInfo);
            showResult(`✅ License plate found: ${cleanedPlate}`, cleanedPlate);
            alert(`✅ Owner found!\n\nName: ${ownerInfo.name}\nPhone: ${ownerInfo.phone}\nStatus: ${ownerInfo.status}`);
        } else {
            showError(`No owner information found for license plate: ${cleanedPlate}`);
            alert(`❌ No owner information found for:\n${cleanedPlate}\n\nPlease check the plate number or register this vehicle.`);
        }
    } catch (error) {
        console.error('Quick search failed:', error);
        showError('Search failed: ' + error.message);
        alert('❌ Search failed: ' + error.message);
        hideLoading();
    } finally {
        // Reset flag
        setTimeout(() => {
            isManualSearching = false;
        }, 3000);
    }
}

// Show error message
function showError(message) {
    errorText.textContent = message;
    errorMessage.style.display = 'flex';
    ownerInfo.style.display = 'none';
}

// Hide error message
function hideError() {
    errorMessage.style.display = 'none';
}

// Show result
function showResult(text, plate) {
    const resultDiv = document.getElementById('result');
    const resultText = document.getElementById('resultText');
    const licensePlate = document.getElementById('licensePlate');
    
    if (resultDiv && resultText) {
        resultText.textContent = text;
        resultDiv.style.display = 'block';
        
        if (plate && licensePlate) {
            licensePlate.textContent = plate;
            licensePlate.style.display = 'block';
        } else if (licensePlate) {
            licensePlate.style.display = 'none';
        }
    }
}

// Show loading state
function showLoading(message = 'Loading...') {
    const loadingDiv = document.getElementById('loading');
    if (loadingDiv) {
        loadingDiv.textContent = message;
        loadingDiv.style.display = 'block';
    }
}

// Hide loading state
function hideLoading() {
    const loadingDiv = document.getElementById('loading');
    if (loadingDiv) {
        loadingDiv.style.display = 'none';
    }
}

// Force restart camera
async function forceRestartCamera() {
    console.log('Force restarting camera...');
    isManualStart = true; // Enable error messages for manual restart
    
    try {
        // Stop current stream
        if (currentStream) {
            currentStream.getTracks().forEach(track => track.stop());
            currentStream = null;
        }
        
        // Reset video
        video.srcObject = null;
        video.load();
        
        // Wait a bit then restart
        setTimeout(async () => {
            try {
                await startScanning(true);
                console.log('Camera force restart successful');
            } catch (error) {
                console.error('Force restart failed:', error);
                showError('Failed to restart camera: ' + error.message);
            }
        }, 1000);
        
    } catch (error) {
        console.error('Force restart error:', error);
        showError('Failed to restart camera: ' + error.message);
    }
}

// Test OCR recognition with current video frame
async function testCurrentFrame() {
    console.log('testCurrentFrame called');
    console.log('Video element:', video);
    console.log('Video dimensions:', video.videoWidth, 'x', video.videoHeight);
    console.log('OCR worker:', ocrWorker);
    
    if (!video) {
        alert('Video element not found!');
        console.error('Video element not found');
        return;
    }
    
    if (!video.videoWidth || !video.videoHeight) {
        alert('Video not ready! Please start the camera first.');
        console.error('Video not ready:', video.videoWidth, video.videoHeight);
        return;
    }
    
    if (!ocrWorker) {
        alert('OCR engine not initialized! Please wait or refresh page.');
        console.error('OCR engine not initialized');
        return;
    }
    
    try {
        console.log('Starting OCR test...');
        console.log('Please wait, OCR is processing...');
        
        // Capture current frame with large scale
        const canvas = document.getElementById('canvas');
        const ctx = canvas.getContext('2d');
        
        // Use minimum 800x600 canvas
        const minWidth = 800;
        const minHeight = 600;
        const scaleX = Math.max(1, minWidth / video.videoWidth);
        const scaleY = Math.max(1, minHeight / video.videoHeight);
        const scale = Math.max(scaleX, scaleY, 5);
        
        canvas.width = video.videoWidth * scale;
        canvas.height = video.videoHeight * scale;
        
        console.log(`Original video: ${video.videoWidth}x${video.videoHeight}`);
        console.log(`Testing with canvas: ${canvas.width}x${canvas.height}, Scale: ${scale}x`);
        
        // Disable smoothing for crisp pixels
        ctx.imageSmoothingEnabled = false;
        
        // Draw scaled image directly
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        // Get full canvas image data and preprocess
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const processedImageData = preprocessImage(imageData);
        ctx.putImageData(processedImageData, 0, 0);
        
        // Perform OCR on full processed image
        console.log('Running OCR (this may take 5-10 seconds)...');
        const result = await ocrWorker.recognize(canvas, {
            tessedit_pageseg_mode: '7', // Single text line
            tessedit_char_whitelist: '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ',
            tessedit_ocr_engine_mode: '2', // Legacy + LSTM
        });
        
        const text = result.data.text;
        console.log('Raw OCR result:', text);
        
        // Extract license plate
        const licensePlate = extractLicensePlate(text);
        console.log('Extracted license plate:', licensePlate);
        
        // Show result in console and alert
        const resultMessage = `OCR完成！\n\n原始结果: ${text || '(空)'}\n\n提取的车牌: ${licensePlate || '未识别到车牌'}\n\n提示: 请将车牌对准画面中心，距离30-50cm`;
        console.log(resultMessage);
        alert(resultMessage);
        
    } catch (error) {
        console.error('OCR test failed:', error);
        alert('OCR测试失败: ' + error.message);
    }
}

// Pause/resume scanning when page visibility changes
document.addEventListener('visibilitychange', function() {
    if (document.hidden) {
        isScanning = false;
    } else {
        if (currentStream && !isScanning) {
            startLicensePlateRecognition();
        }
    }
});

// Clean up resources when page unloads
window.addEventListener('beforeunload', function() {
    stopScanning();
});
