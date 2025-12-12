import json
from decimal import Decimal, ROUND_HALF_UP
from utils import get_conn, to_serializable

class ProductModel:
    @staticmethod
    def get_all(search_query=None):
        sql = "SELECT id, category, name, description, unit, price, region, provider FROM products"
        params = []
        if search_query:
            sql += " WHERE name LIKE %s OR description LIKE %s OR provider LIKE %s OR region LIKE %s"
            like = f"%{search_query}%"
            params = [like, like, like, like]
        sql += " ORDER BY category, id"
        
        try:
            with get_conn() as conn, conn.cursor() as cur:
                cur.execute(sql, params)
                rows = cur.fetchall()
            return [{k: to_serializable(v) for k, v in r.items()} for r in rows]
        except Exception as e:
            print(f"DB Error: {e}")
            return []

    @staticmethod
    def get_by_id(pid):
        with get_conn() as conn, conn.cursor() as cur:
            cur.execute("SELECT * FROM products WHERE id=%s", (pid,))
            row = cur.fetchone()
            if row and isinstance(row.get("metadata"), str):
                try: row["metadata"] = json.loads(row["metadata"])
                except: pass
            return {k: to_serializable(v) for k, v in row.items()} if row else None

    @staticmethod
    def calculate_price(items):
        """处理复杂的价格计算业务逻辑"""
        if not items:
            return {"items": [], "subtotal": 0.0, "total": 0.0}

        ids = [x.get("id") for x in items if isinstance(x, dict) and "id" in x]
        if not ids:
            return {"items": [], "subtotal": 0.0, "total": 0.0}

        placeholders = ",".join(["%s"] * len(ids))
        with get_conn() as conn, conn.cursor() as cur:
            cur.execute(f"SELECT id, name, unit, price, metadata FROM products WHERE id IN ({placeholders})", ids)
            fetched = cur.fetchall()

        db_map = {}
        for r in fetched:
            meta = r.get("metadata")
            if isinstance(meta, str):
                try: meta = json.loads(meta)
                except: meta = {}
            r["metadata"] = meta if isinstance(meta, dict) else {}
            db_map[r["id"]] = r

        enriched = []
        subtotal = Decimal("0.00")
        TWO = Decimal("0.01")

        for it in items:
            pid = it.get("id")
            qty = Decimal(str(it.get("qty", 1)))
            prod = db_map.get(pid)
            if not prod: continue

            unit = prod.get("unit") or ""
            base_price = Decimal(str(prod["price"]))
            pricing_model = prod.get("metadata", {}).get("pricing", {}).get("model", "").lower()

            if pricing_model == "per_area":
                area_km2 = Decimal(str(it.get("area_km2", 0)))
                effective_unit_price = (base_price * area_km2).quantize(TWO, rounding=ROUND_HALF_UP)
                line_total = (effective_unit_price * qty).quantize(TWO, rounding=ROUND_HALF_UP)
                enriched.append({
                    "id": pid, "name": prod["name"], "unit": unit or "¥/km²",
                    "qty": float(qty), "area_km2": float(area_km2),
                    "unit_price": float(effective_unit_price), "line_total": float(line_total)
                })
                subtotal += line_total
            else:
                unit_price = base_price.quantize(TWO, rounding=ROUND_HALF_UP)
                line_total = (unit_price * qty).quantize(TWO, rounding=ROUND_HALF_UP)
                enriched.append({
                    "id": pid, "name": prod["name"], "unit": unit,
                    "qty": float(qty), "unit_price": float(unit_price), "line_total": float(line_total)
                })
                subtotal += line_total

        return {
            "items": enriched,
            "subtotal": float(subtotal),
            "total": float(subtotal)
        }