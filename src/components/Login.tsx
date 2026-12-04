import React, { useState } from 'react';
import { Employee, Position } from '../types';
import { db } from '../../src/firebase';
import { doc, setDoc } from 'firebase/firestore';
import { Shield, UserCheck, KeyRound, Mail, Sparkles, Building2, Smartphone, User } from 'lucide-react';
import { formatDate } from '../utils';

interface LoginProps {
  employees: Employee[];
  positions: Position[];
  onLogin: (employee: Employee, targetMode: 'admin' | 'employee') => void;
}

export const Login: React.FC<LoginProps> = ({ employees, positions, onLogin }) => {
  const [loginTab, setLoginTab] = useState<'admin' | 'employee'>('employee');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');

  const handleManualLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) return;

    let found = employees.find(emp => emp.email.toLowerCase() === cleanEmail);
    
    const isManagerOrAdmin = loginTab === 'admin' || cleanEmail.includes('admin') || cleanEmail.includes('manager');
    const defaultPosition = positions[0]?.id || 'pos-1';

    if (!found) {
      const newId = `emp-${Date.now()}`;
      found = {
        id: newId,
        email: cleanEmail,
        name: name.trim() || (isManagerOrAdmin ? 'Manajer HRM' : 'Karyawan Baru'),
        role: isManagerOrAdmin ? 'admin' : 'employee',
        positionId: defaultPosition,
        phone: '081200000000',
        address: 'Jakarta, Indonesia',
        joinDate: formatDate(new Date()),
        avatar: isManagerOrAdmin 
          ? 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80'
          : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
        baseDailySalary: 100000
      };

      try {
        await setDoc(doc(db, 'employees', found.id), found);
      } catch (err) {
        console.warn('Firestore write warning during login (continuing local login):', err);
      }
    } else {
      // If logging in via admin tab, ensure role is admin or grant access
      if (loginTab === 'admin' && found.role !== 'admin') {
        found = { ...found, role: 'admin' };
      }
    }

    onLogin(found, loginTab);
  };

  const handleDemoLogin = (emp: Employee) => {
    const targetMode = loginTab;
    onLogin(emp, targetMode);
  };

  // Default demo list if employees list is empty yet
  const defaultAdmins: Employee[] = [
    {
      id: 'emp-admin',
      email: 'admin@hrm.com',
      name: 'Bapak Direktur (Admin)',
      role: 'admin',
      positionId: 'pos-2',
      phone: '081234567890',
      address: 'Jl. Sudirman No. 45, Jakarta',
      joinDate: '10-Jan-2024',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
      baseDailySalary: 150000
    }
  ];

  const defaultEmployees: Employee[] = [
    {
      id: 'emp-1',
      email: 'budi@hrm.com',
      name: 'Budi Santoso',
      role: 'employee',
      positionId: 'pos-1',
      phone: '081876543210',
      address: 'Jl. Melati No. 12, Bandung',
      joinDate: '15-Mar-2025',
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
      joinDate: '01-Jun-2025',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
      baseDailySalary: 100000
    }
  ];

  const activeEmployeesList = employees.length > 0 ? employees : [...defaultAdmins, ...defaultEmployees];
  const adminDemoList = activeEmployeesList.filter(e => e.role === 'admin');
  const employeeDemoList = activeEmployeesList.filter(e => e.role === 'employee');

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-slate-900 to-blue-950 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-slate-900/95 backdrop-blur-xl border border-slate-700/60 rounded-3xl shadow-2xl overflow-hidden p-8">
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-gradient-to-tr from-indigo-600 to-blue-500 rounded-2xl mx-auto flex items-center justify-center shadow-lg shadow-indigo-500/30 mb-3 text-white">
            <Building2 className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">HRM Nusantara</h1>
          <p className="text-slate-400 text-xs mt-1">Sistem Manajemen SDM & PWA Seluler</p>
        </div>

        {/* Tab Selector: Admin Backoffice vs Employee Portal */}
        <div className="grid grid-cols-2 gap-2 p-1.5 bg-slate-800/80 rounded-2xl mb-6 border border-slate-700/60">
          <button
            type="button"
            onClick={() => setLoginTab('employee')}
            className={`py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition ${
              loginTab === 'employee' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Smartphone className="w-4 h-4" /> Portal Karyawan
          </button>
          <button
            type="button"
            onClick={() => setLoginTab('admin')}
            className={`py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition ${
              loginTab === 'admin' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Shield className="w-4 h-4" /> Backoffice Manajer
          </button>
        </div>

        <form onSubmit={handleManualLogin} className="space-y-4 mb-6">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Nama Lengkap (Opsional)</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <User className="w-4 h-4" />
              </span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="cth: Rina Wijaya"
                className="w-full pl-10 pr-4 py-2.5 bg-slate-800/80 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Email (Bisa pakai email apa saja)</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Mail className="w-4 h-4" />
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={loginTab === 'admin' ? 'manager@hrm.com' : 'karyawan@hrm.com'}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-800/80 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Kata Sandi</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <KeyRound className="w-4 h-4" />
              </span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-2.5 bg-slate-800/80 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white font-medium rounded-xl shadow-lg shadow-indigo-600/30 transition text-sm flex items-center justify-center gap-2"
          >
            <UserCheck className="w-4 h-4" /> Masuk sebagai {loginTab === 'admin' ? 'Manajer / Admin' : 'Karyawan'}
          </button>
        </form>

        <div className="relative my-5">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-700/60" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-slate-900 px-3 text-slate-400 font-medium">Atau Pilih Akun Demo</span>
          </div>
        </div>

        <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
          {loginTab === 'admin' ? (
            adminDemoList.map(emp => (
              <button
                key={emp.id}
                onClick={() => handleDemoLogin(emp)}
                className="w-full p-2.5 bg-slate-800/60 hover:bg-slate-800 border border-slate-700/60 rounded-xl flex items-center justify-between transition group text-left"
              >
                <div className="flex items-center gap-3">
                  <img src={emp.avatar} alt={emp.name} className="w-8 h-8 rounded-full object-cover border border-indigo-500/30" />
                  <div>
                    <div className="text-xs font-semibold text-white group-hover:text-indigo-400 transition">{emp.name}</div>
                    <div className="text-[11px] text-slate-400">{emp.email}</div>
                  </div>
                </div>
                <Sparkles className="w-3.5 h-3.5 text-indigo-400 opacity-0 group-hover:opacity-100 transition" />
              </button>
            ))
          ) : (
            employeeDemoList.map(emp => (
              <button
                key={emp.id}
                onClick={() => handleDemoLogin(emp)}
                className="w-full p-2.5 bg-slate-800/60 hover:bg-slate-800 border border-slate-700/60 rounded-xl flex items-center justify-between transition group text-left"
              >
                <div className="flex items-center gap-3">
                  <img src={emp.avatar} alt={emp.name} className="w-8 h-8 rounded-full object-cover border border-indigo-500/30" />
                  <div>
                    <div className="text-xs font-semibold text-white group-hover:text-indigo-400 transition">{emp.name}</div>
                    <div className="text-[11px] text-slate-400">{emp.email}</div>
                  </div>
                </div>
                <Sparkles className="w-3.5 h-3.5 text-indigo-400 opacity-0 group-hover:opacity-100 transition" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
