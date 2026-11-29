import { Stethoscope } from 'lucide-react';
import { loginWithGoogle } from '../firebase';
import { toast } from 'react-hot-toast';
import { motion } from 'motion/react';

export function Login() {
  const handleLogin = async () => {
    try {
      await loginWithGoogle();
    } catch (e) {
      console.error(e);
      toast.error('Login failed. Please check your network connection.');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50/30 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Decorative background elements */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute -top-[10%] -left-[5%] w-[40%] h-[40%] bg-blue-400/5 rounded-full blur-[120px]" />
        <div className="absolute top-[60%] -right-[5%] w-[45%] h-[45%] bg-indigo-400/5 rounded-full blur-[120px]" />
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="sm:mx-auto sm:w-full sm:max-w-md relative z-10"
      >
        <div className="flex justify-center flex-col items-center gap-6">
          <div className="w-20 h-20 bg-white text-blue-600 rounded-3xl flex items-center justify-center shadow-xl shadow-blue-500/10 border border-blue-50 ring-8 ring-blue-50/50">
             <Stethoscope className="w-10 h-10" />
          </div>
          <div className="text-center space-y-2">
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
              Med Pulse
            </h2>
            <p className="text-slate-500 font-medium tracking-wide text-sm uppercase">
              Clinical Management Suite
            </p>
          </div>
        </div>
      </motion.div>

      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, delay: 0.1, ease: "easeOut" }}
        className="mt-10 sm:mx-auto sm:w-full sm:max-w-md relative z-10"
      >
        <div className="bg-white py-10 px-6 shadow-2xl shadow-slate-200/50 rounded-[2rem] sm:px-12 border border-slate-100 backdrop-blur-sm bg-white/80">
          <div className="mb-8 text-center">
            <p className="text-slate-600 text-sm leading-relaxed">
              Securely manage patient data, units and tasks with collaborative hospital handoffs.
            </p>
          </div>
          
          <button
            id="google-login-btn"
            onClick={handleLogin}
            className="w-full flex items-center justify-center py-4 px-6 border border-slate-200 rounded-2xl shadow-sm bg-white text-base font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-300 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all active:scale-[0.98] group"
          >
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google Logo" className="w-6 h-6 mr-4 group-hover:scale-110 transition-transform" />
            Continue with Google
          </button>
          
          <div className="mt-8 pt-6 border-t border-slate-100">
            <p className="text-center text-xs text-slate-400 font-medium italic">
              "Efficiency in care, Pulse on precision."
            </p>
          </div>
        </div>
      </motion.div>

      <motion.p 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1, delay: 0.5 }}
        className="mt-8 text-center text-xs text-slate-400"
      >
        Protected by enterprise-grade security
      </motion.p>
    </div>
  );
}
