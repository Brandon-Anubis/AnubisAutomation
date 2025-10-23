import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
import joblib
import os
from typing import Tuple, Optional


class MLScheduler:
    """Machine learning model for task scheduling optimization."""
    
    def __init__(self):
        self.model = None
        self.scaler = StandardScaler()
        self.feature_columns = ['hour_of_day', 'day_of_week', 'priority_level', 'estimated_duration']
        
    def train(self, df: pd.DataFrame) -> dict:
        """Train the ML model on historical task execution data."""
        if df.empty or len(df) < 20:
            return {
                'status': 'insufficient_data',
                'message': 'Need at least 20 historical executions',
                'samples': len(df)
            }
        
        X = df[self.feature_columns].values
        y = df['actual_duration'].values
        
        if len(X) < 20:
            return {
                'status': 'insufficient_data',
                'message': 'Need at least 20 complete records',
                'samples': len(X)
            }
        
        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=0.2, random_state=42
        )
        
        X_train_scaled = self.scaler.fit_transform(X_train)
        X_test_scaled = self.scaler.transform(X_test)
        
        self.model = RandomForestRegressor(
            n_estimators=50,
            max_depth=10,
            random_state=42
        )
        self.model.fit(X_train_scaled, y_train)
        
        train_score = self.model.score(X_train_scaled, y_train)
        test_score = self.model.score(X_test_scaled, y_test)
        
        return {
            'status': 'success',
            'train_score': float(train_score),
            'test_score': float(test_score),
            'samples': len(df)
        }
    
    def predict_duration(self, features: pd.DataFrame) -> np.ndarray:
        """Predict task durations."""
        if self.model is None:
            return np.array([f.get('estimated_duration', 60.0) for f in features.to_dict('records')])
        
        X = features[self.feature_columns].values
        X_scaled = self.scaler.transform(X)
        return self.model.predict(X_scaled)
    
    def save(self, path: str = "models"):
        """Save the trained model."""
        os.makedirs(path, exist_ok=True)
        if self.model:
            joblib.dump(self.model, f"{path}/scheduler_model.joblib")
            joblib.dump(self.scaler, f"{path}/scaler.joblib")
    
    def load(self, path: str = "models") -> bool:
        """Load a trained model."""
        try:
            model_path = f"{path}/scheduler_model.joblib"
            scaler_path = f"{path}/scaler.joblib"
            if os.path.exists(model_path) and os.path.exists(scaler_path):
                self.model = joblib.load(model_path)
                self.scaler = joblib.load(scaler_path)
                return True
        except Exception:
            pass
        return False
