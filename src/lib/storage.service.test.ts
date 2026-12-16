import { describe, it, expect } from 'vitest';
import { isSharedCollection } from './storage.service';
import { DEFAULT_LEADER_EMAILS } from './firebase';

describe('storage.service scope & leader access', () => {
  it('nhận diện đúng collection dùng chung của Tổ', () => {
    expect(isSharedCollection('tocm_members')).toBe(true);
    expect(isSharedCollection('tocm_kpi_records')).toBe(true);
    expect(isSharedCollection('tocm_department_documents')).toBe(true);
    expect(isSharedCollection('docs')).toBe(true);
    expect(isSharedCollection('department')).toBe(true);
    expect(isSharedCollection('ppct')).toBe(true);
  });

  it('nhận diện đúng collection cá nhân không đẩy lên kho chung', () => {
    expect(isSharedCollection('thp_personal_lesson_drafts')).toBe(false);
    expect(isSharedCollection('prompts')).toBe(false);
    expect(isSharedCollection('tasks')).toBe(false);
    expect(isSharedCollection(undefined)).toBe(false);
  });

  it('danh sách Gmail Tổ trưởng mặc định gồm 2 tài khoản quản trị chuẩn', () => {
    expect(DEFAULT_LEADER_EMAILS).toContain('truongthinh792026@gmail.com');
    expect(DEFAULT_LEADER_EMAILS).toContain('buithiyennhi9481@gmail.com');
  });
});
