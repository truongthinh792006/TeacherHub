import { describe, it, expect } from 'vitest';
import { validateBackupData } from './backup.validator';

describe('backup.validator', () => {
  it('từ chối dữ liệu backup rỗng hoặc sai định dạng', () => {
    expect(validateBackupData(null).isValid).toBe(false);
    expect(validateBackupData('invalid').isValid).toBe(false);
    expect(validateBackupData({}).isValid).toBe(false);
  });

  it('chấp nhận payload hợp lệ và giữ nguyên departmentSettings', () => {
    const result = validateBackupData({
      app: 'TeacherHubPro',
      data: {
        tasks: [],
        prompts: [],
        docs: [],
        journals: [],
        students: [],
        ppct: [],
        department: [],
        departmentSettings: {
          standardPeriodsPerWeek: 19,
          departmentName: 'Tổ Tin học',
        },
      },
    });
    expect(result.isValid).toBe(true);
    expect(result.data?.data.departmentSettings?.standardPeriodsPerWeek).toBe(19);
  });
});
