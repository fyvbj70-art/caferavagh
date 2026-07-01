import { motion, AnimatePresence } from 'motion/react';
import { Bell, Moon, Shield, CircleHelp, ChevronLeft, Info, Fingerprint, X, Server, RefreshCw, AlertTriangle, CheckCircle2 } from 'lucide-react';
import React, { useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { playSuccessSound } from '../utils/audio';

export default function SettingsPage() {
  const [activeModal, setActiveModal] = useState<'password' | 'about' | 'loginRequired' | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const { isLoggedIn, setIsAnyModalOpen, showToast, isDbConnected, dbErrors, checkDbConnection } = useAppContext();

  React.useEffect(() => {
     setIsAnyModalOpen(activeModal !== null);
     return () => setIsAnyModalOpen(false);
  }, [activeModal, setIsAnyModalOpen]);

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.3 }}
      className="p-6 pt-16 relative"
    >
      <h2 className="text-[2rem] font-serif text-[#1B261B] leading-[1.1] mb-8">تنظیمات</h2>
      
      <div className="space-y-6 pb-20">
        <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.1 }}>
            <h3 className="text-[11px] font-bold text-[#7FA980] mb-3 mr-4 uppercase tracking-widest">عمومی</h3>
            <div className="bg-white rounded-[2rem] p-2 border border-[#2D3A2D]/5">
                <SettingRow 
                    icon={<Bell size={20} />} 
                    label="دریافت اعلان‌های سیستم رَواق" 
                    hasToggle={true} 
                    active={localStorage.getItem("ravaq_notifications_enabled") !== "false"} 
                    onToggleChange={(v) => {
                        localStorage.setItem("ravaq_notifications_enabled", v ? "true" : "false");
                        showToast(v ? "دریافت اعلان‌ها فعال شد 🔔" : "دریافت اعلان‌ها غیرفعال شد");
                    }}
                />
                <div className="h-[1px] bg-[#2D3A2D]/5 mx-4"></div>
                <SettingRow icon={<Moon size={20} />} label="تغییر تم" onClick={() => {
                    const currentTheme = document.documentElement.dataset.theme || 'default';
                    let nextTheme = 'default';
                    if (currentTheme === 'default') nextTheme = 'coffee';
                    else if (currentTheme === 'coffee') nextTheme = 'dark';
                    else nextTheme = 'default';
                    document.documentElement.dataset.theme = nextTheme;
                    try { playSuccessSound(); } catch(e) {}
                    showToast('تم تغییر کرد');
                }} />
            </div>
        </motion.div>

        <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 }}>
            <h3 className="text-[11px] font-bold text-[#7FA980] mb-3 mr-4 uppercase tracking-widest">امنیت و حریم خصوصی</h3>
            <div className="bg-white rounded-[2rem] p-2 border border-[#2D3A2D]/5">
                <SettingRow icon={<Fingerprint size={20} />} label="ورود با بیومتریک" hasToggle={true} active={true} />
                <div className="h-[1px] bg-[#2D3A2D]/5 mx-4"></div>
                <SettingRow onClick={() => {
                    if (isLoggedIn) {
                        setActiveModal('password');
                    } else {
                        setActiveModal('loginRequired');
                    }
                }} icon={<Shield size={20} />} label="تغییر رمز عبور" />
            </div>
        </motion.div>

        <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 }}>
            <h3 className="text-[11px] font-bold text-[#7FA980] mb-3 mr-4 uppercase tracking-widest">پشتیبانی</h3>
            <div className="bg-white rounded-[2rem] p-2 border border-[#2D3A2D]/5">
                <SettingRow icon={<CircleHelp size={20} />} label="پشتیبانی ۲۴ ساعته رَواق" />
                <div className="h-[1px] bg-[#2D3A2D]/5 mx-4"></div>
                <SettingRow onClick={() => setActiveModal('about')} icon={<Info size={20} />} label="درباره ما" />
            </div>
        </motion.div>
      </div>

      <motion.div 
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}
        className="mt-10 text-center flex flex-col items-center pb-8"
      >
            <div className="w-14 h-14 bg-[#E8F5E9] rounded-full flex items-center justify-center mb-3 shadow-sm border border-[#7FA980]/20 overflow-hidden">
                <img src="https://cdn.imgurl.ir/uploads/y201973_2026_05_28_01_37_IMG_1699_1.jpg" alt="کافه رواق" className="w-full h-full object-cover" />
            </div>
            <p className="text-[10px] uppercase tracking-widest text-[#2D3A2D]/40 font-bold">نسخه ۱.۰.۰</p>
      </motion.div>

      <AnimatePresence>
         {activeModal === 'about' && (
             <AboutModal onClose={() => setActiveModal(null)} />
         )}
         {activeModal === 'password' && (
             <PasswordModal onClose={() => setActiveModal(null)} />
         )}
         {activeModal === 'loginRequired' && (
             <LoginRequiredModal onClose={() => setActiveModal(null)} />
         )}
      </AnimatePresence>
    </motion.div>
  );
}

