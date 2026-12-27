"""Solar position for Budapest (47.5 N, 19.05 E) on 5 September, CEST. Mirrors src/utils/sun.js."""
import math
LAT, LON, DAY, TZ, FACING = math.radians(47.5), 19.05, 248, 2, 210
def sun(t):
    g = 2*math.pi/365*(DAY-1+(t-12)/24)
    dec = .006918-.399912*math.cos(g)+.070257*math.sin(g)-.006758*math.cos(2*g)+.000907*math.sin(2*g)-.002697*math.cos(3*g)+.00148*math.sin(3*g)
    eot = 229.18*(.000075+.001868*math.cos(g)-.032077*math.sin(g)-.014615*math.cos(2*g)-.040849*math.sin(2*g))
    h = math.radians(((t*60+eot+4*LON-60*TZ)/4)-180); s = math.sin(LAT)*math.sin(dec)+math.cos(LAT)*math.cos(dec)*math.cos(h); alt = math.asin(s)
    az = math.degrees(math.atan2(math.sin(h), math.cos(h)*math.sin(LAT)-math.tan(dec)*math.cos(LAT)))+180
    a = math.radians(FACING-az); return (math.sin(a)*math.cos(alt), math.sin(alt), math.cos(a)*math.cos(alt)), math.degrees(alt), az   # three.js axes
if __name__ == '__main__':
    for t in (6, 6.4, 8, 9.5, 11, 12.5, 14, 15.5, 17, 17.92, 18.6, 19, 19.7): d, a, z = sun(t); print(t, [round(x, 3) for x in d], round(a, 1), round(z))
