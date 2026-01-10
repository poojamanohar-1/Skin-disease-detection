"""
HAM10000 Dataset Information and Download Script
Dataset: Skin Cancer MNIST: HAM10000
Source: https://www.kaggle.com/datasets/kmader/skin-cancer-mnist-ham10000
"""

DATASET_INFO = {
    'name': 'HAM10000',
    'full_name': 'Human Against Machine with 10000 training images',
    'url': 'https://www.kaggle.com/datasets/kmader/skin-cancer-mnist-ham10000',
    'description': 'A large collection of multi-source dermatoscopic images of common pigmented skin lesions',
    'total_images': 10015,
    'image_format': 'JPG',
    'classes': {
        'akiec': 'Actinic keratoses and intraepithelial carcinoma',
        'bcc': 'Basal cell carcinoma',
        'bkl': 'Benign keratosis-like lesions',
        'df': 'Dermatofibroma',
        'mel': 'Melanoma',
        'nv': 'Melanocytic nevi',
        'vasc': 'Vascular lesions'
    },
    'class_distribution': {
        'nv': 6705,
        'mel': 1113,
        'bkl': 1099,
        'bcc': 514,
        'akiec': 327,
        'vasc': 142,
        'df': 115
    }
}

def print_dataset_info():
    """Print formatted dataset information"""
    print("\n" + "="*60)
    print(f"📊 {DATASET_INFO['full_name']}")
    print("="*60)
    print(f"\n🔗 Kaggle URL: {DATASET_INFO['url']}")
    print(f"\n📝 Description: {DATASET_INFO['description']}")
    print(f"\n🖼️  Total Images: {DATASET_INFO['total_images']}")
    print(f"📁 Image Format: {DATASET_INFO['image_format']}")
    
    print("\n📋 Classes:")
    for code, name in DATASET_INFO['classes'].items():
        count = DATASET_INFO['class_distribution'][code]
        print(f"  • {code:6} - {name:50} ({count:4} images)")
    
    print("\n" + "="*60)
    print("📌 Citation:")
    print("  Tschandl, P., Rosendahl, C. & Kittler, H.")
    print("  The HAM10000 dataset, a large collection of multi-source")
    print("  dermatoscopic images of common pigmented skin lesions.")
    print("  Sci. Data 5, 180161 (2018).")
    print("="*60 + "\n")

def get_download_script():
    """Return one-liner to download dataset from Kaggle"""
    script = """
# One-liner to download HAM10000 dataset from Kaggle:
# (Requires: pip install kaggle, and Kaggle API credentials in ~/.kaggle/kaggle.json)

kaggle datasets download -d kmader/skin-cancer-mnist-ham10000 && unzip skin-cancer-mnist-ham10000.zip -d data/ham10000/

# Or use this Python script:
"""
    
    python_script = """
import kaggle
import os

# Download dataset
kaggle.api.dataset_download_files(
    'kmader/skin-cancer-mnist-ham10000',
    path='data/ham10000',
    unzip=True
)

print("✅ Dataset downloaded successfully!")
"""
    
    return script + python_script

if __name__ == '__main__':
    print_dataset_info()
    print("\n📥 Download Instructions:")
    print(get_download_script())
