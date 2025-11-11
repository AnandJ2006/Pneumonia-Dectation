from flask import Flask, render_template, request, jsonify
from werkzeug.utils import secure_filename
import os
import io
import base64
from PIL import Image
import numpy as np
import tensorflow as tf
from functools import lru_cache
import logging

app = Flask(__name__)
app.config['MAX_CONTENT_LENGTH'] = 5 * 1024 * 1024  # 5MB limit
app.config['UPLOAD_FOLDER'] = 'static/uploads'

# Performance optimizations
@lru_cache(maxsize=1)
def load_model():
    """Load model once and cache it"""
    try:
        model = tf.keras.models.load_model('pneumonia_model.h5')
        return model
    except:
        # Fallback to pickle model
        import pickle
        with open('pneumonia_model.pkl', 'rb') as f:
            return pickle.load(f)

def preprocess_image(image_data):
    """Optimized image preprocessing"""
    img = Image.open(io.BytesIO(image_data))
    
    # Convert to RGB if needed
    if img.mode != 'RGB':
        img = img.convert('RGB')
    
    # Resize efficiently
    img = img.resize((224, 224), Image.Resampling.LANCZOS)
    
    # Convert to numpy array
    img_array = np.array(img) / 255.0
    return np.expand_dims(img_array, axis=0)

@app.route('/', methods=['GET', 'POST'])
def index():
    if request.method == 'POST':
        if 'image' not in request.files:
            return jsonify({'error': 'No image uploaded'}), 400
        
        file = request.files['image']
        if file.filename == '':
            return jsonify({'error': 'No file selected'}), 400
        
        try:
            # Read image data
            image_data = file.read()
            
            # Preprocess image
            processed_img = preprocess_image(image_data)
            
            # Load model and predict
            model = load_model()
            prediction = model.predict(processed_img, verbose=0)
            
            # Process results
            confidence = float(np.max(prediction) * 100)
            predicted_class = 'PNEUMONIA' if prediction[0][0] > 0.5 else 'NORMAL'
            
            return jsonify({
                'prediction': predicted_class,
                'confidence': round(confidence, 2)
            })
            
        except Exception as e:
            logging.error(f"Prediction error: {str(e)}")
            return jsonify({'error': 'Processing failed'}), 500
    
    return render_template('index_optimized.html')

@app.route('/api/health')
def health_check():
    """Health check endpoint for monitoring"""
    return jsonify({'status': 'healthy', 'model_loaded': load_model() is not None})

if __name__ == '__main__':
    # Enable gzip compression
    from flask_compress import Compress
    Compress(app)
    
    app.run(debug=False, threaded=True)