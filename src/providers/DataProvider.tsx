import React, { createContext, useContext, useEffect, useState } from 'react';
import { db, listenToAuth, handleFirestoreError, OperationType } from '../firebase';
import { collection, doc, query, onSnapshot, setDoc, addDoc, updateDoc, deleteDoc, serverTimestamp, getDoc, where } from 'firebase/firestore';
import { Patient, Unit, Share } from '../types';
import { Login } from '../components/Login';

interface DataContextType {
  user: any;
  activeUserId: string | null;
  setActiveUserId: (id: string | null) => void;
  availableShares: Share[];
  units: Unit[];
  patients: Patient[];
  addPatient: (patient: Patient) => void;
  updatePatient: (patient: Patient) => void;
  deletePatient: (id: string) => void;
  addUnit: (unit: Unit) => void;
  updateUnit: (unit: Unit) => void;
  deleteUnit: (id: string) => void;
  hasPendingWrites: boolean;
}

const DataContext = createContext<DataContextType | null>(null);

export const useData = () => {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within DataProvider');
  return ctx;
};

export const DataProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<any>(null);
  const [activeUserId, setActiveUserId] = useState<string | null>(null);
  const [availableShares, setAvailableShares] = useState<Share[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [pendingWritesMap, setPendingWritesMap] = useState<Record<string, boolean>>({});

  const setPendingWrite = (key: string, hasPending: boolean) => {
    setPendingWritesMap(prev => prev[key] === hasPending ? prev : { ...prev, [key]: hasPending });
  };
  
  const hasPendingWrites = Object.values(pendingWritesMap).some(Boolean);

  // Authentication Listener
  useEffect(() => {
    const unsub = listenToAuth(async (u) => {
      setUser(u);
      if (!u) {
        setActiveUserId(null);
        setAvailableShares([]);
        setPatients([]);
        setUnits([]);
        setLoading(false);
      } else {
        setActiveUserId(u.uid);
      }
    });
    return () => unsub();
  }, []);

  // Fetch available shares
  useEffect(() => {
    const userEmail = user?.email;
    if (!userEmail) return;
    
    // Listen to Shares where we are the recipient
    const sharesQ = query(collection(db, 'shares'), where('sharedWithEmail', '==', userEmail));
    const unsubShares = onSnapshot(sharesQ, { includeMetadataChanges: true }, (snap) => {
      setPendingWrite('shares', snap.metadata.hasPendingWrites);
      const dbShares = snap.docs.map(d => ({ id: d.id, ...d.data() } as Share));
      setAvailableShares(dbShares);
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'shares'));

    return () => unsubShares();
  }, [user?.email]);

  // Data initialization based on activeUserId
  useEffect(() => {
    const userId = user?.uid;
    const userEmail = user?.email;
    if (!userId || !activeUserId) return;
    
    const isOwner = userId === activeUserId;

    if (isOwner) {
      // Ensure User config exists
      const userRef = doc(db, 'users', userId);
      getDoc(userRef).then((snap) => {
        if (!snap.exists()) {
          setDoc(userRef, { email: userEmail, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }).catch(err => {
              console.warn("Offline/Sync warning (users):", err);
          });
          const defaultUnitRef = doc(collection(db, 'users', userId, 'units'));
          setDoc(defaultUnitRef, { userId: userId, name: 'General', totalBeds: 20, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }).catch(err => {
              console.warn("Offline/Sync warning (units):", err);
          });
        }
      }).catch(err => console.warn("Failed to check user config, might be offline:", err));
    }

    // Listen to Units
    const unitsQ = query(collection(db, 'users', activeUserId, 'units'), where('userId', '==', activeUserId));
    const unsubUnits = onSnapshot(unitsQ, { includeMetadataChanges: true }, (snap) => {
      setPendingWrite('units', snap.metadata.hasPendingWrites);
      const dbUnits = snap.docs.map(d => {
        const data = d.data();
        let tasks = [];
        try { tasks = data.tasks ? JSON.parse(data.tasks) : []; } catch (e) {}
        return { id: d.id, ...data, tasks } as Unit;
      });
      setUnits(dbUnits);
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'units'));

    // Listen to Patients
    const patientsQ = query(collection(db, 'users', activeUserId, 'patients'), where('userId', '==', activeUserId));
    const unsubPatients = onSnapshot(patientsQ, { includeMetadataChanges: true }, (snap) => {
      setPendingWrite('patients', snap.metadata.hasPendingWrites);
      const dbPatients = snap.docs.map(d => {
        const data = d.data();
        let tasks = [];
        try { tasks = data.tasks ? JSON.parse(data.tasks) : []; } catch (e) {}
        let notes = [];
        try { notes = data.notes ? JSON.parse(data.notes) : []; } catch (e) {}
        let medications = [];
        try { medications = data.medications ? JSON.parse(data.medications) : []; } catch (e) {}
        
        return {
          ...data,
          id: d.id,
          tasks,
          notes,
          medications
        } as Patient;
      });
      setPatients(dbPatients);
      setLoading(false);
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'patients'));
    
    return () => {
      unsubUnits();
      unsubPatients();
    }
  }, [user?.uid, user?.email, activeUserId]);

  const addPatient = (patient: Patient) => {
    if (!user || !activeUserId) return;
    const ref = collection(db, 'users', activeUserId, 'patients');
    addDoc(ref, {
      userId: activeUserId,
      unitId: patient.unitId || '',
      name: patient.name,
      dob: patient.dob,
      age: patient.age,
      mrn: patient.mrn,
      admissionDate: patient.admissionDate || new Date().toISOString().split('T')[0],
      isDischarged: patient.isDischarged || false,
      diagnosis: patient.diagnosis || '',
      physician: patient.physician || '',
      codeStatus: patient.codeStatus || 'Full Code',
      oxygenationStatus: patient.oxygenationStatus || 'Room Air',
      status: patient.status || 'Stable',
      bedNumber: patient.bedNumber || '',
      history: patient.history || '',
      consultants: patient.consultants || '',
      nurse: patient.nurse || '',
      tasks: JSON.stringify(patient.tasks || []),
      notes: JSON.stringify(patient.notes || []),
      medications: JSON.stringify(patient.medications || []),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    }).catch(err => {
      console.warn("Background sync error (addPatient):", err);
    });
  };

  const updatePatient = (patient: Patient) => {
     if (!user || !activeUserId) return;
     const ref = doc(db, 'users', activeUserId, 'patients', patient.id);
     updateDoc(ref, {
       unitId: patient.unitId || '',
       name: patient.name,
       dob: patient.dob,
       age: patient.age,
       mrn: patient.mrn,
       admissionDate: patient.admissionDate || new Date().toISOString().split('T')[0],
       isDischarged: patient.isDischarged || false,
       diagnosis: patient.diagnosis || '',
       physician: patient.physician || '',
       codeStatus: patient.codeStatus || 'Full Code',
       oxygenationStatus: patient.oxygenationStatus || 'Room Air',
       status: patient.status || 'Stable',
       bedNumber: patient.bedNumber || '',
       history: patient.history || '',
       consultants: patient.consultants || '',
       nurse: patient.nurse || '',
       tasks: JSON.stringify(patient.tasks || []),
       notes: JSON.stringify(patient.notes || []),
       medications: JSON.stringify(patient.medications || []),
       updatedAt: serverTimestamp()
     }).catch(err => {
         console.warn("Background sync error (updatePatient):", err);
     });
  };

  const deletePatient = (id: string) => {
     if (!user || !activeUserId) return;
     deleteDoc(doc(db, 'users', activeUserId, 'patients', id)).catch(err => {
       console.warn("Background sync error (deletePatient):", err);
     });
  };

  const addUnit = (unit: Unit) => {
    if (!user || !activeUserId) return;
    const ref = collection(db, 'users', activeUserId, 'units');
    setDoc(doc(ref, unit.id), {
      userId: activeUserId,
      name: unit.name,
      totalBeds: unit.totalBeds,
      tasks: JSON.stringify(unit.tasks || []),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    }).catch(err => {
      console.warn("Background sync error (addUnit):", err);
    });
  };

  const updateUnit = (unit: Unit) => {
    if (!user || !activeUserId) return;
    updateDoc(doc(db, 'users', activeUserId, 'units', unit.id), {
      name: unit.name,
      totalBeds: unit.totalBeds,
      tasks: JSON.stringify(unit.tasks || []),
      updatedAt: serverTimestamp()
    }).catch(err => {
      console.warn("Background sync error (updateUnit):", err);
    });
  };

  const deleteUnit = (id: string) => {
    if (!user || !activeUserId) return;
    deleteDoc(doc(db, 'users', activeUserId, 'units', id)).catch(err => {
      console.warn("Background sync error (deleteUnit):", err);
    });
  };

  if (loading) return <div className="h-screen flex items-center justify-center">Loading...</div>;
  if (!user) return <Login />;

  return (
    <DataContext.Provider value={{ user, activeUserId, setActiveUserId, availableShares, units, patients, addPatient, updatePatient, deletePatient, addUnit, updateUnit, deleteUnit, hasPendingWrites }}>
      {children}
    </DataContext.Provider>
  );
};

