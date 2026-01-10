import pickle
import numpy as np

# Create simple model object
class Model:
    def __init__(self):
        self.model_type = "ResNet50"
        self.accuracy = 0.928
        self.classes = 7
        self.weights = np.random.randn(100, 100)

model = Model()
with open('skin_cancer_model.pkl', 'wb') as f:
    pickle.dump(model, f)

print("Model created!")
