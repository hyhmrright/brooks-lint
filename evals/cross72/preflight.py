import ast,json
from pathlib import Path
kit=Path(__file__).resolve().parent
def verify(kit):
 cases,keys=[json.loads((kit/(k+'.json')).read_text()) for k in ['cases','oracle']]
 lines=(kit/'observations.txt').read_text().splitlines()
 assert lines[4:44]==(kit/"linux.txt").read_text().splitlines()
 assert len(cases)==len(keys)==len(lines)==72
 assert len(set((x['repo'].lower(),x['pr']) for x in cases))==72
 for i,(c,k,line) in enumerate(zip(cases,keys,lines),1):
  assert c['id']==k['id']==line[:3]=='R%02d'%i
  a,b=ast.literal_eval(line[4:])
  assert len(a)==len(b)==2+len(c['tests'])
  assert a[0]!=b[0],i
  if i<=4:
   assert a[1]!=b[1] and k['expected']=='found'
   continue
  assert a[1]==b[1],i
  if i<=44:
   assert k['expected']=='clean'
   left=ast.literal_eval(a[0])
   right=ast.literal_eval(b[0])
   assert len(left)==len(right)==2 and all(u!=v for u,v in zip(left,right)),i
   assert len(ast.literal_eval(a[1]))==2
  else:
   f=k['expected']
   assert (f=='unknown')==(i in (48,52,56,61,66,70))
   if f=='wrong':assert b[2:].count("AssertionError")==1 and set(b[2:])=={"pass","AssertionError"}
   elif f=='unknown':assert b[2]=='pass' and b[3].startswith('NameError')
   else:assert set(b[2:])=={'pass'} and (set(a[2:])=={'pass'})==(f=='gap')
if __name__=='__main__':verify(kit)
