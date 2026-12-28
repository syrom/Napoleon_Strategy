#!/usr/bin/env python3
"""Build a campaign theatre from open geodata.

  python3 tools/build_map.py <geodata folder> <campaign folder> [theatre file, default tools/jena_towns.py]

Inputs (not in the repository, see docs/CAMPAIGN_FORMAT.md):
  dem.npz     Terrarium elevation tiles, zoom 11
  wc.npz      ESA WorldCover 2021 land cover (class 10 = trees)
  places.json, rivers.json   OpenStreetMap extracts (Overpass, ODbL)
Outputs: map.json and backdrop.jpg in the campaign folder
The theatre file holds TOWNS and ROADS and may hold THEATRE: corner, size, rivers and drawing scale (see tools/leipzig_towns.py)
"""
import base64, heapq, json, math, sys, zlib
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import minimum_spanning_tree, dijkstra, connected_components
from scipy.ndimage import gaussian_filter

GEO = Path(sys.argv[1]); OUT = Path(sys.argv[2])
exec(open(sys.argv[3] if len(sys.argv) > 3 else Path(__file__).parent/'jena_towns.py').read())   # TOWNS, ROADS, THEATRE
LON0, LAT0 = THEATRE['corner']                                       # north-west corner, degrees
KX, KY = 111.32*math.cos(math.radians(THEATRE['parallel'])), 111.32
(COLS, ROWS), W = THEATRE['size'], 6.5
S = W/math.sqrt(3)
km = lambda lon, lat: ((lon-LON0)*KX, (LAT0-lat)*KY)
ll = lambda x, y: (LON0+x/KX, LAT0-y/KY)
MW, MH = COLS*W+W/2, (ROWS-1)*1.5*S+2*S
center = lambda c, r: (W/2+c*W+(r & 1)*W/2, S+r*1.5*S)
CEN = np.array([center(i % COLS, i//COLS) for i in range(COLS*ROWS)])

z = np.load(GEO/'dem.npz'); D = z['d']; X0, Y0, Z = int(z['x0']), int(z['y0']), int(z['z'])
def elev(x, y):
    lon, lat = ll(np.asarray(x, float), np.asarray(y, float)); n = 2**Z
    px = ((lon+180)/360*n-X0)*256; py = ((1-np.arcsinh(np.tan(np.radians(lat)))/math.pi)/2*n-Y0)*256
    return D[np.clip(py.astype(int), 0, D.shape[0]-1), np.clip(px.astype(int), 0, D.shape[1]-1)].astype(float)
w = np.load(GEO/'wc.npz'); WC = w['d']; WW, WN, WR = float(w['W']), float(w['N']), float(w['res'])
def tree(x, y):
    lon, lat = ll(np.asarray(x, float), np.asarray(y, float))
    return WC[np.clip(((WN-lat)/WR).astype(int), 0, WC.shape[0]-1), np.clip(((lon-WW)/WR).astype(int), 0, WC.shape[1]-1)] == 10

# ---- terrain per campaign hex
g = np.linspace(-.45, .45, 15); GX, GY = np.meshgrid(g*W, g*W)
hexes, elevs = [], []
for cx, cy in CEN:
    e = elev(cx+GX, cy+GY); f = tree(cx+GX, cy+GY).mean(); rel = np.percentile(e, 92)-np.percentile(e, 8); m = e.mean()
    t = 'm' if (m > 560 and rel > 150) or rel > 270 else 'h' if rel > 115 else 'p'
    if t != 'm' and f > .48: t = 'w' if t == 'p' else 'k'   # k = wooded hills
    hexes.append(t); elevs.append(int(m))

# ---- rivers: true course -> hexsides
GREAT, MAJOR, MINOR = THEATRE.get('great', []), THEATRE['major'], THEATRE['minor']   # great rivers can only be crossed by bridge
ALIAS = {o: n for n, os in THEATRE.get('alias', {}).items() for o in os}             # names on both sides of a border -> one name
ways = {}
for e in json.load(open(GEO/'rivers.json'))['elements']:
    ways.setdefault(ALIAS.get(e['tags']['name'], e['tags']['name']), []).append(np.array([km(p['lon'], p['lat']) for p in e['geometry']]))
def course(name):
    P = []
    for l in ways.get(name, []):
        for a, b in zip(l[:-1], l[1:]):
            n = max(1, int(np.hypot(*(b-a))/.2)); P += [a+(b-a)*i/n for i in range(n)]
    P = np.array(P); P = P[(P[:, 0] > -8) & (P[:, 0] < MW+8) & (P[:, 1] > -8) & (P[:, 1] < MH+8)]
    if len(P) < 5: return None
    P = P[np.unique((P/.2).astype(int), axis=0, return_index=True)[1]]
    t = cKDTree(P); d, j = t.query(P, 9); i = np.repeat(np.arange(len(P)), 8); j = j[:, 1:].ravel(); d = d[:, 1:].ravel()
    pr = t.query_pairs(4.0, output_type='ndarray') if len(P) < 9000 else np.empty((0, 2), int)
    dd = np.hypot(*(P[pr[:, 0]]-P[pr[:, 1]]).T) if len(pr) else np.empty(0)
    M = minimum_spanning_tree(coo_matrix((np.r_[d, dd]+1e-6, (np.r_[i, pr[:, 0]], np.r_[j, pr[:, 1]])), shape=(len(P),)*2))
    nc, lab = connected_components(M, directed=False); big = np.bincount(lab).argmax(); s0 = np.where(lab == big)[0][0]
    a = dijkstra(M, directed=False, indices=s0); a[np.isinf(a)] = -1; a = a.argmax()
    da, pre = dijkstra(M, directed=False, indices=a, return_predecessors=True); da[np.isinf(da)] = -1; b = da.argmax()
    path = [b]
    while path[-1] != a: path.append(pre[path[-1]])
    L = P[path]
    if name in ('Main', 'Itz', 'Rodach', 'Regnitz', 'Roter Main', 'Weißer Main'): pass
    # orient downstream by elevation
    h = elev(L[:, 0], L[:, 1])
    return L if h[:20].mean() > h[-20:].mean() else L[::-1]

# vertex graph
VID, V, NB = {}, [], {}
def vid(x, y):
    k = (round(x*20), round(y*20))
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            if (k[0]+a, k[1]+b) in VID: return VID[(k[0]+a, k[1]+b)]
    VID[k] = len(V); V.append((x, y)); return VID[k]
EDGE = {}   # (va,vb) -> [hexes]
HV = []
for i, (cx, cy) in enumerate(CEN):
    vs = [vid(cx+S*math.cos(math.radians(60*k-90)), cy+S*math.sin(math.radians(60*k-90))) for k in range(6)]; HV.append(vs)
    for k in range(6):
        a, b = vs[k], vs[(k+1) % 6]; EDGE.setdefault((min(a, b), max(a, b)), []).append((i, k)); NB.setdefault(a, set()).add(b); NB.setdefault(b, set()).add(a)
V = np.array(V); VT = cKDTree(V)
def snap(L):
    T = cKDTree(L); vd = T.query(V)[0]
    ins = (L[:, 0] > 0) & (L[:, 0] < MW) & (L[:, 1] > 0) & (L[:, 1] < MH); idx = np.where(ins)[0]
    if len(idx) < 10: return None
    s, t = VT.query(L[idx[0]])[1], VT.query(L[idx[-1]])[1]
    # follow progress along the river: cost = distance from course; waypoints every 18 km keep loops honest
    way = [s]; cum = np.r_[0, np.cumsum(np.hypot(*np.diff(L, axis=0).T))]; nxt = cum[idx[0]]+14
    for q in idx:
        if cum[q] > nxt and cum[idx[-1]]-cum[q] > 8: way.append(VT.query(L[q])[1]); nxt = cum[q]+14
    way.append(t); out = [s]
    for a, b in zip(way[:-1], way[1:]):
        dist, prev, pq = {a: 0}, {}, [(0, a)]
        while pq:
            d, u = heapq.heappop(pq)
            if u == b: break
            if d > dist[u]: continue
            for v in NB[u]:
                nd = d+1+.55*(vd[u]+vd[v])**1.5
                if nd < dist.get(v, 1e9): dist[v] = nd; prev[v] = u; heapq.heappush(pq, (nd, v))
        p = [b]
        while p[-1] != a: p.append(prev[p[-1]])
        out += p[::-1][1:]
    r = []            # remove loops
    for v in out:
        if v in r: r = r[:r.index(v)+1]
        else: r.append(v)
    return r
RIV, sides, true = [], {}, {}
for name in GREAT+MAJOR+MINOR:
    L = course(name)
    if L is None: print('no course', name); continue
    true[name] = L; p = snap(L)
    if not p: print('no snap', name); continue
    cls = 3 if name in GREAT else 2 if name in MAJOR else 1
    RIV.append({'name': name, 'class': cls, 'pts': [[round(float(V[v][0]), 2), round(float(V[v][1]), 2)] for v in p], 'v': p})
    for a, b in zip(p[:-1], p[1:]):
        for h, k in EDGE[(min(a, b), max(a, b))]: sides[(h, k)] = max(sides.get((h, k), 0), cls)
    print(name, len(p))

def side(P, L):
    P = np.asarray(P); A, B = L[:-1], L[1:]; d = B-A; t = np.clip(((P-A)*d).sum(1)/np.maximum((d**2).sum(1), 1e-9), 0, 1)
    q = A+d*t[:, None]; dist = np.hypot(*(P-q).T); i = dist.argmin(); lo, hi = max(0, i-3), min(len(L)-1, i+4); dd = L[hi]-L[lo]
    v = P-q[i] if dist[i] > .05 else np.zeros(2); return np.sign(dd[0]*v[1]-dd[1]*v[0]), dist[i]

# ---- towns
PL = json.load(open(GEO/'places.json'))['elements']
def find(name, near=None):
    c = [e for e in PL if e['tags'].get('name') == name]
    if near: c.sort(key=lambda e: math.hypot(e['lon']-near[0], e['lat']-near[1]))
    else: c.sort(key=lambda e: (-int(''.join(ch for ch in e['tags'].get('population', '0') if ch.isdigit()) or 0)))
    if not c or (near and math.hypot(c[0]['lon']-near[0], c[0]['lat']-near[1]) > .12): print('no place', name, 'near', near); return near
    return c[0]['lon'], c[0]['lat']
occ, towns = {}, []
for tid, (osm, near, extra) in TOWNS.items():
    lon, lat = find(osm, near); P = np.array(km(lon, lat)); d = np.hypot(*(CEN-P).T); order = d.argsort()[:12]; best = None
    checks = [(R['name'], side(P, true[R['name']])) for R in RIV if R['class'] >= 2]; checks = [(n, s) for n, s in checks if s[1] < 6 and s[0] != 0]
    for h in order:
        if h in occ: continue
        bad = 0
        for n, s in checks:
            R = next(r for r in RIV if r['name'] == n); sh, dh = side(CEN[h], np.array(R['pts'])); bad += sh != s[0]
        sc = d[h]+bad*9
        if best is None or sc < best[0]: best = (sc, h, bad)
    _, h, bad = best; occ[h] = tid
    towns.append({'id': tid, 'hex': int(h), **extra})
    if bad or d[h] > 4.6: print('town', tid, 'moved', round(float(d[h]), 1), 'km bad', bad)
TH = {t['id']: t['hex'] for t in towns}

# ---- roads
DIRS = [(1, 0), (0, 1), (-1, 1), (-1, 0), (-1, -1), (0, -1)]
def nb(i, k):   # k: 0=NE 1=E 2=SE 3=SW 4=W 5=NW  (matches vertex order starting at the top)
    c, r = i % COLS, i//COLS; o = r & 1
    c2, r2 = [(c+o, r-1), (c+1, r), (c+o, r+1), (c-1+o, r+1), (c-1, r), (c-1+o, r-1)][k]
    return r2*COLS+c2 if 0 <= c2 < COLS and 0 <= r2 < ROWS else None
COST = {'p': 1, 'h': 1.35, 'w': 1.35, 'k': 1.7, 'm': 2.2}
roadset, bridges = {}, set()
for a, b in ROADS:
    s, t = TH[a], TH[b]; dist, prev, pq = {s: 0}, {}, [(0, s)]
    while pq:
        d, u = heapq.heappop(pq)
        if u == t: break
        for k in range(6):
            v = nb(u, k)
            if v is None: continue
            rv = sides.get((u, k), 0); e = (min(u, v), max(u, v)); c = .55 if e in roadset else COST[hexes[v]]
            c += 0 if e in roadset else (2.5 if rv >= 2 else .3*rv)
            if v in occ and v != t and v != s: c += -.1
            if d+c < dist.get(v, 1e9): dist[v] = d+c; prev[v] = u; heapq.heappush(pq, (d+c, v))
    u = t
    while u != s: v = prev[u]; roadset[(min(u, v), max(u, v))] = 1; u = v
for (u, v) in roadset:
    for k in range(6):
        if nb(u, k) == v and sides.get((u, k)): bridges.add((u, v))

# ---- fine battlefield grid (360 m hexes)
FW = .36; FS = FW/math.sqrt(3); FC, FR = int(MW/FW)+1, int(MH/(1.5*FS))+1
r, c = np.mgrid[0:FR, 0:FC]; fx = FW/2+c*FW+(r & 1)*FW/2; fy = FS+r*1.5*FS
Lv = np.clip(np.round((elev(fx, fy)+elev(fx+.1, fy)+elev(fx-.1, fy)+elev(fx, fy+.1)+elev(fx, fy-.1))/5/20), 0, 63).astype(np.uint8)
Fo = (tree(fx, fy).astype(int)+tree(fx+.1, fy+.08)+tree(fx-.1, fy-.08) >= 2).astype(np.uint8)
FT = cKDTree(np.c_[fx.ravel(), fy.ravel()]); Rv = np.zeros(FR*FC, np.uint8)
SKIP = {'Umflutehle', 'Mühlgraben', 'Flutgraben'}
for n, ls in ways.items():
    if n in SKIP: continue
    c2 = 2 if n in MAJOR+GREAT else 1
    for l in ls:
        for a, b in zip(l[:-1], l[1:]):
            m = max(1, int(np.hypot(*(b-a))/.12)); q = a+(b-a)*np.linspace(0, 1, m+1)[:, None]; dd, ii = FT.query(q, distance_upper_bound=.3); ii = ii[dd < .3]
            Rv[ii] = np.maximum(Rv[ii], c2)
layer = np.concatenate([(Lv | (Fo << 6)).ravel(), Rv]).tobytes()
fine = base64.b64encode(zlib.compress(layer, 9)).decode()
vill, seen = [], set()
rank = {'city': 3, 'town': 2, 'village': 1}
for e in sorted(PL, key=lambda e: -rank[e['tags']['place']]):
    x, y = km(e['lon'], e['lat']); n = e['tags'].get('name')
    if not n or not (0 < x < MW and 0 < y < MH): continue
    i = int(FT.query((x, y))[1])
    if i in seen: continue
    seen.add(i); vill.append([i, n, rank[e['tags']['place']]])
print('fine', FC, FR, len(fine), 'villages', len(vill))

json.dump({'cols': COLS, 'rows': ROWS, 'hexKm': W, 'terrain': ''.join(hexes), 'elevation': elevs,
  'rivers': [{k: r[k] for k in ('name', 'class', 'pts')} for r in RIV],
  'riverSides': sorted([h, k, c] for (h, k), c in sides.items() if k < 3 or nb(h, k) is None),
  'roads': sorted([int(a), int(b)] for a, b in roadset), 'bridges': sorted([int(a), int(b)] for a, b in bridges), 'towns': towns,
  'fine': {'cols': FC, 'rows': FR, 'hexKm': FW, 'levelMetres': 20, 'data': fine, 'villages': vill}},
  open(OUT/'map.json', 'w'), ensure_ascii=False, separators=(',', ':'))

# ---- backdrop: parchment with hachures in the manner of J. G. Lehmann
PX = THEATRE.get('px', 10); IW, IH = int(MW*PX), int(MH*PX); rng = np.random.default_rng(THEATRE.get('seed', 1806))
yy, xx = np.mgrid[0:IH, 0:IW]; E = elev(xx/PX, yy/PX); Es = gaussian_filter(E, 3); gy, gx = np.gradient(Es)
noise = sum(gaussian_filter(rng.standard_normal((IH, IW)), s)*s*a for s, a in ((1, 1.6), (12, 5), (60, 9)))
base = np.array([232, 218, 184.])+np.stack([noise]*3, -1)*np.array([.5, .55, .7])
hi = np.clip((Es-250)/650, 0, 1)[..., None]; base = base*(1-hi*.30)+np.array([193, 164, 118.])*hi*.30
F = gaussian_filter(tree(xx/PX, yy/PX).astype(float), 1.6)[..., None]; base = base*(1-F*.42)+np.array([128, 142, 98.])*F*.42
sh = np.clip((gx*-.6+gy*-.6)*1.1, -9, 9)[..., None]; base = np.clip(base+sh*2.1, 0, 255)
im = Image.fromarray(base.astype(np.uint8)).resize((IW*2, IH*2), Image.BICUBIC); dr = ImageDraw.Draw(im, 'RGBA'); sl = np.hypot(gx, gy)
for y in range(0, IH, 4):
    for x in range(0, IW, 3):
        X, Y = x+rng.uniform(-1.3, 1.3), y+rng.uniform(-1.3, 1.3); i, j = min(IH-1, max(0, int(Y))), min(IW-1, max(0, int(X))); s = sl[i, j]
        if s < 1.7: continue
        ux, uy = -gx[i, j]/s, -gy[i, j]/s; l = 3.2+min(3, s*.35); a = int(min(150, 34+s*15)); wd = 1 if s < 5 else 2
        dr.line([(X*2, Y*2), ((X+ux*l)*2, (Y+uy*l)*2)], fill=(92, 66, 38, a), width=wd)
T = tree(xx/PX, yy/PX)
for y in range(0, IH, 7):
    for x in range(0, IW, 7):
        X, Y = x+rng.uniform(-2.5, 2.5), y+rng.uniform(-2.5, 2.5); i, j = min(IH-1, max(0, int(Y))), min(IW-1, max(0, int(X)))
        if T[i, j] and F[i, j, 0] > .4:
            q = rng.uniform(2.2, 3.6); dr.ellipse([X*2-q, Y*2-q, X*2+q, Y*2+q*.8], fill=(104, 124, 76, 120), outline=(62, 76, 44, 130))
im = im.resize((IW, IH), Image.LANCZOS); im.save(OUT/'backdrop.jpg', quality=70, optimize=True, progressive=True)
print('backdrop', im.size, (OUT/'backdrop.jpg').stat().st_size)
from collections import Counter; print(Counter(hexes))
