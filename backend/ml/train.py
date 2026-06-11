import numpy as np
import pandas as pd
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.model_selection import train_test_split
import joblib, re, warnings, os
warnings.filterwarnings('ignore')

np.random.seed(42)

DS_SKILLS = ['python','sql','machine learning','deep learning','tensorflow','pytorch',
             'scikit-learn','pandas','numpy','matplotlib','seaborn','tableau','power bi',
             'r programming','statistics','probability','linear regression','logistic regression',
             'random forest','gradient boosting','xgboost','lightgbm','neural network',
             'nlp','computer vision','data visualization','feature engineering','hadoop',
             'spark','aws','gcp','azure','docker','kubernetes','git','jupyter','data wrangling',
             'a/b testing','hypothesis testing','time series','recommendation system',
             'bert','transformers','mlops','airflow','kafka','mongodb','postgresql']

ATS_KEYWORDS = ['data scientist','data analyst','machine learning engineer','data engineer',
                'business analyst','research scientist','ai engineer','ml engineer']
EDU_KEYWORDS = ['phd','m.tech','mtech','msc','btech','b.tech','bsc','bachelor','master','doctorate','iit','nit','bits']

def make_resume(ns, ey, el, jr, nsec, hg, hl, hq):
    edu_map = {0:'B.Sc',1:'B.Tech',2:'B.Tech IIT',3:'M.Tech',4:'M.Tech IIT',5:'PhD'}
    skills = np.random.choice(DS_SKILLS, min(ns, len(DS_SKILLS)), replace=False)
    sections = []
    if nsec>=1:
        rw = np.random.choice(ATS_KEYWORDS, min(2,jr+1), replace=False) if jr>0 else ['analyst']
        sections.append(f'Summary: {rw[0]} with {ey} years experience.')
    if nsec>=2: sections.append('Skills: ' + ', '.join(skills))
    if nsec>=3:
        q = f'Improved accuracy by {np.random.randint(10,40)}%.' if hq else 'Worked on projects.'
        sections.append(f'Experience: {ey} years. {q}')
    if nsec>=4: sections.append(f'Education: {edu_map[min(el,5)]}.')
    if nsec>=5: sections.append('Projects: Built recommendation system using python tensorflow pandas.')
    if nsec>=6: sections.append('Certifications: AWS Certified, Coursera ML.')
    if hg: sections.append('GitHub: github.com/user')
    if hl: sections.append('LinkedIn: linkedin.com/in/user')
    return ' '.join(sections)

def extract_features(text):
    t = text.lower()
    ds  = sum(1 for kw in DS_SKILLS if kw in t)
    ats = sum(1 for kw in ATS_KEYWORDS if kw in t)
    edu = sum(1 for kw in EDU_KEYWORDS if kw in t)
    gh  = int('github' in t)
    li  = int('linkedin' in t)
    qnt = int(bool(re.search(r'\d+%|improved|reduced|increased|achieved', t)))
    wc  = len(t.split())
    hs  = int('summary' in t or 'objective' in t)
    hsk = int('skill' in t)
    he  = int('experience' in t)
    hed = int('education' in t)
    hp  = int('project' in t)
    hc  = int('certif' in t or 'aws' in t)
    ns  = hs+hsk+he+hed+hp+hc
    return [ds,ats,edu,gh,li,qnt,wc,ns,hs,hsk,he,hed,hp,hc]

FEAT_NAMES = ['ds_skill_count','ats_keyword_count','edu_keyword_count','has_github',
              'has_linkedin','has_quantified','word_count','section_count','has_summary',
              'has_skills_section','has_experience','has_education','has_projects','has_certifications']

records = []
for _ in range(3000):
    ns=np.random.randint(2,25); ey=np.random.randint(0,15); el=np.random.randint(0,6)
    jr=np.random.randint(0,4); nsec=np.random.randint(2,7)
    hg=np.random.random()>0.4; hl=np.random.random()>0.3; hq=np.random.random()>0.5
    score=float(np.clip(min(ns,20)*2.0+min(ey,8)*2.5+el*3.0+jr*4.0+nsec*1.5+int(hg)*5+int(hl)*3+int(hq)*6+np.random.normal(0,3),0,100))
    records.append({'text':make_resume(ns,ey,el,jr,nsec,hg,hl,hq),'score':score})

df = pd.DataFrame(records)
X = np.array([extract_features(t) for t in df['text']])
y = df['score'].values

model = GradientBoostingRegressor(n_estimators=300, learning_rate=0.05, max_depth=5, random_state=42)
model.fit(X, y)

BASE = os.path.dirname(__file__)
joblib.dump(model,      os.path.join(BASE, 'ats_model.pkl'))
joblib.dump(FEAT_NAMES, os.path.join(BASE, 'feature_names.pkl'))
joblib.dump(DS_SKILLS,  os.path.join(BASE, 'ds_skills.pkl'))
print('Model trained and saved!')