/**
 * Test cho FE mirror helper `identityMask.js` — phải khớp với BE helper.
 */
import { describe, it, expect } from 'vitest';

import { maskFullName, onlyCity } from '@/core/format/identityMask.js';

describe('maskFullName (FE mirror)', () => {
  it('mask tên 3 chữ VN', () => {
    expect(maskFullName('Phạm Hoàng Sơn')).toBe('Phạm H**** S**');
  });
  it('mask tên 2 chữ', () => {
    expect(maskFullName('Trần Tùng')).toBe('Trần T**');
  });
  it('giữ 1 từ', () => {
    expect(maskFullName('Madonna')).toBe('Madonna');
  });
  it('null/empty → null', () => {
    expect(maskFullName(null)).toBeNull();
    expect(maskFullName('')).toBeNull();
    expect(maskFullName('   ')).toBeNull();
  });
});

describe('onlyCity (FE mirror)', () => {
  it('lấy thành phố cuối', () => {
    expect(onlyCity('Quận 1, TP.HCM')).toBe('TP.HCM');
  });
  it('address dài', () => {
    expect(onlyCity('123 Nguyễn Huệ, Quận 1, TP. Hồ Chí Minh')).toBe(
      'TP. Hồ Chí Minh',
    );
  });
  it('null/empty → null', () => {
    expect(onlyCity(null)).toBeNull();
    expect(onlyCity('')).toBeNull();
  });
});
