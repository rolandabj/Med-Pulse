import React from 'react';
import { LayoutDashboard, CheckSquare, UserPlus, Users, Settings, X, Activity, LogOut, Download, FileText } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useData } from '../providers/DataProvider';
import { logout } from '../firebase';
import { useInstallPrompt } from '../hooks/useInstallPrompt';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  activeItem: string;
  setActiveItem: (item: string) => void;
}

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'tasks', label: 'Tasks', icon: CheckSquare },
  { id: 'add-patient', label: 'Add Patient', icon: UserPlus },
  { id: 'discharged', label: 'Discharged Patients', icon: Users },
  { id: 'handoff', label: 'Handoff Report', icon: FileText },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose, activeItem, setActiveItem }) => {
  const { user, activeUserId, setActiveUserId, availableShares } = useData();
  const [showLogoutConfirm, setShowLogoutConfirm] = React.useState(false);
  const { isInstallable, promptToInstall } = useInstallPrompt();

  const handleLogout = async () => {
    try {
      await logout();
      setShowLogoutConfirm(false);
    } catch (e) {
      console.error(e);
      import('react-hot-toast').then(({ toast }) => {
        toast.error('Logout failed. Please check your network connection.');
      });
    }
  };

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop for mobile and desktop overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-40"
            />

            {/* Drawer App Shell Node */}
            <motion.nav
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              className="fixed inset-y-0 left-0 w-72 bg-white shadow-2xl z-50 flex flex-col"
            >
              {/* Header */}
              <div className="p-5 flex items-center justify-between border-b border-slate-100">
                <div className="flex items-center gap-2.5 text-indigo-700">
                  <div className="p-1.5 bg-indigo-50 rounded-lg">
                    <Activity className="w-6 h-6 stroke-[2.5]" />
                  </div>
                  <span className="font-bold text-xl tracking-tight">Med Pulse</span>
                </div>
                <button 
                  onClick={onClose} 
                  className="p-3 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-full transition-colors"
                  aria-label="Close menu"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              {/* Workspace Selector */}
              <div className="px-4 py-3 mt-2 space-y-1 bg-slate-50/50 border-b border-slate-100 mx-2 rounded-xl">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Viewing Data For
                </div>
                <div className="relative">
                  <select 
                    value={activeUserId || user?.uid || ''}
                    onChange={(e) => setActiveUserId(e.target.value)}
                    className="w-full bg-white border border-slate-200 text-slate-800 rounded-lg pl-3 pr-8 py-2 text-sm font-semibold focus:outline-none focus:border-indigo-300 focus:ring-2 focus:ring-indigo-100 appearance-none cursor-pointer shadow-sm transition-all"
                  >
                    <option value={user?.uid || ''}>My Data</option>
                    {availableShares.map(share => (
                      <option key={share.id} value={share.ownerId}>{share.ownerEmail}</option>
                    ))}
                  </select>
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                     <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
                  </div>
                </div>
              </div>

              {/* Navigation links */}
              <div className="flex-1 overflow-y-auto py-4 px-4 flex flex-col gap-1.5">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 px-2">
                  Main Menu
                </div>
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeItem === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => { setActiveItem(item.id); onClose(); }}
                      className={`flex items-center gap-3.5 px-3 py-3 w-full rounded-xl text-sm font-medium transition-all duration-200 ${
                        isActive 
                          ? 'bg-indigo-50 text-indigo-700 shadow-sm' 
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      <Icon className={`w-5 h-5 ${isActive ? 'text-indigo-700' : 'text-slate-400'}`} />
                      {item.label}
                    </button>
                  );
                })}
                {isInstallable && (
                  <div className="pt-2 mt-2 border-t border-slate-100">
                    <button
                      onClick={() => { promptToInstall(); onClose(); }}
                      className="flex items-center gap-3.5 px-3 py-3 w-full rounded-xl text-sm font-medium transition-all duration-200 text-indigo-600 bg-indigo-50 hover:bg-indigo-100 shadow-sm"
                    >
                      <Download className="w-5 h-5 text-indigo-600" />
                      Install App
                    </button>
                  </div>
                )}
              </div>

              {/* Current user profile */}
              <div className="p-5 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {user?.photoURL ? (
                    <img src={user.photoURL} alt="Profile" className="w-10 h-10 rounded-full border-2 border-white shadow-sm" referrerPolicy="no-referrer" />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold text-sm border-2 border-white shadow-sm">
                      {user?.email?.charAt(0).toUpperCase() || 'Dr'}
                    </div>
                  )}
                  <div className="flex flex-col text-left overflow-hidden">
                    <span className="text-sm font-bold text-slate-800 leading-tight truncate w-32">{user?.displayName || 'User'}</span>
                    <span className="text-xs text-slate-500 font-medium truncate w-32">{user?.email || ''}</span>
                  </div>
                </div>
                <button 
                  onClick={() => setShowLogoutConfirm(true)}
                  className="p-3 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"
                  aria-label="Log out"
                >
                  <LogOut className="w-6 h-6" />
                </button>
              </div>
            </motion.nav>
          </>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showLogoutConfirm && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-xl border border-slate-100 p-6 max-w-sm w-full overflow-hidden"
            >
              <h3 className="text-lg font-bold text-slate-900 mb-2">Log Out</h3>
              <p className="text-sm text-slate-600 mb-6">Are you sure you want to log out of Med Pulse?</p>
              
              <div className="flex items-center justify-end gap-3">
                <button
                  onClick={() => setShowLogoutConfirm(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleLogout}
                  className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors shadow-sm shadow-red-600/20"
                >
                  Log Out
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
