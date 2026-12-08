#!/usr/bin/env python3
"""把 ciggies_data/ciggies_full.sqlite 转换成前端静态 JSON 数据。

用法：
    python3 scripts/build_data.py [sqlite 路径] [输出目录]
默认读取 ../ciggies_data/ciggies_full.sqlite（相对本仓库），输出到 public/data。
"""

import json
import os
import sqlite3
import sys
from datetime import datetime, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB_CANDIDATES = [
    os.path.join(ROOT, "..", "ciggies_data", "ciggies_full.sqlite"),
    "/Users/gaozhen/Downloads/ciggies_data/ciggies_full.sqlite",
]
DEFAULT_DB = next((path for path in DB_CANDIDATES if os.path.exists(path)), DB_CANDIDATES[0])
DEFAULT_OUT = os.path.join(ROOT, "public", "data")


def num(value):
    if value is None:
        return None
    text = str(value).strip().replace("¥", "").replace(",", "")
    if not text:
        return None
    try:
        return float(text)
    except ValueError:
        return None


def integer(value):
    parsed = num(value)
    return int(parsed) if parsed is not None else None


def text(value):
    return "" if value is None else str(value).strip()


def write_json(path, payload, indent=None):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as handle:
        json.dump(payload, handle, ensure_ascii=False, separators=(",", ":"), indent=indent)


def main():
    db_path = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_DB
    out_dir = sys.argv[2] if len(sys.argv) > 2 else DEFAULT_OUT

    if not os.path.exists(db_path):
        sys.exit(f"找不到数据库：{db_path}")

    con = sqlite3.connect(db_path)
    con.row_factory = sqlite3.Row
    cur = con.cursor()

    # ---------- 品牌 ----------
    brands = []
    for row in cur.execute(
        """SELECT brand_id, name_cn, name_romanized, region, region_en, region_group,
                  manufacturer, sku_count, logo, description_cn, description_en
           FROM brands ORDER BY name_cn"""
    ):
        brands.append(
            {
                "id": integer(row["brand_id"]),
                "name": text(row["name_cn"]),
                "nameEn": text(row["name_romanized"]),
                "region": text(row["region"]),
                "group": text(row["region_group"]),
                "maker": text(row["manufacturer"]),
                "count": integer(row["sku_count"]) or 0,
                "logo": text(row["logo"]),
                "descCn": text(row["description_cn"]),
                "descEn": text(row["description_en"]),
            }
        )

    # ---------- SKU 目录（列表页所需的轻量字段） ----------
    catalog = []
    details_dir = os.path.join(out_dir, "details")
    os.makedirs(details_dir, exist_ok=True)

    rows = cur.execute("SELECT * FROM skus ORDER BY brand, name_cn").fetchall()
    for row in rows:
        sku_id = integer(row["sku_id"])
        name = text(row["name_cn"])
        cover = text(row["cover_image"])
        if os.path.exists(os.path.join(out_dir, "covers", f"{sku_id}.webp")):
            cover = f"data/covers/{sku_id}.webp"
        images = [item for item in text(row["images"]).split("|") if item]

        catalog.append(
            {
                "id": sku_id,
                "name": name,
                "nameEn": text(row["name_en"]),
                "brand": text(row["brand"]),
                "brandId": integer(row["brand_id"]),
                "type": text(row["tobacco_type"]),
                "region": text(row["region"]),
                "tar": num(row["tar_mg"]),
                "nic": num(row["nicotine_mg"]),
                "co": num(row["co_mg"]),
                "len": integer(row["length_mm"]),
                "perBox": integer(row["count_per_box"]) or 20,
                "price": num(row["pack_price_cny"]),
                "cover": cover,
                "rating": num(row["rating_overall"]),
                "votes": integer(row["votes"]) or 0,
                "rc": integer(row["review_count"]) or 0,
                "ra": num(row["review_avg"]),
            }
        )

        detail = {
            "id": sku_id,
            "descCn": text(row["description_cn"]),
            "descEn": text(row["description_en"]),
            "images": images[:24],
            "boxBarcode": text(row["box_barcode"]),
            "cartonBarcode": text(row["carton_barcode"]),
            "priceRaw": text(row["pack_price"]),
            "cartonPrice": num(row["carton_price_cny"]),
            "wholesale": num(row["wholesale_price_cny"]),
            "boxesPerCarton": integer(row["boxes_per_carton"]),
            "maker": text(row["manufacturer"]),
            "url": text(row["url"]),
        }
        write_json(os.path.join(details_dir, f"{sku_id}.json"), detail)

    # ---------- 评论 ----------
    reviews = {}
    for row in cur.execute("SELECT * FROM reviews ORDER BY date DESC"):
        sku_id = str(integer(row["sku_id"]))
        reviews.setdefault(sku_id, []).append(
            {
                "user": text(row["user"]),
                "date": text(row["date"]),
                "rating": integer(row["rating"]),
                "text": text(row["text"]),
            }
        )

    # ---------- 概览 ----------
    prices = sorted(item["price"] for item in catalog if item["price"] is not None)
    type_counts = {}
    for item in catalog:
        type_counts[item["type"]] = type_counts.get(item["type"], 0) + 1

    meta = {
        "generatedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "skuCount": len(catalog),
        "brandCount": len(brands),
        "reviewCount": sum(len(items) for items in reviews.values()),
        "priceMin": prices[0] if prices else None,
        "priceMedian": prices[len(prices) // 2] if prices else None,
        "priceMax": prices[-1] if prices else None,
        "types": type_counts,
    }

    write_json(os.path.join(out_dir, "catalog.json"), catalog)
    write_json(os.path.join(out_dir, "brands.json"), brands)
    write_json(os.path.join(out_dir, "reviews.json"), reviews)
    write_json(os.path.join(out_dir, "meta.json"), meta, indent=2)

    print(f"✅ 已生成 {len(catalog)} 款 SKU、{len(brands)} 个品牌、{meta['reviewCount']} 条评论")
    print(f"   输出目录：{out_dir}")


if __name__ == "__main__":
    main()
