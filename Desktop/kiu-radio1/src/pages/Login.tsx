import { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { LogIn, GraduationCap, Mail, ShieldCheck, AlertCircle, UserPlus, User, Lock, Hash, Users } from 'lucide-react';

export default function Login() {
  const { signIn, signInWithRegNumber, register, loading } = useAuth();
  const navigate = useNavigate();
  const [isRegistering, setIsRegistering] = useState(false);
  
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('mode') === 'register') {
      setIsRegistering(true);
    }
  }, []);

  // Form states
  const [regNumber, setRegNumber] = useState('');
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [gender, setGender] = useState<'Male' | 'Female' | 'Other'>('Male');
  const [role, setRole] = useState<'student' | 'lecturer'>('student');
  
  const [error, setError] = useState('');

  const validatePassword = (pass: string) => {
    const hasUppercase = /[A-Z]/.test(pass);
    const hasLowercase = /[a-z]/.test(pass);
    const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(pass);
    const hasNumber = /[0-9]/.test(pass);
    return hasUppercase && hasLowercase && hasSpecial && hasNumber;
  };

  const handleRegLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (isRegistering) {
      if (!email || !regNumber || !password || !displayName) {
        setError('All fields are mandatory.');
        return;
      }
      if (!validatePassword(password)) {
        setError('Password must contain uppercase, lowercase, numbers, and special characters.');
        return;
      }
      
      try {
        await register({
          email,
          registrationNumber: regNumber,
          password,
          displayName,
          gender,
          role,
          photoURL: '',
          createdAt: new Date().toISOString(),
          status: role === 'student' ? 'active' : 'pending'
        });
        navigate('/dashboard');
      } catch (err: any) {
        setError(err.message || 'Registration failed. Please try again.');
      }
    } else {
      if (!regNumber.trim() || !password.trim()) {
        setError('Please enter both registration number and password.');
        return;
      }
      
      try {
        await signInWithRegNumber(regNumber, password);
        navigate('/dashboard');
      } catch (err: any) {
        console.error('Login error details:', err);
        if (err.code === 'auth/unauthorized-domain') {
          setError('This domain is not authorized in Firebase. Please add your Netlify URL to Authorized Domains in Firebase Console.');
        } else if (err.code === 'auth/operation-not-allowed') {
          setError('Anonymous login is not enabled. Please enable "Anonymous" provider in Firebase Authentication settings.');
        } else {
          setError(err.message || 'User not found or invalid credentials.');
        }
      }
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    try {
      await signIn();
      navigate('/dashboard');
    } catch (err: any) {
      const errorMessage = err.code ? `[${err.code}] ${err.message}` : err.message;
      setError(errorMessage || 'Failed to sign in with Google.');
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6 lg:space-y-8 bg-slate-900 border border-slate-800 p-6 lg:p-10 rounded-[2rem] lg:rounded-[3rem] shadow-2xl relative overflow-hidden">
        {/* Background Glow */}
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-emerald-600/20 blur-[100px] rounded-full"></div>
        <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-emerald-600/10 blur-[100px] rounded-full"></div>

        <div className="text-center space-y-3 lg:space-y-4 relative">
          <div className="w-16 h-16 lg:w-20 lg:h-20 bg-emerald-600 rounded-2xl lg:rounded-3xl flex items-center justify-center mx-auto shadow-xl shadow-emerald-900/20 rotate-3 hover:rotate-0 transition-transform duration-500">
            <GraduationCap size={32} className="text-white lg:hidden" />
            <GraduationCap size={40} className="text-white hidden lg:block" />
          </div>
          <h1 className="text-3xl lg:text-4xl font-bold text-white tracking-tight">KIU Portal</h1>
          <p className="text-slate-400 text-sm lg:text-base">{isRegistering ? 'Create your campus account' : 'Sign in to your campus account'}</p>
        </div>

        <div className="space-y-6 relative">
          {!isRegistering && (
            <>
              <button 
                onClick={handleGoogleLogin}
                disabled={loading}
                className="w-full flex items-center justify-center gap-3 bg-white hover:bg-slate-100 text-slate-900 py-4 rounded-2xl font-bold transition-all shadow-lg hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
              >
                <Mail size={20} />
                Sign in with School Email
              </button>

              <div className="flex items-center gap-4 text-slate-600">
                <div className="flex-1 h-px bg-slate-800"></div>
                <span className="text-xs font-bold uppercase tracking-widest">OR</span>
                <div className="flex-1 h-px bg-slate-800"></div>
              </div>
            </>
          )}

          {/* Registration / Login Form */}
          <form onSubmit={handleRegLogin} className="space-y-4">
            {isRegistering && (
              <>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Full Name</label>
                  <div className="relative">
                    <input 
                      required
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="John Doe"
                      className="w-full bg-slate-800 border border-slate-700 rounded-2xl px-5 py-4 text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                    />
                    <User className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-600" size={20} />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Email Address</label>
                  <div className="relative">
                    <input 
                      required
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="john@kiu.ac.ug"
                      className="w-full bg-slate-800 border border-slate-700 rounded-2xl px-5 py-4 text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                    />
                    <Mail className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-600" size={20} />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Gender</label>
                    <select 
                      value={gender}
                      onChange={(e) => setGender(e.target.value as any)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-2xl px-5 py-4 text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">I am a...</label>
                    <select 
                      value={role}
                      onChange={(e) => setRole(e.target.value as any)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-2xl px-5 py-4 text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                    >
                      <option value="student">Student</option>
                      <option value="lecturer">Lecturer</option>
                    </select>
                  </div>
                </div>
              </>
            )}

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Registration Number</label>
              <div className="relative">
                <input 
                  required
                  type="text"
                  value={regNumber}
                  onChange={(e) => setRegNumber(e.target.value)}
                  placeholder="e.g. 2026-04-001"
                  className="w-full bg-slate-800 border border-slate-700 rounded-2xl px-5 py-4 text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all placeholder:text-slate-600"
                />
                <Hash className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-600" size={20} />
              </div>
              <p className="text-[10px] text-slate-500 mt-1 ml-1">Format: YYYY-MM-XXX (e.g. 2026-04-001)</p>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Password</label>
              <div className="relative">
                <input 
                  required
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-800 border border-slate-700 rounded-2xl px-5 py-4 text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all placeholder:text-slate-600"
                />
                <Lock className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-600" size={20} />
              </div>
              {isRegistering && (
                <p className="text-[10px] text-slate-500 mt-1 ml-1">
                  Must include uppercase, lowercase, numbers, and special characters.
                </p>
              )}
              {isRegistering && role === 'lecturer' && (
                <p className="text-[10px] text-amber-500 mt-2 ml-1 flex items-center gap-1">
                  <ShieldCheck size={12} />
                  Lecturer accounts require manual admin verification.
                </p>
              )}
              {error && (
                <p className="text-rose-500 text-xs flex items-center gap-1 mt-2 ml-1">
                  <AlertCircle size={12} />
                  {error}
                </p>
              )}
            </div>
            <button 
              type="submit"
              disabled={loading}
              className="w-full bg-emerald-600 hover:bg-emerald-500 text-white py-4 rounded-2xl font-bold transition-all shadow-lg shadow-emerald-900/20 flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
            >
              {isRegistering ? <UserPlus size={20} /> : <LogIn size={20} />}
              {isRegistering ? 'Register Account' : 'Login with Reg Number'}
            </button>
          </form>
        </div>

        <div className="pt-6 text-center relative space-y-4">
          <button 
            onClick={() => {
              setIsRegistering(!isRegistering);
              setError('');
            }}
            className="text-emerald-500 font-bold text-sm hover:underline"
          >
            {isRegistering ? 'Already have an account? Login' : 'New student? Register here'}
          </button>
          <p className="text-slate-500 text-sm">
            Need help? Contact the <span className="text-emerald-500 font-bold cursor-pointer hover:underline">ICT Helpdesk</span>
          </p>
        </div>
      </div>
    </div>
  );
}
