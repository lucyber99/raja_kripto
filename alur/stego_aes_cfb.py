#!/usr/bin/env python3
"""
Tubes Kriptografi - Kriptografi (SHA-256 + AES-CFB) + Steganografi (LSB, PNG)

Alur SISIP:
  password -> SHA-256 -> kunci AES-256
  pesan -> AES-CFB (IV acak 16 byte) -> cipherteks
  payload = [panjang cipherteks (4 byte) | IV (16 byte) | cipherteks]
  payload disisipkan ke bit terakhir (LSB) tiap byte piksel -> simpan PNG

Alur EKSTRAK:
  baca header (panjang + IV) dari LSB -> ambil cipherteks
  password -> SHA-256 -> kunci AES -> dekripsi AES-CFB -> pesan asli

Dependensi : pip install pycryptodome pillow numpy

Contoh pakai:
  python stego_aes_cfb.py embed   -c cover.png -o stego.png -m "pesan rahasia" -p rahasia123
  python stego_aes_cfb.py extract -s stego.png -p rahasia123
  python stego_aes_cfb.py test
"""
import argparse
import getpass
import hashlib
import os
import struct
import sys
import tempfile

import numpy as np
from PIL import Image
from Crypto.Cipher import AES
from Crypto.Random import get_random_bytes

LEN_SIZE = 4                          # panjang cipherteks (big-endian)
IV_SIZE = 16                          # ukuran blok AES
HEADER_SIZE = LEN_SIZE + IV_SIZE      # 20 byte


# ============================ 1. KRIPTOGRAFI ============================

def derive_key(password: str) -> bytes:
    """Hash password dengan SHA-256 -> 32 byte = kunci AES-256."""
    return hashlib.sha256(password.encode("utf-8")).digest()


def encrypt_cfb(plaintext: bytes, password: str):
    """AES-CFB (segment 128 bit). Mengembalikan (iv, cipherteks)."""
    iv = get_random_bytes(IV_SIZE)
    cipher = AES.new(derive_key(password), AES.MODE_CFB, iv=iv, segment_size=128)
    return iv, cipher.encrypt(plaintext)


def decrypt_cfb(ciphertext: bytes, iv: bytes, password: str) -> bytes:
    cipher = AES.new(derive_key(password), AES.MODE_CFB, iv=iv, segment_size=128)
    return cipher.decrypt(ciphertext)


# ============================ 2. STEGANOGRAFI (LSB) ============================

def bytes_to_bits(data: bytes) -> np.ndarray:
    return np.unpackbits(np.frombuffer(data, dtype=np.uint8))


def bits_to_bytes(bits: np.ndarray) -> bytes:
    return np.packbits(bits).tobytes()


def embed(cover_path: str, out_path: str, message: bytes, password: str) -> dict:
    cover = np.array(Image.open(cover_path).convert("RGB"), dtype=np.uint8)
    flat = cover.flatten()

    iv, ciphertext = encrypt_cfb(message, password)
    payload = struct.pack(">I", len(ciphertext)) + iv + ciphertext
    bits = bytes_to_bits(payload)

    if bits.size > flat.size:
        raise ValueError(
            f"Kapasitas gambar kurang: butuh {len(payload)} byte, "
            f"tersedia {flat.size // 8} byte."
        )

    stego_flat = flat.copy()
    stego_flat[: bits.size] = (stego_flat[: bits.size] & 0xFE) | bits   # ganti LSB
    stego = stego_flat.reshape(cover.shape)
    Image.fromarray(stego).save(out_path, format="PNG")                 # PNG = lossless

    mse, psnr = mse_psnr(cover, stego)
    return {
        "payload_byte": len(payload),
        "kapasitas_byte": flat.size // 8,
        "mse": mse,
        "psnr": psnr,
    }


def extract(stego_path: str, password: str) -> bytes:
    flat = np.array(Image.open(stego_path).convert("RGB"), dtype=np.uint8).flatten()
    lsb = flat & 1

    if lsb.size < HEADER_SIZE * 8:
        raise ValueError("Gambar terlalu kecil untuk memuat header.")

    header = bits_to_bytes(lsb[: HEADER_SIZE * 8])
    (n,) = struct.unpack(">I", header[:LEN_SIZE])
    iv = header[LEN_SIZE:HEADER_SIZE]

    if n == 0 or (HEADER_SIZE + n) * 8 > lsb.size:
        raise ValueError("Header tidak valid: gambar ini bukan stego-image dari program ini.")

    start = HEADER_SIZE * 8
    ciphertext = bits_to_bytes(lsb[start : start + n * 8])
    return decrypt_cfb(ciphertext, iv, password)


