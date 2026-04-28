import React, { useState, useEffect, useRef } from 'react';
import { Menu, Search, Pencil, Check, ArrowDownUp } from 'lucide-react';
import { Sidebar } from './components/Sidebar';
import { PatientCard } from './components/PatientCard';
import { PatientDetails } from './components/PatientDetails';
import { AddPatient } from './components/AddPatient';
import { TasksView } from './components/TasksView';
import { SettingsView } from './components/SettingsView';
import { Patient } from './types';
import { useData } from './providers/DataProvider';
import { Toaster, toast, ToastBar } from 'react-hot-toast';
import { useNetworkStatus } from './hooks/useNetworkStatus';
import { WifiOff, Wifi, CloudUpload, CloudOff } from 'lucide-react';
import { motion, PanInfo } from 'motion/react';

export default function App() {
  const { units, patients, addPatient, updatePatient, deletePatient, addUnit, updateUnit, deleteUnit, hasPendingWrites } = useData();
  const notifiedTasks = useRef(new Set<string>());
  const isOnline = useNetworkStatus();

  // Mobile app UX: Sidebar is hidden by default on small screens
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSearchVisible, setIsSearchVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [activeTab, setActiveTab] = useState(() => {
    return localStorage.getItem('hospital_active_tab') || 'dashboard';
  });

  const [currentUnitId, setCurrentUnitId] = useState<string>(units[0]?.id || '');
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [scrollTarget, setScrollTarget] = useState<string | null>(null);
  const [patientToDelete, setPatientToDelete] = useState<string | null>(null);
  const [isEditingBeds, setIsEditingBeds] = useState(false);
  const [tempBeds, setTempBeds] = useState('');

  const currentUnit = units.find(u => u.id === currentUnitId);

  useEffect(() => {
    if (units.length > 0 && !units.find(u => u.id === currentUnitId)) {
      setCurrentUnitId(units[0].id);
    }
  }, [units, currentUnitId]);

  useEffect(() => {
    localStorage.setItem('hospital_active_tab', activeTab);
  }, [activeTab]);

  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  const patientsRef = useRef(patients);
  useEffect(() => {
    patientsRef.current = patients;
  }, [patients]);

  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      patientsRef.current.forEach(patient => {
        patient.tasks?.forEach(task => {
          if (task.alarmTime && !task.completed && !notifiedTasks.current.has(task.id)) {
            const alarmDate = new Date(task.alarmTime);
            if (alarmDate <= now) {
              notifiedTasks.current.add(task.id);
              toast(`Reminder: ${task.text} for ${patient.name}`, { 
                id: `reminder-${task.id}`,
                icon: '⏰', 
                duration: 10000 
              });
              
              if ('Notification' in window && Notification.permission === 'granted') {
                try {
                  navigator.serviceWorker.ready.then(registration => {
                    registration.showNotification('Patient Task Reminder', {
                      body: `${task.text} for ${patient.name}`,
                      tag: `reminder-${task.id}`,
                      icon: '/pwa-192x192.png'
                    });
                  }).catch(() => {
                    // Fallback if ServiceWorker isn't ready
                    new Notification('Patient Task Reminder', {
                      body: `${task.text} for ${patient.name}`,
                      tag: `reminder-${task.id}`,
                      icon: '/pwa-192x192.png'
                    });
                  });
                } catch (error) {
                  console.error('Notification error', error);
                }
              }
            }
          }
        });
      });
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  const selectedPatient = selectedPatientId ? patients.find(p => p.id === selectedPatientId) : null;

  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  const navigateInternal = (action: () => void) => {
    if (hasUnsavedChanges) {
      if (window.confirm('You have unsaved changes. Discard them?')) {
        setHasUnsavedChanges(false);
        action();
      }
    } else {
      action();
    }
  };

  const handleSavePatient = (updatedPatient: Patient) => {
    updatePatient(updatedPatient);
  };

  const handleRestorePatient = (e: React.MouseEvent, id: string) => {
    e.stopPropagation(); // prevent opening details view
    const p = patients.find(p => p.id === id);
    if (p) updatePatient({ ...p, isDischarged: false });
  };

  const handleDeletePatientClick = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setPatientToDelete(id);
  };

  const confirmDelete = () => {
    if (patientToDelete) {
      deletePatient(patientToDelete);
      setPatientToDelete(null);
    }
  };

  const handleAddPatient = (newPatient: Patient) => {
    addPatient(newPatient);
    setHasUnsavedChanges(false);
    setActiveTab('dashboard');
  };

  const handleDeleteUnit = (unitId: string) => {
    deleteUnit(unitId);
  };

  const filteredPatients = patients.filter(p => {
    if ((activeTab === 'dashboard' || activeTab === 'tasks') && currentUnitId && p.unitId !== currentUnitId) {
      return false; // Only show patients in current unit on dashboard and tasks view
    }
    const query = searchQuery.toLowerCase();
    return (
      p.name.toLowerCase().includes(query) ||
      p.mrn.toLowerCase().includes(query) ||
      p.dob.toLowerCase().includes(query) ||
      (p.bedNumber && p.bedNumber.toLowerCase().includes(query))
    );
  });

  const activePatients = filteredPatients.filter(p => !p.isDischarged).sort((a, b) => {
    const indexA = patients.indexOf(a);
    const indexB = patients.indexOf(b);
    return sortOrder === 'asc' ? indexB - indexA : indexA - indexB;
  });
  const dischargedPatients = filteredPatients.filter(p => p.isDischarged);

  if (selectedPatient) {
    return (
      <div className="min-h-[100dvh] w-full font-sans text-slate-900 h-[100dvh] overflow-hidden bg-slate-50 flex flex-col">
        <div className="flex-1 overflow-hidden">
          <PatientDetails 
            patient={selectedPatient} 
            onBack={() => {
              navigateInternal(() => {
                setSelectedPatientId(null);
                setScrollTarget(null);
              });
            }}
            onSave={handleSavePatient}
            units={units}
            initialScrollTarget={scrollTarget}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-slate-50 flex font-sans text-slate-900">
      
        <Sidebar 
          isOpen={isSidebarOpen} 
          onClose={() => setIsSidebarOpen(false)} 
          activeItem={activeTab}
          setActiveItem={(tab) => navigateInternal(() => setActiveTab(tab))}
        />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col w-full h-[100dvh] overflow-hidden relative">
        
        {/* Top App Bar */}
        <header className="bg-indigo-700 text-white h-16 flex items-center justify-between px-3 md:px-6 z-30 shadow-md shrink-0 relative">
          <div className={`flex items-center gap-2 ${isSearchVisible ? 'hidden md:flex' : 'flex'}`}>
            <button 
              onClick={() => setIsSidebarOpen(true)}
              className="p-2.5 hover:bg-white/10 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-white/50"
              aria-label="Open global navigation"
            >
              <Menu className="w-6 h-6" />
            </button>
            {activeTab === 'dashboard' || activeTab === 'tasks' ? (
              <div className="flex items-center gap-2">
                {activeTab === 'tasks' && <h1 className="text-[17px] font-semibold tracking-wide ml-1 hidden sm:block">Tasks</h1>}
                <select 
                  value={currentUnitId}
                  onChange={(e) => setCurrentUnitId(e.target.value)}
                  className="bg-white/10 border border-white/20 text-white rounded-lg px-2.5 py-1.5 ml-1 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-white/50 appearance-none min-w-[70px] cursor-pointer"
                >
                  {units.map(u => (
                    <option key={u.id} value={u.id} className="text-slate-800">{u.name}</option>
                  ))}
                </select>
              </div>
            ) : (
              <h1 className="text-[17px] font-semibold tracking-wide flex items-center gap-2 ml-1">
                {activeTab.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())}
              </h1>
            )}
          </div>
          
          <div className={`flex-1 max-w-2xl mx-4 relative ${isSearchVisible ? 'block' : 'hidden md:block'}`}>
            <div className="relative">
              <input 
                type="text"
                placeholder="Search patients..."
                autoFocus={isSearchVisible}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onBlur={() => { if (searchQuery === '') setIsSearchVisible(false); }}
                className="w-full bg-white/5 border-2 border-white/20 focus:border-indigo-300 focus:bg-white/10 rounded-md py-1.5 pl-4 pr-10 text-[15px] placeholder:text-white/40 focus:outline-none transition-all"
              />
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-white/60 pointer-events-none" />
            </div>
          </div>
          
          <div className="flex items-center">
            <button 
              className={`p-2.5 hover:bg-white/10 rounded-full transition-colors ${isSearchVisible ? 'hidden' : 'md:hidden'}`} 
              aria-label="Toggle search"
              onClick={() => setIsSearchVisible(true)}
            >
              <Search className="w-5 h-5" />
            </button>
            {isSearchVisible && (
              <button 
                className="p-2.5 hover:bg-white/10 rounded-full transition-colors md:hidden text-white/70"
                onClick={() => { setIsSearchVisible(false); setSearchQuery(''); }}
              >
                <div className="text-sm font-bold px-2">Cancel</div>
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            {hasPendingWrites ? (
              <span className="text-amber-400 text-sm font-bold tracking-wide flex items-center gap-1.5 whitespace-nowrap animate-pulse" title="Unsaved to Cloud">
                <CloudOff className="w-4 h-4" /> Syncing...
              </span>
            ) : (
              <span className="text-emerald-400 text-sm font-bold tracking-wide flex items-center gap-1.5 whitespace-nowrap" title="Saved to Cloud">
                <CloudUpload className="w-4 h-4" /> Synced
              </span>
            )}
            {isOnline ? (
              <span className="text-emerald-400 text-sm font-bold tracking-wide flex items-center gap-1.5 whitespace-nowrap hidden sm:flex">
                <Wifi className="w-4 h-4" /> Online
              </span>
            ) : (
              <span className="text-rose-400 text-sm font-bold tracking-wide flex items-center gap-1.5 whitespace-nowrap">
                <WifiOff className="w-4 h-4" /> Offline
              </span>
            )}
          </div>
        </header>

        {/* Dynamic Main View */}
        <main className="flex-1 overflow-y-auto w-full">
          {activeTab === 'dashboard' ? (
            <div className="p-4 md:p-6 lg:p-8 max-w-7xl mx-auto w-full">
              
              <div className="mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-3">
                    <h2 className="text-xl font-bold tracking-tight text-slate-800">Census</h2>
                    {activePatients.reduce((acc, p) => acc + (p.tasks?.filter(t => !t.completed).length || 0), 0) > 0 && (
                      <span className="bg-rose-100 text-rose-700 text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full">
                        {activePatients.reduce((acc, p) => acc + (p.tasks?.filter(t => !t.completed).length || 0), 0)} Pending tasks
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <p className="text-slate-500 font-medium text-sm">
                      {activePatients.length} / 
                    </p>
                    {isEditingBeds ? (
                      <div className="flex items-center gap-1.5">
                        <input 
                          type="number"
                          value={tempBeds}
                          autoFocus
                          onChange={(e) => setTempBeds(e.target.value)}
                          className="w-12 bg-white border border-slate-300 rounded px-1.5 py-0.5 text-sm font-medium focus:outline-none focus:ring-1 focus:ring-indigo-500 shadow-sm"
                        />
                        <button 
                          onClick={() => {
                            if (currentUnit && tempBeds) {
                              updateUnit({ ...currentUnit, totalBeds: parseInt(tempBeds, 10) });
                            }
                            setIsEditingBeds(false);
                          }}
                          className="p-1 text-emerald-600 hover:bg-emerald-50 rounded transition-colors"
                          aria-label="Save total beds"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1 group">
                        <span className="text-slate-500 font-medium text-sm">{currentUnit?.totalBeds || 20}</span>
                        <button 
                          onClick={() => {
                            setTempBeds((currentUnit?.totalBeds || 20).toString());
                            setIsEditingBeds(true);
                          }}
                          className="p-1 text-slate-300 hover:text-indigo-600 hover:bg-indigo-50 rounded opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-all"
                          aria-label="Edit total beds"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
                <button 
                  onClick={() => setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
                  className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-xl shadow-sm hover:bg-slate-50 transition-all font-semibold"
                  aria-label="Sort Patients"
                >
                  <ArrowDownUp className="w-5 h-5 text-slate-500" />
                  <span className="hidden sm:inline">
                    {sortOrder === 'asc' ? 'Oldest First' : 'Newest First'}
                  </span>
                </button>
              </div>
              
              {/* Dashboard Patient Cards Grid Layout */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 pb-8">
                {activePatients.map((patient) => (
                  <PatientCard 
                    key={patient.id} 
                    patient={patient} 
                    onClick={() => navigateInternal(() => setSelectedPatientId(patient.id))}
                  />
                ))}
              </div>

            </div>
          ) : activeTab === 'discharged' ? (
            <div className="p-4 md:p-6 lg:p-8 max-w-7xl mx-auto w-full">
              
              <div className="mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold tracking-tight text-slate-800">Discharged Patients</h2>
                  <p className="text-slate-500 font-medium text-sm mt-0.5">
                    Showing {dischargedPatients.length} discharged patients
                  </p>
                </div>
              </div>
              
              {dischargedPatients.length === 0 ? (
                <div className="text-center text-slate-500 text-sm py-12 font-medium bg-white rounded-2xl shadow-sm border border-slate-200">
                  No discharged patients.
                </div>
              ) : (
                /* Discharged Patient Cards Grid Layout */
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 pb-8">
                  {dischargedPatients.map((patient) => (
                    <PatientCard 
                      key={patient.id} 
                      patient={patient} 
                      onClick={() => navigateInternal(() => setSelectedPatientId(patient.id))}
                      onRestore={(e) => handleRestorePatient(e, patient.id)}
                      onDelete={(e) => handleDeletePatientClick(e, patient.id)}
                    />
                  ))}
                </div>
              )}

            </div>
          ) : activeTab === 'add-patient' ? (
            <AddPatient 
              onAdd={handleAddPatient} 
              onCancel={() => navigateInternal(() => setActiveTab('dashboard'))} 
              units={units}
              setHasUnsavedChanges={setHasUnsavedChanges}
            />
          ) : activeTab === 'tasks' ? (
            <TasksView 
              patients={filteredPatients} 
              unit={currentUnit}
              onUpdatePatient={handleSavePatient}
              onUpdateUnit={updateUnit}
              onNavigateToPatient={(id) => {
                navigateInternal(() => {
                  setSelectedPatientId(id);
                  setScrollTarget('tasks-section');
                });
              }}
            />
          ) : activeTab === 'settings' ? (
            <SettingsView 
              units={units}
              patients={patients}
              onAddUnit={addUnit}
              onUpdateUnit={updateUnit}
              onDeleteUnit={handleDeleteUnit}
            />
          ) : (
            <div className="flex items-center justify-center h-full text-slate-400 flex-col gap-5 p-8 text-center pt-20">
              <div className="bg-indigo-50 p-6 rounded-full shadow-inner border border-indigo-100">
                <Search className="w-12 h-12 text-indigo-300" />
              </div>
              <div>
                <p className="text-lg font-bold text-slate-700">&apos;{activeTab.replace('-', ' ')}&apos; view is currently empty</p>
                <p className="text-sm mt-1 max-w-sm mx-auto text-slate-500">
                  This segment of the application is a placeholder. 
                  Navigate back to the Dashboard to see patient cards.
                </p>
              </div>
            </div>
          )}
        </main>
      </div>
      {/* Delete Confirmation Modal */}
      {patientToDelete && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6 animate-in zoom-in-95 duration-200">
            <h3 className="text-lg font-bold text-slate-800 mb-2">Confirm Deletion</h3>
            <p className="text-sm text-slate-600 mb-6">
              Are you sure you want to permanently delete all information, tasks, and notes for this patient? This action cannot be undone.
            </p>
            <div className="flex gap-3 justify-end">
              <button 
                onClick={() => setPatientToDelete(null)}
                className="px-4 py-2 text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={confirmDelete}
                className="px-4 py-2 text-sm font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-sm transition-colors"
              >
                Delete Patient
              </button>
            </div>
          </div>
        </div>
      )}
      <Toaster position="top-right">
        {(t) => (
          <motion.div
            layout
            drag
            dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
            dragElastic={1}
            onDragEnd={(e, info: PanInfo) => {
              if (
                Math.abs(info.offset.x) > 60 ||
                Math.abs(info.offset.y) > 60 ||
                Math.abs(info.velocity.x) > 400 ||
                Math.abs(info.velocity.y) > 400
              ) {
                toast.dismiss(t.id);
              }
            }}
            style={{ touchAction: 'none' }}
            animate={{ scale: t.visible ? 1 : 0.9, opacity: t.visible ? 1 : 0 }}
            initial={{ scale: 0.9, opacity: 0 }}
            transition={{ type: 'spring', damping: 20, stiffness: 300 }}
          >
            <ToastBar toast={t} style={{ margin: 0, ...t.style }} />
          </motion.div>
        )}
      </Toaster>
    </div>
  );
}
