# -*- coding: utf-8 -*-
"""
批量生成商品图片（与项目现有风格一致：分类渐变底 + 柔光圆斑 + 居中彩色 emoji）。
用途：新增商品后，为其生成 miniprogram/images/goods/goods-<id>.png

用法：
    1) 安装依赖：pip install pillow
    2) 在下面 ITEMS 里按 (商品id, emoji, 分类) 增删条目
    3) 运行：python tools/generate-goods-images.py

注意：
    - emoji 使用系统彩色字体渲染。Windows 用 segoeui 的 seguiemj.ttf（默认已配好）；
      macOS 可改为 '/System/Library/Fonts/Apple Color Emoji.ttc'，Linux 需指定 Noto Color Emoji。
    - 生成的图片编号必须与 server 数据里的商品 id 对应（本脚本按 id 命名）。
"""
import os
from PIL import Image, ImageDraw, ImageFont

SIZE = 400
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
                   'miniprogram', 'images', 'goods')
FONT_PATH = 'C:/Windows/Fonts/seguiemj.ttf'   # macOS: /System/Library/Fonts/Apple Color Emoji.ttc

# 分类渐变（与前端一致）
CAT_BG = {
    '蔬菜': ('#eafaf0', '#c6f0d8'),
    '水果': ('#fff0f0', '#ffd6d6'),
    '肉类': ('#fdeee9', '#f8d2c4'),
    '蛋奶': ('#fff9e8', '#ffeab8'),
    '水产': ('#e9f4ff', '#c8e2ff'),
    '粮油': ('#fdf6e8', '#f3e2bd'),
}

# (商品 id, emoji, 分类) —— 按需增删
ITEMS = [
    (35, '🥕', '蔬菜'), (36, '🍄', '蔬菜'), (37, '🥒', '蔬菜'),
    (38, '🍇', '水果'), (39, '🍊', '水果'), (40, '🥭', '水果'),
    (41, '🥩', '肉类'), (42, '🐔', '肉类'), (43, '🍖', '肉类'),
    (44, '🥛', '蛋奶'), (45, '🧀', '蛋奶'),
    (46, '🦞', '水产'), (47, '🐟', '水产'), (48, '🦑', '水产'),
    (49, '🥜', '粮油'), (50, '🌽', '粮油'),
]


def hex2rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def make_bg(cat):
    c1, c2 = CAT_BG.get(cat, ('#f5f7f5', '#e8ece8'))
    a, b = hex2rgb(c1), hex2rgb(c2)
    small = Image.new('RGB', (64, 64))
    px = small.load()
    for y in range(64):
        for x in range(64):
            t = (x + y) / 126.0
            px[x, y] = tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))
    return small.resize((SIZE, SIZE), Image.BICUBIC)


def add_soft_circles(img):
    ov = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    for (cx, cy, r, al) in [(70, 70, 90, 90), (330, 110, 70, 70), (110, 330, 80, 60), (330, 320, 60, 55)]:
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(255, 255, 255, al))
    return Image.alpha_composite(img.convert('RGBA'), ov)


def main():
    if not os.path.isdir(OUT):
        os.makedirs(OUT)
    font = ImageFont.truetype(FONT_PATH, 225)
    bad = []
    for gid, emoji, cat in ITEMS:
        img = add_soft_circles(make_bg(cat))
        d = ImageDraw.Draw(img)
        bbox = d.textbbox((0, 0), emoji, font=font, embedded_color=True)
        w, h = bbox[2] - bbox[0], bbox[3] - bbox[1]
        if w < 20 or h < 20:
            bad.append((gid, emoji))
        d.text(((SIZE - w) / 2 - bbox[0], (SIZE - h) / 2 - bbox[1]), emoji,
               font=font, embedded_color=True)
        img.convert('RGB').save(os.path.join(OUT, 'goods-%d.png' % gid))
    print('生成完成：%d 张 -> %s' % (len(ITEMS), OUT))
    if bad:
        print('以下 emoji 渲染异常，请更换：', bad)


if __name__ == '__main__':
    main()
