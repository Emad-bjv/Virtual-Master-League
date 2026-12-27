import React, { useState } from 'react';
import { X, ShieldCheck, Sparkles, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import useBodyScrollLock from '../../hooks/useBodyScrollLock';

export default function AuthModal({ isOpen, onClose, onLoginSuccess, isRequired = false }) {
  useBodyScrollLock(true);

  const { passwordLogin } = useAuth();
  
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  if (!isOpen) return null;

  const handleSimpleLogin = async (event) => {
    event.preventDefault();
    setErrorMessage('');
    setIsSubmitting(true);

    try {
      const userData = await passwordLogin(username.trim(), password);
      setPassword('');
      
      if (onLoginSuccess) {
        onLoginSuccess(userData);
      }
      if (onClose) {
        onClose();
      }
    } catch {
      setErrorMessage('خطا در ورود به سیستم. لطفاً دوباره تلاش نمایید.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed top-0 left-0 w-screen h-screen z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-lg font-sans dir-rtl">
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          className="relative w-full max-w-md glass-panel border border-slate-700/80 rounded-3xl p-6 shadow-[0_0_50px_rgba(0,0,0,0.9)] overflow-hidden"
        >
          {/* Ambient lighting */}
          <div className="absolute -top-20 -right-20 w-48 h-48 bg-purple-600/30 rounded-full blur-3xl pointer-events-none"></div>
          <div className="absolute -bottom-20 -left-20 w-48 h-48 bg-cyan-600/30 rounded-full blur-3xl pointer-events-none"></div>

          {/* Close button */}
          {!isRequired && (
            <button
              onClick={onClose}
              className="absolute top-4 left-4 text-slate-400 hover:text-white p-1.5 rounded-xl hover:bg-slate-800 transition-colors"
            >
              <X size={20} />
            </button>
          )}

          {/* Header */}
          <div className="text-center mb-6">
            <div className="inline-flex p-3 bg-gradient-to-tr from-purple-600/30 to-cyan-500/30 border border-purple-500/40 rounded-2xl text-cyan-300 mb-3 shadow-[0_0_20px_rgba(168,85,247,0.4)]">
              <ShieldCheck size={32} />
            </div>
            <h3 className="text-2xl font-black text-white tracking-wide">
              ورود به سیستم مستر لیگ
            </h3>
            <p className="text-xs text-slate-400 mt-1.5">
              نام کاربری و رمز عبور خود را وارد کنید.
            </p>
          </div>

          {/* Error Message */}
          {errorMessage && (
            <motion.div
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-4 text-xs text-rose-300 bg-rose-950/80 p-3 rounded-xl border border-rose-500/40 flex items-center gap-2 shadow-lg"
            >
              <AlertCircle size={16} className="text-rose-400 flex-shrink-0" />
              <span>{errorMessage}</span>
            </motion.div>
          )}

          <form className="space-y-4" onSubmit={handleSimpleLogin}>
            <label className="block text-sm text-slate-200">
              نام کاربری
              <input required autoComplete="username" value={username}
                onChange={event => setUsername(event.target.value)}
                className="mt-1 w-full rounded-xl bg-slate-950 p-3 text-white" />
            </label>
            <label className="block text-sm text-slate-200">
              رمز عبور
              <input required type="password" autoComplete="current-password" value={password}
                onChange={event => setPassword(event.target.value)}
                className="mt-1 w-full rounded-xl bg-slate-950 p-3 text-white" />
            </label>
            <button type="submit"
            disabled={isSubmitting}
            className="w-full flex items-center justify-center gap-2.5 text-sm font-black py-4 px-6 rounded-2xl shadow-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-500 hover:from-purple-500 hover:to-cyan-400 text-white shadow-purple-600/30 transition-all active:scale-98 disabled:opacity-50"
          >
            {isSubmitting ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <>
                <Sparkles size={18} />
                <span>ورود به بازی</span>
              </>
            )}
          </button>

          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
