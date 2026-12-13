#!/usr/bin/env python3
"""Cross-check: baca artefak web (web_result.json + web_stego_rgba.bin),
hitung nilai referensi memakai alur/stego_aes_cfb.py, lalu tulis py_result.json.

Jalankan dari folder website:
    xcheck/.venv/Scripts/python.exe xcheck/run_xcheck.py
"""
import json
import os
import struct
import sys

import numpy as np
from PIL import Image
from Crypto.Cipher import AES

BASE = os.path.dirname(os.path.abspath(__file__))          # .../raja_kripto/website/xcheck
ROOT = os.path.dirname(os.path.dirname(BASE))              # .../raja_kripto
sys.path.insert(0, os.path.join(ROOT, "alur"))
import stego_aes_cfb as ref  # noqa: E402


def main() -> None:
    with open(os.path.join(BASE, "web_result.json"), encoding="utf-8") as f:
        web = json.load(f)

    w, h = web["width"], web["height"]
    password = web["password"]
    message = web["msg"].encode("utf-8")
    iv = bytes.fromhex(web["iv_hex"])

    # 1. Kunci = SHA-256(password)
    key = ref.derive_key(password)
    key_hex = key.hex()

    # 2. Cipherteks referensi dengan IV yang sama (bukan acak) supaya bisa dibanding byte-per-byte.
    cipher = AES.new(key, AES.MODE_CFB, iv=iv, segment_size=128).encrypt(message)
    cipher_hex = cipher.hex()

    # 3. Cover dari web -> PNG, lalu embed memakai fungsi referensi.
    with open(os.path.join(BASE, "web_cover_rgba.bin"), "rb") as f:
        cover_rgba = np.frombuffer(f.read(), dtype=np.uint8).reshape(h, w, 4)
    cover_rgb = cover_rgba[:, :, :3].copy()
    Image.fromarray(cover_rgb, "RGB").save(os.path.join(BASE, "cover_from_web.png"), format="PNG")

    payload = struct.pack(">I", len(cipher)) + iv + cipher
    flat = cover_rgb.reshape(-1).copy()
    bits = ref.bytes_to_bits(payload)
    assert bits.size <= flat.size, "kapasitas kurang"
    flat[: bits.size] = (flat[: bits.size] & 0xFE) | bits
    py_stego_rgb = flat.reshape(h, w, 3)
    Image.fromarray(py_stego_rgb, "RGB").save(os.path.join(BASE, "py_stego.png"), format="PNG")
    py_stego_rgb.tofile(os.path.join(BASE, "py_stego_rgb.bin"))

    # 4. Bandingkan stego Python vs stego web (kanal RGB saja; web menyimpan alfa 255).
    with open(os.path.join(BASE, "web_stego_rgba.bin"), "rb") as f:
        web_stego = np.frombuffer(f.read(), dtype=np.uint8).reshape(h, w, 4)
    stego_matches = bool(np.array_equal(web_stego[:, :, :3], py_stego_rgb))

    # 5. Python mengekstrak stego buatan web.
    Image.fromarray(web_stego[:, :, :3], "RGB").save(
        os.path.join(BASE, "web_stego.png"), format="PNG"
    )
    try:
        extracted = ref.extract(os.path.join(BASE, "web_stego.png"), password).decode("utf-8")
    except UnicodeDecodeError:
        extracted = "<gagal decode: password salah atau gambar rusak>"

    result = {
        "key_hex": key_hex,
        "iv_hex": iv.hex(),
        "cipher_hex": cipher_hex,
        "cipher_matches_web": cipher_hex == web["cipher_hex"],
        "stego_matches_web": stego_matches,
        "python_extract_of_web_stego": extracted,
        "python_extract_matches": extracted == web["msg"],
    }
    with open(os.path.join(BASE, "py_result.json"), "w", encoding="utf-8") as f:
        json.dump(result, f, indent=2, ensure_ascii=False)

    print("kunci  match :", key_hex == web["key_hex"])
    print("cipher match :", result["cipher_matches_web"])
    print("stego  match :", stego_matches)
    print("ekstrak web  :", result["python_extract_matches"], "->", extracted)


if __name__ == "__main__":
    main()
