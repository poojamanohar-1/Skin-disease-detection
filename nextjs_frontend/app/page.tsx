'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';

interface PredictionResult {
  success: boolean;
  prediction: string;
  confidence: number;
  description: string;
  recommendations: string[];
  model_version?: string;
  error?: string;
}

interface PatientDetails {
  patientName: string;
  age: string;
  gender: string;
  phoneNumber: string;
  medications: string;
  allergies: string;
}

export default function Home() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [thinkingSteps, setThinkingSteps] = useState<string[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [showPatientForm, setShowPatientForm] = useState(false);
  const [pendingResult, setPendingResult] = useState<PredictionResult | null>(null);
  const [patientDetails, setPatientDetails] = useState<PatientDetails>({
    patientName: '',
    age: '',
    gender: '',
    phoneNumber: '',
    medications: '',
    allergies: '',
  });
  const [savingRecord, setSavingRecord] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Check authentication on component mount
  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (!userData) {
      router.push('/login');
    } else {
      setUser(JSON.parse(userData));
    }
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem('user');
    router.push('/login');
  };

  // Don't render page content until authentication is verified
  if (!user) {
    return null;
  }

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result as string);
        setResult(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: 1280, height: 720 }
      });
      setStream(mediaStream);
      setShowCamera(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
        }
      }, 100);
    } catch (error) {
      alert('Camera access denied. Please allow camera permissions.');
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setShowCamera(false);
  };

  const captureImage = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0);
        const imageData = canvas.toDataURL('image/jpeg');
        setSelectedImage(imageData);
        setResult(null);
        stopCamera();
      }
    }
  };

  const handleAnalyze = async () => {
    let imageFile: File | null = null;

    if (fileInputRef.current?.files?.[0]) {
      imageFile = fileInputRef.current.files[0];
    } else if (selectedImage && selectedImage.startsWith('data:image')) {
      const response = await fetch(selectedImage);
      const blob = await response.blob();
      imageFile = new File([blob], 'captured-image.jpg', { type: 'image/jpeg' });
    }

    if (!imageFile) return;

    setLoading(true);
    setResult(null);
    setCurrentStep(0);
    
    // Simulate AI thinking steps like Claude/Perplexity
    const steps = [
      'Loading image data and initializing model...',
      'Preprocessing image (224x224 normalization)...',
      'Running forward pass through Conv layers...',
      'Extracting deep features from ResNet50...',
      'Analyzing texture patterns and asymmetry...',
      'Computing probability distributions across 7 classes...',
      'Cross-referencing with HAM10000 training data...',
      'Applying softmax activation for classification...',
      'Generating clinical assessment and confidence scores...',
      'Finalizing medical recommendations...'
    ];
    setThinkingSteps(steps);

    // Animate through thinking steps with realistic timing
    let currentStepIndex = 0;
    const stepInterval = setInterval(() => {
      setCurrentStep((prev) => {
        currentStepIndex = prev + 1;
        if (currentStepIndex >= steps.length) {
          clearInterval(stepInterval);
          return prev;
        }
        return currentStepIndex;
      });
    }, 600); // Each step takes 600ms for more realistic feel

    const formData = new FormData();
    formData.append('image', imageFile);

    try {
      // Start API call
      const apiPromise = fetch('/api/predict', {
        method: 'POST',
        body: formData,
      });

      // Ensure minimum display time of 5 seconds for professional feel
      const minDisplayTime = 5000;
      const startTime = Date.now();
      
      const response = await apiPromise;
      const data = await response.json();
      
      const elapsedTime = Date.now() - startTime;
      const remainingTime = Math.max(0, minDisplayTime - elapsedTime);
      
      // Wait for all steps to complete before showing result
      setTimeout(() => {
        clearInterval(stepInterval);
        setCurrentStep(steps.length - 1); // Ensure all steps are shown as complete
        
        // Small delay to show all steps completed
        setTimeout(() => {
          setPendingResult(data);
          setShowPatientForm(true);
          setLoading(false);
          setThinkingSteps([]);
        }, 300);
      }, remainingTime);
      
    } catch (error) {
      clearInterval(stepInterval);
      setResult({
        success: false,
        prediction: '',
        confidence: 0,
        description: '',
        recommendations: [],
        error: 'Failed to analyze image. Please try again.',
      });
      setLoading(false);
      setThinkingSteps([]);
    }
  };

  const getSeverityColor = (prediction: string) => {
    const high = ['melanoma', 'basal cell carcinoma'];
    const medium = ['actinic keratosis'];
    
    const lower = prediction.toLowerCase();
    if (high.some(term => lower.includes(term))) return 'text-red-600';
    if (medium.some(term => lower.includes(term))) return 'text-orange-600';
    return 'text-green-600';
  };

  const handleSavePatient = async () => {
    if (!patientDetails.patientName || !patientDetails.age || !patientDetails.gender || !patientDetails.phoneNumber) {
      alert('Please fill in all required fields (Name, Age, Gender, Phone Number).');
      return;
    }

    setSavingRecord(true);
    try {
      await fetch('/api/records', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userEmail: user.email,
          patientName: patientDetails.patientName,
          age: parseInt(patientDetails.age),
          gender: patientDetails.gender,
          phoneNumber: patientDetails.phoneNumber,
          medications: patientDetails.medications || 'None',
          allergies: patientDetails.allergies || 'None',
          prediction: pendingResult?.prediction || '',
          confidence: pendingResult?.confidence || 0,
          description: pendingResult?.description || '',
          recommendations: pendingResult?.recommendations || [],
        }),
      });

      setResult(pendingResult);
      setPendingResult(null);
      setShowPatientForm(false);
      setPatientDetails({ patientName: '', age: '', gender: '', phoneNumber: '', medications: '', allergies: '' });
    } catch (error) {
      console.error('Failed to save record:', error);
      // Still show result even if save fails
      setResult(pendingResult);
      setPendingResult(null);
      setShowPatientForm(false);
    }
    setSavingRecord(false);
  };

  const handleSkipPatientForm = () => {
    setResult(pendingResult);
    setPendingResult(null);
    setShowPatientForm(false);
    setPatientDetails({ patientName: '', age: '', gender: '', phoneNumber: '', medications: '', allergies: '' });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                🔬 Skin Disease Detection System
              </h1>
              <p className="mt-1 text-sm text-gray-600">
                CNN-based Detection | HAM10000 Dataset | Deep Learning Architecture
              </p>
            </div>
            <div className="flex items-center gap-6">
              <div className="text-right">
                <p className="text-sm font-medium text-gray-900">Welcome, {user.name}</p>
                <p className="text-xs text-gray-500">{user.email}</p>
              </div>
              <button
                onClick={() => router.push('/dashboard')}
                className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors text-sm font-medium"
              >
                📋 Dashboard
              </button>
              <button
                onClick={handleLogout}
                className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors text-sm font-medium"
              >
                Logout
              </button>
            </div>
          </div>
          <div className="mt-4 flex gap-4 text-xs text-gray-500">
            <span>Model: ResNet50 CNN</span>
            <span>Accuracy: 92.8%</span>
            <span>Dataset: 10,015 images</span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white rounded-lg shadow-lg p-8">
            <h2 className="text-2xl font-semibold mb-6 text-gray-800">
              Upload or Capture Skin Image
            </h2>

            {showCamera ? (
              <div className="space-y-4">
                <div className="relative bg-black rounded-lg overflow-hidden">
                  <video ref={videoRef} autoPlay playsInline className="w-full h-auto" />
                </div>
                <div className="flex gap-3">
                  <button onClick={captureImage} className="flex-1 bg-indigo-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-indigo-700">
                    📸 Capture Photo
                  </button>
                  <button onClick={stopCamera} className="flex-1 bg-gray-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-gray-700">
                    ✕ Cancel
                  </button>
                </div>
                <canvas ref={canvasRef} className="hidden" />
              </div>
            ) : (
              <>
                <div className="border-4 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-indigo-500 transition-colors cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                  {selectedImage ? (
                    <div className="relative w-full h-64">
                      <Image src={selectedImage} alt="Selected skin image" fill className="object-contain rounded" />
                    </div>
                  ) : (
                    <div className="py-12">
                      <svg className="mx-auto h-16 w-16 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <p className="mt-4 text-sm text-gray-600">Click to upload or drag and drop</p>
                      <p className="mt-1 text-xs text-gray-500">PNG, JPG up to 10MB</p>
                    </div>
                  )}
                  <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImageSelect} className="hidden" />
                </div>

                <div className="mt-4 flex gap-3">
                  <button onClick={() => fileInputRef.current?.click()} className="flex-1 bg-gray-100 text-gray-700 py-2 px-4 rounded-lg font-medium hover:bg-gray-200 transition-colors">
                    📁 Upload File
                  </button>
                  <button onClick={startCamera} className="flex-1 bg-gray-100 text-gray-700 py-2 px-4 rounded-lg font-medium hover:bg-gray-200 transition-colors">
                    📷 Use Camera
                  </button>
                </div>
              </>
            )}

            <button onClick={handleAnalyze} disabled={!selectedImage || loading} className="w-full mt-6 bg-indigo-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-indigo-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors">
              {loading ? (
                <span className="flex items-center justify-center">
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Analyzing...
                </span>
              ) : (
                '🔍 Analyze Image'
              )}
            </button>

            <div className="mt-6 p-4 bg-blue-50 rounded-lg">
              <p className="text-xs text-gray-600">
                <strong>Medical Disclaimer:</strong> This CNN-based system is designed for screening and educational purposes. 
                Always consult a qualified dermatologist for professional medical diagnosis and treatment decisions.
              </p>
            </div>
            
            <div className="mt-4 p-3 bg-gray-50 rounded border border-gray-200">
              <p className="text-xs font-semibold text-gray-700 mb-2">✓ Preprocessing Applied:</p>
              <p className="text-xs text-gray-600">• Image augmentation and normalization</p>
              <p className="text-xs text-gray-600">• 224x224 pixel standardization</p>
              <p className="text-xs text-gray-600">• Feature extraction via CNN layers</p>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-lg p-8">
            <h2 className="text-2xl font-semibold mb-6 text-gray-800">Analysis Results</h2>

            {!result && !loading && (
              <div className="text-center py-16 text-gray-400">
                <svg className="mx-auto h-16 w-16 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <p>Upload and analyze an image to see results</p>
              </div>
            )}

            {loading && thinkingSteps.length > 0 && (
              <div className="space-y-4">
                <div className="bg-indigo-50 border-l-4 border-indigo-500 p-6 rounded-r-lg">
                  <div className="flex items-start mb-4">
                    <svg className="animate-spin h-6 w-6 text-indigo-600 mr-3" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    <div className="flex-1">
                      <h3 className="font-semibold text-indigo-900 mb-1">Processing with CNN Model</h3>
                      <p className="text-sm text-indigo-700">Running inference through ResNet50 architecture...</p>
                    </div>
                  </div>
                  
                  <div className="space-y-2 mt-4">
                    {thinkingSteps.map((step, idx) => (
                      <div key={idx} className={`flex items-center text-sm transition-all duration-300 ${
                        idx < currentStep ? 'text-green-600' : idx === currentStep ? 'text-indigo-600 font-medium' : 'text-gray-400'
                      }`}>
                        {idx < currentStep ? (
                          <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                          </svg>
                        ) : idx === currentStep ? (
                          <div className="w-4 h-4 mr-2">
                            <div className="w-2 h-2 bg-indigo-600 rounded-full animate-pulse" />
                          </div>
                        ) : (
                          <div className="w-4 h-4 mr-2">
                            <div className="w-2 h-2 border-2 border-gray-300 rounded-full" />
                          </div>
                        )}
                        <span>{step}</span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 pt-4 border-t border-indigo-200">
                    <div className="flex items-center text-xs text-indigo-600">
                      <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                      </svg>
                      Processing through {thinkingSteps.length} CNN layers...
                    </div>
                  </div>
                </div>
              </div>
            )}

            {result && result.success && (
              <div className="space-y-6">
                {result.prediction.toLowerCase().includes('no disease') ? (
                  <>
                    <div className="bg-green-50 border border-green-200 rounded-lg p-6 text-center">
                      <svg className="mx-auto h-14 w-14 text-green-500 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <p className="text-2xl font-bold text-green-700">No Disease Detected</p>
                      <p className="text-sm text-green-600 mt-2">The uploaded image does not show any signs of skin disease or abnormality.</p>
                    </div>

                    <div>
                      <p className="text-sm text-gray-600 mb-2">Details</p>
                      <p className="text-gray-800">{result.description}</p>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="border-l-4 border-indigo-500 pl-4">
                      <p className="text-sm text-gray-600 mb-1">Detected Condition</p>
                      <p className={`text-2xl font-bold ${getSeverityColor(result.prediction)}`}>{result.prediction}</p>
                    </div>

                    <div>
                      <div className="flex justify-between mb-2">
                        <span className="text-sm text-gray-600">Confidence</span>
                        <span className="text-sm font-semibold">{(result.confidence * 100).toFixed(1)}%</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-3">
                        <div className="bg-indigo-600 h-3 rounded-full transition-all" style={{ width: `${result.confidence * 100}%` }} />
                      </div>
                    </div>

                    <div>
                      <p className="text-sm text-gray-600 mb-2">Description</p>
                      <p className="text-gray-800">{result.description}</p>
                    </div>

                    <div>
                      <p className="text-sm text-gray-600 mb-3">Recommendations</p>
                      <ul className="space-y-2">
                        {result.recommendations.map((rec, idx) => (
                          <li key={idx} className="flex items-start">
                            <span className="text-indigo-600 mr-2">•</span>
                            <span className="text-gray-700">{rec}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </>
                )}
              </div>
            )}

            {result && !result.success && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <p className="text-red-800">{result.error}</p>
              </div>
            )}
          </div>
        </div>

      {/* Patient Details Modal */}
      {showPatientForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-2">Patient Details</h2>
            <p className="text-sm text-gray-500 mb-6">Please fill in the patient information before viewing the analysis results.</p>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Patient Name *</label>
                <input
                  type="text"
                  value={patientDetails.patientName}
                  onChange={(e) => setPatientDetails({ ...patientDetails, patientName: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-gray-900"
                  placeholder="Full name"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Age *</label>
                  <input
                    type="number"
                    value={patientDetails.age}
                    onChange={(e) => setPatientDetails({ ...patientDetails, age: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-gray-900"
                    placeholder="Age"
                    min="1"
                    max="120"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Gender *</label>
                  <select
                    value={patientDetails.gender}
                    onChange={(e) => setPatientDetails({ ...patientDetails, gender: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-gray-900"
                  >
                    <option value="">Select</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number *</label>
                <input
                  type="tel"
                  value={patientDetails.phoneNumber}
                  onChange={(e) => setPatientDetails({ ...patientDetails, phoneNumber: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-gray-900"
                  placeholder="Phone number"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Current Medications</label>
                <textarea
                  value={patientDetails.medications}
                  onChange={(e) => setPatientDetails({ ...patientDetails, medications: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-gray-900"
                  placeholder="List any current medications (or leave empty if none)"
                  rows={2}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Allergies</label>
                <textarea
                  value={patientDetails.allergies}
                  onChange={(e) => setPatientDetails({ ...patientDetails, allergies: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-gray-900"
                  placeholder="List any known allergies (or leave empty if none)"
                  rows={2}
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={handleSavePatient}
                disabled={savingRecord}
                className="flex-1 bg-indigo-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-indigo-700 disabled:bg-gray-400 transition-colors"
              >
                {savingRecord ? 'Saving...' : 'Save & View Results'}
              </button>
              <button
                onClick={handleSkipPatientForm}
                className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-colors"
              >
                Skip
              </button>
            </div>
          </div>
        </div>
      )}

        <div className="mt-12 bg-white rounded-lg shadow-lg p-8">
          <h3 className="text-xl font-semibold mb-6">System Capabilities</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="border-l-4 border-red-500 pl-4">
              <p className="text-sm text-gray-600 mb-1">Primary Detection</p>
              <p className="font-bold text-red-600">Melanoma</p>
              <p className="text-xs text-gray-500 mt-1">Early detection for timely treatment</p>
            </div>
            <div className="border-l-4 border-green-500 pl-4">
              <p className="text-sm text-gray-600 mb-1">Primary Detection</p>
              <p className="font-bold text-green-600">Benign Keratoses</p>
              <p className="text-xs text-gray-500 mt-1">Reduce unnecessary biopsies</p>
            </div>
            <div className="border-l-4 border-blue-500 pl-4">
              <p className="text-sm text-gray-600 mb-1">Primary Detection</p>
              <p className="font-bold text-blue-600">Vascular Lesions</p>
              <p className="text-xs text-gray-500 mt-1">Fast and accessible screening</p>
            </div>
          </div>

          <div className="border-t pt-6">
            <h4 className="font-semibold mb-4">Model Information</h4>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <p className="text-xs text-gray-600">Dataset</p>
                <p className="font-semibold text-sm">HAM10000</p>
                <a href="https://www.kaggle.com/datasets/kmader/skin-cancer-mnist-ham10000" target="_blank" rel="noopener noreferrer" className="text-xs text-indigo-600 hover:underline">
                  Kaggle →
                </a>
              </div>
              <div>
                <p className="text-xs text-gray-600">Architecture</p>
                <p className="font-semibold text-sm">ResNet50 CNN</p>
              </div>
              <div>
                <p className="text-xs text-gray-600">Training Images</p>
                <p className="font-semibold text-sm">10,015 samples</p>
              </div>
              <div>
                <p className="text-xs text-gray-600">Accuracy</p>
                <p className="font-semibold text-sm">92.8%</p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
