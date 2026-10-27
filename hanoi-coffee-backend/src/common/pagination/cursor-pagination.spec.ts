import { describe, expect, it } from 'vitest';
import { cursorPageArgs, toCursorPage } from './cursor-pagination.js';

describe('cursorPageArgs', () => {
  it('trang đầu lấy thêm 1 dòng để biết còn trang sau', () => {
    expect(cursorPageArgs(20, undefined)).toEqual({ take: 21 });
  });

  it('trang sau bỏ qua chính dòng cursor', () => {
    expect(cursorPageArgs(5, 'abc')).toEqual({
      take: 6,
      cursor: { id: 'abc' },
      skip: 1,
    });
  });
});

describe('toCursorPage', () => {
  const rows = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];

  it('còn dữ liệu thì cắt về đúng limit và trả cursor là dòng cuối', () => {
    expect(toCursorPage(rows, 2, (r) => r.id)).toEqual({
      items: [{ id: 'a' }, { id: 'b' }],
      nextCursor: 'b',
    });
  });

  it('vừa đủ hoặc ít hơn limit thì nextCursor là null', () => {
    expect(toCursorPage(rows, 3, (r) => r.id).nextCursor).toBeNull();
    expect(toCursorPage([], 3, (r: { id: string }) => r.id)).toEqual({
      items: [],
      nextCursor: null,
    });
  });
});
