import React, { useState } from 'react';
import { ArrowLeft, User, Users, Shield, MapPin, Sparkles } from 'lucide-react';
import { Member } from '../../types';
import { initialMembers, initialDepartmentSettings } from '../../lib/mockData';

export interface PersonnelOrgChartPageProps {
  onBackToMembers?: () => void;
}

export function PersonnelOrgChartPage({ onBackToMembers }: PersonnelOrgChartPageProps) {
  const [members] = useState<Member[]>(() => {
    try {
      const saved = localStorage.getItem('tocm_members');
      return saved ? JSON.parse(saved) : initialMembers;
    } catch {
      return initialMembers;
    }
  });

  const departmentCode = initialDepartmentSettings.departmentCode || 'TIN';

  const toTruong = members.find((m) => m.role === 'to_truong') || members[0];
  const toPhoList = members.filter((m) => m.role === 'to_pho');
  const giaoVienList = members.filter((m) => m.role === 'giao_vien');

  return (
    <div className="space-y-4 font-sans pb-12">
      {/* Top Breadcrumb Link */}
      {onBackToMembers && (
        <button
          onClick={onBackToMembers}
          className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white flex items-center gap-1 font-medium transition-colors"
        >
          <ArrowLeft size={13} />
          <span>Quay lại Tổ viên</span>
        </button>
      )}

      {/* Title & Subtitle Note (Exact match Screenshot 2) */}
      <div className="space-y-1">
        <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
          Sơ đồ nhân sự — {departmentCode}
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Xếp từ trên xuống theo từng điểm trường — người viền vàng là người phụ trách điểm (đặt ở Cài đặt -&gt; Điểm trường).
        </p>
      </div>

      {/* Main Org Chart Canvas Container */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 sm:p-12 shadow-sm min-h-[420px] flex flex-col items-center justify-start overflow-x-auto">
        <div className="flex flex-col items-center min-w-[320px]">
          {/* TOP NODE: TỔ TRƯỞNG */}
          <div className="flex flex-col items-center space-y-2 group cursor-pointer">
            <div className="w-16 h-16 rounded-full border-2 border-slate-800 dark:border-slate-200 bg-white dark:bg-slate-800 flex items-center justify-center text-slate-900 dark:text-white font-bold text-xl shadow-md group-hover:scale-105 transition-transform">
              {toTruong?.name ? toTruong.name.charAt(0).toUpperCase() : 'T'}
            </div>
            <div className="text-center">
              <p className="text-xs font-bold text-slate-900 dark:text-white">Tổ trưởng</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {toTruong?.name || '—'}
              </p>
            </div>
          </div>

          {/* Vertical Connecting Line */}
          {(toPhoList.length > 0 || giaoVienList.length > 0) && (
            <>
              <div className="w-0.5 h-8 bg-slate-300 dark:bg-slate-700 my-1" />

              {/* Horizontal Connecting Branch */}
              <div className="w-full max-w-xl h-0.5 bg-slate-300 dark:bg-slate-700 relative">
                <div className="absolute left-1/2 -top-1 -translate-x-1/2 w-2 h-2 rounded-full bg-slate-400 dark:bg-slate-600" />
              </div>

              {/* SUB-LEVEL NODES: TỔ PHÓ & GIÁO VIÊN */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-8 sm:gap-12 mt-4 pt-2">
                {/* Tổ phó nodes */}
                {toPhoList.map((tp) => (
                  <div key={tp.id} className="flex flex-col items-center space-y-2 group cursor-pointer">
                    <div className="w-0.5 h-4 bg-slate-300 dark:bg-slate-700 -mt-6 mb-2" />
                    <div className="w-14 h-14 rounded-full border-2 border-blue-600 bg-white dark:bg-slate-800 flex items-center justify-center text-blue-600 dark:text-blue-400 font-bold text-lg shadow-md group-hover:scale-105 transition-transform">
                      {tp.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="text-center">
                      <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 mb-0.5">
                        Tổ phó
                      </span>
                      <p className="text-xs font-bold text-slate-900 dark:text-white">{tp.name}</p>
                      <p className="text-[10px] text-slate-400">{tp.campus || 'Điểm chính'}</p>
                    </div>
                  </div>
                ))}

                {/* Giáo viên nodes */}
                {giaoVienList.map((gv) => {
                  const isPointManager = gv.campus && gv.campus.includes('Điểm lẻ');
                  return (
                    <div key={gv.id} className="flex flex-col items-center space-y-2 group cursor-pointer">
                      <div className="w-0.5 h-4 bg-slate-300 dark:bg-slate-700 -mt-6 mb-2" />
                      <div
                        className={`w-14 h-14 rounded-full border-2 ${
                          isPointManager
                            ? 'border-[#fbbf24] shadow-[#fbbf24]/20 ring-2 ring-[#fbbf24]/30'
                            : 'border-slate-400 dark:border-slate-600'
                        } bg-white dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 font-bold text-lg shadow-md group-hover:scale-105 transition-transform`}
                      >
                        {gv.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="text-center">
                        <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 mb-0.5">
                          Giáo viên
                        </span>
                        <p className="text-xs font-bold text-slate-900 dark:text-white">{gv.name}</p>
                        <p className="text-[10px] text-slate-400">
                          {gv.campus || 'Điểm trường'}{' '}
                          {isPointManager && <span className="text-[#fbbf24] font-bold">(Phụ trách)</span>}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
