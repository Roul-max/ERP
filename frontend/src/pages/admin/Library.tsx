import React, { useEffect, useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { Book, ChevronLeft, ChevronRight, Plus, Search, Trash2 } from 'lucide-react';
import client from '../../api/client';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import PageHeader from '../../components/ui/PageHeader';
import { toastError, toastSuccess } from '../../utils/toast';

const Library: React.FC = () => {
  const [books, setBooks]       = useState<any[]>([]);
  const [total, setTotal]       = useState(0);
  const [page, setPage]         = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [q, setQ]               = useState('');
  const [loading, setLoading]   = useState(false);
  const { register, handleSubmit, reset } = useForm();

  const fetchBooks = useCallback(async (p = page, search = q) => {
    setLoading(true);
    try {
      const res = await client.get('/library', { params: { page: p, limit: 12, q: search } });
      setBooks(res.data.books || []);
      setTotal(res.data.total || 0);
      setTotalPages(res.data.pages || 1);
    } catch {
      setBooks([]);
    } finally {
      setLoading(false);
    }
  }, [page, q]);

  useEffect(() => { fetchBooks(1, q); }, [q]);
  useEffect(() => { fetchBooks(page, q); }, [page]);

  const onSubmit = async (data: any) => {
    try {
      await client.post('/library', data);
      reset();
      fetchBooks(1, q);
      toastSuccess('Book added');
    } catch {
      toastError('Failed to add book');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this book?')) return;
    try {
      await client.delete(`/library/${id}`);
      toastSuccess('Book deleted');
      fetchBooks(page, q);
    } catch {
      toastError('Failed to delete book');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Library" description="Catalog books and manage availability." />

      <Card className="p-6">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-4">Add book</h2>
        <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4 items-end">
          <Input label="Title"    placeholder="Clean Code"        {...register('title',    { required: true })} />
          <Input label="Author"   placeholder="Robert C. Martin"  {...register('author',   { required: true })} />
          <Input label="ISBN"     placeholder="9780132350884"      {...register('isbn',     { required: true })} />
          <Input label="Category" placeholder="Software Engineering" {...register('category', { required: true })} />
          <Input label="Quantity" type="number"                    {...register('quantity', { required: true })} />
          <div className="flex gap-2 items-end">
            <Input label="Available" type="number"                 {...register('available', { required: true })} />
            <Button type="submit" leftIcon={<Plus size={18} />} className="h-11">Add</Button>
          </div>
        </form>
      </Card>

      {/* Search */}
      <div className="relative">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          value={q}
          onChange={e => { setQ(e.target.value); setPage(1); }}
          placeholder="Search by title, author or category…"
          className="input pl-9 w-full"
        />
      </div>

      {/* Grid */}
      <div className="relative">
        {loading && (
          <div className="absolute inset-0 bg-white/60 dark:bg-slate-900/60 backdrop-blur-[1px] z-10 flex items-center justify-center rounded-2xl">
            <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {books.map((book: any) => (
            <Card key={book.id} className="p-6">
              <div className="flex justify-between items-start mb-2">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 rounded-lg">
                    <Book size={24} />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-white line-clamp-1">{book.title}</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">{book.author}</p>
                  </div>
                </div>
                <Button variant="ghost" size="sm" onClick={() => handleDelete(book.id)} leftIcon={<Trash2 size={16} />} className="text-red-600 hover:text-red-700">
                  Remove
                </Button>
              </div>
              <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-4 text-sm">
                <div><p className="text-slate-500 dark:text-slate-400">Category</p><p className="font-medium text-slate-900 dark:text-white">{book.category}</p></div>
                <div><p className="text-slate-500 dark:text-slate-400">ISBN</p><p className="font-medium text-slate-900 dark:text-white">{book.isbn}</p></div>
                <div><p className="text-slate-500 dark:text-slate-400">Total</p><p className="font-medium text-slate-900 dark:text-white">{book.quantity}</p></div>
                <div><p className="text-slate-500 dark:text-slate-400">Available</p><p className="font-medium text-emerald-600">{book.available}</p></div>
              </div>
            </Card>
          ))}
          {!loading && books.length === 0 && (
            <div className="col-span-full py-16 text-center text-slate-400 text-sm">No books found.</div>
          )}
        </div>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between pt-2">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Page <span className="font-semibold text-slate-700 dark:text-slate-300">{page}</span> of{' '}
          <span className="font-semibold text-slate-700 dark:text-slate-300">{totalPages}</span> · {total} books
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
    </div>
  );
};

export default Library;
