"""Rebuilds own-best.json: each beach's own score distribution, for the "better than N% of nights here" line.
Run: python3 tools/own-best.py <path to sharkleash-best-beaches>/data/past"""
import glob,json,sys
out={};lo='9';hi='0';Q=list(range(5,100,5))+[97,99]
for f in glob.glob(sys.argv[1].rstrip('/')+'/*.json'):
    d=json.load(open(f));v=sorted(x[0] for x in d['days'].values() if x[0] is not None)
    if len(v)<365:continue
    lo=min(lo,min(d['days']));hi=max(hi,max(d['days']));n=len(v)
    out[d['id']]=[v[min(n-1,round(n*q/100))] for q in Q]
json.dump({"_readme":"Each beach's own Drop Score nights (raw score, before the 100 cap): b[id][i] = the score that q[i]% of its nights fall below. Made by tools/own-best.py.","from":lo,"to":hi,"q":Q,"b":out},open('own-best.json','w'),separators=(',',':'))
print(len(out),lo,hi)
