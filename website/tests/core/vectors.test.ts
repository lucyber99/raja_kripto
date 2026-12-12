import { describe, expect, it } from 'vitest';
import { fromHex, toHex, utf8Encode } from '../../src/core/bytes';
import { cfbDecrypt, cfbEncrypt } from '../../src/core/cfb';
import { generateKey } from '../../src/core/keygen';

const IV = fromHex('000102030405060708090a0b0c0d0e0f');
const NIST_KEY = fromHex('603deb1015ca71be2b73aef0857d77811f352c073b6108d72d9810a30914dff4');

describe('test vector subbab 3.7', () => {
  it('AES-256 CFB-128 sesuai NIST SP 800-38A F.3.17', () => {
    const plain = fromHex('6bc1bee22e409f96e93d7e117393172a');
    const cipher = cfbEncrypt(NIST_KEY, IV, plain);
    expect(toHex(cipher)).toBe('dc7e84bfda79164b7ecd8486985d3860');
    expect(toHex(cfbDecrypt(NIST_KEY, IV, cipher))).toBe(toHex(plain));
  });

  it('SHA-256 password kripto2026', () => {
    expect(toHex(generateKey('kripto2026'))).toBe(
      'afca843f4940c746173065e443b8b63dd7132980c844689c57a7a59605a083ef',
    );
  });

  it('alur lengkap tanpa padding: 30 byte plainteks menjadi 30 byte cipherteks', () => {
    const plain = utf8Encode('Rapat jam 09.00 di GK1 ruang 3');
    const cipher = cfbEncrypt(generateKey('kripto2026'), IV, plain);
    expect(plain.length).toBe(30);
    expect(toHex(cipher)).toBe('1d330aa38cf726b2e9544c3b78129a59f2d160a45b2297859335602377b3');
  });
});

describe('vektor tambahan', () => {
  it('NIST F.3.17 keempat blok, menguji umpan balik cipherteks antarblok', () => {
    const plain = fromHex(
      '6bc1bee22e409f96e93d7e117393172aae2d8a571e03ac9c9eb76fac45af8e51' +
        '30c81c46a35ce411e5fbc1191a0a52eff69f2445df4f9b17ad2b417be66c3710',
    );
    expect(toHex(cfbEncrypt(NIST_KEY, IV, plain))).toBe(
      'dc7e84bfda79164b7ecd8486985d386039ffed143b28b1c832113c6331e5407b' +
        'df10132415e54b92a13ed0a8267ae2f975a385741ab9cef82031623d55b1e471',
    );
  });
});
