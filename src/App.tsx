import { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import MenuPage from './components/MenuPage';
import ProfilePage from './components/ProfilePage';
import SettingsPage from './components/SettingsPage';
import HeroBackground from './components/HeroBackground';
import { AppProvider, useAppContext } from './context/AppContext';
import Splash from './components/Splash';
import CartModal from './components/CartModal';
import { CheckCircle, Bell, BellRing, X } from 'lucide-react';
import Header from './components/Header';
import LandingPage from './components/LandingPage';
import AssistantPage from './components/AssistantPage';
import { supabase } from './lib/supabase';
import { playSoftChime, playPushNotificationSound } from './utils/audio';

function GlobalToast() {
  const { toastMessage } = useAppContext();
  return (
    <AnimatePresence>
      {toastMessage && (
        <motion.div
           initial={{ opacity: 0, y: -50, scale: 0.9 }}
           animate={{ opacity: 1, y: 0, scale: 1 }}
           exit={{ opacity: 0, y: -20, scale: 0.9 }}
           className="fixed top-6 left-1/2 -translate-x-1/2 z-[200] bg-white border border-[#2D3A2D]/10 shadow-xl rounded-[2rem] px-6 py-3 flex items-center gap-3 w-max max-w-[90vw]"
        >
           <div className="w-8 h-8 bg-[#EBF4EB] rounded-full flex items-center justify-center text-[#7FA980]">
               <CheckCircle size={16} />
           </div>
           <span className="font-bold text-sm text-[#1B261B]">{toastMessage}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function MainApp() {
  const [activeTab, setActiveTab] = useState<'home' | 'profile' | 'menu' | 'settings' | 'assistant'>('home');
  const [isCartOpen, setIsCartOpen] = useState(false);
  const { isAdmin, isAnyModalOpen, isLoggedIn, currentProfile, showToast, logout, clearCart } = useAppContext();

  // --- HISTORY & BROWSER BACK BUTTON CONTROLLER ---
  useEffect(() => {
    if (!window.history.state) {
      window.history.replaceState({ tab: 'home', cartOpen: false }, '', '');
    }
  }, []);

  useEffect(() => {
    const currentState = window.history.state;
    const hasDiff = !currentState || currentState.tab !== activeTab || currentState.cartOpen !== isCartOpen;
    if (hasDiff) {
      window.history.pushState({ tab: activeTab, cartOpen: isCartOpen }, '', '');
    }
  }, [activeTab, isCartOpen]);

  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      const state = event.state;
      if (state) {
        if (state.tab) {
          setActiveTab(state.tab);
        }
        setIsCartOpen(state.cartOpen || false);
      } else {
        setActiveTab('home');
        setIsCartOpen(false);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const [showNotificationPrompt, setShowNotificationPrompt] = useState(false);
  const [activeNotification, setActiveNotification] = useState<{ id: string; title: string; message: string; image_url?: string } | null>(null);

  // 1. Trigger the 5-seconds permission prompt popup
  useEffect(() => {
    if (isLoggedIn) {
      const hasPrompted = localStorage.getItem("ravaq_notifications_prompted") === "true";
      if (!hasPrompted) {
        const timer = setTimeout(() => {
          setShowNotificationPrompt(true);
        }, 5000);
        return () => clearTimeout(timer);
      }
    }
  }, [isLoggedIn]);

  // 2. Poll Supabase for new notifications to show as elegant Android/Google-style Push Alerts
  useEffect(() => {
    if (!isLoggedIn || !currentProfile) return;

    // Check if notifications are enabled in local settings
    const isEnabled = localStorage.getItem("ravaq_notifications_enabled") !== "false";
    if (!isEnabled) return;

    const checkForNotifications = async () => {
      try {
        const { data, error } = await supabase
          .from('ravaq_notifications')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(10); // Check latest 10 notifications for user eligibility

        if (!error && data && data.length > 0) {
          const seenIdsText = localStorage.getItem("ravaq_seen_notification_ids") || "[]";
          let seenIds: string[] = [];
          try { seenIds = JSON.parse(seenIdsText); } catch(e) {}
          if (!Array.isArray(seenIds)) seenIds = [];

          // Find first unseen notification targeted at current user
          const unseen = data.find((notif: any) => {
            const isSeen = seenIds.includes(notif.id);
            if (isSeen) return false;

            const isTargeted = notif.target_users === 'all' || 
                               notif.target_users.includes(currentProfile.phone) || 
                               notif.target_users.includes(currentProfile.id);
            return isTargeted;
          });

          if (unseen) {
            setActiveNotification(unseen);
            try { playPushNotificationSound(); } catch(e) {}
            
            // Mark as seen immediately so it never shows again
            seenIds.push(unseen.id);
            localStorage.setItem("ravaq_seen_notification_ids", JSON.stringify(seenIds));
          }
        }
      } catch (err) {
        console.error("Checking notifications failed:", err);
      }
    };

    // Run first check after 3 seconds (helps offline users see recent misses right on entry)
    const initialTimer = setTimeout(() => {
      checkForNotifications();
    }, 3000);

    // Poll every 8 seconds for real-time responsiveness across tabs/devices
    const pollInterval = setInterval(() => {
      checkForNotifications();
    }, 8000);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(pollInterval);
    };
  }, [isLoggedIn, currentProfile]);

  // Auto Dismiss Notification Banner after 8 seconds
  useEffect(() => {
    if (activeNotification) {
      const dismissTimer = setTimeout(() => {
        setActiveNotification(null);
      }, 8000);
      return () => clearTimeout(dismissTimer);
    }
  }, [activeNotification]);

  return (
    <div className={`min-h-screen relative flex flex-col selection:bg-[#EBF4EB] ${(activeTab === 'home' || activeTab === 'assistant') && !isAdmin ? '' : 'pt-[88px]'}`}>
      <HeroBackground />
      
      {/* Real-time Google Android Slide-down Notification Banner */}
      <AnimatePresence>
        {activeNotification && (
          <motion.div 
            initial={{ opacity: 0, y: -150, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: -150, x: '-50%' }}
            transition={{ type: 'spring', damping: 20, stiffness: 150 }}
            className="fixed top-8 sm:top-12 left-1/2 -translate-x-1/2 z-[300] w-[calc(100%-1.5rem)] max-w-sm bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md rounded-2xl p-4 shadow-[0_15px_35px_rgba(45,58,45,0.25)] border border-[#2D3A2D]/15 flex gap-3 text-right overflow-hidden"
            dir="rtl"
          >
            {activeNotification.image_url && (
              <div className="w-11 h-11 rounded-xl overflow-hidden border border-[#2D3A2D]/10 shrink-0 self-center">
                <img src={activeNotification.image_url} alt="notif" className="w-full h-full object-cover" referrerpolicy="no-referrer" />
              </div>
            )}
            <div className="flex-1 min-w-0 flex flex-col justify-center">
              <div className="flex items-center gap-1.5 text-[9px] text-[#7FA980] font-extrabold mb-0.5">
                <BellRing size={9} className="animate-bounce" />
                <span>هم‌اکنون • Google Push</span>
              </div>
              <span className="font-bold text-[12px] text-[#1B261B] break-words whitespace-normal leading-tight">{activeNotification.title || "اعلان جدید"}</span>
              <span className="text-[10px] sm:text-[11px] text-[#2D3A2D]/80 font-bold leading-relaxed mt-0.5 break-words whitespace-normal">{activeNotification.message}</span>
            </div>
            <button onClick={() => setActiveNotification(null)} className="w-6 h-6 rounded-full bg-[#2D3A2D]/5 hover:bg-[#2D3A2D]/10 flex items-center justify-center self-start text-zinc-400 hover:text-zinc-600 shrink-0 mt-0.5">
              <X size={12} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {!isAdmin && !isAnyModalOpen && activeTab !== 'assistant' && (
          <Header key="header" activeTab={activeTab} onChangeTab={setActiveTab} onOpenCart={() => setIsCartOpen(true)} />
        )}
      </AnimatePresence>

      <main className="flex-1 w-full mx-auto relative z-10 overflow-x-clip">
        <AnimatePresence mode="wait">
          {isAdmin ? (
            <ProfilePage key="admin" />
          ) : (
            <>
              {activeTab === 'home' && <LandingPage key="home" onGoToMenu={() => setActiveTab('menu')} />}
              {activeTab === 'menu' && <MenuPage key="menu" />}
              {activeTab === 'profile' && <ProfilePage key="profile" />}
              {activeTab === 'settings' && <SettingsPage key="settings" />}
              {activeTab === 'assistant' && <AssistantPage key="assistant" onBack={() => setActiveTab('home')} />}
            </>
          )}
        </AnimatePresence>
      </main>

      <CartModal isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} onNavigateToOrders={() => setActiveTab('profile')} />

      {/* 5-seconds Delay Permission Pop-up Modal */}
      <AnimatePresence>
        {showNotificationPrompt && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[250] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 text-right animate-fade-in"
            dir="rtl"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 30, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.9, y: 30, opacity: 0 }}
              transition={{ type: 'spring', damping: 22, stiffness: 180 }}
              className="bg-[#F9FBF9] w-full max-w-sm rounded-[2.5rem] p-6 shadow-2xl relative border border-[#2D3A2D]/10 text-center"
            >
              <div className="w-16 h-16 bg-[#EBF4EB] rounded-full flex items-center justify-center text-[#7FA980] mx-auto mb-4 border border-[#7FA980]/20 animate-pulse">
                <Bell size={28} />
              </div>

              <h3 className="font-serif text-xl text-[#1B261B] mb-2 font-bold">دریافت اعلان‌های سیستم رَواق</h3>
              <p className="text-xs text-[#2D3A2D]/70 mb-6 leading-relaxed font-bold">
                 طرح‌های تخفیف باورنکردنی، منوی جدید کافه رَواق و اعلان‌های Google Push باریستای هوشمند را مستقیماً دریافت کنید! 
              </p>

              <div className="flex flex-col gap-2">
                <button 
                  onClick={() => {
                    localStorage.setItem("ravaq_notifications_prompted", "true");
                    localStorage.setItem("ravaq_notifications_enabled", "true");
                    setShowNotificationPrompt(false);
                    showToast("دریافت اعلان‌ها فعال شد 🔔");
                    try { playSoftChime(); } catch(e) {}
                  }}
                  className="w-full bg-[#7FA980] hover:bg-[#688E69] text-white font-bold text-xs py-3.5 rounded-[1.2rem] transition-colors shadow-md"
                >
                  بله، فعال‌سازی و دریافت اعلان‌ها
                </button>
                <button 
                  onClick={() => {
                    localStorage.setItem("ravaq_notifications_prompted", "true");
                    localStorage.setItem("ravaq_notifications_enabled", "false");
                    setShowNotificationPrompt(false);
                    showToast("انصراف موقت (قابل فعال‌سازی از بخش تنظیمات)");
                  }}
                  className="w-full bg-[#2D3A2D]/5 hover:bg-[#2D3A2D]/10 text-[#2D3A2D]/60 font-bold text-xs py-3 rounded-[1.2rem] transition-colors"
                >
                  شاید بعداً
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  const [showSplash, setShowSplash] = useState(true);

  return (
    <AppProvider>
       <div className="bg-[#F9FBF9] font-sans text-[#2D3A2D]">
         <AnimatePresence>
           {showSplash && <Splash onFinish={() => setShowSplash(false)} />}
         </AnimatePresence>
         {!showSplash && <MainApp />}
         <GlobalToast />
       </div>
    </AppProvider>
  );
}
