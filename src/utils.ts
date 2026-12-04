import { db } from './firebase';
import { collection, getDocs, doc, setDoc } from 'firebase/firestore';
import { Position, Employee, WorkingHour, Attendance, LeaveRequest } from './types';

export function formatDate(date: Date = new Date()): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

export const INITIAL_POSITIONS: Position[] = [
  { id: 'pos-1', name: 'Software Engineer', department: 'Teknologi', description: 'Pengembangan aplikasi dan sistem' },
  { id: 'pos-2', name: 'HR Manager', department: 'Human Resources', description: 'Manajemen personalia dan operasional HR' },
  { id: 'pos-3', name: 'Finance Officer', department: 'Keuangan', description: 'Pengelolaan keuangan dan payroll' },
  { id: 'pos-4', name: 'Marketing Specialist', department: 'Pemasaran', description: 'Strategi pemasaran dan branding' }
];

export const INITIAL_EMPLOYEES: Employee[] = [
  {
    id: 'emp-admin',
    email: 'admin@hrm.com',
    name: 'Bapak Direktur (Admin)',
    role: 'admin',
    positionId: 'pos-2',
    phone: '081234567890',
    address: 'Jl. Sudirman No. 45, Jakarta Pusat',
    joinDate: '10/01/2024',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    baseDailySalary: 150000
  },
  {
    id: 'emp-1',
    email: 'budi@hrm.com',
    name: 'Budi Santoso',
    role: 'employee',
    positionId: 'pos-1',
    phone: '081876543210',
    address: 'Jl. Melati No. 12, Bandung',
    joinDate: '15/03/2025',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    baseDailySalary: 100000
  },
  {
    id: 'emp-2',
    email: 'siti@hrm.com',
    name: 'Siti Rahma',
    role: 'employee',
    positionId: 'pos-3',
    phone: '081399887766',
    address: 'Jl. Kenanga No. 8, Surabaya',
    joinDate: '01/06/2025',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
    baseDailySalary: 100000
  }
];

export const INITIAL_WORKING_HOURS: WorkingHour[] = [
  { id: 'wh-1', dayName: 'Senin', startTime: '08:00', endTime: '17:00', isWorkingDay: true },
  { id: 'wh-2', dayName: 'Selasa', startTime: '08:00', endTime: '17:00', isWorkingDay: true },
  { id: 'wh-3', dayName: 'Rabu', startTime: '08:00', endTime: '17:00', isWorkingDay: true },
  { id: 'wh-4', dayName: 'Kamis', startTime: '08:00', endTime: '17:00', isWorkingDay: true },
  { id: 'wh-5', dayName: 'Jumat', startTime: '08:00', endTime: '16:30', isWorkingDay: true },
  { id: 'wh-6', dayName: 'Sabtu', startTime: '08:00', endTime: '12:00', isWorkingDay: false },
  { id: 'wh-7', dayName: 'Minggu', startTime: '00:00', endTime: '00:00', isWorkingDay: false }
];

export async function seedDatabaseIfEmpty() {
  try {
    const empSnap = await getDocs(collection(db, 'employees'));
    if (empSnap.empty) {
      for (const emp of INITIAL_EMPLOYEES) {
        await setDoc(doc(db, 'employees', emp.id), emp);
      }
      for (const pos of INITIAL_POSITIONS) {
        await setDoc(doc(db, 'positions', pos.id), pos);
      }
      for (const wh of INITIAL_WORKING_HOURS) {
        await setDoc(doc(db, 'workingHours', wh.id), wh);
      }
      
      const today = formatDate(new Date());
      const sampleAtt: Attendance = {
        id: `att-budi-${today.replace(/\//g, '-')}`,
        employeeId: 'emp-1',
        employeeName: 'Budi Santoso',
        date: today,
        checkInTime: '08:05',
        checkInPhotoUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
        status: 'Hadir',
        dailySalary: 100000,
        createdAt: Date.now()
      };
      await setDoc(doc(db, 'attendances', sampleAtt.id), sampleAtt);

      const sampleLeave: LeaveRequest = {
        id: 'leave-1',
        employeeId: 'emp-2',
        employeeName: 'Siti Rahma',
        leaveType: 'Cuti Tahunan',
        startDate: '15/12/2026',
        endDate: '17/12/2026',
        reason: 'Acara Keluarga di Luar Kota',
        status: 'Pending',
        createdAt: Date.now()
      };
      await setDoc(doc(db, 'leaveRequests', sampleLeave.id), sampleLeave);
    }
  } catch (err) {
    console.error('Error seeding database:', err);
  }
}
