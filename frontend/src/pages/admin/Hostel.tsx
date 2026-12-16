import React, { useEffect, useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { ChevronLeft, ChevronRight, Home, Plus, Trash2 } from 'lucide-react';
import client from '../../api/client';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import PageHeader from '../../components/ui/PageHeader';
import Select from '../../components/ui/Select';
import { toastError, toastSuccess } from '../../utils/toast';

const Hostel: React.FC = () => {
  const [rooms, setRooms]           = useState<any[]>([]);
  const [total, setTotal]           = useState(0);
  const [page, setPage]             = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [typeFilter, setTypeFilter] = useState('');
  const [loading, setLoading]       = useState(false);
  const { register, handleSubmit, reset } = useForm();

  const fetchRooms = useCallback(async (p = page, type = typeFilter) => {
    setLoading(true);
    try {
      const params: any = { page: p, limit: 12 };
      if (type) params.type = type;
      const res = await client.get('/hostel', { params });
      setRooms(res.data.rooms || []);
      setTotal(res.data.total || 0);
      setTotalPages(res.data.pages || 1);
    } catch {
      setRooms([]);
    } finally {
      setLoading(false);
    }
  }, [page, typeFilter]);

  useEffect(() => { fetchRooms(1, typeFilter); }, [typeFilter]);
  useEffect(() => { fetchRooms(page, typeFilter); }, [page]);

  const onSubmit = async (data: any) => {
    try {
      await client.post('/hostel', { ...data, capacity: Number(data.capacity), occupied: Number(data.occupied) });
      reset();
      fetchRooms(1, typeFilter);
      toastSuccess('Room added');
    } catch {
      toastError('Failed to add room');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this room?')) return;
    try {
      await client.delete(`/hostel/${id}`);
      toastSuccess('Room deleted');
      fetchRooms(page, typeFilter);
    } catch {
      toastError('Failed to delete room');
    }
  };

  const totalCapacity = rooms.reduce((s, r) => s + (r.capacity || 0), 0);
  const totalOccupied = rooms.reduce((s, r) => s + (r.occupied || 0), 0);

  return (
    <div className="space-y-6">
      <PageHeader title="Hostel" description="Manage hostel rooms and occupancy." />

      <Card className="p-6">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-4">Add room</h2>
        <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4 items-end">
          <Input label="Hostel"   placeholder="A-Block" {...register('name',       { required: true })} />
          <Input label="Room no." placeholder="101"     {...register('roomNumber', { required: true })} />
          <Select label="Type" {...register('type', { required: true })}>
            <option value="Boys">Boys</option>
            <option value="Girls">Girls</option>
          </Select>
          <Input label="Capacity" type="number" {...register('capacity', { required: true })} />
          <Input label="Occupied" type="number" {...register('occupied', { required: true })} />
          <Button type="submit" leftIcon={<Plus size={18} />} className="w-full">Add</Button>
        </form>
      </Card>

      {/* Summary + filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Occupancy: <span className="font-semibold text-slate-900 dark:text-white">{totalOccupied}</span> / {totalCapacity} beds
        </p>
        <select value={typeFilter} onChange={e => { setTypeFilter(e.target.value); setPage(1); }} className="input sm:w-40">
          <option value="">All types</option>
          <option value="Boys">Boys</option>
          <option value="Girls">Girls</option>
        </select>
      </div>

      {/* Grid */}
      <div className="relative">
        {loading && (
          <div className="absolute inset-0 bg-white/60 dark:bg-slate-900/60 backdrop-blur-[1px] z-10 flex items-center justify-center rounded-2xl">
            <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {rooms.map((room: any) => (
            <Card key={room.id} className="p-6">
              <div className="flex justify-between items-start mb-2">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${room.type === 'Boys' ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-600' : 'bg-pink-100 dark:bg-pink-900/30 text-pink-600'}`}>
                    <Home size={24} />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-white">{room.name} — {room.room_number}</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">{room.type} Hostel</p>
                  </div>
                </div>
                <Button variant="ghost" size="sm" onClick={() => handleDelete(room.id)} leftIcon={<Trash2 size={16} />} className="text-red-600 hover:text-red-700">
                  Remove
                </Button>
              </div>
              <div className="mt-4">
                <div className="flex justify-between text-sm mb-1 text-slate-600 dark:text-slate-300">
                  <span>Occupancy</span>
                  <span>{room.occupied} / {room.capacity}</span>
                </div>
                <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2.5">
                  <div
                    className={`h-2.5 rounded-full transition-all ${room.occupied >= room.capacity ? 'bg-red-500' : 'bg-emerald-500'}`}
                    style={{ width: `${Math.min((room.occupied / room.capacity) * 100, 100)}%` }}
                  />
                </div>
              </div>
            </Card>
          ))}
          {!loading && rooms.length === 0 && (
            <div className="col-span-full py-16 text-center text-slate-400 text-sm">No rooms found.</div>
          )}
        </div>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between pt-2">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Page <span className="font-semibold text-slate-700 dark:text-slate-300">{page}</span> of{' '}
          <span className="font-semibold text-slate-700 dark:text-slate-300">{totalPages}</span> · {total} rooms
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

export default Hostel;
