export const formatDateTime = (dateString: string | number | Date) => {
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return String(dateString);
  return d.toLocaleString('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

export const formatDate = (dateString: string | number | Date) => {
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return String(dateString);
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

export const formatTime = (dateString: string | number | Date) => {
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return String(dateString);
  return d.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit'
  });
};

export const formatDob = (dob?: string) => {
  if (!dob || dob === 'Not set') return '';
  if (!dob.includes('-')) return dob;
  const [year, month, day] = dob.split('-');
  return `${day.padStart(2, '0')}/${month.padStart(2, '0')}/${year}`;
};

export const getDaysSinceAdmission = (ad?: string) => {
  if (!ad) return null;
  const admissionDate = new Date(ad);
  if (isNaN(admissionDate.getTime())) return null;
  
  const today = new Date();
  const adStart = Date.UTC(admissionDate.getFullYear(), admissionDate.getMonth(), admissionDate.getDate());
  const todayStart = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  
  const diffMs = todayStart - adStart;
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  
  return diffDays >= 0 ? diffDays : 0;
};
