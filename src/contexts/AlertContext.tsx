"use client";

import React, { createContext, useContext, useState, ReactNode } from "react";
import Alert from "@/components/Alert";

interface AlertContextType {
  showSuccess: (message: string) => void;
  showError: (message: string) => void;
  showInfo: (message: string) => void;
  showWarning: (message: string) => void;
}

const AlertContext = createContext<AlertContextType | undefined>(undefined);

export const useAlerts = () => {
  const context = useContext(AlertContext);
  if (!context) {
    throw new Error("useAlerts must be used within an AlertProvider");
  }
  return context;
};

interface Alert {
  id: number;
  message: string;
  type: "success" | "error" | "info" | "warning";
}

export const AlertProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [nextId, setNextId] = useState(1);

  const showAlert = (message: string, type: "success" | "error" | "info" | "warning") => {
    const id = nextId;
    setNextId((prevId) => prevId + 1);
    setAlerts((prevAlerts) => [...prevAlerts, { id, message, type }]);
  };

  const removeAlert = (id: number) => {
    setAlerts((prevAlerts) => prevAlerts.filter((alert) => alert.id !== id));
  };

  const showSuccess = (message: string) => showAlert(message, "success");
  const showError = (message: string) => showAlert(message, "error");
  const showInfo = (message: string) => showAlert(message, "info");
  const showWarning = (message: string) => showAlert(message, "warning");

  return (
    <AlertContext.Provider value={{ showSuccess, showError, showInfo, showWarning }}>
      {children}
      <div className="fixed top-0 right-0 z-50 p-4 space-y-4">
        {alerts.map((alert) => (
          <Alert
            key={alert.id}
            message={alert.message}
            type={alert.type}
            onClose={() => removeAlert(alert.id)}
            duration={3000}
          />
        ))}
      </div>
    </AlertContext.Provider>
  );
};
