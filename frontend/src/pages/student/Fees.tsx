import React, { useEffect, useMemo, useState } from 'react';
import { CreditCard, IndianRupee, CheckCircle2, AlertTriangle, Wallet, Download } from 'lucide-react';
import client from '../../api/client';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import PageHeader from '../../components/ui/PageHeader';
import MetricCard from '../../components/ui/MetricCard';
import ConfirmModal from '../../components/ConfirmModal';
import Skeleton from '../../components/ui/Skeleton';
import { formatCurrency } from '../../utils/format';
import { toastError, toastSuccess } from '../../utils/toast';

const Fees: React.FC = () => {
  const [fees, setFees]         = useState<any[]>([]);
  const [loading, setLoading]   = useState(true);
  const [payingId, setPayingId] = useState<string | null>(null);

  const fetchFees = async () => {
    try {
      const res = await client.get('/finance/my');
      setFees(res.data || []);
    } catch {
      setFees([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchFees(); }, []);

  const stats = useMemo(() => {
    const paid    = fees.filter(f => f.status === 'Paid').reduce((s, f) => s + Number(f.amount), 0);
    const pending = fees.filter(f => f.status === 'Pending').reduce((s, f) => s + Number(f.amount), 0);
    return { total: paid + pending, paid, pending };
  }, [fees]);

  const handlePay = async () => {
    if (!payingId) return;
    try {
      await client.put(`/finance/${payingId}/pay`);
      toastSuccess('Payment successful');
      fetchFees();
    } catch {
      toastError('Payment failed');
    } finally {
      setPayingId(null);
    }
  };

  const downloadReceipt = (fee: any) => {
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text('ACE University — Fee Receipt', 14, 20);
    doc.setFontSize(10);
    doc.text(`Receipt Date: ${new Date().toLocaleDateString('en-IN')}`, 14, 30);
    doc.text(`Transaction ID: ${fee.transaction_id || 'N/A'}`, 14, 37);
    autoTable(doc, {
      startY: 45,
      head: [['Field', 'Details']],
      body: [
        ['Fee Type', fee.type],
        ['Amount', formatCurrency(fee.amount)],
        ['Due Date', new Date(fee.due_date).toLocaleDateString('en-IN')],
        ['Payment Date', fee.payment_date ? new Date(fee.payment_date).toLocaleDateString('en-IN') : 'N/A'],
        ['Status', fee.status],
      ],
      styles: { fontSize: 10 },
      headStyles: { fillColor: [37, 99, 235] },
    });
    doc.save(`receipt-${fee.transaction_id || fee.id}.pdf`);
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Fees & payments" description="Review fee dues and simulate payments." />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <MetricCard label="Total fees"   value={formatCurrency(stats.total)}   icon={Wallet}        accent="text-slate-600 dark:text-slate-300"    iconBg="bg-slate-100 dark:bg-slate-800"        loading={loading} />
        <MetricCard label="Paid"         value={formatCurrency(stats.paid)}    icon={CheckCircle2}  accent="text-emerald-600 dark:text-emerald-400" iconBg="bg-emerald-50 dark:bg-emerald-950/40"  loading={loading} />
        <MetricCard label="Pending"      value={formatCurrency(stats.pending)} icon={AlertTriangle} accent="text-amber-600 dark:text-amber-400"    iconBg="bg-amber-50 dark:bg-amber-950/40"      loading={loading} />
      </div>

      <Card className="overflow-hidden">
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th className="table-th">Type</th>
                <th className="table-th">Amount</th>
                <th className="table-th">Due Date</th>
                <th className="table-th">Status</th>
                <th className="table-th text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i}>
                    {[1,2,3,4,5].map(j => <td key={j} className="table-td"><Skeleton className="h-4" /></td>)}
                  </tr>
                ))
              ) : fees.length === 0 ? (
                <tr>
                  <td colSpan={5} className="table-td py-10 text-center text-slate-400">No fee records found.</td>
                </tr>
              ) : fees.map((fee: any) => (
                <tr key={fee.id}>
                  <td className="table-td">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 bg-blue-50 dark:bg-blue-950/40 rounded-lg text-blue-600 dark:text-blue-400">
                        <IndianRupee size={14} />
                      </div>
                      <span className="text-sm font-semibold text-slate-900 dark:text-white">{fee.type}</span>
                    </div>
                  </td>
                  <td className="table-td font-semibold text-slate-900 dark:text-white">
                    {formatCurrency(fee.amount)}
                  </td>
                  <td className="table-td text-sm text-slate-500">
                    {new Date(fee.due_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </td>
                  <td className="table-td">
                    <span className={fee.status === 'Paid' ? 'badge-green' : 'badge-amber'}>{fee.status}</span>
                    {fee.status === 'Paid' && fee.transaction_id && (
                      <p className="text-[10px] text-slate-400 font-mono mt-0.5">{fee.transaction_id}</p>
                    )}
                  </td>
                  <td className="table-td text-right">
                    {fee.status === 'Pending' ? (
                      <Button size="sm" leftIcon={<CreditCard size={14} />} onClick={() => setPayingId(fee.id)}
                        className="bg-emerald-600 hover:bg-emerald-700 border-emerald-600/30">
                        Pay now
                      </Button>
                    ) : (
                      <Button size="sm" variant="ghost" leftIcon={<Download size={13} />} onClick={() => downloadReceipt(fee)}>
                        Receipt
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <ConfirmModal
        isOpen={!!payingId}
        onClose={() => setPayingId(null)}
        onConfirm={handlePay}
        title="Confirm payment"
        message="This will simulate a payment for this fee. The status will be updated to Paid."
        confirmText="Pay now"
      />
    </div>
  );
};

export default Fees;
