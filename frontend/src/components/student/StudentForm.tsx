import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import client from '../../api/client';
import Button from '../ui/Button';
import Modal from '../ui/Modal';

interface StudentFormProps {
  onClose: () => void;
  onSuccess: () => void;
  initialData?: any;
}

const Field = ({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) => (
  <div className="space-y-1.5">
    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">{label}</label>
    {children}
    {error && <p className="text-xs font-medium text-red-600 dark:text-red-400">{error}</p>}
  </div>
);

const StudentForm: React.FC<StudentFormProps> = ({ onClose, onSuccess, initialData }) => {
  const { register, handleSubmit, formState: { errors }, reset } = useForm();
  const [loading, setLoading] = React.useState(false);

  useEffect(() => {
    if (initialData) {
      reset({
        name: initialData.user?.name,
        email: initialData.user?.email,
        rollNumber: initialData.rollNumber || initialData.roll_number,
        department: initialData.department,
        batch: initialData.batch,
        contactNumber: initialData.contactNumber || initialData.contact_number,
        address: initialData.address,
      });
    }
  }, [initialData, reset]);

  const onSubmit = async (data: any) => {
    setLoading(true);
    try {
      if (initialData) {
        await client.put(`/students/${initialData._id || initialData.id}`, data);
      } else {
        await client.post('/students', data);
      }
      onSuccess();
      onClose();
    } catch (error: any) {
      window.dispatchEvent(new CustomEvent('ui-toast', {
        detail: { type: 'error', message: error?.response?.data?.message || 'Failed to save student' }
      }));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={initialData ? 'Edit Student' : 'Add Student'}
      description={initialData ? 'Update student profile details' : 'Enroll a new student into the system'}
      size="lg"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Full Name" error={errors.name && 'Required'}>
            <input {...register('name', { required: true })} className="input" placeholder="Arjun Mehta" />
          </Field>
          <Field label="Email Address" error={errors.email && 'Required'}>
            <input type="email" {...register('email', { required: true })} className="input" placeholder="arjun@university.edu" />
          </Field>
          {!initialData && (
            <Field label="Password" error={errors.password && 'Min 6 characters'}>
              <input type="password" {...register('password', { required: true, minLength: 6 })} className="input" placeholder="••••••••" />
            </Field>
          )}
          <Field label="Roll Number" error={errors.rollNumber && 'Required'}>
            <input {...register('rollNumber', { required: true })} className="input" placeholder="CS-2026-001" />
          </Field>
          <Field label="Department" error={errors.department && 'Required'}>
            <select {...register('department', { required: true })} className="input appearance-none">
              <option value="">Select department</option>
              <option>Computer Science</option>
              <option>Electrical Engineering</option>
              <option>Business Administration</option>
              <option>Mechanical Engineering</option>
            </select>
          </Field>
          <Field label="Batch" error={errors.batch && 'Required'}>
            <input {...register('batch', { required: true })} className="input" placeholder="2026" />
          </Field>
          <Field label="Contact Number">
            <input {...register('contactNumber')} className="input" placeholder="+91 98765 43210" />
          </Field>
          <Field label="Address">
            <input {...register('address')} className="input" placeholder="City, State" />
          </Field>
        </div>
        <div className="flex justify-end gap-2 pt-4 border-t border-slate-100 dark:border-slate-800">
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>Cancel</Button>
          <Button type="submit" size="sm" loading={loading}>
            {initialData ? 'Save Changes' : 'Add Student'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default StudentForm;
