from pathlib import Path
import json, joblib, numpy as np
from flask import Flask, request, jsonify, send_from_directory
import Hotel_Random_Forest as rf
ROOT=Path(__file__).resolve().parent
app=Flask(__name__,static_folder=None)
def create_app():
    data=rf.load_data(ROOT/'hotel_dataset.xlsx')
    models=joblib.load(ROOT/'models.joblib')
    metrics=json.loads((ROOT/'metrics.json').read_text())
    predictions={k:dict(zip(map(str,data.index),map(float,m.predict(data[rf.FEATURES])))) for k,m in models.items()}
    @app.get('/api/metrics')
    def scores(): return jsonify(metrics)
    @app.post('/api/predict')
    def predict():
        body=request.get_json(silent=True) or {}; ids=body.get('hotels'); model=body.get('model','Random Forest')
        if not isinstance(ids,list) or model not in predictions: return jsonify(error='Invalid request'),400
        if any(not isinstance(i,str) or i not in predictions[model] for i in ids): return jsonify(error='Unknown hotel'),400
        values=[predictions[model][i] for i in ids]
        if any(not np.isfinite(v) or v<=0 for v in values): return jsonify(error='Invalid model prediction'),422
        return jsonify(prices=values,model=model,comparison={k:[v[i] for i in ids] for k,v in predictions.items()})
    @app.get('/')
    def home(): return send_from_directory(ROOT,'index.html')
    @app.get('/<path:path>')
    def assets(path):
        if path in ('index.html','hotels.html','hotel.html') or path.split('/')[0] in ('css','js','images','data'): return send_from_directory(ROOT,path)
        return '',404
    return app
if __name__=='__main__': create_app().run(port=5000)
