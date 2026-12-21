#!/usr/bin/env python3
"""Add a beach to the Drop Score in one command.

  python3 add_beach.py "Turtle Beach" FL 27.2195 -82.5165          # preview only
  python3 add_beach.py "Turtle Beach" FL 27.2195 -82.5165 --go     # add, push, rescore

Copies species region, NWS zones, local rules and drone rule from the nearest beach,
estimates depth and facing from the two nearest (marked confidence "low"),
inserts it next to the nearest beach, then with --go commits, pushes, starts a score run
and starts the 5-year history backfill for just this beach, through last night (sharkleash-private, about 2 min).
"""
import json, math, subprocess, sys, re, datetime, zoneinfo

def miles(a, b):
    p1, p2 = math.radians(a['lat']), math.radians(b['lat'])
    dl = math.radians(b['lon'] - a['lon'])
    return 3959 * math.acos(min(1, math.sin(p1)*math.sin(p2) + math.cos(p1)*math.cos(p2)*math.cos(dl)))

def main():
    args = [a for a in sys.argv[1:] if a != '--go']
    go = '--go' in sys.argv
    if len(args) != 4:
        sys.exit(__doc__)
    name, state, lat, lon = args[0], args[1].upper(), float(args[2]), float(args[3])
    path = 'shark-data.json'
    raw = open(path).read()
    d = json.loads(raw)
    B = d['beaches']
    bid = re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-') + '-' + state.lower()
    if any(b['id'] == bid for b in B):
        sys.exit(f'{bid} is already in the app.')
    me = {'lat': lat, 'lon': lon}
    near = sorted((b for b in B if b['state'] == state), key=lambda b: miles(me, b))[:2]
    if not near:
        sys.exit(f'No {state} beaches to copy from.')
    n1 = near[0]
    if miles(me, n1) > 40:
        sys.exit(f'Nearest beach is {miles(me, n1):.0f} mi away ({n1["name"]}). Check the lat/lon.')
    w = [1 / max(miles(me, b), 0.5) for b in near]
    avg = lambda f: round(sum(f(b) * x for b, x in zip(near, w)) / sum(w))
    new = {'id': bid, 'name': name, 'state': state, 'lat': lat, 'lon': lon}
    for k in ('speciesRegion', 'nws', 'localRules', 'rulesStatus', 'noDrones'):
        if k in n1:
            new[k] = n1[k]
    new['depth'] = {'to10ftYd': avg(lambda b: b['depth']['to10ftYd']),
                    'to15ftYd': avg(lambda b: b['depth']['to15ftYd']), 'confidence': 'low'}
    new['faces'] = avg(lambda b: b['faces'])
    new['rulesChecked'] = datetime.date.today().isoformat()
    B.insert(B.index(n1) + 1, new)
    print(json.dumps(new, indent=1, ensure_ascii=False))
    print('Copied from: ' + ', '.join(f'{b["name"]} ({miles(me, b):.1f} mi)' for b in near))
    if not go:
        print('\nPreview only. Add --go to save, push and rescore.')
        return
    open(path, 'w').write(json.dumps(d, indent=1, ensure_ascii=False) + ('\n' if raw.endswith('\n') else ''))
    subprocess.run(['git', 'add', path], check=True)
    subprocess.run(['git', 'commit', '-qm', f'Add {name}, {state} (rules/region from {n1["name"]}, depth estimated)'], check=True)
    subprocess.run(['git', 'push', '-q', 'origin', 'main'], check=True)
    subprocess.run(['gh', 'api', '-X', 'POST',
                    'repos/SharkLeashDevelopment/sharkleash-best-beaches/actions/workflows/score.yml/dispatches',
                    '-f', 'ref=main'], check=True)
    wf = 'repos/SharkLeashDevelopment/sharkleash-private/actions/workflows/424339773'
    # history runs through last night (Eastern), so there is no gap before tonight's first live score
    last_night = (datetime.datetime.now(zoneinfo.ZoneInfo('America/New_York')).date() - datetime.timedelta(days=1)).isoformat()
    subprocess.run(['gh', 'api', '-X', 'PUT', wf + '/enable'], check=True)
    subprocess.run(['gh', 'api', '-X', 'POST', wf + '/dispatches', '-f', 'ref=main',
                    '-f', 'inputs[only]=' + name, '-f', 'inputs[force]=no', '-f', 'inputs[test]=no',
                    '-f', 'inputs[end]=' + last_night], check=True)
    print(f'\nAdded {name}. Score run started; it shows in the app in about 3 minutes.')
    print('5-year history backfill started for this beach (Actions > Backfill history in sharkleash-private).')
    print(f'History runs Nov 17, 2021 through {last_night}; live nightly scores start tonight.')

if __name__ == '__main__':
    main()
