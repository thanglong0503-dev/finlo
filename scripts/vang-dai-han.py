# Tạo src/data/vang-dai-han.json: giá vàng, bạc, bạch kim, dầu Brent hằng tháng từ 1960 (Ngân hàng Thế giới, Pink Sheet)
# và chuỗi vĩ mô Mỹ hằng tháng từ FRED (CPI, lãi suất Fed, lợi suất thực 10 năm, chỉ số USD).
# Chạy tay mỗi tháng (Ngân hàng Thế giới cập nhật đầu tháng): python scripts/vang-dai-han.py
# Cần: pip install openpyxl
import csv, io, json, re, sys, urllib.request
from datetime import date
from pathlib import Path

UA = {"User-Agent": "FinloBot/1.0 (+https://www.finlo.id.vn)"}
TRANG_WB = "https://www.worldbank.org/en/research/commodity-markets"
FRED = ["CPIAUCSL", "FEDFUNDS", "DFII10", "DTWEXBGS"]
RA = Path(__file__).resolve().parent.parent / "src" / "data" / "vang-dai-han.json"


def tai(url: str) -> bytes:
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=90) as r:
        return r.read()


def gia_the_gioi():
    import openpyxl

    html = tai(TRANG_WB).decode("utf-8", "ignore")
    m = re.search(r"https://thedocs\.worldbank\.org[^\"']*CMO-Historical-Data-Monthly\.xlsx", html)
    if not m:
        sys.exit("Không tìm thấy đường dẫn file Pink Sheet hằng tháng")
    wb = openpyxl.load_workbook(io.BytesIO(tai(m.group(0))), read_only=True, data_only=True)
    rows = list(wb["Monthly Prices"].iter_rows(values_only=True))
    cap_nhat = next((str(r[0]) for r in rows[:5] if r[0] and "Updated" in str(r[0])), "")
    ten = rows[4]
    cot = {k: ten.index(v) for k, v in {"vang": "Gold", "bac": "Silver", "bachKim": "Platinum", "dau": "Crude oil, Brent"}.items()}
    ket = {}
    for r in rows[6:]:
        if not r[0] or not re.match(r"^\d{4}M\d{2}$", str(r[0])):
            continue
        thang = str(r[0]).replace("M", "-")
        ket[thang] = {k: (round(float(r[j]), 2) if isinstance(r[j], (int, float)) else None) for k, j in cot.items()}
    return ket, cap_nhat


def fred(ma: str):
    txt = tai(f"https://fred.stlouisfed.org/graph/fredgraph.csv?id={ma}&fq=Monthly&fam=avg").decode()
    out = {}
    for d in csv.DictReader(io.StringIO(txt)):
        v = d.get(ma, "")
        if v not in ("", "."):
            out[d["observation_date"][:7]] = round(float(v), 3)
    return out


def gdp_nguoi_vn():
    # GDP bình quân đầu người của Việt Nam theo giá hiện hành, tính bằng đồng (World Bank NY.GDP.PCAP.CN)
    url = "https://api.worldbank.org/v2/country/VNM/indicator/NY.GDP.PCAP.CN?format=json&per_page=100"
    ds = json.loads(tai(url))[1] or []
    out = sorted((int(d["date"]), round(d["value"])) for d in ds if d.get("value"))
    return {"nam": [n for n, _ in out], "gt": [v for _, v in out]}


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    gia, cap_nhat = gia_the_gioi()
    thang = sorted(t for t, g in gia.items() if g["vang"] is not None)
    vm = {ma: fred(ma) for ma in FRED}
    gdp = gdp_nguoi_vn()
    data = {
        "taoLuc": date.today().isoformat(),
        "nguon": {
            "gia": f"Ngân hàng Thế giới – Commodity Price Data (Pink Sheet), trung bình tháng. {cap_nhat}",
            "viMo": "FRED, Ngân hàng Dự trữ Liên bang St. Louis: CPIAUCSL, FEDFUNDS, DFII10, DTWEXBGS (trung bình tháng)",
            "gdp": "Ngân hàng Thế giới – World Development Indicators: GDP bình quân đầu người Việt Nam, giá hiện hành (NY.GDP.PCAP.CN)",
        },
        "thang": thang,
        "vang": [gia[t]["vang"] for t in thang],
        "bac": [gia[t]["bac"] for t in thang],
        "bachKim": [gia[t]["bachKim"] for t in thang],
        "dau": [gia[t]["dau"] for t in thang],
        "cpiMy": [vm["CPIAUCSL"].get(t) for t in thang],
        "laiSuatFed": [vm["FEDFUNDS"].get(t) for t in thang],
        "loiSuatThuc": [vm["DFII10"].get(t) for t in thang],
        "chiSoUsd": [vm["DTWEXBGS"].get(t) for t in thang],
        "gdpNguoiVn": gdp,
    }
    # Số liệu không đổi so với file cũ (chỉ khác ngày tạo) thì giữ nguyên file, tránh commit thừa
    if RA.exists():
        cu = json.loads(RA.read_text(encoding="utf-8"))
        if {k: v for k, v in cu.items() if k != "taoLuc"} == {k: v for k, v in data.items() if k != "taoLuc"}:
            print("Số liệu không đổi, giữ nguyên file")
            return
    RA.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Ghi {RA.name}: {len(thang)} tháng, {thang[0]} → {thang[-1]}, vàng cuối {data['vang'][-1]}")


if __name__ == "__main__":
    main()
