#!/usr/bin/env python3
"""把图鉴封面缓存到本地，并压缩成适合卡片显示的 WebP。

用法：python3 scripts/download_covers.py
已存在的封面会跳过；下载失败的条目保留原远程地址，可重复运行补抓。
"""

import io
import json
import os
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CATALOG_PATH = os.path.join(ROOT, "public", "data", "catalog.json")
OUT_DIR = os.path.join(ROOT, "public", "data", "covers")
MAX_WORKERS = 8
TIMEOUT = 25


def cache_cover(product):
    sku_id = product["id"]
    url = product.get("cover", "")
    if not url.startswith("http"):
        return sku_id, True, "already local"

    output = os.path.join(OUT_DIR, f"{sku_id}.webp")
    if os.path.exists(output) and os.path.getsize(output) > 100:
        return sku_id, True, "cached"

    last_error = None
    for attempt in range(3):
        try:
            request = urllib.request.Request(
                url,
                headers={
                    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
                    "Referer": "https://ciggies.app/",
                },
            )
            with urllib.request.urlopen(request, timeout=TIMEOUT) as response:
                payload = response.read()

            image = Image.open(io.BytesIO(payload))
            if getattr(image, "is_animated", False):
                image.seek(0)
            image.load()
            if image.mode not in ("RGB", "RGBA"):
                image = image.convert("RGBA" if "transparency" in image.info else "RGB")
            image.thumbnail((640, 640), Image.Resampling.LANCZOS)

            temporary = f"{output}.tmp"
            image.save(temporary, format="WEBP", quality=82, method=4)
            os.replace(temporary, output)
            return sku_id, True, "downloaded"
        except Exception as error:  # 网络失败时重试，最终保留远程地址
            last_error = str(error)
            time.sleep(1 + attempt)

    return sku_id, False, last_error or "unknown error"


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    with open(CATALOG_PATH, encoding="utf-8") as handle:
        catalog = json.load(handle)

    pending = [item for item in catalog if item.get("cover", "").startswith("http")]
    print(f"共 {len(catalog)} 款，待检查 {len(pending)} 张封面")

    failures = []
    completed = 0
    with ThreadPoolExecutor(max_workers=MAX_WORKERS) as executor:
        for sku_id, ok, message in executor.map(cache_cover, pending):
            completed += 1
            if not ok:
                failures.append({"id": sku_id, "error": message})
            if completed % 100 == 0 or completed == len(pending):
                print(f"进度 {completed}/{len(pending)}，失败 {len(failures)}", flush=True)

    for product in catalog:
        local = os.path.join(OUT_DIR, f"{product['id']}.webp")
        if os.path.exists(local) and os.path.getsize(local) > 100:
            product["cover"] = f"data/covers/{product['id']}.webp"

    with open(CATALOG_PATH, "w", encoding="utf-8") as handle:
        json.dump(catalog, handle, ensure_ascii=False, separators=(",", ":"))

    print(f"完成：本地封面 {len(catalog) - len(failures)} 张，失败 {len(failures)} 张")
    if failures:
        print("失败样例：", failures[:10])


if __name__ == "__main__":
    main()
