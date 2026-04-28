import { Stethoscope } from 'lucide-react';
import { loginWithGoogle } from '../firebase';
import { toast } from 'react-hot-toast';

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
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center flex-col items-center gap-4">
          <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-2xl flex items-center justify-center shadow-inner">
             <Stethoscope className="w-8 h-8" />
          </div>
          <h2 className="text-center text-3xl font-extrabold text-slate-900">
            Sign in to Med Pulse
          </h2>
          <p className="text-center text-sm text-slate-600 max-w-sm">
            Please sign in with your Google account. You will be able to manage your patient data, units and tasks securely.
          </p>
        </div>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow rounded-2xl sm:px-10 border border-slate-100">
          <button
            onClick={handleLogin}
            className="w-full flex justify-center py-3 px-4 border border-slate-300 rounded-xl shadow-sm bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
          >
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google Logo" className="w-5 h-5 mr-3" />
            Sign in with Google
          </button>
        </div>
      </div>
    </div>
  );
}
