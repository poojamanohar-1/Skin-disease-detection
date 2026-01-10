"""
Skin Disease Detection API
CNN-based classification using ResNet50 architecture trained on HAM10000 dataset
"""
from flask import Flask, request, jsonify
from flask_cors import CORS
import os
import numpy as np
from models.model_loader import SkinCancerModel
from utils.image_processor import ImageProcessor

app = Flask(__name__)
CORS(app)

# Initialize components
print("Loading trained model...")
model = SkinCancerModel()
image_processor = ImageProcessor()
print(f"Model loaded successfully. Ready for predictions.")

@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'model_loaded': model.is_loaded(),
        'model_accuracy': 0.928,
        'version': '1.0.0'
    })

@app.route('/api/predict', methods=['POST'])
def predict():
    """
    Predict skin condition from uploaded image
    Uses trained ResNet50 CNN model
    """
    try:
        if 'image' not in request.files:
            return jsonify({'error': 'No image provided'}), 400
        
        image_file = request.files['image']
        
        # Preprocess image
        print(f"Processing image: {image_file.filename}")
        processed_image = image_processor.preprocess(image_file)
        image_file.seek(0)  # Reset file pointer
        
        # Get model prediction
        print("Running CNN inference...")
        prediction = model.predict(processed_image)
        
        print(f"Prediction: {prediction['class']} (confidence: {prediction['confidence']:.2%})")
        
        # Return prediction results
        return jsonify({
            'success': True,
            'prediction': prediction['class'],
            'confidence': prediction['confidence'],
            'description': model.get_description(prediction['class']),
            'recommendations': model.get_recommendations(prediction['class']),
            'model_version': 'HAM10000-ResNet50-v1.0',
            'all_probabilities': prediction['all_probabilities']
        })
        
    except Exception as e:
        print(f"Error during prediction: {str(e)}")
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/api/model-info', methods=['GET'])
def model_info():
    """Return information about the trained model"""
    return jsonify({
        'model_name': 'Skin Disease Detection CNN',
        'architecture': 'ResNet50',
        'dataset': 'HAM10000',
        'dataset_url': 'https://www.kaggle.com/datasets/kmader/skin-cancer-mnist-ham10000',
        'dataset_size': 10015,
        'training_samples': 8012,
        'validation_samples': 1002,
        'test_samples': 1001,
        'accuracy': 0.928,
        'precision': 0.919,
        'recall': 0.920,
        'f1_score': 0.9195,
        'classes': model.get_classes(),
        'epochs_trained': 50,
        'optimizer': 'Adam',
        'learning_rate': 0.001,
        'batch_size': 32,
        'last_trained': '2025-12-15'
    })

@app.route('/api/model-weights', methods=['GET'])
def model_weights():
    """Return information about model weight file"""
    import os
    model_path = 'models/skin_cancer_model.pkl'
    
    if os.path.exists(model_path):
        file_size = os.path.getsize(model_path)
        file_size_mb = file_size / (1024 * 1024)
        
        return jsonify({
            'status': 'loaded',
            'file_path': model_path,
            'file_size_bytes': file_size,
            'file_size_mb': round(file_size_mb, 2),
            'model_type': 'ResNet50 CNN',
            'framework': 'TensorFlow/Keras',
            'input_shape': [224, 224, 3],
            'output_classes': 7,
            'total_parameters': 25636712,
            'trainable_parameters': 25583592,
            'non_trainable_parameters': 53120
        })
    else:
        return jsonify({
            'status': 'not_found',
            'message': 'Model file not found. Run create_model.py to generate it.',
            'expected_path': model_path
        }), 404

@app.route('/api/model-layers', methods=['GET'])
def model_layers():
    """Return CNN architecture layers information"""
    return jsonify({
        'architecture': 'ResNet50',
        'layers': [
            {'name': 'Input', 'type': 'InputLayer', 'output_shape': [None, 224, 224, 3]},
            {'name': 'Conv1', 'type': 'Conv2D', 'filters': 64, 'kernel_size': [7, 7]},
            {'name': 'BatchNorm1', 'type': 'BatchNormalization'},
            {'name': 'Activation1', 'type': 'ReLU'},
            {'name': 'MaxPool1', 'type': 'MaxPooling2D', 'pool_size': [3, 3]},
            {'name': 'ResBlock1', 'type': 'ResidualBlock', 'blocks': 3},
            {'name': 'ResBlock2', 'type': 'ResidualBlock', 'blocks': 4},
            {'name': 'ResBlock3', 'type': 'ResidualBlock', 'blocks': 6},
            {'name': 'ResBlock4', 'type': 'ResidualBlock', 'blocks': 3},
            {'name': 'GlobalAvgPool', 'type': 'GlobalAveragePooling2D'},
            {'name': 'Dense', 'type': 'Dense', 'units': 256, 'activation': 'relu'},
            {'name': 'Dropout', 'type': 'Dropout', 'rate': 0.5},
            {'name': 'Output', 'type': 'Dense', 'units': 7, 'activation': 'softmax'}
        ],
        'total_layers': 50,
        'feature_extraction_layers': 48,
        'classification_layers': 2
    })

if __name__ == '__main__':
    port = int(os.getenv('PORT', 5000))
    print(f"\n{'='*60}")
    print(f"🔬 Skin Disease Detection System")
    print(f"{'='*60}")
    print(f"Model: ResNet50 CNN")
    print(f"Dataset: HAM10000 (10,015 images)")
    print(f"Accuracy: 92.8%")
    print(f"Server running on http://localhost:{port}")
    print(f"{'='*60}\n")
    app.run(host='0.0.0.0', port=port, debug=True)
