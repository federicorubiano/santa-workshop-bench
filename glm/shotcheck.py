import sys
from PIL import Image

def name_color(r, g, b):
    lum = 0.299 * r + 0.587 * g + 0.114 * b
    if lum < 30: return 'black'
    if lum > 235 and abs(r - g) < 14 and abs(g - b) < 14: return 'white'
    if b > r + 22 and b > 100: return 'skyblue' if lum > 120 else ('deepblue' if lum > 40 else 'navy')
    if lum < 55 and b > r: return 'darknavy'
    if r > 150 and g > 130 and b < 110: return 'warm/wood'
    if r > 120 and r > g + 30 and r > b + 30: return 'red'
    if g > r + 12 and g > b + 12: return 'green'
    if r > 200 and g > 160 and b < 140: return 'gold/tan'
    if lum > 190 and b > r + 8: return 'snowblue'
    if lum > 165: return 'palegray'
    if r > g > b and r > 90: return 'brown'
    if b > r + 8 and b > g + 8: return 'blue'
    if lum < 70: return 'dark'
    return 'mid'

def region(pix, W, H, x0, y0, x1, y1):
    from collections import Counter
    c = Counter()
    rs = gs = bs = 0
    n = 0
    for y in range(y0, y1, 1):
        for x in range(x0, x1, 1):
            p = pix[x, y]
            r, g, b = p[0], p[1], p[2]
            rs += r; gs += g; bs += b; n += 1
            c[name_color(r, g, b)] += 1
    mean = (rs // n, gs // n, bs // n)
    tot = sum(c.values())
    top = [(k, round(v * 100 / tot)) for k, v in c.most_common(5)]
    return mean, top

def main(path):
    im = Image.open(path).convert('RGB')
    W, H = im.size
    pix = im.load()
    print(f'== {path} ({W}x{H}) ==')
    print('GRID (dominant color per cell, 6 rows x 8 cols):')
    for gy in range(6):
        row = []
        for gx in range(8):
            _, top = region(pix, W, H, gx * W // 8, gy * H // 6, (gx + 1) * W // 8, (gy + 1) * H // 6)
            row.append(top[0][0] + ':' + str(top[0][1]) + '%')
        print('  ' + ' | '.join(row))
    probes = {
        'top-left sky': (0.0, 0.0, 0.35, 0.25),
        'top-right sky': (0.65, 0.0, 1.0, 0.25),
        'center (workshop)': (0.32, 0.35, 0.68, 0.72),
        'lower-mid (site/dock)': (0.3, 0.62, 0.75, 0.95),
        'bottom (foreground)': (0.0, 0.8, 1.0, 1.0),
        'left-mid': (0.0, 0.35, 0.3, 0.65),
        'right-mid': (0.7, 0.35, 1.0, 0.65),
    }
    for name, (fx0, fy0, fx1, fy1) in probes.items():
        mean, top = region(pix, W, H, int(fx0 * W), int(fy0 * H), int(fx1 * W), int(fy1 * H))
        print(f'PROBE {name}: mean={mean} top={[(k, v) for k, v in top]}')
    lum = lambda p: 0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2]
    lums = [lum(pix[x, y]) for y in range(0, H, 8) for x in range(0, W, 8)]
    lums.sort()
    print(f'GLOBAL: lum p5={lums[len(lums)//20]:.0f} p50={lums[len(lums)//2]:.0f} p95={lums[len(lums)*19//20]:.0f}')

if __name__ == '__main__':
    for p in sys.argv[1:]:
        main(p)
