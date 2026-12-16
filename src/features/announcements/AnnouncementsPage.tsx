import React, { useState } from 'react';
import {
  Bell,
  Plus,
  Pin,
  Calendar,
  User,
  Paperclip,
  CheckCircle2,
  Trash2,
  Edit2,
  X,
  Filter,
  Tag,
  ExternalLink,
  Link2,
} from 'lucide-react';
import { Announcement, AnnouncementType } from '../../types';
import { initialAnnouncements } from '../../lib/mockData';
import { useAppContext } from '../../app/AppContext';
import { useSaveOnChange } from '../../hooks/useStorageController';

const STORAGE_KEY_ANNOUNCEMENTS = 'tocm_announcements';

export function AnnouncementsPage() {
  const { isLeader, canManage, currentUser } = useAppContext();
  const [announcements, setAnnouncements] = useState<Announcement[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_ANNOUNCEMENTS);
      return saved ? JSON.parse(saved) : initialAnnouncements;
    } catch {
      return initialAnnouncements;
    }
  });

  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form states
  const [formTitle, setFormTitle] = useState<string>('');
  const [formContent, setFormContent] = useState<string>('');
  const [formType, setFormType] = useState<AnnouncementType>('Chuyên môn');
  const [formIsPinned, setFormIsPinned] = useState<boolean>(false);
  const [formAttachments, setFormAttachments] = useState<string[]>([]);
  const [attachmentName, setAttachmentName] = useState<string>('');
  const [attachmentUrl, setAttachmentUrl] = useState<string>('');

  const parseAttachment = (raw: string): { label: string; url: string | null } => {
    const trimmed = raw.trim();
    if (trimmed.includes('|')) {
      const [labelPart, ...rest] = trimmed.split('|');
      const urlPart = rest.join('|').trim();
      return {
        label: labelPart.trim() || urlPart,
        url: /^https?:\/\//i.test(urlPart) ? urlPart : null,
      };
    }
    if (/^https?:\/\//i.test(trimmed)) {
      return {
        label: trimmed.includes('drive.google.com') ? 'Tài liệu Google Drive' : 'Liên kết đính kèm',
        url: trimmed,
      };
    }
    return { label: trimmed, url: null };
  };

  useSaveOnChange(STORAGE_KEY_ANNOUNCEMENTS, announcements);

  const openCreateModal = () => {
    setEditingId(null);
    setFormTitle('');
    setFormContent('');
    setFormType('Chuyên môn');
    setFormIsPinned(false);
    setFormAttachments([]);
    setAttachmentName('');
    setAttachmentUrl('');
    setIsModalOpen(true);
  };

  const openEditModal = (item: Announcement) => {
    setEditingId(item.id);
    setFormTitle(item.title);
    setFormContent(item.content);
    setFormType(item.type);
    setFormIsPinned(item.isPinned);
    setFormAttachments(item.attachments || []);
    setAttachmentName('');
    setAttachmentUrl('');
    setIsModalOpen(true);
  };

  const handleAddAttachment = () => {
    const url = attachmentUrl.trim();
    if (!url) return;
    const normalizedUrl = /^https?:\/\//i.test(url) ? url : `https://${url}`;
    const label = attachmentName.trim();
    const entry = label ? `${label}|${normalizedUrl}` : normalizedUrl;
    setFormAttachments((prev) => [...prev, entry]);
    setAttachmentName('');
    setAttachmentUrl('');
  };

  const handleRemoveAttachment = (idx: number) => {
    setFormAttachments((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSaveAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim() || !formContent.trim()) return;

    const finalAttachments = [...formAttachments];
    if (attachmentUrl.trim()) {
      const url = attachmentUrl.trim();
      const normalizedUrl = /^https?:\/\//i.test(url) ? url : `https://${url}`;
      const label = attachmentName.trim();
      finalAttachments.push(label ? `${label}|${normalizedUrl}` : normalizedUrl);
    }

    if (editingId) {
      setAnnouncements((prev) =>
        prev.map((a) =>
          a.id === editingId
            ? {
                ...a,
                title: formTitle.trim(),
                content: formContent.trim(),
                type: formType,
                isPinned: formIsPinned,
                attachments: finalAttachments,
                updatedAt: Date.now(),
              }
            : a,
        ),
      );
    } else {
      const newAnn: Announcement = {
        id: 'ann-' + Date.now(),
        title: formTitle.trim(),
        content: formContent.trim(),
        type: formType,
        authorName: currentUser?.name || 'Bùi Thị Yến Nhi',
        authorRole:
          currentUser?.role === 'to_truong'
            ? 'Tổ trưởng'
            : currentUser?.role === 'to_pho'
            ? 'Tổ phó'
            : 'Giáo viên',
        isPinned: formIsPinned,
        readBy: currentUser?.id ? [currentUser.id] : ['mem-1'],
        attachments: finalAttachments,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      setAnnouncements((prev) => [newAnn, ...prev]);
    }

    setIsModalOpen(false);
    setEditingId(null);
    setFormTitle('');
    setFormContent('');
    setFormType('Chuyên môn');
    setFormIsPinned(false);
    setFormAttachments([]);
    setAttachmentName('');
    setAttachmentUrl('');
  };

  const handleDelete = (id: string) => {
    if (window.confirm('Bạn có chắc muốn xoá thông báo này không?')) {
      setAnnouncements((prev) => prev.filter((a) => a.id !== id));
    }
  };

  const handleTogglePin = (id: string) => {
    setAnnouncements((prev) =>
      prev.map((a) => (a.id === id ? { ...a, isPinned: !a.isPinned, updatedAt: Date.now() } : a)),
    );
  };

  const filtered = announcements.filter((a) => {
    if (typeFilter === 'all') return true;
    return a.type === typeFilter;
  });

  // Sort pinned first
  const sorted = [...filtered].sort((a, b) => {
    if (a.isPinned && !b.isPinned) return -1;
    if (!a.isPinned && b.isPinned) return 1;
    const timeA = typeof a.createdAt === 'number' ? a.createdAt : new Date(a.createdAt).getTime();
    const timeB = typeof b.createdAt === 'number' ? b.createdAt : new Date(b.createdAt).getTime();
    return timeB - timeA;
  });

  const getTypeBadgeClass = (type: AnnouncementType) => {
    switch (type) {
      case 'Khẩn cấp':
        return 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300 border-red-200';
      case 'Họp tổ':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border-blue-200';
      case 'Hoạt động trường':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 border-purple-200';
      case 'Chuyên môn':
      default:
        return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-200';
    }
  };

  return (
    <div className="space-y-4 font-sans pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <span>Thông báo tổ chuyên môn</span>
            <span className="bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
              MỚI
            </span>
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 font-medium outline-none text-slate-700 dark:text-slate-200"
          >
            <option value="all">Tất cả loại thông báo</option>
            <option value="Chuyên môn">Chuyên môn</option>
            <option value="Họp tổ">Họp tổ</option>
            <option value="Khẩn cấp">Khẩn cấp</option>
            <option value="Hoạt động trường">Hoạt động trường</option>
          </select>

          {canManage && (
            <button
              onClick={openCreateModal}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-all flex items-center gap-1.5"
            >
              <Plus size={14} />
              <span>Đăng thông báo</span>
            </button>
          )}
        </div>
      </div>

      {/* Announcements Feed */}
      <div className="space-y-3 pt-1">
        {sorted.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 shadow-sm flex flex-col items-center justify-center text-center">
            <Bell size={32} className="text-slate-300 dark:text-slate-600 mb-2" />
            <p className="text-xs text-slate-400">Chưa có thông báo nào trong mục này.</p>
          </div>
        ) : (
          sorted.map((item) => (
            <div
              key={item.id}
              className={`bg-white dark:bg-slate-900 border rounded-2xl p-5 shadow-sm space-y-3 transition-all ${
                item.isPinned
                  ? 'border-amber-300 dark:border-amber-700/60 bg-amber-50/20 dark:bg-amber-950/10'
                  : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    {item.isPinned && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 dark:bg-amber-900 dark:text-amber-200 border border-amber-200">
                        <Pin size={10} className="fill-amber-700" />
                        Đã ghim
                      </span>
                    )}
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getTypeBadgeClass(
                        item.type,
                      )}`}
                    >
                      {item.type}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {new Date(item.createdAt).toLocaleString('vi-VN')}
                    </span>
                  </div>

                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                    {item.title}
                  </h3>
                </div>

                {canManage && (
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleTogglePin(item.id)}
                      className={`p-1.5 rounded-lg text-xs transition-colors ${
                        item.isPinned
                          ? 'text-amber-600 bg-amber-50 dark:bg-amber-950'
                          : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                      title={item.isPinned ? 'Bỏ ghim' : 'Ghim thông báo lên đầu'}
                    >
                      <Pin size={15} />
                    </button>
                    <button
                      onClick={() => openEditModal(item)}
                      className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-xs transition-colors"
                      title="Chỉnh sửa thông báo"
                    >
                      <Edit2 size={15} />
                    </button>
                    <button
                      onClick={() => handleDelete(item.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-xs transition-colors"
                      title="Xoá thông báo"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                )}
              </div>

              <p className="text-xs text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                {item.content}
              </p>

              {item.attachments && item.attachments.length > 0 && (
                <div className="pt-2 flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-semibold text-slate-500">Đính kèm:</span>
                  {item.attachments.map((file, idx) => {
                    const parsed = parseAttachment(file);
                    if (parsed.url) {
                      return (
                        <a
                          key={idx}
                          href={parsed.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 px-2.5 py-1 rounded-lg text-xs font-medium text-indigo-700 dark:text-indigo-300 transition-colors"
                        >
                          <Paperclip size={12} />
                          <span>{parsed.label}</span>
                          <ExternalLink size={11} className="opacity-70" />
                        </a>
                      );
                    }
                    return (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2.5 py-1 rounded-lg text-xs text-slate-800 dark:text-slate-200"
                      >
                        <Paperclip size={12} className="text-slate-400" />
                        <span>{parsed.label}</span>
                      </span>
                    );
                  })}
                </div>
              )}

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
                <span>
                  Đăng bởi: <strong>{item.authorName}</strong> ({item.authorRole || 'Tổ trưởng'})
                </span>
                <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                  ✓ {item.readBy?.length || 1} giáo viên đã xem
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal: Đăng thông báo mới */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {editingId ? 'Chỉnh sửa thông báo' : 'Đăng thông báo mới cho tổ'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-full"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveAnnouncement} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                  Tiêu đề thông báo *
                </label>
                <input
                  type="text"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="Kế hoạch sinh hoạt chuyên môn tuần 4..."
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                  Loại thông báo *
                </label>
                <select
                  value={formType}
                  onChange={(e) => setFormType(e.target.value as AnnouncementType)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 font-medium"
                >
                  <option value="Chuyên môn">Chuyên môn</option>
                  <option value="Họp tổ">Họp tổ</option>
                  <option value="Khẩn cấp">Khẩn cấp</option>
                  <option value="Hoạt động trường">Hoạt động trường</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                  Nội dung chi tiết *
                </label>
                <textarea
                  rows={4}
                  value={formContent}
                  onChange={(e) => setFormContent(e.target.value)}
                  placeholder="Nhập nội dung thông báo gửi đến toàn thể thầy cô trong tổ..."
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-blue-500 font-medium leading-relaxed"
                  required
                />
              </div>

              {/* Đính kèm Google Drive / Tài liệu */}
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/80 space-y-2.5">
                <label className="block font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Link2 size={13} className="text-indigo-500" /> Đính kèm link Google Drive / Tài liệu
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                  <input
                    type="text"
                    value={attachmentName}
                    onChange={(e) => setAttachmentName(e.target.value)}
                    placeholder="Tên file (tùy chọn)"
                    className="sm:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <div className="sm:col-span-3 flex gap-2">
                    <input
                      type="text"
                      value={attachmentUrl}
                      onChange={(e) => setAttachmentUrl(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddAttachment();
                        }
                      }}
                      placeholder="https://drive.google.com/..."
                      className="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    <button
                      type="button"
                      onClick={handleAddAttachment}
                      className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold whitespace-nowrap transition-colors"
                    >
                      Thêm
                    </button>
                    <a
                      href="https://drive.google.com/drive/my-drive"
                      target="_blank"
                      rel="noreferrer"
                      className="px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 font-semibold whitespace-nowrap inline-flex items-center gap-1 transition-colors"
                      title="Mở Google Drive để tải file và lấy link chia sẻ"
                    >
                      <ExternalLink size={12} />
                      Drive
                    </a>
                  </div>
                </div>

                {formAttachments.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {formAttachments.map((att, idx) => {
                      const parsed = parseAttachment(att);
                      return (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-2.5 py-1 rounded-lg text-[11px] text-slate-700 dark:text-slate-200"
                        >
                          <Paperclip size={11} className="text-indigo-500" />
                          <span className="max-w-[180px] truncate">{parsed.label}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveAttachment(idx)}
                            className="text-slate-400 hover:text-rose-500"
                            title="Gỡ tệp đính kèm"
                          >
                            <X size={12} />
                          </button>
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>

              <label className="flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={formIsPinned}
                  onChange={(e) => setFormIsPinned(e.target.checked)}
                  className="w-4 h-4 rounded text-blue-600"
                />
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  Ghim thông báo lên đầu trang
                </span>
              </label>

              <button
                type="submit"
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 rounded-xl font-bold text-xs shadow-md transition-colors mt-2"
              >
                {editingId ? 'Lưu thay đổi' : 'Đăng thông báo'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
