"""assets/ の原寸画像から、Web用の小さな WebP を public/assets/ に作るスクリプト。

使い方（プロジェクトのフォルダで）：
    pip install pillow
    python scripts/make-web-assets.py

・同じグループ（モンスター／アバター）は同じ範囲で切り抜くので、
  状態を切り替えても絵の位置がずれない
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets"
OUT = ROOT / "public" / "assets"

# グループ名: (ファイル名のリスト, 出力の幅px)
GROUPS = {
    "monster": ([f"monster{i}-{s}" for i in (1, 2, 3) for s in ("normal", "pressed", "surrender")], 480),
    "user": (["user-sit", "user-sleep"], 560),
}
PAD = 12  # 切り抜くときに残す余白(px)


def union_bbox(names):
    """グループ全体で、絵がある範囲（透明でない部分）をまとめて求める"""
    box = None
    for name in names:
        alpha = Image.open(SRC / f"{name}.png").split()[-1].point(lambda v: 255 if v > 20 else 0)
        b = alpha.getbbox()
        box = b if box is None else (min(box[0], b[0]), min(box[1], b[1]), max(box[2], b[2]), max(box[3], b[3]))
    return box


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for group, (names, width) in GROUPS.items():
        x0, y0, x1, y1 = union_bbox(names)
        for name in names:
            im = Image.open(SRC / f"{name}.png")
            im = im.crop((max(0, x0 - PAD), max(0, y0 - PAD), min(im.width, x1 + PAD), min(im.height, y1 + PAD)))
            height = round(im.height * width / im.width)
            im = im.resize((width, height), Image.LANCZOS)
            out = OUT / f"{name}.webp"
            im.save(out, "WEBP", quality=85, method=6)
            print(f"{out.name}: {width}x{height}, {out.stat().st_size // 1024}KB")


if __name__ == "__main__":
    main()
