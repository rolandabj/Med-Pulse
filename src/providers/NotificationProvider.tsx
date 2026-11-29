import React, { createContext, useContext, useState, ReactNode } from 'react';
import { Toaster, toast } from 'react-hot-toast';

interface NotificationContextType {
  notifyError: (message: string, error?: unknown) => void;
  notifySuccess: (message: string) => void;
}

const NotificationContext = createContext<NotificationContextType | null>(null);

export const useNotification = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotification must be used within a NotificationProvider');
  }
  return context;
};

export const NotificationProvider = ({ children }: { children: ReactNode }) => {
  const notifyError = (message: string, error?: unknown) => {
    console.error(message, error);
    toast.error(message);
  };

  const notifySuccess = (message: string) => {
    toast.success(message);
  };

  return (
    <NotificationContext.Provider value={{ notifyError, notifySuccess }}>
      {children}
      <Toaster position="top-right" />
    </NotificationContext.Provider>
  );
};
