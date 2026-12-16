import React, { useEffect, useState, useCallback } from 'react';
import client from '../../api/client';
import StudentTable from '../../components/student/StudentTable';
import StudentForm from '../../components/student/StudentForm';
import ConfirmModal from '../../components/ConfirmModal';
import { Plus, Search, ChevronLeft, ChevronRight, RefreshCcw } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';

const Students: React.FC = () => {
  const [students, setStudents] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<any>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [filters, setFilters] = useState({ name: '', department: '', batch: '' });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [sortConfig, setSortConfig] = useState({ field: 'createdAt', direction: 'desc' as 'asc' | 'desc' });

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    try {
      const res = await client.get('/students', {
        params: { page, limit: 10, sortBy: sortConfig.field, sortOrder: sortConfig.direction, ...filters }
      });
      setStudents(res.data.students);
      setTotalPages(res.data.pages);
    } catch (error: any) {
      setStudents([]);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  }, [page, filters, sortConfig]);

  useEffect(() => {
    const t = setTimeout(fetchStudents, 300);
    return () => clearTimeout(t);
  }, [fetchStudents]);

  const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFilters(prev => ({ ...prev, [e.target.name]: e.target.value }));
    setPage(1);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Students"
        description="Manage student records and enrollments"
        actions={
          <Button leftIcon={<Plus size={15} />} size="sm" onClick={() => { setEditingStudent(null); setIsModalOpen(true); }}>
            Add Student
          </Button>
        }
      />

      {/* Filters */}
      <div className="card p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input name="name" value={filters.name} onChange={handleFilterChange} placeholder="Search by name…" className="input pl-9" />
        </div>
        <select name="department" value={filters.department} onChange={handleFilterChange} className="input appearance-none sm:w-52">
          <option value="">All Departments</option>
          <option>Computer Science</option>
          <option>Electrical Engineering</option>
          <option>Business Administration</option>
          <option>Mechanical Engineering</option>
        </select>
        <input name="batch" value={filters.batch} onChange={handleFilterChange} placeholder="Batch" className="input sm:w-28" />
        <Button variant="secondary" size="sm" onClick={() => { setFilters({ name: '', department: '', batch: '' }); setPage(1); }}>
          <RefreshCcw size={14} />
        </Button>
      </div>

      {/* Table */}
      <div className="relative">
        {loading && (
          <div className="absolute inset-0 bg-white/60 dark:bg-slate-900/60 backdrop-blur-[1px] z-10 flex items-center justify-center rounded-2xl">
            <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
          </div>
        )}
        <StudentTable students={students} onDelete={(id) => setDeleteId(id)} onEdit={(s) => { setEditingStudent(s); setIsModalOpen(true); }} onSort={(f) => setSortConfig(p => ({ field: f, direction: p.field === f && p.direction === 'asc' ? 'desc' : 'asc' }))} sortConfig={sortConfig} />
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between pt-2">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Page <span className="font-semibold text-slate-700 dark:text-slate-300">{page}</span> of <span className="font-semibold text-slate-700 dark:text-slate-300">{totalPages}</span>
        </p>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
            <ChevronLeft size={14} /> Prev
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>
            Next <ChevronRight size={14} />
          </Button>
        </div>
      </div>

      {isModalOpen && <StudentForm onClose={() => setIsModalOpen(false)} onSuccess={fetchStudents} initialData={editingStudent} />}
      <ConfirmModal isOpen={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={async () => { if (deleteId) { await client.delete(`/students/${deleteId}`); fetchStudents(); } }} title="Delete Student" message="This will permanently remove the student and all associated records. This cannot be undone." confirmText="Delete" isDestructive />
    </div>
  );
};

export default Students;
