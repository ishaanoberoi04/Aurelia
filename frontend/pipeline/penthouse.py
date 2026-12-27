"""The Crown Penthouse, floors 46-50: salon, dining, kitchen, library, main bedroom with dressing room and bathroom, guest bedroom with bathroom, terrace with spa.
usage: python penthouse.py <polyhaven dir> <out.blend>"""
from kit import *
W = 21.2; G = 4.7; M_ = 14.3                                    # guest wing | salon | main bedroom
PL = ((.3, 3.4), (7.2, 9.6), (18.0, 20.8))
with group('static'):
    # shell
    box(.1, .06, -.03, G+.08, 6.08, 0, 'herringbone'); box(.1, 6.08, -.03, G+.08, 10.4, 0, 'marble'); box(G+.08, .06, -.03, M_+.08, 10.4, 0, 'marble'); box(M_+.08, .06, -.03, W-.08, 5.98, 0, 'herringbone'); box(M_+.08, 5.98, -.03, 17.25, 10.4, 0, 'herringbone'); box(17.25, 5.98, -.03, W-.08, 10.4, 0, 'marble')
    wall(-.1, 0, .1, D+.1); wall(.1, 10.4, W, D+.1)
    wall(G, 0, G+.15, 4.7); wall(G, 5.65, G+.15, 10.4); door('y', G, G+.15, 4.7, 5.65)
    wall(.1, 6.0, 3.3, 6.15); wall(4.25, 6.0, G, 6.15); door('x', 6.0, 6.15, 3.3, 4.25)
    wall(M_, 0, M_+.15, 4.5); wall(M_, 5.7, M_+.15, 10.4); door('y', M_, M_+.15, 4.5, 5.7)
    wall(M_+.15, 5.9, 15.2, 6.05); wall(16.5, 5.9, W-.08, 6.05); door('x', 5.9, 6.05, 15.2, 16.5)
    wall(17.2, 6.05, 17.32, 7.0); wall(17.2, 8.1, 17.32, 10.4); door('y', 17.2, 17.32, 7.0, 8.1)
    # glazing and the solid corner behind the bathroom
    glaze(.1, G, 3, 'x', .03, -1); glaze(G+.15, M_, 5, 'x', .03, -1, slide=2); glaze(M_+.15, W-.05, 4, 'x', .03, -1); glaze(.03, 5.9, 3, 'y', W-.03, 1); glaze(6.05, 8.95, 2, 'y', W-.03, 1)
    box(W-.1, 8.95, 0, W+.05, D+.1, H, 'stone'); caps.append((W-.1, 8.95, W+.05, D+.1))
    # linings: book-matched marble in the bathrooms, walnut flutes behind the beds
    box(17.32, 10.38, 0, W-.08, 10.4, H, 'marble'); box(17.32, 8.14, 0, 17.34, 10.4, H, 'marble'); box(W-.12, 9.0, 0, W-.1, 10.4, H, 'marble'); box(17.32, 6.05, 0, W-.08, 6.07, H, 'marble'); box(.1, 10.38, 0, G, 10.4, H, 'marble'); box(.1, 6.15, 0, .12, 10.4, H, 'marble'); box(G-.02, 6.15, 0, G, 10.4, H, 'marble')
    fluted(.35, 4.4, .06, H, M_+.15, 'walnut', axis='y', face=1); fluted(.35, 5.4, .06, H, .1, 'walnut', axis='y', face=1); box(M_+.15, .35, 0, M_+.18, 4.4, .06, 'dark')
    fluted(G+.25, 6.95, .06, H, 10.4, 'walnut', axis='x', face=-1)
    # entrance doors
    for a, b in ((7.05, 7.78), (7.80, 8.53)): box(a, 10.36, 0, b, 10.41, 2.4, 'walnut', .004)
    for x in (7.72, 7.86): cyl(x, 10.31, .75, 1.55, .013, 'brass')
    balcony(W, PL, left=True)
