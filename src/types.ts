export interface Position {
  id: string;
  name: string;
  department: string;
  description: string;
}

export interface Employee {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'employee';
  positionId: string;
  phone: string;
  address: string;
  joinDate: string; // DD-MMM-YYYY
  avatar: string;
  baseDailySalary: number; // e.g., 100000
}

export interface WorkingHour {
  id: string;
  dayName: string; // Senin, Selasa, Rabu, Kamis, Jumat, Sabtu, Minggu
  startTime: string; // 08:00
  endTime: string; // 17:00
  isWorkingDay: boolean;
}

export interface Attendance {
  id: string;
  employeeId: string;
  employeeName: string;
  date: string; // DD-MMM-YYYY e.g., 13-Nov-2026
  checkInTime?: string; // 08:15
  checkOutTime?: string; // 17:00
  checkInPhotoUrl?: string;
  checkOutPhotoUrl?: string;
  status: 'Hadir' | 'Terlambat' | 'Izin' | 'Sakit' | 'Alpha';
  dailySalary: number; // 100000
  notes?: string;
  createdAt: number;
}

export interface LeaveRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  leaveType: string; // 'Cuti Tahunan' | 'Cuti Sakit' | 'Izin Pribadi' | 'Cuti Melahirkan'
  startDate: string; // DD/MM/YYYY
  endDate: string; // DD/MM/YYYY
  reason: string;
  status: 'Pending' | 'Disetujui' | 'Ditolak';
  createdAt: number;
}
