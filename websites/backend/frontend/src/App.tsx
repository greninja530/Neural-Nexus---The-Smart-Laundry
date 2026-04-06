import React, { createContext, useContext, useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useNavigate, Navigate } from 'react-router-dom';
import { WashingMachine, Settings, History, Info, Bell, MessageCircle, LogOut, ShieldCheck, UserCircle, Wrench, AlertTriangle, CheckCircle, Wallet, CreditCard, Sparkles, X, IndianRupee, Zap, Activity, Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import type { Role } from './contexts/AuthContext';

// --- UI Context for Notifications ---
type Notification = { id: string; message: string; read: boolean; time: Date; };
interface UIContextType {
  notifications: Notification[]; addNotification: (msg: string) => void; markAllRead: () => void; unreadCount: number;
}
const UIContext = createContext<UIContextType | undefined>(undefined);
const UIProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const addNotification = (msg: string) => { setNotifications(p => [{ id: Math.random().toString(), message: msg, read: false, time: new Date() }, ...p]); };
  const markAllRead = () => setNotifications(p => p.map(n => ({...n, read: true})));
  const unreadCount = notifications.filter(n => !n.read).length;
  return (<UIContext.Provider value={{ notifications, addNotification, markAllRead, unreadCount }}>{children}</UIContext.Provider>);
};

// --- Global Machine State Context ---
export const defaultMachines = Array.from({ length: 9 }, (_, i) => ({
  id: i + 1, number: `0${i + 1}`, status: i === 2 ? 'FAULTY' : 'AVAILABLE', is_faulty: i === 2, timeLeft: null as number | null, customDesc: '', powerDrawWatts: 0, timeInUseSeconds: 0, subs: false
}));
interface AppStateType {
  machines: any[]; setMachines: React.Dispatch<React.SetStateAction<any[]>>;
  walletBalance: number; setWalletBalance: React.Dispatch<React.SetStateAction<number>>;
}
const AppStateContext = createContext<AppStateType | undefined>(undefined);

// --- App Root ---
function App() {
  const [machines, setMachines] = useState<any[]>(defaultMachines);
  const [walletBalance, setWalletBalance] = useState<number>(0);

  return (
    <AuthProvider>
      <AppStateContext.Provider value={{ machines, setMachines, walletBalance, setWalletBalance }}>
        <UIProvider>
          <Router>
            <div className="min-h-screen bg-slate-950 text-slate-200 font-sans selection:bg-brand-500/30 font-medium">
              <ConditionalNavBar />
              <main className="p-8 max-w-7xl mx-auto flex flex-col justify-center min-h-[calc(100vh-4rem)] lg:block">
                <Routes>
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/login/student" element={<LoginPage initialRole="STUDENT" />} />
                  <Route path="/login/admin" element={<LoginPage initialRole="ADMIN" />} />
                  <Route path="/dashboard" element={<ProtectedRoute allowed="STUDENT"><MachinesDashboard /></ProtectedRoute>} />
                  <Route path="/admin" element={<ProtectedRoute allowed="ADMIN"><AdminDashboard /></ProtectedRoute>} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </main>
            </div>
          </Router>
        </UIProvider>
      </AppStateContext.Provider>
    </AuthProvider>
  );
}

// --- Protected Route Helper ---
const ProtectedRoute = ({ children, allowed }: { children: React.ReactNode, allowed: Role }) => {
  const { role } = useAuth();
  if (role !== allowed) return <Navigate to="/" replace />;
  return <>{children}</>;
};

