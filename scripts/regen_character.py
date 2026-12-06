import json
import re
import subprocess
import sys
import urllib.request
from pathlib import Path

API_URL = "http://127.0.0.1:8080/v1/chat/completions"
DOCS_DIR = Path("docs")
SRC_DIR = Path("src")

# Sesuaikan path file karakter di proyekmu jika berbeda (mis. src/character/character.js atau src/environment/character.js)
CHAR_TARGET = Path("src/environment/character.js")
if not CHAR_TARGET.exists() and Path("src/character/character.js").exists():
    CHAR_TARGET = Path("src/character/character.js")


def extract_block(text: str, tag: str) -> str:
    m = re.search(rf"<!--\s*{tag}:START\s*-->(.*?)<!--\s*{tag}:END\s*-->", text, re.S)
    if not m:
        raise ValueError(f"Blok {tag} tidak ditemukan")
    return m.group(1).strip()


def extract_exports_from_file(path: Path) -> str:
    if not path.exists():
        return "(tidak ada)"
    lines = [f"// {path.as_posix()} (signature & imports wajib dipertahankan)"]
    for line in path.read_text(encoding="utf-8").splitlines():
        s = line.lstrip()
        if s.startswith("import ") or s.startswith("export "):
            lines.append(line)
    return "\n".join(lines)


def check_js(path: Path) -> tuple[bool, str]:
    if not path.exists():
        return False, "file belum ada"
    content = path.read_text(encoding="utf-8").strip()
    if len(content) < 30 or "export " not in content:
        return False, "file kosong atau tidak ada export"
    res = subprocess.run(["node", "--check", str(path)], capture_output=True, text=True)
    return res.returncode == 0, (res.stderr or res.stdout).strip()


def clean_output(raw: str) -> str:
    text = re.sub(r"<think>.*?</think>", "", raw, flags=re.S).strip()
    if "</think>" in text:
        text = text.split("</think>")[-1].strip()
    text = re.sub(r"<\|[^|]+\|>", "", text).strip()
    m = re.search(r"```[a-zA-Z0-9_-]*\s*\n(.*?)```", text, flags=re.S)
    if m:
        text = m.group(1)
    else:
        text = re.sub(r"^```[a-zA-Z0-9_-]*\s*\n?", "", text)
        text = re.sub(r"\n?```\s*$", "", text)
    return text.strip() + "\n"


def call_llm(system_prompt: str, user_prompt: str) -> str:
    payload = json.dumps({
        "model": "Inkling-2-Mini-3D-Coder",
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        "temperature": 0.25,
        "max_tokens": 3000,
        "reasoning_effort": "low",
        "repeat_penalty": 1.1,
        "stream": True,
    }).encode("utf-8")

    req = urllib.request.Request(
        API_URL,
        data=payload,
        headers={"Content-Type": "application/json"},
    )
    chunks = []
    with urllib.request.urlopen(req, timeout=300) as resp:
        for raw_line in resp:
            line = raw_line.decode("utf-8").strip()
            if not line.startswith("data: "):
                continue
            data_str = line[6:]
            if data_str == "[DONE]":
                break
            obj = json.loads(data_str)
            delta = obj["choices"][0].get("delta", {})
            text_part = delta.get("content") or delta.get("reasoning_content") or ""
            if text_part:
                chunks.append(text_part)
                sys.stdout.write("#")
                sys.stdout.flush()
    print()
    return "".join(chunks)


