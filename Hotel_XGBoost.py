from pathlib import Path
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer, TransformedTargetRegressor
from sklearn.preprocessing import OneHotEncoder
from sklearn.pipeline import make_pipeline
import argparse
import matplotlib.pyplot as plt
from sklearn.model_selection import train_test_split, RandomizedSearchCV, KFold, cross_validate
from sklearn.metrics import r2_score, mean_absolute_error, mean_squared_error, mean_absolute_percentage_error
from xgboost import XGBRegressor
import numpy as np
from sklearn.base import BaseEstimator, TransformerMixin
from sklearn.preprocessing import OneHotEncoder
from sklearn.model_selection import KFold

class GWRFeature(BaseEstimator, TransformerMixin):
    def __init__(self, bandwidth=100): self.bandwidth=bandwidth
    def fit(self,X,y):
        self.coords_=X[['Latitude','Longitude']].to_numpy(float)
        self.encoder_=OneHotEncoder(handle_unknown='ignore',drop='first',sparse_output=False).fit(X[['Wilayah']])
        self.design_=self.design(X); self.y_=np.asarray(y); return self
    def design(self,X):
        return np.column_stack([np.ones(len(X)),X['Bintang Hotel'].to_numpy(float),self.encoder_.transform(X[['Wilayah']])])
    def transform(self,X):
        coords=X[['Latitude','Longitude']].to_numpy(float); design=self.design(X); preds=[]
        for c,z in zip(coords,design):
            d=np.sqrt(((self.coords_-c)*[1,np.cos(np.deg2rad(c[0]))])**2 @ np.ones(2))
            h=max(np.partition(d,min(self.bandwidth,len(d))-1)[min(self.bandwidth,len(d))-1]*1.000001,1e-9)
            w=np.maximum(0,1-(d/h)**2)**2; a=self.design_*np.sqrt(w[:,None]); b=self.y_*np.sqrt(w)
            preds.append(z@np.linalg.lstsq(a,b,rcond=1e-8)[0])
        return X.assign(GWR_Estimated_Price=preds)
    def fit_transform(self,X,y,**kwargs):
        y=np.asarray(y); p=np.empty(len(X))
        for a,b in KFold(5,shuffle=True,random_state=42).split(X):
            p[b]=GWRFeature(self.bandwidth).fit(X.iloc[a],y[a]).transform(X.iloc[b]).GWR_Estimated_Price
        self.fit(X,y); return X.assign(GWR_Estimated_Price=p)

SEED = 42
NUM = ['Latitude', 'Longitude', 'Bintang Hotel']
FEATURES = ['Wilayah'] + NUM
TARGET = 'Harga'

def load_data(path):
    if path.suffix.lower() == '.xlsx':
        df = pd.read_excel(path)
    else:
        df = pd.read_csv(path, sep=None, engine='python')
    df.columns = df.columns.str.strip()
    if 'Bintang Eksperimen' in df.columns:
        if 'Bintang Hotel' in df.columns:
            raise ValueError('Pilih satu kolom bintang secara eksplisit.')
        df = df.rename(columns={'Bintang Eksperimen': 'Bintang Hotel'})
    df = df.rename(columns={c: 'Bintang Hotel' for c in df.columns
                            if c.casefold() == 'bintang hotel'})
    for c in NUM + [TARGET]:
        df[c] = pd.to_numeric(df[c], errors='coerce')
    df['Wilayah'] = df['Wilayah'].replace(r'^\s*$', np.nan, regex=True)
    complete = df.dropna(subset=FEATURES + [TARGET]).copy()
    if (complete[TARGET] <= 0).any():
        raise ValueError('Harga harus positif untuk evaluasi MAPE.')
    print('Rows:', len(df), '| Complete:', len(complete))
    print(df[FEATURES + [TARGET]].isna().sum().to_frame('Missing'))
    return complete

def metrics(dataset, model, train, test, pred):
    y = test[TARGET]
    return dict(dataset=dataset, model=model, train=len(train), test=len(test),
                R2=r2_score(y, pred), MAE=mean_absolute_error(y, pred),
                RMSE=np.sqrt(mean_squared_error(y, pred)),
                MAPE=100*mean_absolute_percentage_error(y, pred),
                Accuracy=100*(1-mean_absolute_percentage_error(y, pred)))

