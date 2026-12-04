import React, { useState, useEffect } from 'react';
import { db } from './firebase';
import { collection, onSnapshot } from 'firebase/firestore';
import { Employee, Position, WorkingHour, Attendance, LeaveRequest } from './types';
import { seedDatabaseIfEmpty } from './utils';
import { Login } from './components/Login';
import { AdminPanel } from './components/admin/AdminPanel';
import { EmployeePortal } from './components/employee/EmployeePortal';
import { Loader2 } from 'lucide-react';

export default function App() {
  const [currentUser, setCurrentUser] = useState<Employee | null>(null);
  const [viewMode, setViewMode] = useState<'admin' | 'employee'>('employee');
  const [loading, setLoading] = useState(true);

  // Firestore collections state
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [workingHours, setWorkingHours] = useState<WorkingHour[]>([]);
  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);

  useEffect(() => {
    async function init() {
      await seedDatabaseIfEmpty();
      setLoading(false);
    }
    init();
  }, []);

  // Real-time Firestore sync
  useEffect(() => {
    const unsubEmp = onSnapshot(collection(db, 'employees'), (snapshot) => {
      const list = snapshot.docs.map(doc => doc.data() as Employee);
      setEmployees(list);
    });

    const unsubPos = onSnapshot(collection(db, 'positions'), (snapshot) => {
      const list = snapshot.docs.map(doc => doc.data() as Position);
      setPositions(list);
    });

    const unsubWh = onSnapshot(collection(db, 'workingHours'), (snapshot) => {
      const list = snapshot.docs.map(doc => doc.data() as WorkingHour);
      setWorkingHours(list);
    });

    const unsubAtt = onSnapshot(collection(db, 'attendances'), (snapshot) => {
      const list = snapshot.docs.map(doc => doc.data() as Attendance);
      setAttendances(list);
    });

    const unsubLeave = onSnapshot(collection(db, 'leaveRequests'), (snapshot) => {
      const list = snapshot.docs.map(doc => doc.data() as LeaveRequest);
      setLeaveRequests(list);
    });

    return () => {
      unsubEmp();
      unsubPos();
      unsubWh();
      unsubAtt();
      unsubLeave();
    };
  }, []);

  const handleLogin = (employee: Employee, targetMode: 'admin' | 'employee') => {
    setCurrentUser(employee);
    setViewMode(targetMode);
  };

  const handleLogout = () => {
    setCurrentUser(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-slate-100 gap-4">
        <Loader2 className="w-10 h-10 text-indigo-500 animate-spin" />
        <p className="text-sm font-medium text-slate-400">Memuat HRM Nusantara & Database...</p>
      </div>
    );
  }

  if (!currentUser) {
    return <Login employees={employees} positions={positions} onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen bg-slate-950">
      {viewMode === 'admin' && currentUser.role === 'admin' ? (
        <AdminPanel
          currentUser={currentUser}
          employees={employees}
          positions={positions}
          workingHours={workingHours}
          attendances={attendances}
          leaveRequests={leaveRequests}
          onLogout={handleLogout}
          onSwitchToPWA={() => setViewMode('employee')}
        />
      ) : (
        <EmployeePortal
          currentUser={currentUser}
          positions={positions}
          attendances={attendances}
          leaveRequests={leaveRequests}
          onLogout={handleLogout}
          onSwitchToAdmin={currentUser.role === 'admin' ? () => setViewMode('admin') : undefined}
        />
      )}
    </div>
  );
}