MALE_CHIBI_SPEC = """## [CHAR-MALE] Karakter Cowok Chibi Casual Ber-Hoodie
- **Tujuan**: Membangun karakter 3D cowok bergaya chibi proporsi vinyl-toy lucu (kepala besar ~45% tinggi total, shading halus tanpa facet low-poly, semua sambungan rapat tanpa celah), memakai hoodie kasual hangat, berdiri di lantai `y = 0` menghadap `+Z`, tinggi total ~`1.58` unit.
- **Kontrak Export & Grup**:
  - Pertahankan nama fungsi export, parameter, dan struktur return controller (`group` bernama `'interactive_character'`, serta method `update(dt)` untuk animasi idle bernapas halus & anggukan kepala ringan) persis seperti file eksisting.
  - Semua mesh wajib `castShadow = true` dan `receiveShadow = true`, memakai material dari `materials.js` atau `THREE.MeshStandardMaterial({ roughness: 0.72, metalness: 0.05 })` dengan segmen geometri tinggi (`SphereGeometry(..., 32, 24)`, `CapsuleGeometry(..., 16, 24)`).
- **Geometri & Koordinat (dari bawah `y = 0` ke atas `y = 1.58`)**:
  1. **Sepatu & Kaki (`y = 0.0` – `0.46`)**:
     - Sepatu sneakers chunky lucu di `x = ±0.13`: sol karet putih `#F7F3EB` (`y = 0.0`–`0.06`), bodi sepatu krem hangat `#EAE0D5` (`y = 0.06`–`0.17`) dengan ujung membulat.
     - Celana panjang tapered biru-abu gelap `#252D3A` memakai `CapsuleGeometry(0.095, 0.22, 12, 20)` dari `y = 0.15` masuk rapat ke pinggul torso di `y = 0.48`.
  2. **Torso Hoodie & Lengan (`y = 0.44` – `0.92`)**:
     - Badan chibi membulat (`SphereGeometry` / `CylinderGeometry` dengan ujung membulat atau bevel halus, lebar `~0.50`, kedalaman `~0.36`, tinggi `~0.48`) di `y = 0.68` berwarna terracotta hangat `#D96B38`.
     - Saku kanguru depan di `(0, 0.57, 0.185)` warna `#C65D2E` + dua tali drawstring warna krem `#F7EFE5` menggantung rapi di dada (`x = ±0.065, z = 0.19, y = 0.68`–`0.83`).
     - Kerah tudung hoodie melingkar lembut di leher (`TorusGeometry(0.19, 0.055, 16, 32)` dimiringkan sedikit ke belakang di `y = 0.90`) sehingga leher tertutup rapat.
     - Lengan membulat (`CapsuleGeometry(0.075, 0.24, 12, 20)`) di bahu `x = ±0.30, y = 0.84` miring keluar `±0.14 rad` dengan manset rib dan tangan bulat (`SphereGeometry(0.072, 20, 16)`) warna kulit `#F3C6A5`.
  3. **Kepala Besar Chibi & Rambut Cowok Penuh (`y = 0.88` – `1.58`)**:
     - Kepala chibi membulat halus (`SphereGeometry(0.32, 36, 28)` di-scale `[1.05, 0.94, 0.96]`) berpusat di `y = 1.20` warna kulit hangat `#F3C6A5`.
     - Wajah (`z ≈ +0.30`): dua mata bulat hitam mengilap `#1E1612` (`SphereGeometry(0.044, 20, 16)`) di `x = ±0.125, y = 1.18` lengkap dengan titik kilau putih kecil `#FFFFFF` di kiri atas pupil; dua alis tipis cokelat tua di `x = ±0.125, y = 1.255`; pipi merona bulat `#E88D72` di `x = ±0.195, y = 1.125`; hidung kecil di `(0, 1.15, 0.31)` dan garis mulut ramah tipis di `y = 1.095`; telinga membulat di `x = ±0.325, y = 1.18`.
     - Rambut cowok cokelat tua `#2B1B14` penuh tanpa celah botak: kubah rambut utama (`SphereGeometry(0.355, 36, 28)` di-scale `[1.06, 0.95, 1.02]`) berpusat di `(0, 1.27, -0.02)` menutup penuh puncak kepala, belakang, sisi atas telinga, dan dahi atas sampai `y = 1.32`, menyatu langsung dengan 5 helai poni lembut berlapis (`CapsuleGeometry` membulat miring di `y = 1.285`–`1.36`, `x = -0.23` sampai `+0.23`) di tengah dahi."""


def main():
    arch_core = extract_block((DOCS_DIR / "ARCHITECTURE.md").read_text(encoding="utf-8"), "ARCH_CORE")
    plan_text = (DOCS_DIR / "plan_inkling.md").read_text(encoding="utf-8")
    inkling_core = extract_block(plan_text, "INKLING_CORE")
    system_prompt = f"{arch_core}\n\n{inkling_core}"

    existing_contract = extract_exports_from_file(CHAR_TARGET)
    # Kumpulkan juga export dari file helper di src/ (mis. materials.js / helpers.js)
    extra_deps = []
    for rel in ["environment/materials.js", "utils/materials.js", "scene/materials.js"]:
        p = SRC_DIR / rel
        if p.exists():
            extra_deps.append(extract_exports_from_file(p))
    deps_str = "\n\n".join([existing_contract] + extra_deps)

    user_prompt = (
        f"TASK CHAR-01: overwrite file {CHAR_TARGET.as_posix()}.\n"
        f"SPEC:\n{MALE_CHIBI_SPEC}\n"
        f"DEPS (import & baris `export` yang wajib dipertahankan):\n{deps_str}\n"
        f"Keluarkan HANYA isi file JavaScript dalam blok ```js."
    )

    last_code = ""
    last_err = ""
    for attempt in range(3):
        print(f"[RUN ] CHAR-01 -> {CHAR_TARGET} (percobaan {attempt + 1}/3) ", end="", flush=True)
        prompt = user_prompt if attempt == 0 else (
            f"TASK CHAR-01: perbaiki file {CHAR_TARGET.as_posix()}.\n"
            f"SPEC:\n{MALE_CHIBI_SPEC}\n"
            f"FILE GAGAL:\n{last_code[:3500]}\n"
            f"ERROR:\n{last_err[-600:]}\n"
            f"Keluarkan HANYA isi file JavaScript yang sudah diperbaiki dalam blok ```js."
        )

        raw = call_llm(system_prompt, prompt)
        code = clean_output(raw)
        CHAR_TARGET.write_text(code, encoding="utf-8")

        ok, err = check_js(CHAR_TARGET)
        if ok:
            print(f"[ OK ] CHAR-01 -> {CHAR_TARGET}")
            return
        last_code, last_err = code, err
        first_line = err.splitlines()[0] if err else "syntax error"
        print(f"[WARN] CHAR-01 gagal: {first_line}")

    print(f"[NEEDS_HUMAN] CHAR-01 -> {CHAR_TARGET}")


if __name__ == "__main__":
    main()