// --- Smart Navbar dependent on Authentication ---
function ConditionalNavBar() {
  const { role, logout } = useAuth();
  const { notifications, unreadCount, markAllRead, addNotification } = useContext(UIContext)!;
  const { walletBalance, setWalletBalance } = useContext(AppStateContext)!;

  const [showNotifs, setShowNotifs] = useState(false);
  const [showWallet, setShowWallet] = useState(false);
  
  // Wallet Top-Up State
  const [walletStep, setWalletStep] = useState<'SELECT_PROVIDER' | 'ENTER_AMOUNT' | 'PROCESSING'>('SELECT_PROVIDER');
  const [selectedProvider, setSelectedProvider] = useState<string | null>(null);
  const [topUpAmount, setTopUpAmount] = useState<string>('');
  
  const nav = useNavigate();

  if (!role) return null;

  const handleLogout = () => { logout(); nav('/'); };

  const handleProcessPayment = () => {
    const amount = parseInt(topUpAmount);
    if (isNaN(amount) || amount <= 0) return;
    
    // Construct URI based on selected Provider
    const merchantVpa = '6300977975@ybl';
    const merchantName = 'SpinSync';
    let upiUri = '';

    if (selectedProvider === 'PhonePe') {
       upiUri = `phonepe://pay?pa=${merchantVpa}&pn=${merchantName}&am=${amount}&cu=INR`;
    } else if (selectedProvider === 'Google Pay') {
       upiUri = `tez://upi/pay?pa=${merchantVpa}&pn=${merchantName}&am=${amount}&cu=INR`;
    } else if (selectedProvider === 'Paytm') {
       upiUri = `paytmmp://pay?pa=${merchantVpa}&pn=${merchantName}&am=${amount}&cu=INR`;
    } else {
       upiUri = `upi://pay?pa=${merchantVpa}&pn=${merchantName}&am=${amount}&cu=INR`;
    }

    setWalletStep('PROCESSING');

    // Execute the native OS redirect instantly
    window.location.href = upiUri;

    // For prototype simulation: We still add the wallet funds instantly 
    // because we do not have a real webhook backend verifying the transaction.
    setTimeout(() => {
      setWalletBalance(b => b + amount);
      addNotification(`Redirect to ${selectedProvider} dispatched. Received ₹${amount} simulated top-up.`);
      setShowWallet(false);
      setTimeout(() => { setWalletStep('SELECT_PROVIDER'); setTopUpAmount(''); setSelectedProvider(null); }, 500);
    }, 1200); 
  };

  return (
    <nav className="border-b border-white/10 bg-black/40 backdrop-blur-xl sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => nav(role === 'STUDENT' ? '/dashboard' : '/admin')}>
            <div className={`p-2 rounded-lg text-white shadow-lg ${role === 'ADMIN' ? 'bg-rose-500 shadow-rose-500/30' : 'bg-brand-500 shadow-brand-500/30'}`}>
              <WashingMachine size={24} />
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
              SpinSync {role === 'ADMIN' && <span className="text-rose-400 text-sm tracking-widest uppercase ml-2 border border-rose-500/30 px-2 py-0.5 rounded-full bg-rose-500/10">ROOT</span>}
            </span>
          </div>
          <div className="flex items-center gap-6 text-sm font-semibold text-slate-300">
             {role === 'STUDENT' && (
               <>
                 <button onClick={() => setShowWallet(true)} className="flex items-center gap-2 bg-slate-900 border border-white/10 text-white px-4 py-1.5 rounded-full shadow-lg hover:border-brand-500/50 hover:bg-brand-500/10 transition-all font-mono tracking-tight group">
                    <Wallet size={16} className="text-brand-400 group-hover:scale-110 transition-transform"/>
                    <span className="text-slate-400 font-sans text-xs uppercase tracking-wider mr-1">Bal</span> 
                    ₹{walletBalance}
                 </button>

                 <Link to="/dashboard" className="hover:text-white transition-colors flex items-center gap-2"><WashingMachine size={18} /> Room</Link>
                 
                 <div className="relative ml-2">
                   <button onClick={() => { setShowNotifs(!showNotifs); if(!showNotifs) markAllRead(); }} className="relative p-2 text-slate-300 hover:text-white transition-colors outline-none focus:outline-none">
                     <Bell size={20} />
                     {unreadCount > 0 && (
                       <span className="absolute top-1 right-2 flex h-2.5 w-2.5">
                         <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                         <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500 border-2 border-slate-900"></span>
                       </span>
                     )}
                   </button>
                   
                   <AnimatePresence>
                     {showNotifs && (
                       <motion.div initial={{ opacity: 0, y: 10, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: 0.95 }} className="absolute right-0 mt-3 w-80 bg-slate-900 border border-white/10 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.8)] rounded-2xl overflow-hidden z-50">
                         <div className="p-4 border-b border-white/10 bg-slate-800/50 flex justify-between items-center">
                           <h3 className="font-semibold text-white">Inbox</h3>
                           <button onClick={() => setShowNotifs(false)}><X size={16} className="text-slate-500 hover:text-white"/></button>
                         </div>
                         <div className="max-h-80 overflow-y-auto">
                           {notifications.length === 0 ? (
                             <div className="p-8 text-center text-slate-500 border-t border-white/5 bg-slate-900/50">
                                <Bell size={32} className="mx-auto mb-3 opacity-20"/>
                                <p>You're all caught up!</p>
                             </div>
                           ) : (
                             notifications.map((n, i) => (
                               <div key={i} className="p-4 border-b border-white/5 flex gap-3 hover:bg-white/5 transition-colors"><div className="p-2 bg-brand-500/20 text-brand-400 rounded-full h-8 w-8 flex items-center justify-center shrink-0"><Info size={16} /></div><div><p className="text-sm text-slate-200 leading-snug">{n.message}</p><span className="text-xs text-slate-500 mt-1.5 block font-medium">{n.time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span></div></div>
                             ))
                           )}
                         </div>
                       </motion.div>
                     )}
                   </AnimatePresence>
                 </div>
               </>
             )}
             <button onClick={handleLogout} className="flex items-center gap-2 text-rose-400 hover:text-rose-300 transition-colors ml-4"><LogOut size={18} /> Logout</button>
          </div>
        </div>
      </div>

      {/* WALLET TOP-UP MODAL - DYNAMIC GATEWAY */}
      <AnimatePresence>
        {showWallet && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
            <motion.div initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} className="bg-slate-900 border border-white/10 rounded-3xl w-full max-w-sm overflow-hidden shadow-[0_0_100px_rgba(99,102,241,0.2)] pb-4">
               
               <div className="px-6 py-5 flex items-center justify-between text-white border-b border-white/10">
                  <span className="font-bold tracking-tight text-lg">Top-Up Wallet</span>
                  <button onClick={() => setShowWallet(false)} className="hover:bg-white/10 p-1.5 rounded-full transition-colors"><X size={20}/></button>
               </div>

               {walletStep === 'SELECT_PROVIDER' && (
                  <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="p-8">
                     <p className="text-sm text-slate-400 mb-6 font-medium">Select a Payment Gateway</p>
                     <div className="space-y-4">
                        <button onClick={() => { setSelectedProvider('PhonePe'); setWalletStep('ENTER_AMOUNT'); }} className="w-full py-4 rounded-2xl bg-[#5f259f] border border-indigo-400/30 text-white font-bold hover:bg-[#6e2bba] transition-all flex items-center justify-center gap-3">
                           <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/7/71/PhonePe_Logo.svg/512px-PhonePe_Logo.svg.png?20230628100527" alt="PhonePe" className="h-5 brightness-0 invert" /> PhonePe
                        </button>
                        <button onClick={() => { setSelectedProvider('Google Pay'); setWalletStep('ENTER_AMOUNT'); }} className="w-full py-4 rounded-2xl bg-white border border-transparent text-slate-900 font-bold hover:bg-slate-200 transition-all flex items-center justify-center gap-3">
                           Google Pay
                        </button>
                        <button onClick={() => { setSelectedProvider('Paytm'); setWalletStep('ENTER_AMOUNT'); }} className="w-full py-4 rounded-2xl bg-[#00baf2] border border-[#00baf2]/30 text-white font-bold hover:bg-[#00a8de] transition-all flex items-center justify-center gap-3">
                           Paytm
                        </button>
                     </div>
                  </motion.div>
               )}

               {walletStep === 'ENTER_AMOUNT' && (
                  <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="p-8">
                     <p className="text-sm text-slate-400 mb-4 font-medium flex items-center justify-between">
                        <span>Enter amount to add via <strong>{selectedProvider}</strong></span>
                        <button onClick={() => setWalletStep('SELECT_PROVIDER')} className="text-brand-400 hover:text-white text-xs">Back</button>
                     </p>
                     
                     <div className="relative mb-6">
                        <span className="absolute left-6 top-1/2 -translate-y-1/2 text-2xl text-slate-500 font-mono">₹</span>
                        <input 
                           type="number" 
                           value={topUpAmount}
                           onChange={(e) => setTopUpAmount(e.target.value)}
                           className="w-full bg-slate-950 border border-white/20 rounded-2xl py-6 pl-12 pr-6 text-4xl font-mono text-white tracking-widest focus:outline-none focus:border-brand-500"
                           placeholder="0"
                           autoFocus
                        />
                     </div>

                     <div className="flex gap-2 mb-8">
                        {[50, 100, 500].map(amt => (
                           <button key={amt} onClick={() => setTopUpAmount(amt.toString())} className="flex-1 py-2 bg-white/5 hover:bg-white/10 rounded-xl text-slate-300 font-mono text-sm border border-white/10 transition-colors">
                              +₹{amt}
                           </button>
                        ))}
                     </div>

                     <button 
                        onClick={handleProcessPayment} 
                        disabled={!topUpAmount || parseInt(topUpAmount) <= 0}
                        className={`w-full py-4 rounded-2xl font-bold flex justify-center transition-all ${(!topUpAmount || parseInt(topUpAmount) <= 0) ? 'bg-white/5 text-slate-500 cursor-not-allowed' : 'bg-brand-600 text-white hover:bg-brand-500 shadow-lg shadow-brand-600/30'}`}
                     >
                        Proceed to Pay
                     </button>
                  </motion.div>
               )}

               {walletStep === 'PROCESSING' && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-12 flex flex-col items-center justify-center text-center">
                     <div className="w-16 h-16 border-4 border-brand-500/20 border-t-brand-500 rounded-full animate-spin mb-6"></div>
                     <h3 className="text-xl font-bold text-white mb-2">Connecting to {selectedProvider}</h3>
                     <p className="text-slate-400 text-sm">Please do not close this window...</p>
                  </motion.div>
               )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}

// --- 1. Landing Page ---
// Rest of the Code (Landing and Login) untouched functionally
function LandingPage() {
  const nav = useNavigate();
  return (
    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center justify-center text-center">
      <div className="mb-10 p-5 bg-gradient-to-br from-brand-400 to-brand-600 rounded-3xl text-white shadow-2xl shadow-brand-500/30 inline-block"><WashingMachine size={56} /></div>
      <h1 className="text-6xl font-extrabold text-white tracking-tighter mb-4 decoration-brand-500 underline-offset-8">SpinSync <span className="text-brand-500">OS</span></h1>
      <p className="text-xl text-slate-400 mb-16 max-w-lg mx-auto leading-relaxed">The unified digital smart laundry orchestration platform. Tap your designated domain below.</p>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 w-full max-w-3xl">
        <div onClick={() => nav('/login/student')} className="group p-8 rounded-3xl bg-slate-900 border border-white/5 hover:border-brand-500/50 hover:bg-brand-500/5 transition-all text-left cursor-pointer flex flex-col justify-between min-h-[220px]">
          <div className="p-4 bg-brand-500/10 text-brand-400 rounded-2xl w-fit group-hover:-translate-y-1 transition-transform"><UserCircle size={32} /></div>
          <div><h2 className="text-2xl font-bold text-white mb-2">Student</h2><p className="text-slate-400 text-sm">Book machines, manage wallet, and monitor timers.</p></div>
        </div>
        <div onClick={() => nav('/login/admin')} className="group p-8 rounded-3xl bg-slate-900 border border-white/5 hover:border-rose-500/50 hover:bg-rose-500/5 transition-all text-left cursor-pointer flex flex-col justify-between min-h-[220px]">
          <div className="p-4 bg-rose-500/10 text-rose-400 rounded-2xl w-fit group-hover:-translate-y-1 transition-transform"><ShieldCheck size={32} /></div>
          <div><h2 className="text-2xl font-bold text-white mb-2">Administrator</h2><p className="text-slate-400 text-sm">Resolve faults, evict abandoned machines, and manage.</p></div>
        </div>
      </div>
    </motion.div>
  );
}

function LoginPage({ initialRole }: { initialRole: Role }) {
  const { login } = useAuth();
  const nav = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError('');
    const success = await login(username, password, initialRole);
    setLoading(false);
    if (success) { nav(initialRole === 'STUDENT' ? '/dashboard' : '/admin'); } 
    else { setError('Invalid credentials supplied.'); }
  };

  const isStudent = initialRole === 'STUDENT';

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center">
      <div className={`p-5 rounded-3xl mb-8 shadow-xl ${isStudent ? 'bg-brand-500 text-white shadow-brand-500/30' : 'bg-rose-500 text-white shadow-rose-500/30'}`}>
        {isStudent ? <UserCircle size={48} strokeWidth={1.5} /> : <ShieldCheck size={48} strokeWidth={1.5} />}
      </div>
      <h1 className="text-3xl font-bold text-white mb-8 tracking-tight">{isStudent ? 'Student Authentication' : 'Secure Console'}</h1>
      
      <form onSubmit={handleSubmit} className="w-full max-w-xs space-y-4">
        {error && <div className="p-3 bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded-xl text-center text-sm font-semibold">{error}</div>}
        <input type="text" value={username} onChange={e=>setUsername(e.target.value)} placeholder="Email / Domain ID" required className="w-full bg-slate-900 border border-white/10 rounded-2xl p-4 text-white placeholder-slate-500 focus:outline-none focus:border-brand-500 focus:bg-slate-800 transition-colors font-medium" />
        <input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Password" required className="w-full bg-slate-900 border border-white/10 rounded-2xl p-4 text-white placeholder-slate-500 focus:outline-none focus:border-brand-500 focus:bg-slate-800 transition-colors font-medium" />
        <button disabled={loading} className={`w-full py-4 mt-2 rounded-2xl font-bold text-white transition-all shadow-lg ${loading ? 'opacity-50' : 'hover:-translate-y-0.5'} ${isStudent ? 'bg-brand-600 hover:bg-brand-500 hover:shadow-brand-500/30' : 'bg-rose-600 hover:bg-rose-500 hover:shadow-rose-500/30'}`}>
          {loading ? 'Authenticating...' : 'Commence Session'}
        </button>
      </form>
      
      <div className="mt-12 text-center text-sm text-slate-500 opacity-60 hover:opacity-100 transition-opacity">
        <p className="mb-2">Mock Database Seeds</p>
        <div className="font-mono bg-white/5 p-4 rounded-xl border border-white/10 inline-block text-left">
          {isStudent ? <><span className="text-brand-300">student1@dorm.in</span> <br/><span className="text-slate-200">test123</span></> 
                     : <><span className="text-rose-300">admin@dorm.in</span> <br/><span className="text-slate-200">admin123</span></>}
        </div>
      </div>
    </motion.div>
  );
}

