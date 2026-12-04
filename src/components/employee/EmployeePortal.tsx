import React, { useState, useRef, useEffect } from 'react';
import { Employee, Position, Attendance, LeaveRequest } from '../../types';
import { db } from '../../firebase';
import { collection, doc, setDoc } from 'firebase/firestore';
import { 
  Home, CalendarCheck, FileText, BarChart3, User, Camera, CheckCircle2, 
  LogOut, Shield, MapPin, Phone, Mail, Award, Wallet, Clock, Send, Sparkles, AlertCircle
} from 'lucide-react';
import { formatDate } from '../../utils';

interface EmployeePortalProps {
  currentUser: Employee;
  positions: Position[];
  attendances: Attendance[];
  leaveRequests: LeaveRequest[];
  onLogout: () => void;
  onSwitchToAdmin?: () => void;
}

export const EmployeePortal: React.FC<EmployeePortalProps> = ({
  currentUser,
  positions,
  attendances,
  leaveRequests,
  onLogout,
  onSwitchToAdmin
}) => {
  const [activeTab, setActiveTab] = useState<'home' | 'attendance' | 'leave' | 'report' | 'profile'>('home');
  
  // Selfie camera state
  const [showCameraModal, setShowCameraModal] = useState(false);
  const [cameraType, setCameraType] = useState<'checkIn' | 'checkOut'>('checkIn');
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  // Leave form state
  const [leaveType, setLeaveType] = useState('Cuti Tahunan');
  const [startDate, setStartDate] = useState(formatDate(new Date()));
  const [endDate, setEndDate] = useState(formatDate(new Date()));
  const [reason, setReason] = useState('');
  const [leaveSubmittedSuccess, setLeaveSubmittedSuccess] = useState(false);

  const position = positions.find(p => p.id === currentUser.positionId);
  const todayStr = formatDate(new Date());
  
  // Today's attendance record for current user
  const todayAttendance = attendances.find(a => a.employeeId === currentUser.id && a.date === todayStr);

  // Start Camera Stream
  const startCamera = async () => {
    setCapturedPhoto(null);
    setCameraError(null);
    setShowCameraModal(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        setIsCameraActive(true);
      }
    } catch (err) {
      console.warn('Camera access error:', err);
      setCameraError('Tidak dapat mengakses kamera. Anda dapat menggunakan foto demo default.');
      setIsCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  };

  const captureSelfie = () => {
    if (videoRef.current && isCameraActive) {
      const canvas = document.createElement('canvas');
      canvas.width = 320;
      canvas.height = 240;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
        setCapturedPhoto(dataUrl);
        stopCamera();
        return;
      }
    }
    // Fallback if camera stream isn't ready
    setCapturedPhoto(currentUser.avatar);
    stopCamera();
  };

  const handleConfirmAttendance = async () => {
    const photoUrl = capturedPhoto || currentUser.avatar;
    const nowTime = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    const todayStrForId = todayStr.replace(/\//g, '-');

    if (cameraType === 'checkIn') {
      const attId = `att-${currentUser.id}-${todayStrForId}`;
      const newAtt: Attendance = {
        id: attId,
        employeeId: currentUser.id,
        employeeName: currentUser.name,
        date: todayStr,
        checkInTime: nowTime,
        checkInPhotoUrl: photoUrl,
        status: 'Hadir',
        dailySalary: currentUser.baseDailySalary || 100000,
        createdAt: Date.now()
      };
      try {
        await setDoc(doc(db, 'attendances', attId), newAtt);
      } catch (err) {
        console.error('Error saving attendance:', err);
      }
    } else if (todayAttendance) {
      const updatedAtt: Attendance = {
        ...todayAttendance,
        checkOutTime: nowTime,
        checkOutPhotoUrl: photoUrl
      };
      try {
        await setDoc(doc(db, 'attendances', todayAttendance.id), updatedAtt);
      } catch (err) {
        console.error('Error updating attendance:', err);
      }
    }

    setShowCameraModal(false);
    setCapturedPhoto(null);
  };

  const handleLeaveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const leaveId = `leave-${Date.now()}`;
    const newLeave: LeaveRequest = {
      id: leaveId,
      employeeId: currentUser.id,
      employeeName: currentUser.name,
      leaveType,
      startDate,
      endDate,
      reason,
      status: 'Pending',
      createdAt: Date.now()
    };
    await setDoc(doc(db, 'leaveRequests', leaveId), newLeave);
    setReason('');
    setLeaveSubmittedSuccess(true);
    setTimeout(() => setLeaveSubmittedSuccess(false), 4000);
  };

  // User's attendances & earnings
  const userAttendances = attendances.filter(a => a.employeeId === currentUser.id);
  const totalDaysPresent = userAttendances.filter(a => a.status === 'Hadir').length;
  const totalEarnings = totalDaysPresent * (currentUser.baseDailySalary || 100000);
  const userLeaves = leaveRequests.filter(l => l.employeeId === currentUser.id);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col pb-24">
      {/* Mobile PWA Header */}
      <header className="bg-slate-900/90 backdrop-blur-md border-b border-slate-800 px-4 py-3.5 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <img src={currentUser.avatar} alt={currentUser.name} className="w-10 h-10 rounded-full object-cover border border-indigo-500/40" />
          <div>
            <h1 className="text-sm font-bold text-white leading-tight">{currentUser.name}</h1>
            <p className="text-[11px] text-indigo-400">{position?.name || 'Karyawan'}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {currentUser.role === 'admin' && onSwitchToAdmin && (
            <button
              onClick={onSwitchToAdmin}
              className="px-3 py-1.5 bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-indigo-300 text-xs font-medium rounded-xl flex items-center gap-1.5 transition"
            >
              <Shield className="w-3.5 h-3.5" /> Backoffice
            </button>
          )}
          <button
            onClick={onLogout}
            className="p-2 bg-slate-800 hover:bg-red-600/20 text-slate-400 hover:text-red-400 rounded-xl transition"
            title="Keluar"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 p-4 max-w-xl w-full mx-auto space-y-6">
        {/* TAB: HOME / BERANDA */}
        {activeTab === 'home' && (
          <div className="space-y-6">
            {/* Welcome Banner */}
            <div className="bg-gradient-to-r from-indigo-900/80 via-blue-900/60 to-slate-900 border border-indigo-500/30 p-6 rounded-3xl shadow-xl relative overflow-hidden">
              <div className="absolute -right-6 -bottom-6 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />
              <div className="relative z-10">
                <div className="text-xs uppercase tracking-wider text-indigo-300 font-semibold mb-1">Portal PWA Karyawan</div>
                <h2 className="text-xl font-bold text-white">Selamat Datang, {currentUser.name.split(' ')[0]}!</h2>
                <p className="text-xs text-slate-300 mt-1">Lakukan Check-in / Check-out dengan foto selfie harian Anda.</p>
                
                <div className="mt-4 pt-4 border-t border-indigo-500/20 flex items-center justify-between text-xs">
                  <span className="text-slate-300">Tanggal Hari Ini:</span>
                  <span className="font-bold text-white bg-indigo-500/20 px-3 py-1 rounded-full border border-indigo-500/30">{todayStr}</span>
                </div>
              </div>
            </div>

            {/* Check-In / Check-Out Selfie Card */}
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-lg text-center space-y-4">
              <div className="w-14 h-14 bg-indigo-600/20 border border-indigo-500/40 rounded-2xl mx-auto flex items-center justify-center text-indigo-400">
                <Camera className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Presensi Selfie Mandiri</h3>
                <p className="text-xs text-slate-400 mt-1">
                  {!todayAttendance ? 'Anda belum melakukan Check-in hari ini.' : 
                   !todayAttendance.checkOutTime ? 'Anda sudah Check-in. Silakan Check-out saat jam pulang.' : 
                   'Presensi hari ini telah selesai lengkap.'}
                </p>
              </div>

              {!todayAttendance ? (
                <button
                  onClick={() => {
                    setCameraType('checkIn');
                    startCamera();
                  }}
                  className="w-full py-3.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-semibold rounded-2xl shadow-lg shadow-emerald-600/25 transition flex items-center justify-center gap-2 text-sm"
                >
                  <Camera className="w-4 h-4" /> Check-In Selfie Sekarang
                </button>
              ) : !todayAttendance.checkOutTime ? (
                <button
                  onClick={() => {
                    setCameraType('checkOut');
                    startCamera();
                  }}
                  className="w-full py-3.5 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white font-semibold rounded-2xl shadow-lg shadow-indigo-600/25 transition flex items-center justify-center gap-2 text-sm"
                >
                  <Camera className="w-4 h-4" /> Check-Out Selfie Sekarang
                </button>
              ) : (
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl text-emerald-300 text-xs font-medium flex items-center justify-center gap-2">
                  <CheckCircle2 className="w-4 h-4" /> Presensi hari ini Selesai (Check-In & Check-Out)
                </div>
              )}
            </div>

            {/* Quick Summary Stats */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
                <div className="flex items-center gap-2 text-slate-400 text-xs mb-2">
                  <Clock className="w-4 h-4 text-indigo-400" /> Total Hadir Bulan Ini
                </div>
                <div className="text-2xl font-bold text-white">{totalDaysPresent} <span className="text-xs font-normal text-slate-400">hari</span></div>
              </div>

              <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
                <div className="flex items-center gap-2 text-slate-400 text-xs mb-2">
                  <Wallet className="w-4 h-4 text-emerald-400" /> Estimasi Gaji
                </div>
                <div className="text-xl font-bold text-emerald-400">Rp {totalEarnings.toLocaleString('id-ID')}</div>
              </div>
            </div>
          </div>
        )}

        {/* TAB: ATTENDANCE / PRESENSI */}
        {activeTab === 'attendance' && (
          <div className="space-y-4">
            <div>
              <h2 className="text-lg font-bold text-white">Riwayat Presensi & Selfie</h2>
              <p className="text-xs text-slate-400 mt-0.5">Catatan kehadiran dan foto selfie check-in Anda.</p>
            </div>

            <div className="space-y-3">
              {userAttendances.length === 0 ? (
                <div className="bg-slate-900 border border-slate-800 p-8 rounded-2xl text-center text-slate-400 text-sm">
                  Belum ada riwayat kehadiran tercatat.
                </div>
              ) : (
                userAttendances.map(att => (
                  <div key={att.id} className="bg-slate-900 border border-slate-800 p-4 rounded-2xl flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      {att.checkInPhotoUrl ? (
                        <img src={att.checkInPhotoUrl} alt="Selfie" className="w-12 h-12 rounded-xl object-cover border border-indigo-500/30" />
                      ) : (
                        <div className="w-12 h-12 rounded-xl bg-slate-800 flex items-center justify-center text-slate-400">
                          <Camera className="w-5 h-5" />
                        </div>
                      )}
                      <div>
                        <div className="text-sm font-semibold text-white">{att.date}</div>
                        <div className="text-xs text-slate-400">
                          Masuk: {att.checkInTime || '-'} {att.checkOutTime ? `• Pulang: ${att.checkOutTime}` : ''}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="px-2.5 py-1 text-[11px] font-medium rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        {att.status}
                      </span>
                      <div className="text-xs text-emerald-400 font-semibold mt-1">
                        Rp {att.dailySalary?.toLocaleString('id-ID') || '100.000'}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB: LEAVE / CUTI */}
        {activeTab === 'leave' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-white">Pengajuan Cuti & Izin</h2>
              <p className="text-xs text-slate-400 mt-0.5">Ajukan permohonan cuti atau izin kepada manajer.</p>
            </div>

            {leaveSubmittedSuccess && (
              <div className="p-3.5 bg-emerald-500/15 border border-emerald-500/30 rounded-xl text-emerald-300 text-xs text-center flex items-center justify-center gap-2">
                <CheckCircle2 className="w-4 h-4" /> Pengajuan cuti berhasil dikirim dan menunggu persetujuan.
              </div>
            )}

            <form onSubmit={handleLeaveSubmit} className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-4">
              <h3 className="text-sm font-bold text-white">Formulir Cuti Baru</h3>
              
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Jenis Cuti / Izin</label>
                <select
                  value={leaveType}
                  onChange={(e) => setLeaveType(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="Cuti Tahunan">Cuti Tahunan</option>
                  <option value="Cuti Sakit">Cuti Sakit</option>
                  <option value="Izin Pribadi">Izin Pribadi</option>
                  <option value="Cuti Melahirkan / Keluarga">Cuti Melahirkan / Keluarga</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Tanggal Mulai (DD/MM/YYYY)</label>
                  <input
                    type="text"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    placeholder="cth: 15/12/2026"
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Tanggal Selesai (DD/MM/YYYY)</label>
                  <input
                    type="text"
                    required
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    placeholder="cth: 17/12/2026"
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Alasan Cuti / Keperluan</label>
                <textarea
                  required
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="cth: Keperluan keluarga mendadak..."
                  className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-medium rounded-xl shadow-lg shadow-indigo-600/30 transition text-xs flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4" /> Kirim Pengajuan Cuti
              </button>
            </form>

            <div className="space-y-3">
              <h3 className="text-sm font-bold text-white">Riwayat Pengajuan</h3>
              {userLeaves.length === 0 ? (
                <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl text-center text-slate-400 text-xs">
                  Belum ada pengajuan cuti.
                </div>
              ) : (
                userLeaves.map(leave => (
                  <div key={leave.id} className="bg-slate-900 border border-slate-800 p-4 rounded-2xl space-y-2">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 text-[10px] font-bold bg-indigo-500/20 text-indigo-300 rounded-full border border-indigo-500/30">
                          {leave.leaveType || 'Cuti Tahunan'}
                        </span>
                        <span className="text-xs font-medium text-white">{leave.startDate} s/d {leave.endDate}</span>
                      </div>
                      <span className={`px-2.5 py-0.5 text-[10px] font-medium rounded-full ${
                        leave.status === 'Disetujui' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' :
                        leave.status === 'Ditolak' ? 'bg-red-500/20 text-red-300 border border-red-500/30' :
                        'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                      }`}>
                        {leave.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300">{leave.reason}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB: REPORT / LAPORAN */}
        {activeTab === 'report' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-white">Laporan Kehadiran & Gaji</h2>
              <p className="text-xs text-slate-400 mt-0.5">Rekapitulasi total kehadiran dan akumulasi pendapatan gaji.</p>
            </div>

            <div className="bg-slate-900 border border-slate-800 p-6 rounded-3xl space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                <div>
                  <div className="text-xs text-slate-400">Tarif Gaji Harian</div>
                  <div className="text-lg font-bold text-white mt-0.5">Rp {(currentUser.baseDailySalary || 100000).toLocaleString('id-ID')} / hari</div>
                </div>
                <div className="w-12 h-12 bg-emerald-500/20 text-emerald-400 rounded-2xl flex items-center justify-center border border-emerald-500/30">
                  <Wallet className="w-6 h-6" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-slate-800/50 rounded-2xl border border-slate-700/50">
                  <div className="text-xs text-slate-400">Hari Hadir</div>
                  <div className="text-2xl font-bold text-white mt-1">{totalDaysPresent} <span className="text-xs text-slate-400">hari</span></div>
                </div>

                <div className="p-4 bg-slate-800/50 rounded-2xl border border-slate-700/50">
                  <div className="text-xs text-slate-400">Total Akumulasi Gaji</div>
                  <div className="text-xl font-bold text-emerald-400 mt-1">Rp {totalEarnings.toLocaleString('id-ID')}</div>
                </div>
              </div>

              <div className="text-[11px] text-slate-400 bg-slate-800/30 p-3.5 rounded-xl border border-slate-700/40">
                ℹ️ Perhitungan gaji harian otomatis dikalikan setiap kali check-in selfie tercatat valid di sistem pusat.
              </div>
            </div>
          </div>
        )}

        {/* TAB: PROFILE / PROFIL */}
        {activeTab === 'profile' && (
          <div className="space-y-6">
            <div className="text-center">
              <img src={currentUser.avatar} alt={currentUser.name} className="w-24 h-24 rounded-full object-cover mx-auto border-2 border-indigo-500/50 shadow-xl mb-3" />
              <h2 className="text-xl font-bold text-white">{currentUser.name}</h2>
              <p className="text-xs text-indigo-400 font-medium mt-0.5">{position?.name || 'Karyawan'} • {position?.department || 'Umum'}</p>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-4">
              <h3 className="text-xs uppercase tracking-wider text-slate-400 font-bold">Informasi Biodata</h3>
              
              <div className="space-y-3 text-xs">
                <div className="flex items-center gap-3 p-3 bg-slate-800/40 rounded-xl">
                  <Mail className="w-4 h-4 text-indigo-400" />
                  <div>
                    <span className="text-slate-400 block text-[10px]">Email</span>
                    <span className="text-white font-medium">{currentUser.email}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 bg-slate-800/40 rounded-xl">
                  <Phone className="w-4 h-4 text-indigo-400" />
                  <div>
                    <span className="text-slate-400 block text-[10px]">No. Telepon</span>
                    <span className="text-white font-medium">{currentUser.phone || '-'}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 bg-slate-800/40 rounded-xl">
                  <MapPin className="w-4 h-4 text-indigo-400" />
                  <div>
                    <span className="text-slate-400 block text-[10px]">Alamat</span>
                    <span className="text-white font-medium">{currentUser.address || '-'}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 bg-slate-800/40 rounded-xl">
                  <Award className="w-4 h-4 text-indigo-400" />
                  <div>
                    <span className="text-slate-400 block text-[10px]">Tanggal Bergabung</span>
                    <span className="text-white font-medium">{currentUser.joinDate}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Bottom Navigation for Mobile PWA */}
      <nav className="fixed bottom-0 inset-x-0 bg-slate-900/95 backdrop-blur-lg border-t border-slate-800 px-4 py-2 z-30 max-w-xl mx-auto">
        <div className="flex items-center justify-around">
          <button
            onClick={() => setActiveTab('home')}
            className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition ${
              activeTab === 'home' ? 'text-indigo-400 font-semibold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Home className="w-5 h-5" />
            <span className="text-[10px]">Beranda</span>
          </button>

          <button
            onClick={() => setActiveTab('attendance')}
            className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition ${
              activeTab === 'attendance' ? 'text-indigo-400 font-semibold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <CalendarCheck className="w-5 h-5" />
            <span className="text-[10px]">Presensi</span>
          </button>

          <button
            onClick={() => setActiveTab('leave')}
            className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition ${
              activeTab === 'leave' ? 'text-indigo-400 font-semibold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileText className="w-5 h-5" />
            <span className="text-[10px]">Cuti</span>
          </button>

          <button
            onClick={() => setActiveTab('report')}
            className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition ${
              activeTab === 'report' ? 'text-indigo-400 font-semibold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <BarChart3 className="w-5 h-5" />
            <span className="text-[10px]">Laporan</span>
          </button>

          <button
            onClick={() => setActiveTab('profile')}
            className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition ${
              activeTab === 'profile' ? 'text-indigo-400 font-semibold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <User className="w-5 h-5" />
            <span className="text-[10px]">Profil</span>
          </button>
        </div>
      </nav>

      {/* Selfie Camera Modal */}
      {showCameraModal && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-50 flex items-center justify-center p-3 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-sm w-full p-4 space-y-3 text-center my-auto shadow-2xl">
            <h3 className="text-base font-bold text-white">
              {cameraType === 'checkIn' ? 'Check-In Selfie' : 'Check-Out Selfie'}
            </h3>
            <p className="text-[11px] text-slate-400">Posisikan wajah Anda di depan kamera.</p>

            <div className="relative rounded-2xl overflow-hidden bg-black max-h-[42vh] aspect-3/4 flex items-center justify-center border border-slate-700 mx-auto">
              {!capturedPhoto ? (
                <>
                  <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                  {cameraError && (
                    <div className="absolute inset-0 bg-slate-900/90 flex flex-col items-center justify-center p-4 text-center text-xs text-amber-300 gap-2">
                      <AlertCircle className="w-6 h-6 text-amber-400" />
                      {cameraError}
                    </div>
                  )}
                </>
              ) : (
                <img src={capturedPhoto} alt="Captured Selfie" className="w-full h-full object-cover" />
              )}
            </div>

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  stopCamera();
                  setShowCameraModal(false);
                }}
                className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium rounded-xl transition"
              >
                Batal
              </button>

              {!capturedPhoto ? (
                <button
                  type="button"
                  onClick={captureSelfie}
                  className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl transition shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-1.5"
                >
                  <Camera className="w-4 h-4" /> Ambil Foto
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleConfirmAttendance}
                  className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-xl transition shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" /> Konfirmasi
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
