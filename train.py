from pathlib import Path
import json, joblib
import Hotel_Random_Forest as rf
import Hotel_XGBoost as xgb
from sklearn.model_selection import train_test_split, cross_validate, KFold
ROOT=Path(__file__).resolve().parent

def main():
    data=rf.load_data(ROOT/'hotel_dataset.xlsx')
    train,test=train_test_split(data,test_size=.2,random_state=42)
    X,y=train[rf.FEATURES],train[rf.TARGET]
    forest=rf.ml_predict(rf.make_model(),train,test)
    cv=cross_validate(forest,X,y,cv=KFold(5,shuffle=True,random_state=42),scoring={'r2':'r2','mape':'neg_mean_absolute_percentage_error'})
    forest.fit(X,y)
    pred,search=xgb.ml_predict(xgb.make_model(),train,test)
    models={'Random Forest':forest,'XGBoost':search.best_estimator_}
    metrics={k:rf.metrics('Complete',k,train,test,m.predict(test[rf.FEATURES])) for k,m in models.items()}
    metrics['Random Forest'].update(CV_R2=float(cv['test_r2'].mean()),CV_MAPE=float(-100*cv['test_mape'].mean()))
    metrics['XGBoost'].update(CV_R2=float(search.best_score_),CV_MAPE=float(-100*search.cv_results_['mean_test_mape'][search.best_index_]))
    joblib.dump(models,ROOT/'models.joblib')
    (ROOT/'metrics.json').write_text(json.dumps(metrics,indent=2))
    print(metrics)
if __name__=='__main__': main()