def mse_psnr(a: np.ndarray, b: np.ndarray):
    mse = float(np.mean((a.astype(np.float64) - b.astype(np.float64)) ** 2))
    psnr = float("inf") if mse == 0 else 10 * np.log10(255.0 ** 2 / mse)
    return mse, psnr


# ============================ 3. ANTARMUKA CLI ============================

def get_password(arg):
    return arg if arg else getpass.getpass("Password: ")


def cmd_embed(args):
    if args.message is not None:
        message = args.message.encode("utf-8")
    elif args.file:
        with open(args.file, "rb") as f:
            message = f.read()
    else:
        sys.exit("Isi pesan dengan -m 'teks' atau --file pesan.txt")

    info = embed(args.cover, args.out, message, get_password(args.password))
    print(f"[OK] Stego-image disimpan : {args.out}")
    print(f"     Ukuran payload       : {info['payload_byte']} byte "
          f"(kapasitas {info['kapasitas_byte']} byte)")
    print(f"     MSE                  : {info['mse']:.6f}")
    print(f"     PSNR                 : {info['psnr']:.2f} dB")


def cmd_extract(args):
    data = extract(args.stego, get_password(args.password))
    if args.out:
        with open(args.out, "wb") as f:
            f.write(data)
        print(f"[OK] Hasil ekstraksi disimpan ke {args.out}")
        return
    try:
        print("[OK] Pesan:", data.decode("utf-8"))
    except UnicodeDecodeError:
        print("[!] Hasil dekripsi bukan teks valid: kemungkinan password salah.")


def cmd_test(_args):
    """Uji otomatis: sisip-ekstrak, password salah, dan metrik kualitas."""
    rng = np.random.default_rng(42)
    with tempfile.TemporaryDirectory() as d:
        cover_path = os.path.join(d, "cover.png")
        stego_path = os.path.join(d, "stego.png")
        Image.fromarray(rng.integers(0, 256, (128, 128, 3), dtype=np.uint8)).save(cover_path)

        pesan = "Halo, ini pesan rahasia untuk Tubes Kriptografi!"
        info = embed(cover_path, stego_path, pesan.encode(), "rahasia123")
        print(f"Sisip     : payload {info['payload_byte']} byte, "
              f"MSE={info['mse']:.6f}, PSNR={info['psnr']:.2f} dB")

        hasil = extract(stego_path, "rahasia123").decode()
        print("Ekstrak   :", "BERHASIL, pesan identik" if hasil == pesan else "GAGAL")

        salah = extract(stego_path, "passwordsalah")
        print("Pw salah  :", "pesan TIDAK terbaca (sesuai harapan)" if salah != pesan.encode()
              else "GAGAL, pesan terbaca")

        try:
            embed(cover_path, stego_path, b"x" * 100000, "rahasia123")
        except ValueError as e:
            print("Kapasitas :", e)


def main():
    p = argparse.ArgumentParser(description="Stego LSB + AES-CFB (kunci = SHA-256 password)")
    sub = p.add_subparsers(dest="cmd", required=True)

    e = sub.add_parser("embed", help="enkripsi pesan lalu sisipkan ke gambar")
    e.add_argument("-c", "--cover", required=True, help="gambar cover (png/jpg/bmp)")
    e.add_argument("-o", "--out", required=True, help="nama output stego-image (.png)")
    e.add_argument("-m", "--message", help="pesan teks")
    e.add_argument("--file", help="atau baca pesan dari file")
    e.add_argument("-p", "--password", help="password (kosong = ditanya)")
    e.set_defaults(func=cmd_embed)

    x = sub.add_parser("extract", help="ambil pesan dari stego-image lalu dekripsi")
    x.add_argument("-s", "--stego", required=True, help="stego-image (.png)")
    x.add_argument("-p", "--password", help="password (kosong = ditanya)")
    x.add_argument("--out", help="simpan hasil ke file (opsional)")
    x.set_defaults(func=cmd_extract)

    t = sub.add_parser("test", help="uji otomatis")
    t.set_defaults(func=cmd_test)

    args = p.parse_args()
    try:
        args.func(args)
    except (ValueError, OSError) as err:
        sys.exit(f"[ERROR] {err}")


if __name__ == "__main__":
    main()
