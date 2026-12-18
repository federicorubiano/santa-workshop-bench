from PIL import Image
import sys

path = sys.argv[1]
width = int(sys.argv[2]) if len(sys.argv) > 2 else 112
image = Image.open(path).convert('RGB')
w, h = image.size
height = max(1, int(h / w * width * 0.46))
image = image.resize((width, height), Image.Resampling.BOX)
palette = [
    ((5, 17, 31), ' '), ((17, 36, 56), ' '), ((39, 64, 85), '.'),
    ((173, 196, 211), ':'), ((220, 233, 238), 'S'),
    ((92, 58, 40), '#'), ((137, 91, 55), 'w'), ((47, 37, 31), 'D'),
    ((83, 96, 104), 'O'), ((49, 65, 72), 'o'),
    ((100, 155, 173), '~'), ((52, 100, 83), 'T'),
    ((225, 171, 82), '*'), ((180, 57, 52), 'R'),
    ((78, 122, 82), 'G'), ((199, 180, 143), 'P')
]
chars = []
for y in range(height):
    row = ''
    for x in range(width):
        r, g, b = image.getpixel((x, y))
        best = min(palette, key=lambda item: (item[0][0]-r)**2 + (item[0][1]-g)**2 + (item[0][2]-b)**2)
        row += best[1]
    chars.append(row.rstrip())
print(f'{path} {w}x{h}')
print('\n'.join(chars))