// --- 3. Student Dashboard ---
function MachinesDashboard() {
  const { addNotification } = useContext(UIContext)!;
  const { machines, setMachines, walletBalance, setWalletBalance } = useContext(AppStateContext)!;
  
  // Intercept Reservation Modal State
  const [targetMachine, setTargetMachine] = useState<string | null>(null);
  
  useEffect(() => {
    const timer = setInterval(() => {
      setMachines(prev => {
        let changed = false;
        const next = prev.map(m => {
          let updatedM = { ...m };

          // 15 Min Reservation Hold Logic
          if (updatedM.status === 'RESERVED' && updatedM.timeLeft !== null) {
              changed = true;
              updatedM.timeLeft -= 1;
              if (updatedM.timeLeft <= 0) {
                 addNotification(`Reservation expired for Machine ${updatedM.number}. Slot released.`);
                 updatedM.status = 'AVAILABLE';
                 updatedM.timeLeft = null;
                 updatedM.customDesc = '';
                 
                 // If someone was subscribed to notify:
                 if (updatedM.subs) {
                    addNotification(`BELL: Machine ${updatedM.number} is now Available again!`);
                    updatedM.subs = false;
                 }
              }
          }

          // Active Wash Anomaly Logic
          if (updatedM.status === 'IN_USE' && updatedM.timeLeft !== null && updatedM.timeLeft > 0) {
            changed = true;
            updatedM.timeLeft -= 1;
            updatedM.timeInUseSeconds += 1;
            
            // Power Draw Telemetry Simulation:
            if (updatedM.timeInUseSeconds % 5 !== 0) {
               updatedM.powerDrawWatts = Math.floor(Math.random() * 250) + 400; // 400-650W Base Draw
            }

            // Fault Detection (3 hr simulation constraint) -> Triggers if running longer than 10800 secs.
            // Accelerated for testing: If we manually simulate the glitch, trigger it!
            if (updatedM.timeInUseSeconds > 10800) {
               addNotification(`SYSTEM CRITICAL: Machine ${updatedM.number} ran continuously for > 3 hours. Automatic shutdown initiated.`);
               updatedM.status = 'FAULTY';
               updatedM.is_faulty = true;
               updatedM.powerDrawWatts = 0;
            }

            // Normal Expiration
            if (updatedM.timeLeft === 0) {
              addNotification(`Your wash is done, please collect in 10 mins.`);
              updatedM.status = 'FINISHED';
              updatedM.powerDrawWatts = 0;
              
              if (updatedM.subs) {
                 addNotification(`BELL: Machine ${updatedM.number} has just finished its wash cycle!`);
                 updatedM.subs = false; // consume sub
              }
            }
          }
          return updatedM;
        });
        return changed ? next : prev;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [addNotification, setMachines]);

  // Transaction Handler
  const handlePurchase = (machineNum: string, cost: number, minutes: number, washTitle: string) => {
    if (walletBalance < cost && cost > 0) {
       addNotification(`Insufficient wallet balance. Please top-up via gateways.`);
       return; 
    }
    setWalletBalance(b => b - cost);
    setMachines(prev => prev.map(m => m.number === machineNum ? { ...m, status: cost === 0 ? 'RESERVED' : 'IN_USE', timeLeft: minutes * 60, customDesc: washTitle, timeInUseSeconds: 0, powerDrawWatts: cost === 0 ? 0 : 450 } : m));
    if (cost > 0) { addNotification(`Successfully purchased: ${washTitle}. ₹${cost} deducted from wallet.`); }
    else { addNotification(`Machine ${machineNum} reserved! You have 15 minutes to reach the room.`); }
    setTargetMachine(null);
  };

  const handleNudge = (machineNumber: string) => addNotification(`Anonymous nudge sent to user of Machine ${machineNumber}!`);
  
  const handleReportFault = (machineNumber: string) => {
     addNotification(`Hardware Fault reported on Machine ${machineNumber}. Alerting Administration.`);
     setMachines(p => p.map(m => m.number === machineNumber ? { ...m, status: 'FAULTY', is_faulty: true } : m));
  };

  const handleAddSub = (machineNumber: string) => {
     setMachines(p => p.map(m => m.number === machineNumber ? { ...m, subs: true } : m));
     addNotification(`You will be notified when Machine ${machineNumber} becomes free.`);
  };

  const simulateAnomaly = (machineNumber: string) => {
     setMachines(p => p.map(m => m.number === machineNumber ? { ...m, timeInUseSeconds: 10801 } : m));
  };


  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 mt-[-4rem] lg:mt-0 relative">
      <header>
        <h1 className="text-4xl font-extrabold text-white tracking-tighter">Active Floor</h1>
        <p className="text-slate-400 mt-2 text-lg">Select an available rig to configure your wash cycle payment.</p>
      </header>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {machines.map((m) => {
           let badgeColor = 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
           if (m.status === 'IN_USE') badgeColor = 'bg-brand-500/10 text-brand-400 border-brand-500/20';
           if (m.status === 'RESERVED') badgeColor = 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20';
           if (m.status === 'FINISHED') badgeColor = 'bg-amber-500/10 text-amber-500 border-amber-500/20';
           if (m.status === 'FAULTY' || m.is_faulty) badgeColor = 'bg-rose-500/10 text-rose-400 border-rose-500/20';

           return (
          <div key={m.id} className={`p-6 rounded-3xl bg-slate-900 border border-white/5 hover:border-white/10 hover:bg-slate-800/50 transition-all shadow-xl ${(m.status === 'FAULTY' || m.is_faulty) && 'opacity-60 saturate-50'}`}>
            <div className="flex justify-between items-start mb-6">
              <div className={`p-4 rounded-2xl ${m.status === 'IN_USE' ? 'bg-gradient-to-br from-brand-400 to-brand-600 text-white shadow-lg shadow-brand-500/40' : m.status === 'RESERVED' ? 'bg-indigo-500/20 text-indigo-400' : m.status === 'FAULTY' ? 'bg-rose-500/10 text-rose-500' : 'bg-brand-500/10 text-brand-400'} transition-all`}>
                <WashingMachine size={32} className={m.status === 'IN_USE' ? 'animate-pulse' : ''} strokeWidth={1.5} />
              </div>
              <span className={`px-3 py-1 rounded-full text-[10px] font-bold border tracking-widest ${badgeColor}`}>
                {m.status.replace('_', ' ')}
              </span>
            </div>
            
            <h3 className="text-xl font-bold text-white tracking-tight">Machine {m.number}</h3>
            <p className="text-sm text-slate-400 mb-6 font-medium h-10">{m.status === 'FAULTY' ? 'Hardware Failure Reported' : m.customDesc || 'Rig Ready for Queue'}</p>
            
            {m.status === 'AVAILABLE' && (
              <div className="space-y-3">
                 <button onClick={() => setTargetMachine(m.number)} className="w-full py-3.5 rounded-2xl bg-white/5 text-white font-bold transition-all border border-brand-500/30 hover:bg-brand-600 hover:border-brand-500 shadow-lg group flex items-center justify-center gap-2">
                   Configure Wash <Sparkles size={16} className="text-brand-400 group-hover:text-amber-300"/>
                 </button>
                 <button onClick={() => handleReportFault(m.number)} className="w-full text-xs text-slate-500 hover:text-rose-400 flex justify-center items-center gap-1 font-bold"><Wrench size={12}/> Report Hardware Issue</button>
              </div>
            )}
            
            {m.status === 'IN_USE' && m.timeLeft !== null && (
              <div className="space-y-3">
                 <button disabled className="w-full py-3.5 rounded-2xl bg-slate-950/50 border border-brand-500/40 text-brand-400 font-extrabold font-mono tracking-widest flex items-center justify-center gap-3 text-lg inset-shadow-sm">
                    <span className="relative flex h-3 w-3">
                     <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-400 opacity-75"></span><span className="relative inline-flex rounded-full h-3 w-3 bg-brand-500"></span>
                   </span>
                   {Math.floor(m.timeLeft / 60).toString().padStart(2, '0')}:{(m.timeLeft % 60).toString().padStart(2, '0')}
                 </button>
                 <div className="flex justify-between items-center bg-black/40 border border-white/5 px-4 py-2 rounded-xl">
                    <div className="flex flex-col"><span className="text-[10px] text-slate-500 uppercase font-bold tracking-widest">Power Draw</span><span className="font-mono text-emerald-400 text-sm font-bold flex items-center gap-1"><Activity size={12}/> {m.powerDrawWatts}W</span></div>
                    <button onClick={() => handleAddSub(m.number)} disabled={m.subs} className={`${m.subs ? 'text-brand-300' : 'text-slate-400 hover:text-white'} flex items-center gap-1 text-xs font-bold transition-colors`}><Bell size={14}/> {m.subs ? 'Subscribed' : 'Notify Me'}</button>
                 </div>
                 <button onClick={() => simulateAnomaly(m.number)} className="w-full text-[10px] text-slate-600 hover:text-rose-400 font-bold tracking-widest uppercase mt-2">Test 3-Hr Safety Glitch</button>
              </div>
            )}

            {m.status === 'RESERVED' && m.timeLeft !== null && (
              <div className="space-y-3">
                 <button disabled className="w-full py-3.5 rounded-2xl bg-slate-950/50 border border-indigo-500/40 text-indigo-400 font-extrabold font-mono tracking-widest flex items-center justify-center gap-3 text-lg inset-shadow-sm">
                   {Math.floor(m.timeLeft / 60).toString().padStart(2, '0')}:{(m.timeLeft % 60).toString().padStart(2, '0')}
                 </button>
                 <button onClick={() => setTargetMachine(m.number)} className="w-full py-2.5 rounded-xl bg-indigo-600 text-white font-bold shadow-lg">Start Wash Cycle</button>
              </div>
            )}
            
            {m.status === 'FINISHED' && (
              <button onClick={() => handleNudge(m.number)} className="w-full py-3.5 rounded-2xl bg-rose-500/10 hover:bg-rose-600 text-rose-400 hover:text-white border border-rose-500/20 font-bold transition-all flex items-center justify-center gap-2 group/nudge shadow-lg shadow-rose-500/0 hover:shadow-rose-500/20">
                <MessageCircle size={20} className="group-hover/nudge:scale-110 transition-transform" strokeWidth={1.5}/> Send Nudge
              </button>
            )}
            
            {m.status === 'FAULTY' && (
              <button disabled className="w-full py-3.5 rounded-2xl bg-black/20 border border-white/5 text-slate-500 font-bold cursor-not-allowed flex items-center justify-center gap-2">
                <Wrench size={18}/> Out of Service
              </button>
            )}
          </div>
        )})}
      </div>

      {/* RESERVATION TIER UPSELL MODAL */}
      <AnimatePresence>
         {targetMachine && (
           <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
              <motion.div initial={{ scale: 0.95, y: 30 }} animate={{ scale: 1, y: 0 }} className="bg-slate-900 border border-white/10 rounded-3xl w-full max-w-3xl overflow-hidden shadow-2xl relative">
                 
                 <div className="absolute top-6 right-6">
                    <button onClick={() => setTargetMachine(null)} className="p-2 bg-white/5 hover:bg-white/10 rounded-full text-slate-400 transition-colors"><X size={20}/></button>
                 </div>

                 <div className="p-10 pb-6 border-b border-white/5">
                    <h2 className="text-3xl font-extrabold text-white tracking-tighter mb-2">Configure M{targetMachine} Payload</h2>
                    <p className="text-slate-400 max-w-sm leading-relaxed">Select the volume category for your laundry. Fees are deducted transparently from your wallet.</p>
                 </div>

                 <div className="p-8 bg-slate-950/20">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                       
                       {/* Tier 0: 15 Min Hold */}
                       <div className="p-6 rounded-3xl border border-white/10 bg-slate-900 flex flex-col justify-between hover:border-indigo-500/50 transition-colors group">
                          <div>
                            <div className="p-3 bg-white/5 rounded-xl w-fit mb-4 text-slate-300"><Clock size={24}/></div>
                            <h3 className="text-2xl font-bold text-white mb-2">Reserve Slot</h3>
                            <p className="text-slate-400 text-sm mb-6 font-medium">Binds the machine exclusively to you whilst you carry your basket.</p>
                            
                            <div className="flex items-center gap-2 mb-6">
                               <div className="px-3 py-1 bg-indigo-500/10 text-indigo-400 rounded-full text-xs font-bold font-mono tracking-widest">15 MINS HOLD</div>
                            </div>
                          </div>
                          
                          <button 
                            onClick={() => handlePurchase(targetMachine, 0, 15, 'Reserved Hold')}
                            className="w-full py-4 rounded-2xl font-bold text-white flex justify-between px-6 transition-all bg-white/5 hover:bg-indigo-600 hover:shadow-[0_0_20px_rgba(79,70,229,0.4)] border border-indigo-500/20">
                            Hold <span className="font-mono">FREE</span>
                          </button>
                       </div>

                       {/* Tier 1: 28 Mins */}
                       <div className="p-6 rounded-3xl border border-white/10 bg-slate-900 flex flex-col justify-between hover:border-brand-500/50 transition-colors group">
                          <div>
                            <div className="p-3 bg-white/5 rounded-xl w-fit mb-4 text-slate-300"><WashingMachine size={24}/></div>
                            <h3 className="text-2xl font-bold text-white mb-2">Express Wash</h3>
                            <p className="text-slate-400 text-sm mb-6 font-medium">Perfect for a small basket of t-shirts and daily wear. Extracts moisture gently.</p>
                            
                            <div className="flex items-center gap-2 mb-6">
                               <div className="px-3 py-1 bg-brand-500/10 text-brand-400 rounded-full text-xs font-bold font-mono tracking-widest"><Zap size={10} className="inline mr-1"/>28 MINS</div>
                            </div>
                          </div>
                          
                          <button 
                            onClick={() => handlePurchase(targetMachine, 25, 28, 'Express Wash (28m)')}
                            className={`w-full py-4 rounded-2xl font-bold text-white flex justify-between px-6 transition-all ${walletBalance >= 25 ? 'bg-white/10 hover:bg-brand-600 hover:shadow-[0_0_20px_rgba(124,58,237,0.4)] border border-brand-500/30' : 'bg-rose-500/10 text-rose-400 border border-rose-500/30 line-through cursor-not-allowed'}`}>
                            {walletBalance < 25 ? 'Insufficient' : 'Pay'} <span className="font-mono">₹25</span>
                          </button>
                       </div>

                       {/* Tier 2: 40 Mins */}
                       <div className="p-6 rounded-3xl border border-amber-500/30 bg-gradient-to-b from-amber-500/5 to-slate-900 flex flex-col justify-between relative overflow-hidden group hover:border-amber-500/60 transition-colors">
                          <div className="absolute top-0 right-0 bg-amber-500 text-[10px] uppercase font-bold text-black px-4 py-1 rounded-bl-xl tracking-widest">Premium</div>
                          <div>
                            <div className="p-3 bg-amber-500/10 text-amber-500 rounded-xl w-fit mb-4"><Sparkles size={24}/></div>
                            <h3 className="text-2xl font-bold text-white mb-2">Deep Clean</h3>
                            <p className="text-slate-400 text-sm mb-6 font-medium">Engineered for heavy loads or highly soiled items. Deep extraction.</p>
                            
                            <div className="flex items-center gap-2 mb-6">
                               <div className="px-3 py-1 bg-amber-500/10 text-amber-400 rounded-full text-xs font-bold font-mono tracking-widest"><AlertTriangle size={10} className="inline mr-1"/>40 MINS</div>
                            </div>
                          </div>

                          <button 
                            onClick={() => handlePurchase(targetMachine, 49, 40, 'Deep Clean (40m)')}
                            className={`w-full py-4 rounded-2xl font-bold transition-all flex justify-between px-3 shadow-xl ${walletBalance >= 49 ? 'bg-amber-500 text-black hover:bg-amber-400 hover:shadow-amber-500/30' : 'bg-rose-500/10 text-rose-400 border border-rose-500/30 line-through cursor-not-allowed'}`}>
                            {walletBalance < 49 ? 'Insufficient' : 'Pay'} <span className="font-mono opacity-80">₹49</span>
                          </button>
                       </div>

                    </div>
                 </div>
              </motion.div>
           </motion.div>
         )}
      </AnimatePresence>
    </motion.div>
  );
}

// --- 4. Admin Dashboard ---
function AdminDashboard() {
  const { machines, setMachines } = useContext(AppStateContext)!;

  const faultyMachines = machines.filter(m => m.status === 'FAULTY' || m.is_faulty);
  const overusedMachines = machines.filter(m => m.status === 'FINISHED');

  const handleRepair = (machineNumber: string) => { setMachines(p => p.map(m => m.number === machineNumber ? { ...m, status: 'AVAILABLE', is_faulty: false, timeInUseSeconds: 0 } : m)); };
  const handleClear = (machineNumber: string) => { setMachines(p => p.map(m => m.number === machineNumber ? { ...m, status: 'AVAILABLE', timeLeft: null, customDesc: '', timeInUseSeconds: 0 } : m));  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-[-4rem] lg:mt-0">
      <h1 className="text-4xl font-extrabold text-white tracking-tighter flex items-center gap-4 mb-2">
         <ShieldCheck className="text-rose-500 bg-rose-500/10 p-2 rounded-2xl" size={48}/> System Administration
      </h1>
      <p className="text-slate-400 mt-2 text-lg">Manage infrastructure, resolve telemetry anomalies, and clear sessions.</p>
      
      {/* Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mt-10">
         <div className="bg-slate-900 border border-white/10 p-6 rounded-3xl flex items-center justify-between">
            <div><p className="text-sm text-slate-400 uppercase tracking-widest font-bold mb-1">Active Washes</p><p className="text-5xl font-extrabold text-white tracking-tighter">{machines.filter(m=>m.status==='IN_USE').length}</p></div>
            <div className="p-4 bg-brand-500/10 text-brand-400 rounded-2xl"><WashingMachine size={32}/></div>
         </div>
         <div className="bg-slate-900 border border-white/10 p-6 rounded-3xl flex items-center justify-between">
            <div><p className="text-sm text-slate-400 uppercase tracking-widest font-bold mb-1">Faulty Units</p><p className="text-5xl font-extrabold text-white tracking-tighter">{faultyMachines.length}</p></div>
            <div className="p-4 bg-rose-500/10 text-rose-400 rounded-2xl"><AlertTriangle size={32}/></div>
         </div>
         <div className="bg-slate-900 border border-white/10 p-6 rounded-3xl flex items-center justify-between">
            <div><p className="text-sm text-slate-400 uppercase tracking-widest font-bold mb-1">Idle Machines</p><p className="text-5xl font-extrabold text-white tracking-tighter">{overusedMachines.length}</p></div>
            <div className="p-4 bg-amber-500/10 text-amber-500 rounded-2xl"><MessageCircle size={32}/></div>
         </div>
         <div className="bg-slate-900 border border-indigo-500/30 p-6 rounded-3xl flex items-center justify-between shadow-[0_0_15px_rgba(79,70,229,0.1)]">
            <div><p className="text-sm text-indigo-400 uppercase tracking-widest font-bold mb-1">Utilization</p><p className="text-3xl font-extrabold text-white tracking-tighter">{(machines.filter(m=>m.status !== 'AVAILABLE').length / machines.length * 100).toFixed(0)}% Utilized</p><p className="text-xs text-slate-500 mt-1 font-medium tracking-tight">System bottleneck detected. Deploy +2 units.</p></div>
            <div className="p-4 bg-indigo-500/10 text-indigo-400 rounded-2xl"><Activity size={32}/></div>
         </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-12">
         {/* Faulty Machines Panel */}
         <div>
            <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3"><Wrench size={24} className="text-rose-400"/> Maintenance Required</h2>
            {faultyMachines.length === 0 ? (
               <div className="p-10 border border-white/5 bg-white/5 border-dashed rounded-3xl text-center text-slate-500 flex flex-col items-center justify-center">
                  <CheckCircle size={40} className="mb-4 text-emerald-500/40" /> All hardware operating cleanly.
               </div>
            ) : (
               <div className="space-y-4">
                  {faultyMachines.map(m => (
                     <div key={m.id} className="bg-rose-500/5 border border-rose-500/20 p-6 rounded-3xl flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                        <div>
                           <div className="flex gap-3 mb-2 items-center"><span className="text-rose-400 font-extrabold text-xl">M{m.number}</span> <span className="bg-rose-500/20 text-rose-300 text-xs px-2 py-1 font-bold rounded uppercase">CRITICAL</span></div>
                           <p className="text-slate-400 text-sm font-medium">Automatic telemetry reported hardware fault. Action required.</p>
                        </div>
                        <button onClick={() => handleRepair(m.number)} className="w-full sm:w-auto px-6 py-3 bg-emerald-600 hover:bg-emerald-500 transition-colors text-white rounded-xl text-sm font-bold shadow-[0_0_20px_rgba(5,150,105,0.4)]">Mark Fixed</button>
                     </div>
                  ))}
               </div>
            )}
         </div>

         {/* Overused Panel */}
         <div>
            <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3"><MessageCircle size={24} className="text-amber-400"/> Session Overuse</h2>
            {overusedMachines.length === 0 ? (
               <div className="p-10 border border-white/5 bg-white/5 border-dashed rounded-3xl text-center text-slate-500 flex flex-col items-center justify-center">
                  <CheckCircle size={40} className="mb-4 text-emerald-500/40" /> All active queues flowing gracefully.
               </div>
            ) : (
               <div className="space-y-4">
                  {overusedMachines.map(m => (
                     <div key={m.id} className="bg-amber-500/5 border border-amber-500/20 p-6 rounded-3xl flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                        <div>
                           <div className="flex gap-3 mb-2 items-center"><span className="text-amber-400 font-extrabold text-xl">M{m.number}</span> <span className="bg-amber-500/20 text-amber-300 text-xs px-2 py-1 font-bold rounded uppercase flex items-center gap-1"><Info size={12}/> IDLE</span></div>
                           <p className="text-slate-400 text-sm font-medium">Wash finished. Owner has not retrieved clothes.</p>
                        </div>
                        <button onClick={() => handleClear(m.number)} className="w-full sm:w-auto px-6 py-3 bg-rose-600 hover:bg-rose-500 transition-colors text-white rounded-xl text-sm font-bold shadow-[0_0_20px_rgba(225,29,72,0.4)]">Force Release</button>
                     </div>
                  ))}
               </div>
            )}
         </div>
      </div>
    </motion.div>
  );
}

export default App;
