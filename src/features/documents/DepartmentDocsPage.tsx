import React, { useState } from 'react';
import {
  FolderOpen,
  Plus,
  FileText,
  ExternalLink,
  Trash2,
  Edit2,
  X,
  Search,
  BookOpen,
  Calendar,
  Layers,
  Sparkles,
} from 'lucide-react';

import { useAppContext } from '../../app/AppContext';
import { useSaveOnChange } from '../../hooks/useStorageController';

const STORAGE_KEY_DEPT_DOCS = 'tocm_department_documents';

export interface DepartmentDocItem {
  id: string;
  title: string;
  category: 'SO_HOP' | 'KE_HOACH' | 'DE_THI' | 'TAI_LIEU_CHUNG';
  author: string;
  date: string;
  url: string;
  notes?: string;
}

export function DepartmentDocsPage({ initialCategory = 'all' }: { initialCategory?: string }) {
  const { isLeader, canManage, currentUser } = useAppContext();
  const [categoryFilter, setCategoryFilter] = useState<string>(initialCategory);
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [docs, setDocs] = useState<DepartmentDocItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_DEPT_DOCS);
      if (saved) {
        const cleaned = saved
          .replace(/Nguyễn Trường Thịnh/g, 'Bùi Thị Yến Nhi')
          .replace(/Trường Thịnh/g, 'Bùi Thị Yến Nhi')
          .replace(/Trần Thị Mai Lan/g, 'Bùi Thị Kiều Oanh')
          .replace(/Mai Lan/g, 'Bùi Thị Kiều Oanh')
          .replace(/Lê Hoàng Nam/g, 'Đặng Thị Thúy Giang')
          .replace(/Hoàng Nam/g, 'Đặng Thị Thúy Giang');
        return JSON.parse(cleaned);
      }
    } catch (e) {
      console.error(e);
    }
    return [
      {
        id: 'doc-1',
        title: 'Biên bản Sinh hoạt chuyên môn theo Nghiên cứu bài học - Tháng 9',
        category: 'SO_HOP',
        author: 'Bùi Thị Yến Nhi',
        date: '2026-09-10',
        url: 'https://docs.google.com/document/d/example_meeting_1',
        notes: 'Thống nhất kế hoạch bài dạy chủ đề Python Khối 10',
      },
      {
        id: 'doc-2',
        title: 'Kế hoạch giáo dục Tổ Tin học năm học 2026-2027',
        category: 'KE_HOACH',
        author: 'Bùi Thị Yến Nhi',
        date: '2026-09-05',
        url: 'https://docs.google.com/document/d/example_plan_yearly',
        notes: 'Đã được Ban Giám Hiệu phê duyệt',
      },
      {
        id: 'doc-3',
        title: 'Ma trận & Bản đặc tả Đề kiểm tra Giữa học kỳ 1 - Tin học 10, 11, 12',
        category: 'DE_THI',
        author: 'Bùi Thị Kiều Oanh',
        date: '2026-09-12',
        url: 'https://docs.google.com/spreadsheets/d/example_matrix',
        notes: 'Khung ma trận 70% trắc nghiệm + 30% tự luận thực hành',
      },
      {
        id: 'doc-4',
        title: 'Tài liệu bồi dưỡng Giáo viên Tin học GDPT 2018 - Python & Web',
        category: 'TAI_LIEU_CHUNG',
        author: 'Đặng Thị Thúy Giang',
        date: '2026-09-01',
        url: 'https://drive.google.com/drive/folders/example_shared',
        notes: 'Kho tài liệu tham khảo và source code mẫu',
      },
    ];
  });

  useSaveOnChange(STORAGE_KEY_DEPT_DOCS, docs);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDocId, setEditingDocId] = useState<string | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formCategory, setFormCategory] = useState<DepartmentDocItem['category']>('SO_HOP');
  const [formAuthor, setFormAuthor] = useState(currentUser?.name || 'Bùi Thị Yến Nhi');
  const [formUrl, setFormUrl] = useState('');
  const [formNotes, setFormNotes] = useState('');

  const openCreateModal = () => {
    setEditingDocId(null);
    setFormTitle('');
    setFormCategory('SO_HOP');
    setFormAuthor(currentUser?.name || 'Bùi Thị Yến Nhi');
    setFormUrl('');
    setFormNotes('');
    setIsModalOpen(true);
  };

  const openEditModal = (doc: DepartmentDocItem) => {
    setEditingDocId(doc.id);
    setFormTitle(doc.title);
    setFormCategory(doc.category);
    setFormAuthor(doc.author);
    setFormUrl(doc.url);
    setFormNotes(doc.notes || '');
    setIsModalOpen(true);
  };

  const handleAddDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;

    if (editingDocId) {
      setDocs((prev) =>
        prev.map((d) =>
          d.id === editingDocId
            ? {
                ...d,
                title: formTitle.trim(),
                category: formCategory,
                author: formAuthor.trim() || d.author,
                url: formUrl.trim() || d.url,
                notes: formNotes.trim(),
              }
            : d,
        ),
      );
    } else {
      const newDoc: DepartmentDocItem = {
        id: 'doc-' + Date.now(),
        title: formTitle.trim(),
        category: formCategory,
        author: formAuthor.trim() || currentUser?.name || 'Tổ trưởng',
        date: new Date().toISOString().split('T')[0],
        url: formUrl.trim() || 'https://drive.google.com/',
        notes: formNotes.trim(),
      };
      setDocs((prev) => [newDoc, ...prev]);
    }

    setIsModalOpen(false);
    setEditingDocId(null);
    setFormTitle('');
    setFormUrl('');
    setFormNotes('');
  };

  const handleDelete = (id: string) => {
    if (window.confirm('Bạn có chắc muốn xoá tài liệu này?')) {
      setDocs((prev) => prev.filter((d) => d.id !== id));
    }
  };

  const filtered = docs.filter((d) => {
    if (categoryFilter !== 'all' && d.category !== categoryFilter) return false;
    if (searchQuery.trim()) {
      return (
        d.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.author.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (d.notes && d.notes.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    }
    return true;
  });

  const getCategoryLabel = (cat: DepartmentDocItem['category']) => {
    switch (cat) {
      case 'SO_HOP':
        return 'Sổ biên bản họp tổ';
      case 'KE_HOACH':
        return 'Kế hoạch năm học';
      case 'DE_THI':
        return 'Ma trận & Đề kiểm tra';
      case 'TAI_LIEU_CHUNG':
      default:
        return 'Tài liệu dùng chung';
    }
  };

  const getCategoryBadgeClass = (cat: DepartmentDocItem['category']) => {
    switch (cat) {
      case 'SO_HOP':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300';
      case 'KE_HOACH':
        return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300';
      case 'DE_THI':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300';
      case 'TAI_LIEU_CHUNG':
      default:
        return 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300';
    }
  };

  return (
    <div className="space-y-5 font-sans pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <FolderOpen size={20} className="text-blue-600" />
            <span>Hồ sơ & Tài liệu Tổ Chuyên Môn</span>
          </h1>
          <p className="text-xs text-slate-500">
            Kho lưu trữ sổ sách điện tử, biên bản sinh hoạt NCBH và đề kiểm tra chung.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-all flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Plus size={14} />
          <span>Thêm hồ sơ / tài liệu</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {[
            { id: 'all', label: 'Tất cả' },
            { id: 'SO_HOP', label: 'Sổ họp & Biên bản' },
            { id: 'KE_HOACH', label: 'Kế hoạch tổ' },
            { id: 'DE_THI', label: 'Ma trận & Đề thi' },
            { id: 'TAI_LIEU_CHUNG', label: 'Tài liệu chung' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setCategoryFilter(item.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                categoryFilter === item.id
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm tài liệu..."
            className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl pl-9 pr-3 py-1.5 text-xs outline-none focus:ring-2 focus:ring-blue-500 font-medium"
          />
        </div>
      </div>

      {/* Documents Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((doc) => (
          <div
            key={doc.id}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-3 hover:border-slate-300 dark:hover:border-slate-700 transition-all flex flex-col justify-between"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${getCategoryBadgeClass(doc.category)}`}>
                  {getCategoryLabel(doc.category)}
                </span>
                <span className="text-[11px] text-slate-400">{doc.date}</span>
              </div>

              <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                {doc.title}
              </h3>

              {doc.notes && (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {doc.notes}
                </p>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
              <span className="text-slate-400 text-[11px]">
                Người tạo: <strong>{doc.author}</strong>
              </span>

              <div className="flex items-center gap-1.5">
                <a
                  href={doc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded-lg font-semibold text-blue-600 dark:text-blue-400 flex items-center gap-1 text-xs transition-colors"
                >
                  <ExternalLink size={12} />
                  <span>Mở xem</span>
                </a>
                {(canManage || doc.author === currentUser?.name) && (
                  <>
                    <button
                      onClick={() => openEditModal(doc)}
                      className="p-1 text-slate-400 hover:text-indigo-600 rounded"
                      title="Chỉnh sửa"
                    >
                      <Edit2 size={13} />
                    </button>
                    <button
                      onClick={() => handleDelete(doc.id)}
                      className="p-1 text-slate-400 hover:text-rose-600 rounded"
                      title="Xoá"
                    >
                      <Trash2 size={13} />
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Modal: Thêm tài liệu mới */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {editingDocId ? 'Chỉnh sửa Hồ sơ / Tài liệu' : 'Thêm Hồ sơ / Tài liệu mới'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="p-1 text-slate-400 rounded-full">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAddDoc} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold mb-1">Tên hồ sơ / tài liệu *</label>
                <input
                  type="text"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="Biên bản sinh hoạt chuyên môn Tháng 10..."
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 font-medium"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Danh mục hồ sơ *</label>
                <select
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value as DepartmentDocItem['category'])}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 font-medium"
                >
                  <option value="SO_HOP">Sổ biên bản họp tổ (NCBH)</option>
                  <option value="KE_HOACH">Kế hoạch năm học của tổ</option>
                  <option value="DE_THI">Ma trận & Đề kiểm tra</option>
                  <option value="TAI_LIEU_CHUNG">Tài liệu dùng chung</option>
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="block font-semibold">Link liên kết (Google Drive / Docs / Sheet) *</label>
                  <a
                    href="https://drive.google.com/drive/my-drive"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    <ExternalLink size={11} />
                    Mở Google Drive tải file
                  </a>
                </div>
                <input
                  type="url"
                  value={formUrl}
                  onChange={(e) => setFormUrl(e.target.value)}
                  placeholder="https://drive.google.com/..."
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Ghi chú thêm</label>
                <input
                  type="text"
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="Nội dung tóm tắt..."
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-indigo-600 text-white py-2.5 rounded-xl font-bold hover:bg-indigo-700 mt-2"
              >
                {editingDocId ? 'Lưu thay đổi' : 'Lưu vào kho tài liệu'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
