/** Galat dasar aplikasi. Lapisan UI menerjemahkan setiap jenisnya menjadi pesan. */
export class AppError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

/** Pesan lebih besar daripada kapasitas pesan gambar. */
export class CapacityError extends AppError {
  readonly needed: number;
  readonly capacity: number;

  constructor(needed: number, capacity: number) {
    super(`Butuh ${needed} byte, kapasitas ${capacity} byte.`);
    this.needed = needed;
    this.capacity = capacity;
  }
}

/** Header tidak sah: gambar tidak berisi pesan, atau bit LSB-nya sudah berubah. */
export class NoPayloadError extends AppError {
  constructor() {
    super('Payload tidak ditemukan.');
  }
}

/** Berkas tidak bisa didekode sebagai gambar. */
export class ImageLoadError extends AppError {
  constructor() {
    super('Gambar tidak bisa dibaca.');
  }
}

export type RequiredField = 'plaintext' | 'password';

/** Masukan wajib masih kosong. */
export class MissingInputError extends AppError {
  readonly field: RequiredField;

  constructor(field: RequiredField) {
    super(`Masukan wajib kosong: ${field}.`);
    this.field = field;
  }
}
