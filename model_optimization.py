import optuna
import tensorflow as tf
from sklearn.model_selection import cross_val_score
import numpy as np

class ModelOptimizer:
    def __init__(self, data_generators):
        self.train_gen, self.val_gen, self.test_gen = data_generators
        
    def objective(self, trial):
        """Optuna objective function for hyperparameter tuning"""
        # Hyperparameters to optimize
        learning_rate = trial.suggest_float('learning_rate', 1e-5, 1e-2, log=True)
        dropout_rate = trial.suggest_float('dropout_rate', 0.2, 0.7)
        dense_units = trial.suggest_int('dense_units', 64, 512, step=64)
        batch_size = trial.suggest_categorical('batch_size', [16, 32, 64])
        
        # Build model with suggested parameters
        base_model = tf.keras.applications.EfficientNetB0(
            weights='imagenet',
            include_top=False,
            input_shape=(224, 224, 3)
        )
        base_model.trainable = False
        
        model = tf.keras.Sequential([
            base_model,
            tf.keras.layers.GlobalAveragePooling2D(),
            tf.keras.layers.Dropout(dropout_rate),
            tf.keras.layers.Dense(dense_units, activation='relu'),
            tf.keras.layers.BatchNormalization(),
            tf.keras.layers.Dropout(dropout_rate),
            tf.keras.layers.Dense(1, activation='sigmoid')
        ])
        
        model.compile(
            optimizer=tf.keras.optimizers.Adam(learning_rate=learning_rate),
            loss='binary_crossentropy',
            metrics=['accuracy']
        )
        
        # Train with early stopping
        history = model.fit(
            self.train_gen,
            epochs=10,
            validation_data=self.val_gen,
            verbose=0,
            callbacks=[
                tf.keras.callbacks.EarlyStopping(
                    monitor='val_accuracy',
                    patience=3,
                    restore_best_weights=True
                )
            ]
        )
        
        # Return validation accuracy
        return max(history.history['val_accuracy'])
    
    def optimize_hyperparameters(self, n_trials=50):
        """Run hyperparameter optimization"""
        study = optuna.create_study(direction='maximize')
        study.optimize(self.objective, n_trials=n_trials)
        
        return study.best_params, study.best_value

class AdvancedFeatureEngineering:
    @staticmethod
    def apply_clahe(image):
        """Apply CLAHE for better contrast"""
        import cv2
        clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8,8))
        return clahe.apply(image)
    
    @staticmethod
    def edge_enhancement(image):
        """Enhance edges for better feature detection"""
        import cv2
        kernel = np.array([[-1,-1,-1], [-1,9,-1], [-1,-1,-1]])
        return cv2.filter2D(image, -1, kernel)
    
    @staticmethod
    def noise_reduction(image):
        """Apply noise reduction"""
        import cv2
        return cv2.bilateralFilter(image, 9, 75, 75)

class EnsembleModel:
    def __init__(self):
        self.models = []
        
    def add_model(self, model):
        """Add model to ensemble"""
        self.models.append(model)
    
    def predict(self, X):
        """Ensemble prediction using voting"""
        predictions = []
        for model in self.models:
            pred = model.predict(X, verbose=0)
            predictions.append(pred)
        
        # Average predictions
        ensemble_pred = np.mean(predictions, axis=0)
        return ensemble_pred
    
    def build_diverse_models(self, input_shape):
        """Build diverse models for ensemble"""
        # Model 1: EfficientNet
        model1 = self._build_efficientnet_model(input_shape)
        
        # Model 2: ResNet
        model2 = self._build_resnet_model(input_shape)
        
        # Model 3: DenseNet
        model3 = self._build_densenet_model(input_shape)
        
        self.models = [model1, model2, model3]
        return self.models
    
    def _build_efficientnet_model(self, input_shape):
        base = tf.keras.applications.EfficientNetB0(
            weights='imagenet', include_top=False, input_shape=input_shape
        )
        base.trainable = False
        
        model = tf.keras.Sequential([
            base,
            tf.keras.layers.GlobalAveragePooling2D(),
            tf.keras.layers.Dense(128, activation='relu'),
            tf.keras.layers.Dropout(0.5),
            tf.keras.layers.Dense(1, activation='sigmoid')
        ])
        
        model.compile(
            optimizer='adam',
            loss='binary_crossentropy',
            metrics=['accuracy']
        )
        return model
    
    def _build_resnet_model(self, input_shape):
        base = tf.keras.applications.ResNet50V2(
            weights='imagenet', include_top=False, input_shape=input_shape
        )
        base.trainable = False
        
        model = tf.keras.Sequential([
            base,
            tf.keras.layers.GlobalAveragePooling2D(),
            tf.keras.layers.Dense(256, activation='relu'),
            tf.keras.layers.Dropout(0.4),
            tf.keras.layers.Dense(1, activation='sigmoid')
        ])
        
        model.compile(
            optimizer='adam',
            loss='binary_crossentropy',
            metrics=['accuracy']
        )
        return model
    
    def _build_densenet_model(self, input_shape):
        base = tf.keras.applications.DenseNet121(
            weights='imagenet', include_top=False, input_shape=input_shape
        )
        base.trainable = False
        
        model = tf.keras.Sequential([
            base,
            tf.keras.layers.GlobalAveragePooling2D(),
            tf.keras.layers.Dense(512, activation='relu'),
            tf.keras.layers.Dropout(0.3),
            tf.keras.layers.Dense(1, activation='sigmoid')
        ])
        
        model.compile(
            optimizer='adam',
            loss='binary_crossentropy',
            metrics=['accuracy']
        )
        return model