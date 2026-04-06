import React, { createContext, useContext, useState } from 'react';

export type Role = 'STUDENT' | 'ADMIN';

interface AuthContextType {
  token: string | null;
  role: Role | null;
  login: (username: string, pass: string, attemptRole: Role) => Promise<boolean>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(null);
  const [role, setRole] = useState<Role | null>(null);

  const login = async (username: string, pass: string, attemptRole: Role) => {
    // In our offline prototype, we simulate network and validate explicitly
    return new Promise<boolean>((resolve) => {
      setTimeout(() => {
        if (attemptRole === 'STUDENT' && username === 'student1@dorm.in' && pass === 'test123') {
          setToken('mock-student-token');
          setRole('STUDENT');
          resolve(true);
        } else if (attemptRole === 'ADMIN' && username === 'admin@dorm.in' && pass === 'admin123') {
          setToken('mock-admin-token');
          setRole('ADMIN');
          resolve(true);
        } else {
          resolve(false);
        }
      }, 600); 
    });
  };

  const logout = () => {
    setToken(null);
    setRole(null);
  };

  return (
    <AuthContext.Provider value={{ token, role, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
