import re, json, joblib, os
import numpy as np
from pathlib import Path

BASE = Path(__file__).parent

model        = joblib.load(BASE / "ats_model.pkl")
FEAT_NAMES   = joblib.load(BASE / "feature_names.pkl")
DS_SKILLS    = joblib.load(BASE / "ds_skills.pkl")

ATS_KEYWORDS = ['data scientist','data analyst','machine learning engineer','data engineer',
                'business analyst','research scientist','ai engineer','ml engineer']
EDU_KEYWORDS = ['phd','m.tech','mtech','msc','m.sc','btech','b.tech','bsc','b.sc',
                'bachelor','master','doctorate','iit','nit','bits']

MUST_HAVE_SKILLS = ['python','sql','machine learning','statistics','data visualization']
GOOD_TO_HAVE     = ['deep learning','tensorflow','pytorch','spark','docker','aws','git','nlp']
TOP_DS_SKILLS    = ['python','sql','machine learning','deep learning','tensorflow','pytorch',
                    'scikit-learn','pandas','numpy','statistics','data visualization',
                    'feature engineering','nlp','git','docker','aws','tableau']

def extract_text_features(text: str) -> list:
    t = text.lower()
    ds_count  = sum(1 for kw in DS_SKILLS if kw in t)
    ats_count = sum(1 for kw in ATS_KEYWORDS if kw in t)
    edu_count = sum(1 for kw in EDU_KEYWORDS if kw in t)
    has_gh    = int('github' in t)
    has_li    = int('linkedin' in t)
    has_quant = int(bool(re.search(r'\d+%|\d+ percent|improved|reduced|increased|achieved|delivered|built|deployed', t)))
    word_cnt  = len(t.split())
    has_sum   = int('summary' in t or 'objective' in t or 'profile' in t)
    has_sk    = int('skill' in t)
    has_exp   = int('experience' in t or 'work history' in t or 'employment' in t)
    has_edu   = int('education' in t or 'degree' in t or 'university' in t or 'college' in t)
    has_proj  = int('project' in t)
    has_cert  = int('certif' in t or 'aws certified' in t or 'coursera' in t or 'udemy' in t)
    n_sec     = has_sum + has_sk + has_exp + has_edu + has_proj + has_cert
    return [ds_count, ats_count, edu_count, has_gh, has_li, has_quant,
            word_cnt, n_sec, has_sum, has_sk, has_exp, has_edu, has_proj, has_cert]

def get_education_level(text: str) -> str:
    t = text.lower()
    if any(x in t for x in ['phd','ph.d','doctorate']): return 'PhD'
    if any(x in t for x in ['m.tech','mtech','m.e','m.sc','msc','master']): return "Master's"
    if any(x in t for x in ['b.tech','btech','b.e','b.sc','bsc','bachelor']): return "Bachelor's"
    return 'Not Specified'

def get_years_experience(text: str) -> float:
    t = text.lower()
    patterns = [
        r'(\d+)\+?\s*years?\s*of\s*experience',
        r'(\d+)\+?\s*yrs?\s*of\s*experience',
        r'(\d+)\+?\s*years?\s*experience',
        r'experience\s*of\s*(\d+)\+?\s*years?',
    ]
    for pat in patterns:
        m = re.search(pat, t)
        if m:
            return float(m.group(1))
    # Try to count job duration
    year_matches = re.findall(r'20\d{2}', text)
    if len(year_matches) >= 2:
        years = [int(y) for y in year_matches]
        return float(min(max(max(years) - min(years), 0), 20))
    return 0.0

def get_skills_found(text: str) -> list:
    t = text.lower()
    return [s for s in DS_SKILLS if s in t]

