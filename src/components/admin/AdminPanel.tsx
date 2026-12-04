import React, { useState } from 'react';
import { Employee, Position, WorkingHour, Attendance, LeaveRequest } from '../../types';
import { db } from '../../firebase';
import { collection, doc, setDoc, deleteDoc, updateDoc } from 'firebase/firestore';
import { 
  LayoutDashboard, Users, Clock, CalendarCheck, Wallet, Plus, Trash2, Edit2, 
  CheckCircle, XCircle, Search, Shield, Building, Phone, MapPin, Award, DollarSign, LogOut, Smartphone, Monitor
} from 'lucide-react';
import { formatDate } from '../../utils';

interface AdminPanelProps {
  currentUser: Employee;
  employees: Employee[];
  positions: Position[];
  workingHours: WorkingHour[];
  attendances: Attendance[];
  leaveRequests: LeaveRequest[];
  onLogout: () => void;
  onSwitchToPWA: () => void;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({
  currentUser,
  employees,
  positions,
  workingHours,
  attendances,
  leaveRequests,
  onLogout,
  onSwitchToPWA
}) => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'employees' | 'positions' | 'workingHours' | 'attendance' | 'leaves' | 'payroll'>('dashboard');
  
  // Modals & form state
  const [showEmployeeModal, setShowEmployeeModal] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [employeeForm, setEmployeeForm] = useState({
    name: '',
    email: '',
    role: 'employee' as 'admin' | 'employee',
    positionId: positions[0]?.id || '',
    phone: '',
    address: '',
    joinDate: formatDate(new Date()),
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    baseDailySalary: 100000
  });

