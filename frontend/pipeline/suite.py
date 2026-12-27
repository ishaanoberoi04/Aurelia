"""The Aurelia suite: living, dining, kitchen, bedroom, bathroom, balcony. Origin = front-left corner at finished floor.
usage: python suite.py <polyhaven dir> <out.blend>"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
W = 13.
# ---------------------------------------------------------------- shell
with group('static'):
    box(.1, .06, -.03, 7.3, 10.4, 0, 'herringbone'); box(7.3, .06, -.03, 12.92, 5.87, 0, 'herringbone'); box(7.3, 5.87, -.03, 12.92, 10.4, 0, 'travertine')
    wall(-.1, 0, .1, D+.1); wall(.1, 10.4, W+.0, D+.1)
    wall(7.3, 0, 7.45, 4.5); wall(7.3, 5.45, 7.45, 10.4); box(7.3, 4.5, 2.3, 7.45, 5.45, H, 'plaster'); caps.append((7.3, 4.5, 7.45, 5.45))
    wall(7.45, 5.8, 9.2, 5.95); wall(11.6, 5.8, W-.08, 5.95); box(9.2, 5.8, 2.42, 11.6, 5.95, H, 'plaster'); caps.append((9.2, 5.8, 11.6, 5.95))
    for a, b in ((4.46, 4.52), (5.43, 5.49)): box(7.26, a, 0, 7.49, b, 2.34, 'walnut', .004)
    box(7.26, 4.46, 2.3, 7.49, 5.49, 2.36, 'walnut', .004)
    for a, b in ((9.14, 9.24), (11.56, 11.66)): box(a, 5.74, 0, b, 6.01, 2.46, 'walnut', .004)
    box(9.14, 5.74, 2.40, 11.66, 6.01, 2.50, 'walnut', .004)
    # wall linings
    fluted(.35, 4.4, .06, H, 7.45, 'walnut', axis='y', face=1); fluted(.35, 4.4, .06, H, 7.3, 'walnut', axis='y', face=-1)
    box(7.27, .1, 0, 7.29, 4.45, .06, 'dark'); fluted(5.95, 9.7, .06, H, .1, 'walnut', axis='y', face=1)
    box(.1, .9, 0, .32, 4.3, H, 'travertine'); 
    for z in (.55, 1.15, 1.75): box(.24, 1.5, z, .325, 3.7, z + .46, 'dark'); box(.25, 1.5, z - .02, .40, 3.7, z, 'walnut', .003); box(.255, 1.52, z + .445, .27, 3.68, z + .455, 'glow_strip')
    box(7.45, 5.95, 0, 7.47, 10.4, H, 'travertine'); box(7.47, 10.38, 0, W-.08, 10.4, H, 'travertine'); box(7.47, 5.95, 0, 9.14, 5.97, H, 'travertine')
    # entrance door
    box(.5, 10.36, 0, 1.55, 10.41, 2.4, 'walnut', .004); cyl(1.42, 10.32, .85, 1.35, .012, 'bronze')
    # skirting
    for a in ((.1, 4.3, .115, 10.4), (1.6, 10.385, 2.0, 10.4)): box(a[0], a[1], 0, a[2], a[3], .09, 'walnut')

# ---------------------------------------------------------------- glazing
with group('static'):
    glaze(.1, 7.3, 4, 'x', .03, -1, slide=1); glaze(7.45, W-.05, 3, 'x', .03, -1); glaze(.03, 5.8, 3, 'y', W-.03, 1); glaze(5.95, 8.95, 2, 'y', W-.03, 1)
    box(W-.1, 8.95, 0, W+.05, D+.1, H, 'stone'); caps.append((W-.1, 8.95, W+.05, D+.1)); box(W-.12, 9.0, 0, W-.1, 10.4, H, 'travertine')

# ---------------------------------------------------------------- balcony
with group('static'):
    box(-.1, -BAL, -.03, W, -.02, 0, 'travertine')
    for i in range(9):
        x = .05 + i * (W - .15) / 8; box(x-.012, -BAL+.05, 0, x+.012, -BAL+.09, 1.04, 'bronze', .003)
    box(0, -BAL+.035, 1.04, W, -BAL+.105, 1.075, 'bronze', .006)
    box(W-.1, -BAL+.05, 1.04, W-.03, 0, 1.075, 'bronze', .006)
    for x0, x1 in ((.2, 3.4), (9.4, 12.6)):
        box(x0, -BAL+.14, 0, x1, -BAL+.56, .46, 'stone', .012); box(x0+.05, -BAL+.19, .40, x1-.05, -BAL+.51, .463, 'soil')
with group('glass'):
    for i in range(8):
        x = .05 + i * (W - .15) / 8; box(x+.03, -BAL+.064, .06, x+(W-.15)/8-.03, -BAL+.076, 1.03, 'glass_rail')
    box(W-.07, -BAL+.12, .06, W-.058, -.06, 1.03, 'glass_rail')

# ---------------------------------------------------------------- ceiling (hidden in the cutaway)
with group('ceiling'):
    # dropped perimeter with a raised, cove-lit field over the living room
    a, b, c, d, z = .85, .8, 6.55, 4.6, H
    for q in ((.1, 0, 7.3, b), (.1, d, 7.3, 10.4), (.1, b, a, d), (c, b, 7.3, d)): box(q[0], q[1], z, q[2], q[3], z+.03, 'plaster')
    box(a-.15, b-.15, z+.17, c+.15, d+.15, z+.2, 'plaster')
    for q in ((a-.15, b-.13, c+.15, b-.11), (a-.15, d+.11, c+.15, d+.13), (a-.13, b-.15, a-.11, d+.15), (c+.11, b-.15, c+.13, d+.15)): box(q[0], q[1], z+.05, q[2], q[3], z+.075, 'glow_cove')
    for q in ((a-.15, b-.15, c+.15, b-.14), (a-.15, d+.14, c+.15, d+.15), (a-.15, b-.15, a-.14, d+.15), (c+.14, b-.15, c+.15, d+.15)): box(q[0], q[1], z+.03, q[2], q[3], z+.17, 'plaster')
    box(7.45, 0, z, W, 10.4, z+.03, 'plaster')
    for x, y in ((1.4, 5.4), (5.9, 5.4), (1.0, 9.2), (2.6, 9.4), (4.0, 9.4), (5.4, 9.4), (8.3, .7), (12.2, 4.9), (8.3, 4.9), (8.6, 9.3), (9.8, 9.3), (11.2, 9.3), (12.3, 9.8), (8.6, 7)): down(x, y)
    # ring pendants
    for r, zz, dx, dy in ((.62, 1.98, 0, 0), (.44, 2.2, .28, .2)):
        ang = np.linspace(0, 2*np.pi, 56, endpoint=False); X, Y = 3.4+dx, 6.15+dy
        tube([(X+r*math.cos(t), Y+r*math.sin(t), zz) for t in ang], .016, 'bronze', 8, True); tube([(X+(r-.012)*math.cos(t), Y+(r-.012)*math.sin(t), zz-.012) for t in ang], .011, 'glow_ring', 6, True)
        for k in (0, 2.09, 4.19): tube([(X+r*math.cos(k), Y+r*math.sin(k), zz), (X+r*.3*math.cos(k), Y+r*.3*math.sin(k), H)], .0025, 'bronze', 5)
    for x in (3.1, 4.1, 5.1):
        lathe([(0, .19), (.02, .19), (.05, .175), (.10, .145), (.135, .09), (.15, 0), (.143, 0), (.128, .085), (.09, .135), (0, .165)], 'bronze', (x, 8.42, 1.82), 32)
        cyl(x, 8.42, 2.0, H, .006, 'bronze', 8); lathe([(0, .05), (.03, .06), (.045, .1), (0, .14)], 'glow_bulb', (x, 8.42, 1.8), 14)

# ---------------------------------------------------------------- living
with group('static'):
    grid([[(3.55+a*2.35*f, 2.45+b*1.75*f, z) for a, b in [(math.copysign(abs(math.cos(t))**.32, math.cos(t)), math.copysign(abs(math.sin(t))**.32, math.sin(t))) for t in np.linspace(0, 2*np.pi, 72, endpoint=False)]] for f, z in ((1, .002), (1, .016), (.993, .022), (.6, .022), (.02, .022))], 'rug', closed_u=True, smooth=40)
    cx, cy = 3.55, 1.5; A0, A1 = math.radians(14), math.radians(166)
    arc_body(cx, cy, rsec(1.62, 2.52, .07, .43, .09, crown=.025), A0, A1, 'boucle', 90, .42); arc_body(cx, cy, rsec(2.30, 2.62, .12, .78, .13), A0+.03, A1-.03, 'boucle', 90, .3); arc_body(cx, cy, rsec(1.75, 2.45, .0, .08, .03), A0+.06, A1-.06, 'dark', 60, .3)
    for i, (a, m, s) in enumerate(((24,'linen',.46), (38,'velvet',.42), (74,'boucle',.48), (90,'linen',.44), (136,'velvet',.42), (150,'linen',.48))):
        t = math.radians(a); cushion(s, s, .17, m, (cx+2.17*math.cos(t), cy+2.17*math.sin(t), .43+s*.47), (math.radians(-72), 0, t-math.pi/2), seed=i)
    lathe([(0,0),(.62,0),(.64,.02),(.64,.045),(.70,.07),(.74,.09),(.75,.11),(.75,.31),(.735,.33),(0,.332)], 'travertine', (cx, 1.75, .02), 72)
    cz = .352; z = books(3.25, 1.6, cz, 3); books(3.85, 2.05, cz, 5, 2)
    vase('ceramic_vase_01', 3.72, 1.5, cz, .3)
    for x, y, f in ((1.25, .95, .55), (5.75, 1.0, math.pi-.55)): barrel(x, y, f+math.pi)
    cyl(1.05, 1.95, .0, .5, .19, 'brass', 40, .006); cyl(6.45, 3.95, .0, .52, .2, 'brass', 40, .006); dome_lamp(6.45, 3.95, .52)
    floor_lamp(.62, .5, .0, .0)
    # credenza and canvas
    box(6.84, .75, .18, 7.255, 3.35, .62, 'walnut', .006); box(6.82, .72, .62, 7.255, 3.38, .645, 'travertine', .005)
    for y in (1.6, 2.5): box(6.834, y-.002, .2, 6.842, y+.002, .61, 'dark')
    for y in (.95, 3.15): box(6.9, y-.02, 0, 7.2, y+.02, .18, 'bronze', .003)
    box(7.225, 1.25, 1.05, 7.262, 2.85, 2.15, 'bronze', .003); box(7.215, 1.275, 1.075, 7.228, 2.825, 2.125, 'art'); books(7.02, 1.15, .645, 11, 4); dome_lamp(7.03, 2.95, .645, .95)
    vase('ceramic_vase_04', .31, 1.8, .55, .22); vase('ceramic_vase_02', .31, 3.3, 1.15, .28); books(.31, 2.6, .55, 21, 3); books(.31, 2.0, 1.15, 24, 4); vase('ceramic_vase_01', .31, 2.5, 1.75, .26); books(.31, 3.2, 1.75, 29, 3)
    for a0, a1, s in ((.18, .95, 1), (6.5, 7.22, 2), (7.52, 8.2, 3), (12.2, 12.86, 4)): curtain(a0, a1, .2, .015, H-.01, seed=s)
    curtain(.3, .95, W-.2, .015, H-.01, axis='y', seed=7, face=(-1, 0, 0)); curtain(5.05, 5.75, W-.2, .015, H-.01, axis='y', seed=8, face=(-1, 0, 0))

# ---------------------------------------------------------------- dining
with group('static'):
    X, Y = 3.4, 6.15; e = [(math.copysign(abs(math.cos(t))**.75, math.cos(t))*1.15, math.copysign(abs(math.sin(t))**.75, math.sin(t))*.5) for t in np.linspace(0, 2*np.pi, 72, endpoint=False)]
    grid([[(X+a*f, Y+b*f, zz) for a, b in e] for f, zz in ((.02, .715), (.95, .715), (.99, .73), (1, .74), (.99, .752), (.97, .755), (.02, .755))], 'walnut', closed_u=True, smooth=50)
    for x in (X-.55, X+.55): lathe([(.0,0),(.24,0),(.25,.02),(.2,.05),(.13,.2),(.11,.38),(.14,.6),(.22,.715),(0,.715)], 'travertine', (x, Y, 0), 48)
    for i, x in enumerate((-.72, 0, .72)): dining_chair(X+x, Y-.72, -math.pi/2); dining_chair(X+x, Y+.72, math.pi/2)
    b = import_model(f'{SRC}/wooden_bowl_01/wooden_bowl_01.gltf'); s = drop(b); [decimate(q, .2) for q in b]
    for q in b: q.data.materials.clear(); q.data.materials.append(M('walnut')); [q.data.uv_layers.remove(l) for l in list(q.data.uv_layers)]
    move(b, X-.35, Y, .755, s=.42/max(s)); vase('ceramic_vase_02', X+.35, Y, .755, .27)

# ---------------------------------------------------------------- kitchen
with group('static'): kitchen()

# ---------------------------------------------------------------- bedroom
with group('static'):
    grid([[(9.55+a*1.75*f, 2.6+b*1.72*f, z) for a, b in [(math.copysign(abs(math.cos(t))**.2, math.cos(t)), math.copysign(abs(math.sin(t))**.2, math.sin(t))) for t in np.linspace(0, 2*np.pi, 72, endpoint=False)]] for f, z in ((1, .002), (1, .014), (.992, .02), (.6, .02), (.02, .02))], 'rug', closed_u=True, smooth=40)
    by = 2.6; bed()
    books(7.80, by+1.2, .52, 61, 2); barrel(12.0, 1.15, math.radians(55)+math.pi+.9); cyl(11.35, .62, 0, .48, .16, 'brass', 36, .006); vase('ceramic_vase_01', 11.35, .62, .48, .24); floor_lamp(12.55, .55)
# ---------------------------------------------------------------- bathroom
with group('static'):
    tub(); vanity(); shower(); toilet()
    curtain(8.55, 9.05, 7.53, .85, 1.5, 'linen', axis='y', folds=3, amp=.012, seed=9, face=(1, 0, 0)); cushion(.5, .3, .09, 'linen', (8.75, 9.98, .885), seed=71)
with group('glass'):
    box(11.405, 9.0, .012, 11.415, 9.9, 2.2, 'glass_rail'); box(11.42, 8.98, .012, 12.88, 8.99, 2.2, 'glass_rail')

# ---------------------------------------------------------------- balcony furniture
with group('static'):
    for x, f in ((5.0, .9), (6.9, math.pi-.9)): barrel(x, -1.15, f+math.pi, 'linen')
    cyl(5.95, -1.05, 0, .42, .24, 'travertine', 40, .008); books(5.95, -1.05, .42, 81, 2)

# ---------------------------------------------------------------- plants keep their own textures
with group('static'):
    lathe([(0,0),(.17,0),(.2,.02),(.25,.2),(.265,.36),(.25,.46),(.235,.46),(.24,.36),(.2,.4),(0,.4)], 'travertine', (.72, 4.85, 0), 48); lathe([(0,.40),(.235,.40)], 'soil', (.72, 4.85, 0), 32)
    lathe([(0,0),(.14,0),(.17,.02),(.21,.16),(.215,.3),(.2,.38),(.19,.38),(.19,.33),(0,.33)], 'stone', (12.5, 5.3, 0), 48); lathe([(0,.335),(.19,.335)], 'soil', (12.5, 5.3, 0), 32)
with group('plants'):
    plant('pachira_aquatica_01', ['pachira_aquatica_01_bark_d', 'pachira_aquatica_01_leaves_d'], .72, 4.85, .36, 1.75, .4, .5)
    plant('pachira_aquatica_01', ['pachira_aquatica_01_bark_c', 'pachira_aquatica_01_leaves_c'], 12.5, 5.3, .30, 1.05, 1.2, .5)
    for i, (x, y, z, h) in enumerate(((3.72, 1.5, .62, .3), (.31, 1.8, .75, .26), (3.75, 6.15, 1.0, .34), (2.95, 8.55, 1.12, .34), (11.35, .62, .70, .34))): plant('shrub_04', None, x, y, z - .06, h, i * 1.3, .16)
    r = random.Random(5)
    for x0 in (.2, 9.4):
        for i in range(7): plant('calathea_orbifolia_01' if i % 2 else 'fern_02', None, x0 + .35 + i * .42, -1.85 + r.uniform(-.04, .04), .42, r.uniform(.4, .62), r.uniform(0, 6), .3)

with group('caps'):
    for a in caps: box(a[0], a[1], H+.001, a[2], a[3], H+.004, 'white')
with group('proxy'):
    box(-.2, -BAL, H+.21, W+.02, D+.2, H+.35, 'stone'); box(-.2, -BAL, -.33, W, D+.2, -.031, 'stone')
finish()
