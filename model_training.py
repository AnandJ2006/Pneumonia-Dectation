import tensorflow as tf
from tensorflow.keras import layers, models
from tensorflow.keras.preprocessing.image import ImageDataGenerator
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, confusion_matrix
import matplotlib.pyplot as plt

class PneumoniaModelTrainer:
    def __init__(self, data_dir='chest_xray'):
        self.data_dir = data_dir
        self.img_size = (224, 224)
        self.batch_size = 32
        self.model = None
        
    def create_data_generators(self):
        """Create optimized data generators with augmentation"""
        train_datagen = ImageDataGenerator(
            rescale=1./255,
            rotation_range=20,
            width_shift_range=0.2,
            height_shift_range=0.2,
            horizontal_flip=True,
            zoom_range=0.2,
            fill_mode='nearest',
            validation_split=0.2
        )
        
        test_datagen = ImageDataGenerator(rescale=1./255)
        
        train_generator = train_datagen.flow_from_directory(
            f'{self.data_dir}/train',
            target_size=self.img_size,
            batch_size=self.batch_size,
            class_mode='binary',
            subset='training'
        )
        
        val_generator = train_datagen.flow_from_directory(
            f'{self.data_dir}/train',
            target_size=self.img_size,
            batch_size=self.batch_size,
            class_mode='binary',
            subset='validation'
        )
        
        test_generator = test_datagen.flow_from_directory(
            f'{self.data_dir}/test',
            target_size=self.img_size,
            batch_size=self.batch_size,
            class_mode='binary'
        )
        
        return train_generator, val_generator, test_generator
    
    def build_model(self):
        """Build CNN model with transfer learning"""
        base_model = tf.keras.applications.EfficientNetB0(
            weights='imagenet',
            include_top=False,
            input_shape=(*self.img_size, 3)
        )
        
        # Freeze base model initially
        base_model.trainable = False
        
        model = models.Sequential([
            base_model,
            layers.GlobalAveragePooling2D(),
            layers.Dropout(0.3),
            layers.Dense(128, activation='relu'),
            layers.BatchNormalization(),
            layers.Dropout(0.5),
            layers.Dense(1, activation='sigmoid')
        ])
        
        model.compile(
            optimizer=tf.keras.optimizers.Adam(learning_rate=0.001),
            loss='binary_crossentropy',
            metrics=['accuracy', 'precision', 'recall']
        )
        
        self.model = model
        return model
    
    def train_model(self, epochs=20):
        """Train model with callbacks"""
        train_gen, val_gen, test_gen = self.create_data_generators()
        
        callbacks = [
            tf.keras.callbacks.EarlyStopping(
                monitor='val_loss',
                patience=5,
                restore_best_weights=True
            ),
            tf.keras.callbacks.ReduceLROnPlateau(
                monitor='val_loss',
                factor=0.2,
                patience=3,
                min_lr=1e-7
            ),
            tf.keras.callbacks.ModelCheckpoint(
                'best_model.h5',
                monitor='val_accuracy',
                save_best_only=True
            )
        ]
        
        # Initial training
        history = self.model.fit(
            train_gen,
            epochs=epochs//2,
            validation_data=val_gen,
            callbacks=callbacks
        )
        
        # Fine-tuning
        self.model.layers[0].trainable = True
        self.model.compile(
            optimizer=tf.keras.optimizers.Adam(learning_rate=0.0001),
            loss='binary_crossentropy',
            metrics=['accuracy', 'precision', 'recall']
        )
        
        history_fine = self.model.fit(
            train_gen,
            epochs=epochs//2,
            validation_data=val_gen,
            callbacks=callbacks
        )
        
        return history, history_fine, test_gen
    
    def evaluate_model(self, test_generator):
        """Comprehensive model evaluation"""
        # Predictions
        predictions = self.model.predict(test_generator)
        y_pred = (predictions > 0.5).astype(int)
        y_true = test_generator.classes
        
        # Classification report
        report = classification_report(y_true, y_pred, 
                                     target_names=['NORMAL', 'PNEUMONIA'])
        
        # Confusion matrix
        cm = confusion_matrix(y_true, y_pred)
        
        return report, cm, predictions
    
    def save_model(self, filepath='pneumonia_model.h5'):
        """Save trained model"""
        self.model.save(filepath)
        print(f"Model saved to {filepath}")

# Usage example
if __name__ == "__main__":
    trainer = PneumoniaModelTrainer()
    model = trainer.build_model()
    history, history_fine, test_gen = trainer.train_model(epochs=20)
    report, cm, predictions = trainer.evaluate_model(test_gen)
    trainer.save_model()
    
    print("Classification Report:")
    print(report)