def make_model():
    return XGBRegressor(random_state=SEED, n_jobs=1, objective='reg:squarederror')

def ml_predict(model, train, test):
    prep = ColumnTransformer([
        ('region', OneHotEncoder(handle_unknown='ignore'), ['Wilayah']),
        ('numeric', 'passthrough', NUM + ['GWR_Estimated_Price'])])
    pipe = make_pipeline(GWRFeature(), prep, model)
    params = {'n_estimators': [150, 300, 500], 'max_depth': [2, 3, 4, 5, 6], 'learning_rate': [0.02, 0.05, 0.1], 'subsample': [0.7, 0.9, 1.0], 'colsample_bytree': [0.7, 0.9, 1.0], 'reg_lambda': [1, 5, 10]}
    prefix = pipe.steps[-1][0] + '__'
    params = {prefix + k: v for k, v in params.items()}
    cv = KFold(n_splits=5, shuffle=True, random_state=SEED)
    search = RandomizedSearchCV(
        pipe, params, n_iter=20, cv=cv,
        scoring={'r2': 'r2', 'mape': 'neg_mean_absolute_percentage_error'},
        refit='r2', random_state=SEED, n_jobs=4, error_score='raise')
    search.fit(train[FEATURES], train[TARGET])
    return search.predict(test[FEATURES]), search

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--data', type=Path, default=Path(__file__).resolve().parent / 'hotel_dataset.xlsx')
    args = parser.parse_args()
    DATA = args.data.resolve()
    complete = load_data(DATA)
    train, test = train_test_split(complete, test_size=.2, random_state=SEED)
    pred, search = ml_predict(make_model(), train, test)
    i = search.best_index_
    row = metrics('Complete', 'GWR + XGBoost', train, test, pred)
    row.update(CV_R2=search.best_score_,
               CV_R2_SD=search.cv_results_['std_test_r2'][i],
               CV_MAPE=-100*search.cv_results_['mean_test_mape'][i],
               CV_MAPE_SD=100*search.cv_results_['std_test_mape'][i],
               Params=str(search.best_params_))
    result = pd.DataFrame([row])
    print(result.to_string(index=False))
    out = DATA.parent / 'Hotel_GWR_XGBoost'
    result.to_csv(str(out) + '_results.csv', index=False)
    pd.DataFrame(search.cv_results_).to_csv(str(out) + '_tuning.csv', index=False)
    predictions = test[FEATURES + [TARGET]].copy()
    predictions.insert(0, 'Source_row', test.index)
    if 'Nama Hotel' in test:
        predictions.insert(1, 'Nama Hotel', test['Nama Hotel'])
    predictions['Prediksi'] = pred
    predictions['APE'] = 100 * abs(predictions[TARGET] - pred) / predictions[TARGET]
    predictions.to_csv(str(out) + '_predictions.csv', index=False)
    for metric in ['R2', 'MAPE', 'Accuracy']:
        fig, ax = plt.subplots(figsize=(6, 4))
        value = row[metric] * (100 if metric == 'R2' else 1)
        bars = ax.bar(['XGBoost'], [value])
        ax.bar_label(bars, fmt='%.2f%%')
        target = 20 if metric == 'MAPE' else 80
        ax.axhline(target, linestyle='--', label='Target')
        ax.set_ylim(min(0, value*1.2), max(value, target)*1.2)
        ax.set_ylabel(metric + ' (%)')
        ax.legend()
        fig.tight_layout()
        fig.savefig(str(out) + '_' + metric + '.png', dpi=300)
    fig, ax = plt.subplots(figsize=(6, 5))
    ax.scatter(test[TARGET], pred, alpha=.55)
    lo = min(test[TARGET].min(), pred.min())
    hi = max(test[TARGET].max(), pred.max())
    ax.plot([lo, hi], [lo, hi], 'k--')
    ax.set(xlabel='Harga aktual (Rp)', ylabel='Harga prediksi (Rp)', title='XGBoost')
    fig.tight_layout()
    fig.savefig(str(out) + '_prediksi.png', dpi=300)
    plt.show()

if __name__ == '__main__':
    main()