def generate_suggestions(text: str, skills: list, score: float, features: list) -> dict:
    t = text.lower()
    strengths, weaknesses, suggestions, missing = [], [], [], []

    # Skills analysis
    if len(skills) >= 15:
        strengths.append(f"Strong technical skill set with {len(skills)} relevant Data Science skills")
    elif len(skills) >= 8:
        strengths.append(f"Good technical foundation with {len(skills)} DS skills")
    else:
        weaknesses.append(f"Only {len(skills)} Data Science skills detected — aim for 12+")
        suggestions.append("Add more technical skills: pandas, numpy, scikit-learn, SQL, TensorFlow")

    # Must-have skills check
    missing_must = [s for s in MUST_HAVE_SKILLS if s not in skills]
    if missing_must:
        missing.extend(missing_must)
        suggestions.append(f"Add critical missing skills: {', '.join(missing_must)}")
    else:
        strengths.append("All must-have Data Science skills present (Python, SQL, ML, Statistics)")

    # GitHub/LinkedIn
    if 'github' in t:
        strengths.append("GitHub profile linked — great for showcasing projects")
    else:
        weaknesses.append("No GitHub profile found")
        suggestions.append("Add GitHub profile link — recruiters always check it for DS roles")

    if 'linkedin' in t:
        strengths.append("LinkedIn profile present")
    else:
        suggestions.append("Add LinkedIn profile URL to increase ATS visibility")

    # Quantified achievements
    if features[5]:  # has_quantified
        strengths.append("Resume contains quantified achievements (%, numbers) — excellent!")
    else:
        weaknesses.append("No quantified achievements found")
        suggestions.append("Add numbers to your impact: 'Improved model accuracy by 23%', 'Reduced processing time by 40%'")

    # Sections
    if not features[8]:  # no summary
        suggestions.append("Add a Professional Summary section at the top with your specialization")
    if not features[12]:  # no projects
        weaknesses.append("No Projects section found")
        suggestions.append("Add 2-3 Data Science projects with tech stack and results (GitHub links)")
    if not features[13]:  # no certifications
        suggestions.append("Add relevant certifications: AWS, Google Data Analytics, Coursera ML, TensorFlow Developer")

    # Word count
    wc = features[6]
    if wc < 200:
        weaknesses.append(f"Resume too short ({wc} words) — ATS may not have enough content to evaluate")
        suggestions.append("Expand your resume to 400-600 words with detailed experience and projects")
    elif wc > 1000:
        suggestions.append("Resume might be too long — keep it concise, ideally 1-2 pages")
    else:
        strengths.append(f"Good resume length ({wc} words)")

    # Education
    edu = get_education_level(text)
    if edu in ["Master's", "PhD"]:
        strengths.append(f"{edu} degree — strong academic background for DS roles")
    elif edu == "Bachelor's":
        suggestions.append("Consider pursuing certifications or online courses to supplement Bachelor's degree")

    # Score-based tips
    if score < 40:
        suggestions.append("Focus on building 2-3 end-to-end Data Science projects and deploying them")
        suggestions.append("Complete at least one ML certification (Coursera Andrew Ng is highly recommended)")
    elif score < 60:
        suggestions.append("Your profile is developing well — focus on advanced skills like Deep Learning, NLP, or MLOps")
    elif score < 80:
        suggestions.append("Strong profile! Consider contributing to open source or writing technical blogs to stand out")
    else:
        strengths.append("Excellent ATS score — profile is well-optimized for Data Science roles")

    # Good-to-have missing
    missing_gtd = [s for s in GOOD_TO_HAVE if s not in skills][:4]
    if missing_gtd:
        missing.extend(missing_gtd)

    return {
        'strengths':  strengths[:6],
        'weaknesses': weaknesses[:5],
        'suggestions':suggestions[:8],
        'missing_keywords': missing[:10]
    }

def score_resume(text: str) -> dict:
    features = extract_text_features(text)
    raw_score = float(np.clip(model.predict([features])[0], 0, 100))

    skills    = get_skills_found(text)
    edu       = get_education_level(text)
    exp_years = get_years_experience(text)

    # Sub-scores
    skill_score      = min(len(skills) / 20 * 100, 100)
    exp_score        = min(exp_years / 8 * 100, 100)
    edu_map          = {'PhD': 100, "Master's": 80, "Bachelor's": 60, 'Not Specified': 30}
    edu_score        = edu_map.get(edu, 30)
    completeness     = features[7] / 6 * 100  # sections / max 6

    review = generate_suggestions(text, skills, raw_score, features)

    return {
        'ats_score':          round(raw_score, 1),
        'skill_score':        round(skill_score, 1),
        'experience_score':   round(exp_score, 1),
        'education_score':    round(edu_score, 1),
        'completeness_score': round(completeness, 1),
        'skills_found':       skills,
        'years_experience':   exp_years,
        'education_level':    edu,
        'has_github':         bool(features[3]),
        'has_linkedin':       bool(features[4]),
        'has_quantified':     bool(features[5]),
        'strengths':          review['strengths'],
        'weaknesses':         review['weaknesses'],
        'suggestions':        review['suggestions'],
        'missing_keywords':   review['missing_keywords'],
    }
