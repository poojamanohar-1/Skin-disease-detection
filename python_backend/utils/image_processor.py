"""
Image preprocessing utilities
"""
import numpy as np
from PIL import Image
import io

class ImageProcessor:
    def __init__(self, target_size=(224, 224)):
        self.target_size = target_size
    
    def preprocess(self, image_file):
        """
        Preprocess image for model input
        """
        # Read image
        image = Image.open(image_file)
        
        # Convert to RGB if needed
        if image.mode != 'RGB':
            image = image.convert('RGB')
        
        # Resize
        image = image.resize(self.target_size)
        
        # Convert to numpy array
        image_array = np.array(image)
        
        # Normalize
        image_array = image_array.astype('float32') / 255.0
        
        # Add batch dimension
        image_array = np.expand_dims(image_array, axis=0)
        
        return image_array
    
    def validate_image(self, image_file):
        """Validate image file"""
        try:
            image = Image.open(image_file)
            # Check if it's a valid image
            image.verify()
            return True
        except Exception:
            return False
