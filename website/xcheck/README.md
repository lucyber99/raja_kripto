# xcheck — harness parity web (TS) ↔ Python

Membuktikan bahwa berkas PNG yang dibuat website bisa diekstrak oleh
`alur/stego_aes_cfb.py` dan sebaliknya. Uji ini di luar `npm test`
(lihat `vitest.config.ts` di folder ini) supaya tidak butuh Python
saat menjalankan unit test biasa.

## Sekali siapkan

```bash
cd ..                                  # folder website
uv venv xcheck/.venv
uv pip install -p xcheck/.venv pycryptodome pillow numpy
```

## Menjalankan

```bash
cd "D:/crypto course/tubes/raja_kripto/website"

npm run test:parity                                        # 1. artefak dari web
xcheck/.venv/Scripts/python.exe xcheck/run_xcheck.py       # 2. artefak dari Python
npm run test:parity                                        # 3. verifikasi dua arah
```

Langkah 3 memeriksa, dengan IV tetap dan cover yang sama:

| Yang dibandingkan                   | Harapan               |
| ----------------------------------- | --------------------- |
| Kunci = SHA-256(password)           | identik               |
| Cipherteks AES-256-CFB              | identik byte-per-byte |
| Stego-image (kanal RGB)             | identik byte-per-byte |
| Python mengekstrak stego buatan web | pesan kembali utuh    |
| Web mengekstrak stego buatan Python | pesan kembali utuh    |

Berkas perantara (`*.bin`, `*.png`, `*.json`) dan `.venv` tidak di-commit.
