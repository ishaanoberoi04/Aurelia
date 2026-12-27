"""The Aurelia room, floors 1-10: one bay wide. Bed and lounge at the glass, slate bathroom behind an internal window, wardrobe hall by the door.
usage: python room.py <polyhaven dir> <out.blend>"""
from kit import *
W = 7.35; B0, B1 = 6.2, 6.32; HX = 2.75                       # bathroom wall, hall wall
PL = ((.3, 2.6), (4.9, 7.0))
with group('static'):
    # shell
    box(.1, .06, -.03, 7.3, B0, 0, 'oak'); box(.1, B0, -.03, HX+.06, 10.4, 0, 'oak'); box(HX+.06, B0, -.03, 7.3, 10.4, 0, 'paving')
    wall(-.1, 0, .1, D+.1); wall(.1, 10.4, W, D+.1); wall(7.25, 0, W, D+.1)
    wall(HX, B0, 4.25, B1); wall(7.05, B0, 7.25, B1); box(4.25, B0, 0, 7.05, B1, .12, 'walnut'); box(4.25, B0, 2.42, 7.05, B1, H, 'plaster'); caps.append((4.25, B0, 7.05, B1))
    wall(HX, B1, HX+.12, 6.95); wall(HX, 7.9, HX+.12, 10.4); door('y', HX, HX+.12, 6.95, 7.9)
    for a in (4.25, 5.65, 7.05): box(a-.03, B0-.01, .12, a+.03, B1+.01, 2.42, 'bronze', .004)
    for z in (.12, 2.36): box(4.25, B0-.01, z, 7.05, B1+.01, z+.05, 'bronze', .004)
    glaze(.1, 7.25, 4, 'x', .03, -1, slide=1)
    # slate lining in the bathroom, fluted walnut behind the bed
    box(HX+.12, 10.38, 0, 7.25, 10.4, H, 'paving'); box(7.23, B1, 0, 7.25, 10.4, H, 'paving'); box(HX+.12, B1, 0, 4.22, B1+.02, H, 'paving'); box(HX+.12, 7.95, 0, HX+.14, 10.4, H, 'paving')
    fluted(1.2, 5.9, .06, H, .1, 'walnut', axis='y', face=1); box(.1, 1.2, 0, .13, 5.9, .06, 'dark')
    box(.55, 10.36, 0, 1.6, 10.41, 2.4, 'walnut', .004); cyl(1.47, 10.32, .85, 1.35, .012, 'bronze')
    for a in ((7.235, .3, 7.25, 6.2), (1.7, 10.385, HX, 10.4)): box(a[0], a[1], 0, a[2], a[3], .09, 'walnut')
    balcony(W, PL, right='fin', left=True)
with group('glass'):
    for a, b in ((4.28, 5.62), (5.68, 7.02)): box(a, B0+.054, .17, b, B0+.066, 2.36, 'glass_window')
with group('ceiling'):
    cove((.1, 0, 7.25, B0+.06), (.8, .75, 6.55, 5.5)); box(.1, B0+.06, H, HX+.06, 10.4, H+.03, 'plaster'); box(HX+.06, B0+.06, H, 7.25, 10.4, H+.03, 'plaster')
    for x, y in ((.45, 5.85), (3.4, 5.85), (6.9, 5.85), (1.75, 7.0), (1.75, 8.4), (1.75, 9.8), (3.4, 7.3), (4.9, 9.7), (6.4, 9.7), (6.5, 7.4), (4.9, 7.6)): down(x, y)
with group('static'):
    rug(2.1, 3.75, 1.95, 1.75); bed(-7.33, 1.15, head='leather', accent='leather'); books(.42, 5.0, .52, 61, 2)
    # lounge
    rug(5.55, 1.75, 1.5, 1.15, m='rug'); sofa(6.68, 1.75, math.pi/2, 1.95, 'linen', 'leather', 5); round_table(5.45, 1.8, .42, .36, 'travertine'); books(5.38, 1.72, .36, 4, 2); vase('ceramic_vase_04', 5.6, 1.98, .36, .2); barrel(4.15, 1.05, math.radians(-155), 'leather'); floor_lamp(6.95, .52)
    # desk and screen opposite the bed
    box(6.72, 3.25, .72, 7.24, 5.55, .755, 'walnut', .006); box(6.75, 4.55, .10, 7.24, 5.53, .715, 'walnut', .004); box(6.745, 4.56, .40, 6.755, 5.52, .405, 'dark'); [box(6.76, y, 0, 6.80, y+.04, .72, 'bronze', .003) for y in (3.29,)]; screen('y', 7.25, 3.45, 5.05, 1.12, 2.02, -1)
    dining_chair(6.35, 3.75, math.pi); dome_lamp(7.03, 5.32, .755, .85); books(6.98, 3.55, .755, 13, 3); vase('ceramic_vase_01', 7.02, 5.0, .755, .2)
    # wardrobe hall: joinery, luggage bench, minibar niche, mirror
    wardrobe(.1, 6.35, 9.35, 1, .58, 2); picture('y', HX, 8.35, 9.75, .45, 2.15, -1, 'mirror'); box(.12, 9.45, .40, .62, 10.3, .47, 'leather', .03, 4); box(.12, 9.47, 0, .60, 10.28, .40, 'walnut', .004)
    # bathroom
    tub(-5.85, -.03, 'ceramic'); vanity(-3.85, 0, 'stone'); toilet(-4.6, 1.05); box(3.95, 9.0, 0, 3.97, 10.38, .012, 'bronze'); cyl(3.38, 9.75, 2.18, 2.2, .14, 'brass', 40); tube(fillet([(3.38, 9.75, 2.2), (3.38, 9.75, 2.32), (3.38, 10.38, 2.32)], .05), .011, 'brass'); box(3.28, 10.36, 1.05, 3.48, 10.38, 1.15, 'brass', .004)
    tube([(7.21, 8.75, 1.5), (7.21, 9.45, 1.5)], .01, 'brass'); curtain(8.8, 9.35, 7.18, .85, 1.5, 'linen', axis='y', folds=3, amp=.012, seed=9, face=(-1, 0, 0)); cushion(.5, .3, .09, 'linen', (4.95, 9.98, .885), seed=71); cyl(5.35, 6.75, 0, .46, .17, 'walnut', 36, .008); vase('ceramic_vase_02', 5.35, 6.75, .46, .2)
    for a0, a1, s in ((.18, .95, 1), (6.45, 7.18, 2)): curtain(a0, a1, .2, .015, H-.01, seed=s)
    barrel(3.35, -1.15, math.radians(35)+math.pi, 'linen'); cyl(4.05, -1.0, 0, .42, .22, 'travertine', 40, .008); vase('ceramic_vase_04', 4.05, -1.0, .42, .2)
    pot(.62, 1.0, 1.6)
with group('glass'):
    box(3.955, 9.0, .012, 3.965, 10.36, 2.2, 'glass_rail')
with group('plants'):
    for i, (x, y, z, h) in enumerate(((5.6, 1.98, .54, .26), (5.35, 6.75, .62, .3))): plant('shrub_04', None, x, y, z-.05, h, i*1.3, .16)
    planting(PL)
with group('caps'):
    for a in caps: box(a[0], a[1], H+.001, a[2], a[3], H+.004, 'white')
with group('proxy'): box(-.2, -BAL, H+.21, W+.02, D+.2, H+.35, 'stone'); box(-.2, -BAL, -.33, W, D+.2, -.031, 'stone')
finish()