function SettingRow({ icon, label, onClick, hasToggle, active, onToggleChange }: { icon: React.ReactNode, label: React.ReactNode, onClick?: () => void, hasToggle?: boolean, active?: boolean, onToggleChange?: (v: boolean) => void }) {
    const [isToggled, setIsToggled] = React.useState(active);
    
    return (
        <button 
           onClick={() => {
               if (hasToggle) {
                   const nv = !isToggled;
                   setIsToggled(nv);
                   if (onToggleChange) onToggleChange(nv);
               } else if (onClick) {
                   onClick();
               }
           }}
           className="w-full flex items-center justify-between p-4 bg-transparent hover:bg-[#F9FBF9] rounded-[1.3rem] transition-all group"
        >
            <div className="flex items-center gap-4 text-[#2D3A2D] font-bold text-sm">
                <div className="text-[#7FA980]">{icon}</div>
                <span>{label}</span>
            </div>
            {hasToggle ? (
                <div className={`w-12 h-6 rounded-full p-1 transition-colors duration-300 shadow-inner ${isToggled ? 'bg-[#7FA980]' : 'bg-[#2D3A2D]/10'}`}>
                    <div className={`w-4 h-4 bg-white rounded-full shadow-md transform transition-transform duration-300 ${isToggled ? '-translate-x-6' : 'translate-x-0'}`}></div>
                </div>
            ) : (
                <div className="w-8 h-8 rounded-full bg-[#F9FBF9] border border-[#2D3A2D]/5 flex items-center justify-center group-hover:bg-[#EBF4EB] transition-colors">
                    <ChevronLeft size={16} className="text-[#2D3A2D]/40 group-hover:text-[#7FA980]" />
                </div>
            )}
        </button>
    )
}