  const [showPositionModal, setShowPositionModal] = useState(false);
  const [positionForm, setPositionForm] = useState({ name: '', department: '', description: '' });

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPhoto, setSelectedPhoto] = useState<{
    url: string;
    title: string;
    employeeName: string;
    time?: string;
    date?: string;
  } | null>(null);

  // Handle Employee Save
  const handleSaveEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = editingEmployee ? editingEmployee.id : `emp-${Date.now()}`;
    const empData: Employee = {
      id,
      ...employeeForm
    };
    try {
      await setDoc(doc(db, 'employees', id), empData);
      setShowEmployeeModal(false);
      setEditingEmployee(null);
    } catch (err) {
      console.error('Error saving employee:', err);
    }
  };

  const handleDeleteEmployee = async (id: string) => {
    if (confirm('Yakin ingin menghapus karyawan ini?')) {
      await deleteDoc(doc(db, 'employees', id));
    }
  };

  const handleSavePosition = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = `pos-${Date.now()}`;
    const posData: Position = { id, ...positionForm };
    try {
      await setDoc(doc(db, 'positions', id), posData);
      setShowPositionModal(false);
      setPositionForm({ name: '', department: '', description: '' });
    } catch (err) {
      console.error('Error saving position:', err);
    }
  };

  const handleDeletePosition = async (id: string) => {
    if (confirm('Yakin ingin menghapus jabatan ini?')) {
      await deleteDoc(doc(db, 'positions', id));
    }
  };

  const handleLeaveAction = async (leaveId: string, status: 'Disetujui' | 'Ditolak') => {
    try {
      await updateDoc(doc(db, 'leaveRequests', leaveId), { status });
    } catch (err) {
      console.error('Error updating leave status:', err);
    }
  };

  // Calculations
  const todayStr = formatDate(new Date());
  const todayAttendances = attendances.filter(a => a.date === todayStr);
  const pendingLeaves = leaveRequests.filter(l => l.status === 'Pending');

  // Payroll calculation helper
  const calculateEmployeePayroll = (empId: string) => {
    const empAttendances = attendances.filter(a => a.employeeId === empId && a.status === 'Hadir');
    const emp = employees.find(e => e.id === empId);
    const dailyRate = emp?.baseDailySalary || 100000;
    const totalDays = empAttendances.length;
    const totalAmount = totalDays * dailyRate;
    return { totalDays, totalAmount, dailyRate };
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Top Header */}
      <header className="bg-slate-900 border-b border-slate-800 px-6 py-4 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-500/30">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white flex items-center gap-2">
              HRM Nusantara Backoffice
            </h1>
            <p className="text-xs text-slate-400">Panel Kontrol Administrator & Manajer</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={onSwitchToPWA}
            className="px-3.5 py-2 bg-indigo-600/20 hover:bg-indigo-600/35 border border-indigo-500/40 text-indigo-300 rounded-xl text-xs font-medium flex items-center gap-2 transition"
            title="Buka Tampilan Mobile PWA Karyawan"
          >
            <Smartphone className="w-4 h-4" /> Mode PWA Seluler
          </button>
          
          <div className="flex items-center gap-2 pl-3 border-l border-slate-800">
            <img src={currentUser.avatar} alt={currentUser.name} className="w-9 h-9 rounded-full object-cover border border-slate-700" />
            <div className="hidden md:block text-left">
              <div className="text-sm font-medium text-white">{currentUser.name}</div>
              <div className="text-[11px] text-indigo-400">Administrator</div>
            </div>
          </div>

          <button
            onClick={onLogout}
            className="p-2 bg-slate-800 hover:bg-red-600/20 hover:border-red-500/40 border border-slate-700 text-slate-400 hover:text-red-400 rounded-xl transition"
            title="Keluar"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Layout with Sidebar Tabs */}
      <div className="flex-1 flex flex-col md:flex-row">
        {/* Sidebar */}
        <aside className="w-full md:w-64 bg-slate-900/60 border-r border-slate-800 p-4 space-y-1.5 flex md:flex-col overflow-x-auto md:overflow-visible">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${
              activeTab === 'dashboard' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/25' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <LayoutDashboard className="w-4 h-4" /> Ringkasan
          </button>

          <button
            onClick={() => setActiveTab('employees')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${
              activeTab === 'employees' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/25' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <Users className="w-4 h-4" /> Data Karyawan
          </button>

          <button
            onClick={() => setActiveTab('positions')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${
              activeTab === 'positions' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/25' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <Building className="w-4 h-4" /> Jabatan & Departemen
          </button>

          <button
            onClick={() => setActiveTab('workingHours')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${
              activeTab === 'workingHours' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/25' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <Clock className="w-4 h-4" /> Jam Kerja
          </button>

          <button
            onClick={() => setActiveTab('attendance')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${
              activeTab === 'attendance' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/25' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <CalendarCheck className="w-4 h-4" /> Riwayat Kehadiran
          </button>

          <button
            onClick={() => setActiveTab('leaves')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${
              activeTab === 'leaves' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/25' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <span className="relative">
              <CalendarCheck className="w-4 h-4" />
              {pendingLeaves.length > 0 && (
                <span className="absolute -top-1 -right-1 w-2 h-2 bg-amber-500 rounded-full animate-pulse" />
              )}
            </span>
            Pengajuan Cuti
            {pendingLeaves.length > 0 && (
              <span className="ml-auto px-2 py-0.5 bg-amber-500/20 text-amber-300 text-[10px] font-bold rounded-full">
                {pendingLeaves.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('payroll')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${
              activeTab === 'payroll' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/25' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <Wallet className="w-4 h-4" /> Payroll Gaji Harian
          </button>
        </aside>

        {/* Content Area */}
        <main className="flex-1 p-6 md:p-8 overflow-y-auto">
          {/* TAB: DASHBOARD */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-white">Ringkasan Hari Ini ({todayStr})</h2>
                <p className="text-xs text-slate-400 mt-1">Pantau statistik kehadiran karyawan secara real-time.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-slate-400 text-xs font-medium">Total Karyawan</span>
                    <Users className="w-5 h-5 text-indigo-400" />
                  </div>
                  <div className="text-3xl font-bold text-white">{employees.length}</div>
                  <div className="text-xs text-emerald-400 mt-1">Aktif bekerja</div>
                </div>

                <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-slate-400 text-xs font-medium">Hadir Hari Ini</span>
                    <CheckCircle className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div className="text-3xl font-bold text-white">{todayAttendances.length}</div>
                  <div className="text-xs text-slate-400 mt-1">Check-in selfie tercatat</div>
                </div>

                <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-slate-400 text-xs font-medium">Pengajuan Cuti Pending</span>
                    <CalendarCheck className="w-5 h-5 text-amber-400" />
                  </div>
                  <div className="text-3xl font-bold text-white">{pendingLeaves.length}</div>
                  <div className="text-xs text-amber-400 mt-1">Perlu persetujuan</div>
                </div>

                <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-slate-400 text-xs font-medium">Model Gaji Harian</span>
                    <DollarSign className="w-5 h-5 text-blue-400" />
                  </div>
                  <div className="text-3xl font-bold text-white">Rp 100k</div>
                  <div className="text-xs text-blue-400 mt-1">Per hari hadir</div>
                </div>
              </div>

              {/* Recent Attendance Today */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
                <h3 className="text-base font-bold text-white mb-4">Aktivitas Check-in Terbaru Hari Ini</h3>
                {todayAttendances.length === 0 ? (
                  <p className="text-slate-400 text-sm py-8 text-center">Belum ada karyawan yang melakukan check-in hari ini.</p>
                ) : (
                  <div className="space-y-3">
                    {todayAttendances.map(att => (
                      <div key={att.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-slate-800/50 rounded-2xl border border-slate-700/50 gap-4">
                        <div className="flex items-center gap-4">
                          <div className="flex items-center gap-2">
                            <div>
                              <span className="text-[10px] text-emerald-400 font-semibold block mb-1">IN Selfie</span>
                              {att.checkInPhotoUrl ? (
                                <img
                                  src={att.checkInPhotoUrl}
                                  alt="Check-In"
                                  onClick={() => setSelectedPhoto({ url: att.checkInPhotoUrl!, title: 'Selfie Check-In (Masuk)', employeeName: att.employeeName, time: att.checkInTime, date: att.date })}
                                  className="w-12 h-12 rounded-xl object-cover border border-emerald-500/40 shadow cursor-pointer hover:scale-105 hover:ring-2 hover:ring-emerald-400 transition"
                                  title="Klik untuk memperbesar foto"
                                />
                              ) : (
                                <div className="w-12 h-12 rounded-xl bg-slate-700 flex items-center justify-center text-slate-300 font-bold">-</div>
                              )}
                            </div>
                            <div>
                              <span className="text-[10px] text-indigo-400 font-semibold block mb-1">OUT Selfie</span>
                              {att.checkOutPhotoUrl ? (
                                <img
                                  src={att.checkOutPhotoUrl}
                                  alt="Check-Out"
                                  onClick={() => setSelectedPhoto({ url: att.checkOutPhotoUrl!, title: 'Selfie Check-Out (Pulang)', employeeName: att.employeeName, time: att.checkOutTime, date: att.date })}
                                  className="w-12 h-12 rounded-xl object-cover border border-indigo-500/40 shadow cursor-pointer hover:scale-105 hover:ring-2 hover:ring-indigo-400 transition"
                                  title="Klik untuk memperbesar foto"
                                />
                              ) : (
                                <div className="w-12 h-12 rounded-xl bg-slate-800/80 flex items-center justify-center text-slate-500 text-[10px] text-center p-1">Belum Out</div>
                              )}
                            </div>
                          </div>
                          <div>
                            <div className="text-sm font-semibold text-white">{att.employeeName}</div>
                            <div className="text-xs text-slate-300 mt-0.5">
                              Masuk: <strong className="text-emerald-400">{att.checkInTime || '-'}</strong> {att.checkOutTime ? `• Pulang: ${att.checkOutTime}` : '• Belum Pulang'}
                            </div>
                            <div className="text-[11px] text-slate-400 mt-0.5">{att.date}</div>
                          </div>
                        </div>
                        <span className="px-3 py-1 bg-emerald-500/20 text-emerald-300 text-xs font-medium rounded-full border border-emerald-500/30 text-center">
                          {att.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB: EMPLOYEES */}
          {activeTab === 'employees' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-white">Manajemen Data Karyawan</h2>
                  <p className="text-xs text-slate-400 mt-1">Tambah, ubah, atau kelola profil dan gaji harian karyawan.</p>
                </div>
                <button
                  onClick={() => {
                    setEditingEmployee(null);
                    setEmployeeForm({
                      name: '',
                      email: '',
                      role: 'employee',
                      positionId: positions[0]?.id || '',
                      phone: '',
                      address: '',
                      joinDate: formatDate(new Date()),
                      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
                      baseDailySalary: 100000
                    });
                    setShowEmployeeModal(true);
                  }}
                  className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium rounded-xl flex items-center gap-2 shadow-lg shadow-indigo-600/30 transition"
                >
                  <Plus className="w-4 h-4" /> Tambah Karyawan Baru
                </button>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800 text-xs text-slate-400 bg-slate-900/80">
                        <th className="p-4 font-medium">Karyawan</th>
                        <th className="p-4 font-medium">Jabatan</th>
                        <th className="p-4 font-medium">Kontak</th>
                        <th className="p-4 font-medium">Tarif Gaji Harian</th>
                        <th className="p-4 font-medium text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800 text-sm">
                      {employees.map(emp => {
                        const pos = positions.find(p => p.id === emp.positionId);
                        return (
                          <tr key={emp.id} className="hover:bg-slate-800/40 transition">
                            <td className="p-4 flex items-center gap-3">
                              <img src={emp.avatar} alt={emp.name} className="w-10 h-10 rounded-full object-cover border border-slate-700" />
                              <div>
                                <div className="font-medium text-white flex items-center gap-2">
                                  {emp.name}
                                  {emp.role === 'admin' && (
                                    <span className="px-2 py-0.5 text-[10px] bg-indigo-500/20 text-indigo-300 rounded-full">Admin</span>
                                  )}
                                </div>
                                <div className="text-xs text-slate-400">{emp.email}</div>
                              </div>
                            </td>
                            <td className="p-4 text-slate-300">{pos?.name || '-'}</td>
                            <td className="p-4 text-slate-300 text-xs">
                              <div>{emp.phone || '-'}</div>
                              <div className="text-slate-500">{emp.address || '-'}</div>
                            </td>
                            <td className="p-4 text-emerald-400 font-semibold">
                              Rp {emp.baseDailySalary?.toLocaleString('id-ID') || '100.000'} / hari
                            </td>
                            <td className="p-4 text-right space-x-2">
                              <button
                                onClick={() => {
                                  setEditingEmployee(emp);
                                  setEmployeeForm({
                                    name: emp.name,
                                    email: emp.email,
                                    role: emp.role,
                                    positionId: emp.positionId,
                                    phone: emp.phone,
                                    address: emp.address,
                                    joinDate: emp.joinDate,
                                    avatar: emp.avatar,
                                    baseDailySalary: emp.baseDailySalary || 100000
                                  });
                                  setShowEmployeeModal(true);
                                }}
                                className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition inline-flex"
                                title="Edit"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              {emp.id !== currentUser.id && (
                                <button
                                  onClick={() => handleDeleteEmployee(emp.id)}
                                  className="p-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-xl transition inline-flex"
                                  title="Hapus"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB: POSITIONS */}
          {activeTab === 'positions' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-white">Manajemen Jabatan & Departemen</h2>
                  <p className="text-xs text-slate-400 mt-1">Kelola struktur jabatan organisasi.</p>
                </div>
                <button
                  onClick={() => setShowPositionModal(true)}
                  className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium rounded-xl flex items-center gap-2 shadow-lg shadow-indigo-600/30 transition"
                >
                  <Plus className="w-4 h-4" /> Tambah Jabatan
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {positions.map(pos => (
                  <div key={pos.id} className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between">
                    <div>
                      <span className="px-2.5 py-1 bg-indigo-500/20 text-indigo-300 text-xs font-medium rounded-lg border border-indigo-500/30">
                        {pos.department}
                      </span>
                      <h3 className="text-lg font-bold text-white mt-3">{pos.name}</h3>
                      <p className="text-xs text-slate-400 mt-1.5">{pos.description}</p>
                    </div>
                    <div className="mt-6 pt-4 border-t border-slate-800 flex justify-end">
                      <button
                        onClick={() => handleDeletePosition(pos.id)}
                        className="px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-medium rounded-xl transition flex items-center gap-1.5"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Hapus
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB: WORKING HOURS */}
          {activeTab === 'workingHours' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-white">Data Hari & Jam Kerja</h2>
                <p className="text-xs text-slate-400 mt-1">Pengaturan jam operasional dan hari kerja perusahaan.</p>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800 text-xs text-slate-400 bg-slate-900/80">
                        <th className="p-4 font-medium">Hari</th>
                        <th className="p-4 font-medium">Status Kerja</th>
                        <th className="p-4 font-medium">Jam Masuk</th>
                        <th className="p-4 font-medium">Jam Pulang</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800 text-sm">
                      {workingHours.map(wh => (
                        <tr key={wh.id} className="hover:bg-slate-800/40 transition">
                          <td className="p-4 font-medium text-white">{wh.dayName}</td>
                          <td className="p-4">
                            <span className={`px-2.5 py-1 text-xs font-medium rounded-full ${
                              wh.isWorkingDay ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-slate-800 text-slate-400'
                            }`}>
                              {wh.isWorkingDay ? 'Hari Kerja' : 'Libur'}
                            </span>
                          </td>
                          <td className="p-4 text-slate-300">{wh.startTime}</td>
                          <td className="p-4 text-slate-300">{wh.endTime}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB: ATTENDANCE */}
          {activeTab === 'attendance' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-white">Data Kehadiran Karyawan</h2>
                <p className="text-xs text-slate-400 mt-1">Semua riwayat check-in selfie dan kehadiran harian.</p>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800 text-xs text-slate-400 bg-slate-900/80">
                        <th className="p-4 font-medium">Tanggal</th>
                        <th className="p-4 font-medium">Karyawan</th>
                        <th className="p-4 font-medium">Selfie Masuk (In)</th>
                        <th className="p-4 font-medium">Selfie Pulang (Out)</th>
                        <th className="p-4 font-medium">Jam Masuk / Pulang</th>
                        <th className="p-4 font-medium">Status</th>
                        <th className="p-4 font-medium">Gaji Harian</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800 text-sm">
                      {attendances.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="p-8 text-center text-slate-400">Belum ada data kehadiran.</td>
                        </tr>
                      ) : (
                        attendances.map(att => (
                          <tr key={att.id} className="hover:bg-slate-800/40 transition">
                            <td className="p-4 font-medium text-white">{att.date}</td>
                            <td className="p-4 text-slate-300">{att.employeeName}</td>
                            <td className="p-4">
                              {att.checkInPhotoUrl ? (
                                <img
                                  src={att.checkInPhotoUrl}
                                  alt="Check-In"
                                  onClick={() => setSelectedPhoto({ url: att.checkInPhotoUrl!, title: 'Selfie Check-In (Masuk)', employeeName: att.employeeName, time: att.checkInTime, date: att.date })}
                                  className="w-11 h-11 rounded-xl object-cover border border-emerald-500/40 shadow cursor-pointer hover:scale-105 hover:ring-2 hover:ring-emerald-400 transition"
                                  title="Klik untuk memperbesar foto"
                                />
                              ) : (
                                <span className="text-slate-500 text-xs">-</span>
                              )}
                            </td>
                            <td className="p-4">
                              {att.checkOutPhotoUrl ? (
                                <img
                                  src={att.checkOutPhotoUrl}
                                  alt="Check-Out"
                                  onClick={() => setSelectedPhoto({ url: att.checkOutPhotoUrl!, title: 'Selfie Check-Out (Pulang)', employeeName: att.employeeName, time: att.checkOutTime, date: att.date })}
                                  className="w-11 h-11 rounded-xl object-cover border border-indigo-500/40 shadow cursor-pointer hover:scale-105 hover:ring-2 hover:ring-indigo-400 transition"
                                  title="Klik untuk memperbesar foto"
                                />
                              ) : (
                                <span className="text-slate-500 text-xs">Belum Check-Out</span>
                              )}
                            </td>
                            <td className="p-4 text-slate-300 text-xs space-y-0.5">
                              <div className="text-emerald-400 font-medium">In: {att.checkInTime || '-'}</div>
                              <div className="text-indigo-400 font-medium">Out: {att.checkOutTime || '-'}</div>
                            </td>
                            <td className="p-4">
                              <span className="px-2.5 py-1 text-xs font-medium rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                                {att.status}
                              </span>
                            </td>
                            <td className="p-4 text-emerald-400 font-semibold">
                              Rp {att.dailySalary?.toLocaleString('id-ID') || '100.000'}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB: LEAVES */}
          {activeTab === 'leaves' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-white">Kelola Pengajuan Cuti</h2>
                <p className="text-xs text-slate-400 mt-1">Setujui atau tolak pengajuan cuti dari karyawan.</p>
              </div>

              <div className="space-y-4">
                {leaveRequests.length === 0 ? (
                  <div className="bg-slate-900 border border-slate-800 p-8 rounded-2xl text-center text-slate-400">
                    Belum ada pengajuan cuti.
                  </div>
                ) : (
                  leaveRequests.map(leave => (
                    <div key={leave.id} className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-3 flex-wrap">
                          <h3 className="text-base font-bold text-white">{leave.employeeName}</h3>
                          <span className="px-2.5 py-0.5 text-xs font-semibold bg-indigo-500/20 text-indigo-300 rounded-full border border-indigo-500/30">
                            {leave.leaveType || 'Cuti Tahunan'}
                          </span>
                          <span className={`px-2.5 py-0.5 text-xs font-medium rounded-full ${
                            leave.status === 'Disetujui' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' :
                            leave.status === 'Ditolak' ? 'bg-red-500/20 text-red-300 border border-red-500/30' :
                            'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                          }`}>
                            {leave.status}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-1.5">
                          Periode: <strong className="text-slate-200">{leave.startDate}</strong> s/d <strong className="text-slate-200">{leave.endDate}</strong>
                        </p>
                        <p className="text-sm text-slate-300 mt-2 bg-slate-800/50 p-3 rounded-xl border border-slate-700/40">
                          "{leave.reason}"
                        </p>
                      </div>

                      {leave.status === 'Pending' && (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleLeaveAction(leave.id, 'Disetujui')}
                            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium rounded-xl transition flex items-center gap-1.5 shadow-lg shadow-emerald-600/20"
                          >
                            <CheckCircle className="w-4 h-4" /> Setujui
                          </button>
                          <button
                            onClick={() => handleLeaveAction(leave.id, 'Ditolak')}
                            className="px-4 py-2 bg-red-600/20 hover:bg-red-600/30 border border-red-500/40 text-red-300 text-xs font-medium rounded-xl transition flex items-center gap-1.5"
                          >
                            <XCircle className="w-4 h-4" /> Tolak
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB: PAYROLL */}
          {activeTab === 'payroll' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-white">Payroll & Perhitungan Gaji Harian</h2>
                <p className="text-xs text-slate-400 mt-1">Model Gaji Harian: Rp 100.000 / hari dikalikan jumlah hari masuk kerja tercatat.</p>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800 text-xs text-slate-400 bg-slate-900/80">
                        <th className="p-4 font-medium">Karyawan</th>
                        <th className="p-4 font-medium">Jabatan</th>
                        <th className="p-4 font-medium">Tarif Harian</th>
                        <th className="p-4 font-medium">Total Masuk (Hari)</th>
                        <th className="p-4 font-medium text-right">Total Gaji Akumulasi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800 text-sm">
                      {employees.map(emp => {
                        const pos = positions.find(p => p.id === emp.positionId);
                        const { totalDays, totalAmount, dailyRate } = calculateEmployeePayroll(emp.id);
                        return (
                          <tr key={emp.id} className="hover:bg-slate-800/40 transition">
                            <td className="p-4 flex items-center gap-3">
                              <img src={emp.avatar} alt={emp.name} className="w-10 h-10 rounded-full object-cover border border-slate-700" />
                              <div>
                                <div className="font-medium text-white">{emp.name}</div>
                                <div className="text-xs text-slate-400">{emp.email}</div>
                              </div>
                            </td>
                            <td className="p-4 text-slate-300">{pos?.name || '-'}</td>
                            <td className="p-4 text-slate-300">Rp {dailyRate.toLocaleString('id-ID')} / hari</td>
                            <td className="p-4 text-white font-semibold">{totalDays} hari</td>
                            <td className="p-4 text-right text-emerald-400 font-bold text-base">
                              Rp {totalAmount.toLocaleString('id-ID')}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Employee Modal */}
      {showEmployeeModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-6 space-y-6">
            <h3 className="text-lg font-bold text-white">
              {editingEmployee ? 'Edit Data Karyawan' : 'Tambah Karyawan Baru'}
            </h3>
            <form onSubmit={handleSaveEmployee} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Nama Lengkap</label>
                <input
                  type="text"
                  required
                  value={employeeForm.name}
                  onChange={(e) => setEmployeeForm({ ...employeeForm, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={employeeForm.email}
                  onChange={(e) => setEmployeeForm({ ...employeeForm, email: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Peran (Role)</label>
                  <select
                    value={employeeForm.role}
                    onChange={(e) => setEmployeeForm({ ...employeeForm, role: e.target.value as any })}
                    className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="employee">Karyawan</option>
                    <option value="admin">Admin / Manajer</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Jabatan</label>
                  <select
                    value={employeeForm.positionId}
                    onChange={(e) => setEmployeeForm({ ...employeeForm, positionId: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {positions.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">No. Telepon</label>
                  <input
                    type="text"
                    value={employeeForm.phone}
                    onChange={(e) => setEmployeeForm({ ...employeeForm, phone: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Tarif Gaji Harian (Rp)</label>
                  <input
                    type="number"
                    value={employeeForm.baseDailySalary}
                    onChange={(e) => setEmployeeForm({ ...employeeForm, baseDailySalary: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Alamat</label>
                <input
                  type="text"
                  value={employeeForm.address}
                  onChange={(e) => setEmployeeForm({ ...employeeForm, address: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowEmployeeModal(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium rounded-xl transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium rounded-xl transition shadow-lg shadow-indigo-600/30"
                >
                  Simpan Karyawan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Position Modal */}
      {showPositionModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-6 space-y-6">
            <h3 className="text-lg font-bold text-white">Tambah Jabatan Baru</h3>
            <form onSubmit={handleSavePosition} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Nama Jabatan</label>
                <input
                  type="text"
                  required
                  value={positionForm.name}
                  onChange={(e) => setPositionForm({ ...positionForm, name: e.target.value })}
                  placeholder="cth: Senior Developer"
                  className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Departemen</label>
                <input
                  type="text"
                  required
                  value={positionForm.department}
                  onChange={(e) => setPositionForm({ ...positionForm, department: e.target.value })}
                  placeholder="cth: Teknologi"
                  className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Deskripsi</label>
                <textarea
                  value={positionForm.description}
                  onChange={(e) => setPositionForm({ ...positionForm, description: e.target.value })}
                  rows={3}
                  className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowPositionModal(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium rounded-xl transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium rounded-xl transition shadow-lg shadow-indigo-600/30"
                >
                  Simpan Jabatan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Photo Preview Modal */}
      {selectedPhoto && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-md w-full p-6 space-y-4 text-center shadow-2xl relative">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">{selectedPhoto.title}</h3>
              <button
                onClick={() => setSelectedPhoto(null)}
                className="w-8 h-8 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-full flex items-center justify-center transition text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <div className="text-xs text-indigo-400 font-semibold bg-indigo-500/10 py-1.5 px-3 rounded-xl border border-indigo-500/25">
              {selectedPhoto.employeeName} • {selectedPhoto.date} {selectedPhoto.time ? `• Pukul ${selectedPhoto.time}` : ''}
            </div>

            <div className="rounded-2xl overflow-hidden bg-black max-h-[60vh] flex items-center justify-center border border-slate-700 mx-auto">
              <img src={selectedPhoto.url} alt="Enlarged Selfie" className="w-full h-full object-contain max-h-[55vh]" />
            </div>

            <button
              onClick={() => setSelectedPhoto(null)}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl transition shadow-lg shadow-indigo-600/30"
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