with group('ceiling'):
    cove((G+.15, 0, M_, 5.05), (5.6, .7, 13.4, 4.35)); cove((G+.15, 5.05, M_, 10.4), (6.6, 5.75, 11.6, 7.15)); cove((M_+.15, 0, W, 5.98), (15.3, .8, 20.3, 4.9)); box(.1, 0, H, G+.15, 10.4, H+.03, 'plaster'); box(M_+.15, 5.98, H, W, 10.4, H+.03, 'plaster')
    for x, y in ((.7, .8), (4.1, .8), (4.1, 5.3), (1.0, 7.0), (3.6, 8.0), (1.4, 9.7), (3.0, 9.7), (5.4, 6.4), (5.6, 8.0), (5.6, 9.6), (7.8, 9.5), (9.9, 9.35), (11.2, 9.35), (12.6, 9.35), (13.2, 6.3), (15.9, 6.7), (15.9, 8.2), (15.9, 9.7), (18.2, 7.4), (18.2, 9.3), (19.4, 9.5), (20.5, 9.7), (20.2, 6.6)): down(x, y)
    pendants((10.05, 11.05, 12.05), 8.42); globes(9.1, 6.1, 13, 1.25)
with group('static'):
    # salon: two sofas across a stone table, fire beside them, piano at the window
    rug(10.75, 2.55, 2.75, 1.95, m='rug'); sofa(10.75, .98, 0, 3.1, 'boucle', 'ink', 1); sofa(10.75, 4.12, math.pi, 3.1, 'boucle', 'ink', 7)
    grid([[(10.75+(x-10.75)*f, 2.55+(y-2.55)*f, z) for x, y in sq(10.75, 2.55, .82, .5, .45)] for f, z in ((.02, .022), (.90, .022), (.92, .05), (.92, .24), (1, .26), (1, .335), (.985, .35), (.02, .35))], 'nero', closed_u=True, smooth=45); books(10.4, 2.45, .35, 3, 3); books(11.15, 2.7, .35, 5, 2); vase('ceramic_vase_01', 10.85, 2.4, .35, .3)
    fireplace(M_, 1.2, 3.9); picture('y', M_-.38, 1.75, 3.35, 1.25, 2.3, -1); barrel(8.35, 1.95, .12, 'ink'); barrel(8.35, 3.2, -.12, 'ink'); cyl(8.05, 2.58, 0, .5, .2, 'brass', 40, .006); dome_lamp(8.05, 2.58, .5, .85)
    for y in (.98, 4.12): cyl(12.65, y, 0, .5, .2, 'brass', 40, .006)
    dome_lamp(12.65, 4.12, .5); vase('ceramic_vase_02', 12.65, .98, .5, .24)
    piano(6.35, 1.35, 0); floor_lamp(5.2, .55)
    # dining for ten
    dining_table(9.1, 6.1, 3.3, 1.08); [dining_chair(9.1+x, 6.1+s*.78, s*math.pi/2) for x in (-1.14, -.38, .38, 1.14) for s in (-1, 1)]; [dining_chair(9.1+s*1.92, 6.1, (0 if s > 0 else math.pi)) for s in (-1, 1)]
    vase('ceramic_vase_02', 9.1, 6.1, .755, .28); vase('ceramic_vase_04', 9.62, 6.1, .755, .18)
    kitchen(6.98, 'walnut', 'nero')
    # library corner
    bookcase(G+.15, 6.0, 10.3, .36, 1, 8); rug(6.35, 8.3, .95, 1.1, .5); barrel(6.2, 8.7, math.radians(-25), 'leather'); cyl(6.35, 7.65, 0, .5, .19, 'walnut', 40, .006); dome_lamp(6.35, 7.65, .5, .85)
    # main bedroom
    rug(16.55, 2.6, 1.85, 1.75); bed(7.0, 0, head='ink', accent='ink'); barrel(19.9, 1.25, math.radians(140), 'boucle'); barrel(19.95, 2.75, math.radians(-150), 'boucle'); round_table(20.35, 2.0, .27, .48, 'nero'); vase('ceramic_vase_01', 20.35, 2.0, .48, .24); floor_lamp(20.75, .55); picture('x', 5.9, 17.3, 19.1, 1.0, 2.05, -1); box(17.2, 5.45, .28, 19.2, 5.88, .72, 'walnut', .006); box(17.18, 5.43, .72, 19.22, 5.89, .745, 'nero', .004); books(17.6, 5.66, .745, 14, 3); vase('ceramic_vase_04', 18.9, 5.66, .745, .24)
    # dressing room with island
    wardrobe(M_+.15, 6.15, 10.3, 1, .6, 12); wardrobe(17.2, 8.2, 10.3, -1, .5, 15); box(15.65, 7.55, .08, 16.25, 9.45, .86, 'walnut', .005); box(15.62, 7.52, .86, 16.28, 9.48, .90, 'marble', .004); box(15.68, 7.6, 0, 16.22, 9.4, .08, 'dark'); [box(15.64, 7.62+i*.61, .2+k*.22, 15.652, 8.17+i*.61, .208+k*.22, 'brass') for i in range(3) for k in range(3)]; box(15.75, 7.75, .901, 16.1, 8.1, .955, 'leather', .008); vase('ceramic_vase_02', 15.95, 9.15, .90, .2); picture('x', 10.4, 15.35, 16.5, .3, 2.25, -1, 'mirror')
    # main bathroom
    tub(7.75, 0, 'marble'); vanity(9.15, 0, 'nero'); box(20.0, 8.96, 0, W-.1, 8.985, .012, 'bronze'); cyl(20.65, 9.75, 2.18, 2.2, .14, 'brass', 40); tube(fillet([(20.65, 9.75, 2.2), (20.65, 9.75, 2.32), (20.65, 10.38, 2.32)], .05), .011, 'brass'); cyl(18.75, 6.75, 0, .46, .17, 'walnut', 36, .008); cushion(.4, .3, .1, 'linen', (18.75, 6.75, .51), seed=72)
    # guest bedroom and bathroom
    rug(2.15, 2.4, 1.75, 1.6); bed(-7.33, -.2, head='boucle', accent='velvet'); barrel(4.0, .95, math.radians(140), 'velvet'); box(4.27, 1.75, .30, 4.69, 3.9, .70, 'walnut', .006); screen('y', G, 2.05, 3.65, 1.05, 1.95, -1); dome_lamp(4.48, 3.65, .70, .85); books(4.48, 2.05, .70, 44, 3)
    vanity(-7.9, 0, 'marble'); toilet(-7.35, 0); box(3.4, 9.1, 0, 3.42, 10.38, .012, 'bronze'); cyl(4.05, 9.75, 2.18, 2.2, .14, 'brass', 40); tube(fillet([(4.05, 9.75, 2.2), (4.05, 9.75, 2.32), (4.05, 10.38, 2.32)], .05), .011, 'brass')
    for a0, a1, s in ((.18, .85, 1), (4.0, 4.65, 2), (4.95, 5.5, 3), (13.5, 14.2, 4), (14.55, 15.2, 5), (20.4, 21.05, 6)): curtain(a0, a1, .2, .015, H-.01, seed=s)
    curtain(.3, .95, W-.2, .015, H-.01, axis='y', seed=7, face=(-1, 0, 0)); curtain(5.15, 5.85, W-.2, .015, H-.01, axis='y', seed=8, face=(-1, 0, 0))
    # terrace
    spa(16.3, -1.1); sunbed(11.2, -1.05, math.radians(82)); sunbed(13.5, -1.05, math.radians(82)); cyl(12.35, -1.55, 0, .36, .2, 'travertine', 40, .008); vase('ceramic_vase_04', 12.35, -1.55, .36, .18); barrel(4.6, -1.05, .5+math.pi, 'linen'); barrel(6.3, -1.05, -.5, 'linen'); cyl(5.45, -1.0, 0, .42, .24, 'travertine', 40, .008); books(5.45, -1.0, .42, 81, 2)
    pot(5.25, 4.35, 1.75); pot(13.75, 6.4, 1.7, 'stone', 'c', 1.1); pot(20.7, 5.4, 1.2, 'stone', 'c', 2.2, .85)
with group('glass'):
    box(20.0, 8.968, .012, W-.12, 8.978, 2.2, 'glass_rail'); box(20.0, 8.98, .012, 20.01, 9.9, 2.2, 'glass_rail'); box(3.405, 9.1, .012, 3.415, 10.36, 2.2, 'glass_rail')
with group('plants'):
    for i, (x, y, z, h) in enumerate(((10.85, 2.4, .62, .32), (9.1, 6.1, 1.0, .36), (9.62, 6.1, .9, .24), (12.65, .98, .7, .3), (20.35, 2.0, .70, .3), (18.9, 5.66, .95, .28), (9.93, 8.55, 1.12, .34))): plant('shrub_04', None, x, y, z-.06, h, i*1.3, .16)
    planting(PL, 9)
with group('caps'):
    for a in caps: box(a[0], a[1], H+.001, a[2], a[3], H+.004, 'white')
with group('proxy'): box(-.2, -BAL, H+.21, W+.02, D+.2, H+.35, 'stone'); box(-.2, -BAL, -.33, W, D+.2, -.031, 'stone')
finish()
