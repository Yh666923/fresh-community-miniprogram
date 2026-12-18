# -*- coding: utf-8 -*-
"""
生成「图库素材集」：每个大类一批通用食材图片（不绑定具体商品，供管理端选图用）。
输出：
  1) miniprogram/images/library/<prefix>-<n>.png
  2) miniprogram/utils/image-library.js  （图库清单，管理端直接 require 使用）

用法：pip install pillow && python tools/generate-library-images.py
"""
import os
from PIL import Image, ImageDraw, ImageFont

SIZE = 200            # 图库展示尺寸较小，200px 足够且省包体
OUT_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
                       'miniprogram', 'images', 'library')
MANIFEST = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
                        'miniprogram', 'utils', 'image-library.js')
FONT_PATH = 'C:/Windows/Fonts/seguiemj.ttf'   # macOS: /System/Library/Fonts/Apple Color Emoji.ttc

CAT_BG = {
    '蔬菜': ('#eafaf0', '#c6f0d8'),
    '水果': ('#fff0f0', '#ffd6d6'),
    '肉类': ('#fdeee9', '#f8d2c4'),
    '蛋奶': ('#fff9e8', '#ffeab8'),
    '水产': ('#e9f4ff', '#c8e2ff'),
    '粮油': ('#fdf6e8', '#f3e2bd'),
}
CAT_PREFIX = {'蔬菜': 'veg', '水果': 'fruit', '肉类': 'meat', '蛋奶': 'dairy', '水产': 'sea', '粮油': 'grain'}

# (分类, 名称, emoji) —— 按需增删
LIBRARY = [
    # 蔬菜
    ('蔬菜', '玉米', '🌽'), ('蔬菜', '蘑菇', '🍄'), ('蔬菜', '红辣椒', '🌶️'),
    ('蔬菜', '上海青', '🥬'), ('蔬菜', '大蒜', '🧄'), ('蔬菜', '洋葱', '🧅'),
    ('蔬菜', '南瓜', '🎃'), ('蔬菜', '西兰花', '🥦'), ('蔬菜', '芋头', '🥔'),
    # 水果
    ('水果', '榴莲', '🍈'), ('水果', '李子', '🍑'), ('水果', '草莓', '🍓'),
    ('水果', '樱桃', '🍒'), ('水果', '菠萝', '🍍'), ('水果', '柠檬', '🍋'),
    ('水果', '猕猴桃', '🥝'), ('水果', '椰子', '🥥'), ('水果', '牛油果', '🥑'),
    ('水果', '蓝莓', '🫐'), ('水果', '雪梨', '🍐'), ('水果', '哈密瓜', '🍈'),
    # 肉类
    ('肉类', '牛排', '🥩'), ('肉类', '培根', '🥓'), ('肉类', '烤肠', '🌭'),
    ('肉类', '鸡翅', '🍗'), ('肉类', '火腿', '🍖'), ('肉类', '肉丸', '🍡'),
    ('肉类', '卤味', '🍲'),
    # 蛋奶
    ('蛋奶', '土鸡蛋', '🥚'), ('蛋奶', '纯牛奶', '🥛'), ('蛋奶', '芝士片', '🧀'),
    ('蛋奶', '黄油', '🧈'), ('蛋奶', '酸奶', '🍶'), ('蛋奶', '冰淇淋', '🍦'),
    ('蛋奶', '布丁', '🍮'),
    # 水产
    ('水产', '大闸蟹', '🦀'), ('水产', '章鱼', '🐙'), ('水产', '虾仁', '🍤'),
    ('水产', '鱿鱼', '🦑'), ('水产', '生蚝', '🦪'), ('水产', '三文鱼', '🍣'),
    ('水产', '小黄鱼', '🐠'),
    # 粮油
    ('粮油', '东北大米', '🍚'), ('粮油', '挂面', '🍜'), ('粮油', '全麦面包', '🍞'),
    ('粮油', '法式长棍', '🥖'), ('粮油', '花生米', '🥜'), ('粮油', '板栗', '🌰'),
    ('粮油', '土蜂蜜', '🍯'), ('粮油', '食用盐', '🧂'), ('粮油', '燕麦片', '🥣'),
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
    for (cx, cy, r, al) in [(50, 50, 46, 90), (150, 60, 34, 70), (55, 160, 38, 60), (152, 155, 30, 55)]:
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(255, 255, 255, al))
    return Image.alpha_composite(img.convert('RGBA'), ov)


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    font = ImageFont.truetype(FONT_PATH, 108)
    counters = {}
    manifest = []
    bad = []
    for cat, name, emoji in LIBRARY:
        pre = CAT_PREFIX.get(cat, 'misc')
        counters[pre] = counters.get(pre, 0) + 1
        fname = '%s-%d.png' % (pre, counters[pre])
        img = add_soft_circles(make_bg(cat))
        d = ImageDraw.Draw(img)
        bbox = d.textbbox((0, 0), emoji, font=font, embedded_color=True)
        w, h = bbox[2] - bbox[0], bbox[3] - bbox[1]
        if w < 20 or h < 20:
            bad.append((cat, name, emoji))
        d.text(((SIZE - w) / 2 - bbox[0], (SIZE - h) / 2 - bbox[1]), emoji, font=font, embedded_color=True)
        img.convert('RGB').save(os.path.join(OUT_DIR, fname), optimize=True)
        manifest.append((cat, name, fname))

    # 生成 JS 清单
    lines = [
        '// 内置图库素材清单（由 tools/generate-library-images.py 自动生成，请勿手改图片路径）',
        '// 结构：[{ category, items: [{ name, url }] }]',
        'module.exports = ['
    ]
    cur = None
    for cat, name, fname in manifest:
        if cat != cur:
            if cur is not None:
                lines[-1] = lines[-1].rstrip(',')
                lines.append('  ] },')
            lines.append("  { category: '%s', items: [" % cat)
            cur = cat
        lines.append("    { name: '%s', url: '/images/library/%s' }," % (name, fname))
    lines[-1] = lines[-1].rstrip(',')
    lines.append('  ] }')
    lines.append('];')
    with open(MANIFEST, 'w', encoding='utf-8') as f:
        f.write('\n'.join(lines) + '\n')

    print('生成图片 %d 张 -> %s' % (len(manifest), OUT_DIR))
    print('清单 -> %s' % MANIFEST)
    if bad:
        print('以下 emoji 渲染异常，请更换：', bad)


if __name__ == '__main__':
    main()
