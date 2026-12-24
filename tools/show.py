import json,sys
b=json.load(open('build/base.json'));L=json.load(open('build/loadouts.json'))
N={x['id']:x for k in('armor','weapons','charms','decos') for x in b[k]};S={x['id']:x for x in b['skills']};B={x['id']:x for x in b['bonuses']};Q={q['id']:q for q in b['quests']}
nm=lambda i:(N[i]['ko'] or N[i]['en']) if i else '-'
for l in L:
  if sys.argv[1:] and l['type'] not in sys.argv[1]: continue
  s={}
  for a in l['arm']+[l['charm']]+[d[2] for d in l['decos']]:
    if a:
      for k,v in N[a]['sk']: s[k]=s.get(k,0)+v
  pc={}
  for a in l['arm']:
    if N[a]['bonus']: pc[N[a]['bonus']]=pc.get(N[a]['bonus'],0)+1
  w=N[l['w']]
  print(f"{l['type']} {l['stage']} {l['v']}{'!' if l['fallback'] else ''} | {nm(l['w'])} r{w['raw']} {w['aff']}% {w['el']} {w.get('phial','')} | "+' / '.join(nm(a) for a in l['arm'])+f" | {nm(l['charm'])} | "+' '.join(f"{(S[k]['ko'] or S[k]['en'])}{v}" for k,v in sorted(s.items(),key=lambda x:-x[1]))+' | '+' '.join(f"{B[k]['ko'] or B[k]['en']}x{n}" for k,n in pc.items() if n>1))
