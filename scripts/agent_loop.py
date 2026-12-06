import json
import re
import subprocess
import sys
import urllib.request
from pathlib import Path

API_URL = "http://127.0.0.1:8080/v1/chat/completions"
DOCS_DIR = Path("docs")
SRC_DIR = Path("src")


def extract_block(text: str, tag: str) -> str:
    m = re.search(rf"<!--\s*{tag}:START\s*-->(.*?)<!--\s*{tag}:END\s*-->", text, re.S)
    if not m:
        raise ValueError(f"Blok {tag} tidak ditemukan")
    return m.group(1).strip()


def extract_spec(plan_text: str, spec_id: str) -> str:
    esc = re.escape(spec_id)
    m = re.search(rf"(^##\s*\[{esc}\].*?)(?=^##\s*\[I-|\Z)", plan_text, re.M | re.S)
    if not m:
        raise ValueError(f"SPEC [{spec_id}] tidak ditemukan")
    return m.group(1).strip()


def extract_exports(deps_col: str) -> str:
    if not deps_col or deps_col == "—":
        return "(tidak ada)"
    lines = []
    for rel in [d.strip() for d in deps_col.split(",") if d.strip()]:
        p = SRC_DIR / rel
        if not p.exists():
            continue
        lines.append(f"// {rel}")
        for line in p.read_text(encoding="utf-8").splitlines():
            if line.lstrip().startswith("export "):
                lines.append(line)
    return "\n".join(lines) if lines else "(tidak ada)"


def parse_inkling_tasks(tasks_text: str) -> list[dict]:
    tasks = []
    for line in tasks_text.splitlines():
        if not line.startswith("| S"):
            continue
        cols = [c.strip().strip("`") for c in line.split("|")[1:-1]]
        if len(cols) >= 6 and cols[1] == "inkling":
            tasks.append({
                "id": cols[0],
                "mode": cols[2],
                "target": cols[3],
                "spec": cols[4],
                "deps": cols[5],
            })
    return tasks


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


def main():
    arch_core = extract_block((DOCS_DIR / "ARCHITECTURE.md").read_text(encoding="utf-8"), "ARCH_CORE")
    plan_text = (DOCS_DIR / "plan_inkling.md").read_text(encoding="utf-8")
    inkling_core = extract_block(plan_text, "INKLING_CORE")
    system_prompt = f"{arch_core}\n\n{inkling_core}"

    tasks = parse_inkling_tasks((DOCS_DIR / "TASKS.md").read_text(encoding="utf-8"))
    print(f"Ditemukan {len(tasks)} task Inkling.")

    for t in tasks:
        target = Path(t["target"])
        ok, _ = check_js(target)
        if ok:
            print(f"[SKIP] {t['id']} -> {target} (sudah valid)")
            continue

        spec_sec = extract_spec(plan_text, t["spec"])
        deps_str = extract_exports(t["deps"])
        user_prompt = (
            f"TASK {t['id']}: {t['mode']} file {t['target']}.\n"
            f"SPEC:\n{spec_sec}\n"
            f"DEPS (hanya baris `export`):\n{deps_str}\n"
            f"Keluarkan HANYA isi file JavaScript dalam blok ```js."
        )

        target.parent.mkdir(parents=True, exist_ok=True)
        success = False
        last_code = ""
        last_err = ""

        for attempt in range(3):
            print(f"[RUN ] {t['id']} -> {target} (percobaan {attempt + 1}/3) ", end="", flush=True)
            if attempt == 0:
                prompt = user_prompt
            else:
                prompt = (
                    f"TASK {t['id']}: perbaiki file {t['target']}.\n"
                    f"SPEC:\n{spec_sec}\n"
                    f"FILE GAGAL:\n{last_code[:3500]}\n"
                    f"ERROR:\n{last_err[-600:]}\n"
                    f"Keluarkan HANYA isi file JavaScript yang sudah diperbaiki dalam blok ```js."
                )

            raw = call_llm(system_prompt, prompt)
            code = clean_output(raw)
            target.write_text(code, encoding="utf-8")

            ok, err = check_js(target)
            if ok:
                print(f"[ OK ] {t['id']} -> {target}")
                success = True
                break
            last_code, last_err = code, err
            first_line = err.splitlines()[0] if err else "syntax error"
            print(f"[WARN] {t['id']} gagal: {first_line}")

        if not success:
            print(f"[NEEDS_HUMAN] {t['id']} -> {target}")


if __name__ == "__main__":
    main()