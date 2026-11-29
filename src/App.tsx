import React, { useState, useEffect, useRef } from 'react';
import { Menu, Search, Pencil, Check, ArrowDownUp } from 'lucide-react';
import { Sidebar } from './components/Sidebar';
import { PatientCard } from './components/PatientCard';
import { PatientDetails } from './components/PatientDetails';
import { AddPatient } from './components/AddPatient';
import { TasksView } from './components/TasksView';
import { SettingsView } from './components/SettingsView';
import { HandoffView } from './components/HandoffView';
import { Patient, Task } from './types';
import { useData } from './providers/DataProvider';
import { Toaster, toast, ToastBar } from 'react-hot-toast';
import { useNetworkStatus } from './hooks/useNetworkStatus';
import { WifiOff, Wifi, CloudUpload, CloudOff, Download } from 'lucide-react';
import { motion, PanInfo } from 'motion/react';
import { useInstallPrompt } from './hooks/useInstallPrompt';
import { db } from './firebase';
import { collection, doc, setDoc, serverTimestamp } from 'firebase/firestore';

const SILENT_WAV = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";

function urlB64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding)
    .replace(/\-/g, '+')
    .replace(/_/g, '/');

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

const appLoadTime = Date.now();

export default function App() {
  const { units, patients, addPatient, updatePatient, deletePatient, addUnit, updateUnit, deleteUnit, hasPendingWrites, activeUserId } = useData();
  const isOnline = useNetworkStatus();
  const { isInstallable, promptToInstall } = useInstallPrompt();

  // Removed data seeding logic

  // Mobile app UX: Sidebar is hidden by default on small screens
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSearchVisible, setIsSearchVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortCriteria, setSortCriteria] = useState<'newest' | 'oldest' | 'bed'>(() => {
    const saved = localStorage.getItem('hospital_sort_criteria');
    return (saved as 'newest' | 'oldest' | 'bed') || 'newest';
  });

  useEffect(() => {
    localStorage.setItem('hospital_sort_criteria', sortCriteria);
  }, [sortCriteria]);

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
    if (units.length > 0 && currentUnitId !== 'all' && !units.find(u => u.id === currentUnitId)) {
      setCurrentUnitId(units[0].id);
    }
  }, [units, currentUnitId]);

  useEffect(() => {
    localStorage.setItem('hospital_active_tab', activeTab);
  }, [activeTab]);

  useEffect(() => {
    // Reliable Web Audio API keep-awake to allow Javascript background timers when screen is off
    let audioCtx: AudioContext | null = null;
    let oscillator: OscillatorNode | null = null;

    const unlockAudio = () => {
      if (!audioCtx) {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioContextClass) {
          audioCtx = new AudioContextClass();
          
          // Create silent oscillator
          oscillator = audioCtx.createOscillator();
          const gainNode = audioCtx.createGain();
          
          // Set volume to almost zero but not exactly zero (some browsers optimize exact 0)
          gainNode.gain.value = 0.001; 
          
          oscillator.connect(gainNode);
          gainNode.connect(audioCtx.destination);
          
          oscillator.start();
          
          // Resume context if needed
          if (audioCtx.state === 'suspended') {
            audioCtx.resume();
          }
        }
      }
      
      document.removeEventListener('click', unlockAudio);
      document.removeEventListener('touchstart', unlockAudio);
    };

    document.addEventListener('click', unlockAudio);
    document.addEventListener('touchstart', unlockAudio);
    return () => {
      document.removeEventListener('click', unlockAudio);
      document.removeEventListener('touchstart', unlockAudio);
      if (oscillator) {
        try { oscillator.stop(); } catch(e) {}
      }
      if (audioCtx) {
        audioCtx.close();
      }
    };
  }, []);

  const patientsRef = useRef(patients);
  useEffect(() => {
    patientsRef.current = patients;
  }, [patients]);

  const unitsRef = useRef(units);
  useEffect(() => {
    unitsRef.current = units;
  }, [units]);

  const notifiedTasks = useRef(new Set<string>());

  useEffect(() => {
    try {
      const storedStr = localStorage.getItem('notifiedTasksMap');
      if (storedStr) {
        const storedMap = JSON.parse(storedStr);
        // Load into memory purely as keys
        const initialSet = new Set<string>();
        for (const k in storedMap) {
          initialSet.add(k);
        }
        notifiedTasks.current = initialSet;
      }
    } catch (e) {
      console.error('Could not load notifiedTasksMap:', e);
    }
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      
      const fireAlarm = (task: Task, entityName: string) => {
        // Play a chime sound
        try {
           const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
           audio.play().catch(e => {
             if (e.name !== 'NotAllowedError') {
               console.error("Audio block:", e);
             }
           });
        } catch (e) {
           console.error("Audio error:", e);
        }

        toast(`Reminder: ${task.text} for ${entityName}`, { 
          id: `reminder-${task.id}`,
          icon: '⏰', 
          duration: 5000 
        });
        
        if ('Notification' in window && Notification.permission === 'granted') {
          if ('serviceWorker' in navigator) {
            navigator.serviceWorker.ready.then(registration => {
              registration.showNotification('Task Reminder', {
                body: `${task.text} for ${entityName}`,
                tag: `reminder-${task.id}`,
                icon: '/pwa-192x192.png',
                badge: '/pwa-192x192.png',
                // @ts-ignore - TS doesn't recognize vibrate in all DOM versions
                vibrate: [500, 250, 500, 250, 500],
                requireInteraction: true,
                renotify: true
              }).catch(error => {
                console.error('showNotification error', error);
                // Fallback to basic window Notification
                try {
                  new Notification('Task Reminder', {
                    body: `${task.text} for ${entityName}`,
                    tag: `reminder-${task.id}`,
                    icon: '/pwa-192x192.png',
                    badge: '/pwa-192x192.png',
                    // @ts-ignore
                    vibrate: [500, 250, 500, 250, 500],
                    requireInteraction: true,
                    renotify: true
                  } as any);
                } catch (e) {
                   console.error('Fallback Notification constructor error', e);
                }
              });
            }).catch(console.error);
          } else {
            try {
              new Notification('Task Reminder', {
                body: `${task.text} for ${entityName}`,
                tag: `reminder-${task.id}`,
                icon: '/pwa-192x192.png',
                badge: '/pwa-192x192.png',
                // @ts-ignore
                vibrate: [500, 250, 500, 250, 500],
                requireInteraction: true,
                renotify: true
              } as any);
            } catch (e) {
              console.error('Notification constructor error', e);
            }
          }
        }
      };

      const processTask = (task: Task, entityName: string) => {
         if (!task.alarmTime || task.completed) return;
         
         const taskKey = `${task.id}-${task.alarmTime}`;
         
         // Have we already notified for this exact task+time combination in this session?
         if (notifiedTasks.current.has(taskKey)) return;
         
         const alarmTimeMs = new Date(task.alarmTime).getTime();
         const nowMs = now.getTime();
         const timeDiff = nowMs - alarmTimeMs;
         
         // If alarm is in the future, wait for it
         if (timeDiff < 0) return;
         
         // Mark memory immediately so we never evaluate it again in this session
         notifiedTasks.current.add(taskKey);

         let wasAlreadyNotified = false;
         
         // Sync safely across tabs and sessions via localStorage
         try {
           const storedStr = localStorage.getItem('notifiedTasksMap');
           let storedMap: Record<string, number> = storedStr ? JSON.parse(storedStr) : {};
           
           if (typeof storedMap === 'object' && storedMap !== null) {
              // If already marked in localStorage, skip firing to prevent duplicate overdue alerts
              if (storedMap[taskKey]) {
                 wasAlreadyNotified = true;
              } else {
                 // Add new record
                 storedMap[taskKey] = nowMs;
                 
                 // Garbage collect entries older than 24h to keep localStorage slim
                 const yesterday = nowMs - 24 * 60 * 60 * 1000;
                 for (const k in storedMap) {
                    if (storedMap[k] < yesterday) {
                        delete storedMap[k];
                    }
                 }
                 localStorage.setItem('notifiedTasksMap', JSON.stringify(storedMap));
              }
           }
         } catch (e) {
           console.error('localStorage sync error', e);
         }

         if (wasAlreadyNotified) return;

         // If the task was already due more than 10 minutes BEFORE the user loaded the app, 
         // absorb it silently so we don't bombard them with ancient tasks.
         // Otherwise, fire the alarm (this guarantees alarms fire even if the device was locked for an hour)
         if (alarmTimeMs < appLoadTime - 10 * 60 * 1000) {
           return;
         }
         
         // Fire the alarm
         fireAlarm(task, entityName);
      };

      patientsRef.current.forEach(patient => {
        patient.tasks?.forEach(task => processTask(task, patient.name));
      });

      unitsRef.current.forEach(unit => {
        unit.tasks?.forEach(task => processTask(task, unit.name || 'Unit'));
      });
      
    }, 5000);

    // Schedule future notifications for locks-screen
    const scheduleFutureNotifications = async () => {
      if (!('serviceWorker' in navigator) || !('Notification' in window) || Notification.permission !== 'granted') return;
      
      try {
        const registration = await navigator.serviceWorker.ready;
        if (!registration) return;
        
        // Find all future tasks in next 24 hours
        const nowMs = Date.now();
        const futureTasks: { task: Task; entityName: string }[] = [];
        
        patients.forEach(p => p.tasks?.forEach(t => {
          if (t.alarmTime && !t.completed) {
            const tMs = new Date(t.alarmTime).getTime();
            if (tMs > nowMs && tMs < nowMs + 24 * 60 * 60 * 1000) {
               futureTasks.push({ task: t, entityName: p.name });
            }
          }
        }));
        
        units.forEach(u => u.tasks?.forEach(t => {
          if (t.alarmTime && !t.completed) {
            const tMs = new Date(t.alarmTime).getTime();
            if (tMs > nowMs && tMs < nowMs + 24 * 60 * 60 * 1000) {
               futureTasks.push({ task: t, entityName: u.name || 'Unit' });
            }
          }
        }));

        // Send to our Web-Push schedule endpoints
        try {
          // ensure subscribed
          let subscription = await registration.pushManager.getSubscription();
          if (!subscription) {
            const vapidKey = 'BHF8YMxqF0N_yQ2saE78Bff1J4ojDwWwtvO6Zo_SEsRPLj7ALylCO4J5z5UtyZSFLnCdI94PPj7twdlFv8rbaL4';
            subscription = await registration.pushManager.subscribe({
              userVisibleOnly: true,
              applicationServerKey: urlB64ToUint8Array(vapidKey)
            });
          }
          if (subscription) {
            await fetch('/api/push/schedule', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ subscription, tasks: futureTasks })
            });
          }
        } catch (e) {
          console.error("Web Push Subscribe & Sync Error:", e);
        }
        
        if (!('showTrigger' in Notification.prototype) || !('TimestampTrigger' in window)) return;
        
        // Get already scheduled notifications from the service worker
        const scheduled = await registration.getNotifications();
        const scheduledTags = new Set(scheduled.map(n => n.tag));
        
        for (const item of futureTasks) {
          const tag = `reminder-${item.task.id}`;
          if (!scheduledTags.has(tag)) {
            // Schedule it
            try {
              const trigger = new (window as any).TimestampTrigger(new Date(item.task.alarmTime).getTime());
              await registration.showNotification('Task Reminder', {
                body: `${item.task.text} for ${item.entityName}`,
                tag: tag,
                icon: '/pwa-192x192.png',
                badge: '/pwa-192x192.png',
                // @ts-ignore
                vibrate: [500, 250, 500, 250, 500],
                requireInteraction: true,
                renotify: true,
                // @ts-ignore - experimental Notification Triggers API
                showTrigger: trigger
              } as any);
            } catch (e) {
              console.error('Failed to schedule via Notification Triggers:', e);
            }
          }
        }
      } catch (e) {
        console.error('Notification Trigger scheduling error:', e);
      }
    };
    
    // Call it immediately once and whenever tasks might have changed.
    scheduleFutureNotifications();

    return () => clearInterval(interval);
  }, [patients, units]); // We need to pass patients and units as dependencies to schedule Future Notifications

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
    if (!units.find(u => u.id === p.unitId)) return false; // Filter orphans

    if ((activeTab === 'dashboard' || activeTab === 'tasks') && currentUnitId && currentUnitId !== 'all' && p.unitId !== currentUnitId) {
      return false; // Only show patients in current unit on dashboard and tasks view (unless 'all' is selected)
    }
    const query = searchQuery.toLowerCase();
    return (
      p.name.toLowerCase().includes(query) ||
      p.mrn.toLowerCase().includes(query) ||
      p.dob.toLowerCase().includes(query) ||
      (p.bedNumber && p.bedNumber.toLowerCase().includes(query))
    );
  });

  const sortPatients = (pList: Patient[]) => pList.sort((a, b) => {
    if (sortCriteria === 'bed') {
      const bedA = a.bedNumber || '';
      const bedB = b.bedNumber || '';
      if (bedA === bedB) {
        // Fallback to newest if beds are equal
        const timeA = (a.createdAt as any)?.seconds || 0;
        const timeB = (b.createdAt as any)?.seconds || 0;
        if (timeA === timeB) return patients.indexOf(b) - patients.indexOf(a);
        return timeB - timeA;
      }
      return bedA.localeCompare(bedB, undefined, { numeric: true });
    } else {
      const timeA = (a.createdAt as any)?.seconds || 0;
      const timeB = (b.createdAt as any)?.seconds || 0;
      if (timeA === timeB) {
         const indexA = patients.indexOf(a);
         const indexB = patients.indexOf(b);
         return sortCriteria === 'newest' ? indexB - indexA : indexA - indexB;
      }
      return sortCriteria === 'newest' ? timeB - timeA : timeA - timeB;
    }
  });

  const activePatients = sortPatients(filteredPatients.filter(p => !p.isDischarged));
  const dischargedPatients = sortPatients(filteredPatients.filter(p => p.isDischarged));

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
      <div className="flex-1 flex flex-col w-full h-[100dvh] min-h-0 overflow-hidden relative">
        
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
                  <option value="all" className="text-slate-800">All Units</option>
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
            {isInstallable && (
              <button
                onClick={promptToInstall}
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg text-sm font-semibold transition-colors"
                title="Install App"
              >
                <Download className="w-4 h-4" /> Install
              </button>
            )}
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
        <main className="flex-1 min-h-0 overflow-y-auto w-full scroll-smooth">
          {activeTab === 'dashboard' ? (
            <div className="p-4 md:p-6 lg:p-8 max-w-7xl mx-auto w-full">
              
              <div className="mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-3">
                    <h2 className="text-xl font-bold tracking-tight text-slate-800">Census</h2>
                    {activePatients.reduce((acc, p) => acc + (p.tasks?.filter(t => !t.completed).length || 0), 0) > 0 && (
                      <button 
                        onClick={() => setActiveTab('tasks')}
                        className="bg-rose-100 text-rose-700 text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full hover:bg-rose-200 transition-colors cursor-pointer"
                      >
                        {activePatients.reduce((acc, p) => acc + (p.tasks?.filter(t => !t.completed).length || 0), 0)} Pending tasks
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <p className="text-slate-500 font-medium text-sm">
                      {activePatients.length} / 
                    </p>
                    {isEditingBeds && currentUnit ? (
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
                        <span className="text-slate-500 font-medium text-sm">
                          {currentUnit ? (currentUnit.totalBeds || 20) : units.reduce((acc, u) => acc + (u.totalBeds || 20), 0)}
                        </span>
                        {currentUnit && (
                          <button 
                            onClick={() => {
                              setTempBeds((currentUnit?.totalBeds || 20).toString());
                              setIsEditingBeds(true);
                            }}
                            className="p-1 text-slate-300 hover:text-indigo-600 hover:bg-indigo-50 rounded transition-all"
                            aria-label="Edit total beds"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <select 
                    value={sortCriteria}
                    onChange={(e) => setSortCriteria(e.target.value as 'newest' | 'oldest' | 'bed')}
                    className="flex items-center gap-2 px-3 py-2 bg-white border border-slate-200 text-slate-700 rounded-xl shadow-sm hover:bg-slate-50 transition-all font-semibold appearance-none focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                    aria-label="Sort Patients"
                  >
                    <option value="newest">Newest First</option>
                    <option value="oldest">Oldest First</option>
                    <option value="bed">Bed Number</option>
                  </select>
                </div>
              </div>
              
              {/* Dashboard Patient Cards Grid Layout */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 pb-8">
                {activePatients.map((patient) => (
                  <PatientCard 
                    key={patient.id} 
                    patient={patient} 
                    onClick={() => navigateInternal(() => setSelectedPatientId(patient.id))}
                    onTasksClick={(e) => {
                      e.stopPropagation();
                      navigateInternal(() => {
                        setSelectedPatientId(patient.id);
                        setScrollTarget('tasks-section');
                      });
                    }}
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
          ) : activeTab === 'handoff' ? (
            <HandoffView initialUnitId={currentUnitId} />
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
