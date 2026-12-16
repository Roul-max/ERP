import React from 'react';
import { Trash2, Edit2, ArrowUp, ArrowDown, Users } from 'lucide-react';

interface StudentTableProps {
  students: any[];
  onDelete: (id: string) => void;
  onEdit: (student: any) => void;
  onSort: (field: string) => void;
  sortConfig: { field: string; direction: 'asc' | 'desc' };
}

const SortIcon = ({ field, config }: { field: string; config: any }) => {
  if (config.field !== field) return <span className="w-3 inline-block" />;
  return config.direction === 'asc' ? <ArrowUp size={12} className="inline" /> : <ArrowDown size={12} className="inline" />;
};

const StudentTable: React.FC<StudentTableProps> = React.memo(({ students, onDelete, onEdit, onSort, sortConfig }) => {
  if (students.length === 0) {
    return (
      <div className="card p-16 text-center">
        <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto mb-3">
          <Users size={22} className="text-slate-400" />
        </div>
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">No students found</p>
        <p className="text-xs text-slate-400 mt-1">Try adjusting your search or filters</p>
      </div>
    );
  }

  const SortTh = ({ field, label }: { field: string; label: string }) => (
    <th className="table-th cursor-pointer hover:text-blue-600 dark:hover:text-blue-400 transition-colors select-none" onClick={() => onSort(field)}>
      <span className="flex items-center gap-1">{label} <SortIcon field={field} config={sortConfig} /></span>
    </th>
  );

  return (
    <div className="table-wrapper">
      <table className="table">
        <thead>
          <tr>
            <th className="table-th">Student</th>
            <SortTh field="department" label="Department" />
            <SortTh field="batch" label="Batch" />
            <th className="table-th">Status</th>
            <th className="table-th text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {students.map((s) => {
            const id = s._id || s.id;
            return (
              <tr key={id} className="group">
                <td className="table-td">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-100 to-indigo-100 dark:from-blue-900/40 dark:to-indigo-900/40 text-blue-600 dark:text-blue-300 flex items-center justify-center text-xs font-bold shrink-0">
                      {s.user?.name?.charAt(0) || 'S'}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{s.user?.name || 'Unknown'}</p>
                      <p className="text-xs text-slate-400 truncate">{s.user?.email}</p>
                    </div>
                  </div>
                </td>
                <td className="table-td">
                  <span className="badge-slate">{s.department}</span>
                </td>
                <td className="table-td">
                  <span className="text-sm text-slate-600 dark:text-slate-300 font-medium">{s.batch}</span>
                </td>
                <td className="table-td">
                  {s.user?.isActive
                    ? <span className="badge-green">Active</span>
                    : <span className="badge-red">Inactive</span>}
                </td>
                <td className="table-td text-right">
                  <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => onEdit(s)} className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/30 transition-colors" title="Edit">
                      <Edit2 size={14} />
                    </button>
                    <button onClick={() => onDelete(id)} className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors" title="Delete">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
});

export default StudentTable;
