# -*- coding: utf-8 -*-
"""
批量生成内置可选头像（圆形底色 + 左上高光 + 居中彩色 emoji）。
输出：miniprogram/images/avatars/avatar-<n>.png

用法：
    pip install pillow
    python tools/generate-avatars.py

修改 AVATARS 里的 (序号, 底色, emoji) 即可自定义。
emoji 字体：Windows 用 seguiemj.ttf；macOS 改 '/System/Library/Fonts/Apple Color Emoji.ttc'。
"""
import os
from PIL import Image, ImageDraw, ImageFont

SIZE = 200
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
                   'miniprogram', 'images', 'avatars')
FONT_PATH = 'C:/Windows/Fonts/seguiemj.ttf'

AVATARS = [
    (1, '#ffd7a8', '😀'),
    (2, '#bfe3ff', '😎'),
    (3, '#ffd0dd', '🤗'),
    (4, '#e2d4ff', '🥳'),
    (5, '#ffd9b3', '🐱'),
    (6, '#e6d3b3', '🐶'),
    (7, '#dcdcdc', '🐼'),
    (8, '#ffc9b3', '🦊'),
]


def hex2rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def darker(c, f=0.82):
    return tuple(int(v * f) for v in c)


def main():
    os.makedirs(OUT, exist_ok=True)
    font = ImageFont.truetype(FONT_PATH, 112)
    for idx, bg, emoji in AVATARS:
        base = hex2rgb(bg)
        img = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
        ImageDraw.Draw(img).ellipse([0, 0, SIZE - 1, SIZE - 1], fill=base + (255,))
        # 右下打暗 → 立体感
        ov = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
        ImageDraw.Draw(ov).ellipse([-SIZE * 0.3, SIZE * 0.35, SIZE * 1.3, SIZE * 1.5], fill=darker(base) + (110,))
        img = Image.alpha_composite(img, ov)
        # 左上高光
        ov2 = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
        ImageDraw.Draw(ov2).ellipse([SIZE * 0.08, SIZE * 0.06, SIZE * 0.62, SIZE * 0.5], fill=(255, 255, 255, 90))
        img = Image.alpha_composite(img, ov2)
        # 居中 emoji
        d = ImageDraw.Draw(img)
        bbox = d.textbbox((0, 0), emoji, font=font, embedded_color=True)
        w, h = bbox[2] - bbox[0], bbox[3] - bbox[1]
        d.text(((SIZE - w) / 2 - bbox[0], (SIZE - h) / 2 - bbox[1]), emoji, font=font, embedded_color=True)
        img.save(os.path.join(OUT, 'avatar-%d.png' % idx))
    print('生成头像 %d 张 -> %s' % (len(AVATARS), OUT))


if __name__ == '__main__':
    main()