function AboutModal({ onClose }: { onClose: () => void }) {
    return (
        <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[105] bg-[#1B261B]/80 flex justify-center items-center px-4"
        >
             <div className="absolute inset-0" onClick={onClose}></div>
             <motion.div 
                initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
                className="bg-[#F9FBF9] rounded-[2rem] p-6 shadow-2xl relative w-full max-w-sm overflow-hidden"
             >
                 <div className="absolute -top-20 -right-20 w-40 h-40 rounded-full opacity-60 pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(209,231,221,1) 0%, rgba(209,231,221,0) 70%)' }}></div>
                 
                 <div className="flex justify-between items-center mb-6 relative z-10">
                     <h3 className="font-serif text-2xl text-[#1B261B]">درباره کافه رَواق</h3>
                     <button onClick={onClose} className="w-8 h-8 rounded-full bg-white border border-[#2D3A2D]/10 flex items-center justify-center text-[#2D3A2D]/50 hover:text-[#7FA980]">
                         <X size={16} />
                     </button>
                 </div>
                 
                 <div className="relative z-10 text-[#2D3A2D]/70 text-sm leading-loose text-justify font-medium">
                     کافه رَواق، تجلی‌گاه آرامش و هنر است؛ مکانی برای درنگ در هیاهوی زمانه. معماری اصیل و گرمای بی‌دریغ این فضا، تو را به لحظه‌ای سکوت و لذت فرا می‌خواند. اینجا، هر جزئیاتی داستانی از زیبایی و لطافت را بازگو می‌کند تا برای دقایقی، فارغ از دغدغه‌های روزمره، به خودت و آرامش درونت بازگردی.
                 </div>
             </motion.div>
        </motion.div>
    )
}

function PasswordModal({ onClose }: { onClose: () => void }) {
    const [step, setStep] = useState(1);
    const [newPin, setNewPin] = useState("");
    const [isPending, setIsPending] = useState(false);
    const { showToast, changePassword } = useAppContext();

    const handleConfirm = async () => {
        setIsPending(true);
        try {
            const success = await changePassword(newPin);
            if (success) {
                try { playSuccessSound(); } catch (e) {}
                showToast('رمز عبور تغییر یافت');
                setStep(2);
                setTimeout(() => {
                    onClose();
                }, 2000);
            } else {
                showToast('خطا در ذخیره رمز عبور جدید');
            }
        } catch (e) {
            showToast('خطا در ارتباط با سرور');
        } finally {
            setIsPending(false);
        }
    };

    return (
        <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[105] bg-[#1B261B]/80 flex justify-center flex-col items-center px-4"
        >
             <div className="absolute inset-0" onClick={onClose}></div>
             <motion.div 
                initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
                transition={{ type: "spring", damping: 25, stiffness: 200 }}
                className="bg-[#F9FBF9] rounded-t-[2.5rem] mt-auto p-6 shadow-2xl relative w-full h-auto pb-12"
             >
                 <div className="w-12 h-1 bg-[#2D3A2D]/10 rounded-full mx-auto mt-2 mb-6"></div>
                 
                 {step === 1 ? (
                     <div className="flex flex-col relative z-10">
                         <h3 className="font-serif text-2xl text-[#1B261B] mb-2">تغییر رمز عبور</h3>
                         <p className="text-[12px] font-bold text-[#2D3A2D]/40 mb-8 leading-relaxed uppercase tracking-widest">رمز عبور جدید خود را وارد کنید.</p>
                         
                         <input value={newPin} onChange={(e) => setNewPin(e.target.value)} type="password" maxLength={4} placeholder="رمز عبور جدید (۴ رقم)" className="w-full bg-white border border-[#2D3A2D]/10 rounded-[1.2rem] px-5 py-4 text-center text-[#1B261B] font-bold text-lg tracking-widest focus:outline-none focus:border-[#7FA980] transition-colors mb-6 shadow-sm" />
                         
                         <button onClick={handleConfirm} disabled={newPin.length < 4} className="w-full bg-[#7FA980] text-white rounded-[1.2rem] py-4 font-bold text-sm shadow-lg shadow-green-900/10 hover:bg-[#688E69] transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                             ثبت تغییرات
                         </button>
                     </div>
                 ) : (
                     <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center justify-center py-10 relative z-10">
                         <div className="w-20 h-20 bg-[#E8F5E9] rounded-full flex items-center justify-center text-[#7FA980] mb-6">
                             <Shield size={32} />
                         </div>
                         <h3 className="font-serif text-2xl text-[#1B261B] mb-2">تغییرات ثبت شد</h3>
                         <p className="text-[12px] font-bold text-[#2D3A2D]/50 uppercase tracking-widest">رمز عبور شما با موفقیت به‌روزرسانی شد.</p>
                     </motion.div>
                 )}

                 <AnimatePresence>
                     {isPending && (
                         <motion.div 
                             initial={{ opacity: 0 }} 
                             animate={{ opacity: 1 }} 
                             exit={{ opacity: 0 }}
                             className="absolute inset-0 z-[110] rounded-t-[2.5rem] flex flex-col items-center justify-center bg-[#F9FBF9]/90 backdrop-blur-sm"
                         >
                             <div className="flex flex-col items-center justify-center space-y-4">
                                 <div className="relative">
                                     <div className="w-12 h-12 rounded-full border-4 border-[#2D3A2D]/10 border-t-[#7FA980] animate-spin" />
                                     <div className="absolute inset-0 flex items-center justify-center">
                                         <div className="w-6 h-6 rounded-full bg-[#7FA980]/20 animate-ping" />
                                     </div>
                                 </div>
                                 <p className="text-xs font-bold text-[#1B261B]">
                                     در حال ثبت رمز عبور جدید...
                                 </p>
                             </div>
                         </motion.div>
                     )}
                 </AnimatePresence>
             </motion.div>
        </motion.div>
    )
}

function LoginRequiredModal({ onClose }: { onClose: () => void }) {
    return (
        <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[105] bg-[#1B261B]/80 flex justify-center items-center px-4"
        >
             <div className="absolute inset-0" onClick={onClose}></div>
             <motion.div 
                initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
                className="bg-[#F9FBF9] rounded-[2rem] p-6 shadow-2xl relative w-full max-w-sm overflow-hidden"
             >
                 <div className="flex justify-between items-center mb-6 relative z-10">
                     <h3 className="font-serif text-xl text-[#1B261B]">نیاز به ورود</h3>
                 </div>
                 
                 <div className="relative z-10 text-[#2D3A2D]/70 text-sm leading-loose text-justify font-medium mb-6">
                     برای تغییر رمز عبور ابتدا باید وارد حساب کاربری خود شوید.
                 </div>
                 
                 <button onClick={onClose} className="w-full bg-[#7FA980] text-white rounded-[1.2rem] py-3 font-bold text-sm shadow-lg shadow-green-900/10 hover:bg-[#688E69] transition-colors">
                     متوجه شدم
                 </button>
             </motion.div>
        </motion.div>
    )
}
