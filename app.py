from flask import Flask, render_template, request
from fastai.vision.all import load_learner, PILImage

app = Flask(__name__)
model_path = 'pneumonia_model.pkl'
learn = load_learner(model_path)

@app.route('/', methods=['GET', 'POST'])
def index():
        if request.method == 'POST':
            if 'image' not in request.files:
                return render_template('index.html', error="No image uploaded.")
            file = request.files['image']
            try:
                img = PILImage.create(file)
                pred, pred_idx, probs = learn.predict(img)
                confidence = round(probs[pred_idx].item() * 100, 2)
                return render_template('index.html', prediction=pred, confidence=confidence)
            except Exception as e:
                return render_template('index.html', error=f"Prediction error: {str(e)}")
        return render_template('index.html')
@app.route('/about')
def about():
        return render_template('about.html')

@app.route('/contact')
def contact():
        return render_template('contact.html')
        
if __name__ == '__main__':
        app.run(debug=True)
