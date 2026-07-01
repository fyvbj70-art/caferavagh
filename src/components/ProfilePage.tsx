import { motion, AnimatePresence } from 'motion/react';
import { Gift, Clock, LogOut, ChevronLeft, CreditCard, User, Heart, Coffee, X, Users, PackagePlus, ListOrdered, CheckCircle, Edit, Trash2, Utensils, Flame, Droplets, Cake, Pizza, Sandwich, IceCream, Croissant, Sparkles, Egg, GlassWater, Beer, Wine, CupSoda, Bot, Search, DollarSign, Key, ChevronUp, ChevronDown, Megaphone, BellRing, Plus, Minus, Percent, Receipt, UserPlus, FileText, CookingPot, ChefHat, Cookie, Donut, Soup, Salad, Fish, Beef, Cherry, Apple, Candy, Printer } from 'lucide-react';
import React, { useState, useEffect } from 'react';
import { useAppContext } from '../context/AppContext';
import { supabase } from '../lib/supabase';
import { Order, MenuItemType } from '../types';
import { playSuccessSound, playSoftChime } from '../utils/audio';
import { AreaChart, Area, XAxis, YAxis, Tooltip as RechartsTooltip, ResponsiveContainer } from 'recharts';

// ... other code will be edited via another tool call ...

export default function ProfilePage() {
  const { 
    isLoggedIn, 
    setIsLoggedIn,
    isAdmin, 
    setIsAdmin,
    orders, 
    clearCart, 
    allUsers, 
    confirmOrder, 
    menuItems, 
    addCategory, 
    deleteCategory,
    updateCategory,
    reorderCategories,
    reorderMenuItems,
    categories, 
    setIsAnyModalOpen, 
    showToast, 
    favorites, 
    toggleFavorite, 
    addToCart, 
    deleteMenuItem, 
    updateMenuItem,
    currentProfile,
    loginUser,
    registerUser,
    updateProfileName,
    logout,
    seedDatabase,
    checkDbConnection
  } = useAppContext();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loginStep, setLoginStep] = useState<'phone'|'pin'>('phone');
  const [phoneNumber, setPhoneNumber] = useState("");
  const [pin, setPin] = useState("");
  const [registerName, setRegisterName] = useState("");
  const [isNewUser, setIsNewUser] = useState(true); 
  const [activeModal, setActiveModal] = useState<string | null>(null);
  const [adminTab, setAdminTab] = useState<'orders' | 'products' | 'categories' | 'users' | 'accounting' | 'api' | 'notifications'>('orders');
  const [editingItem, setEditingItem] = useState<MenuItemType | null>(null);

  // --- Accounting & Invoice States ---
  const [accountingSubTab, setAccountingSubTab] = useState<'new_invoice' | 'invoices_list' | 'purchase_invoices' | 'debts' | 'stats' | 'register'>('new_invoice');
  const [invCustomerPhone, setInvCustomerPhone] = useState("");
  const [invCustomerName, setInvCustomerName] = useState("");
  const [invCustomerMatched, setInvCustomerMatched] = useState<any | null>(null);
  const [invRegisterToClub, setInvRegisterToClub] = useState(false);
  
  // --- Purchase Invoices & User Detail States ---
  const [purchaseInvoicesList, setPurchaseInvoicesList] = useState<any[]>([]);
  const [purSupplierName, setPurSupplierName] = useState("");
  const [purItemsSummary, setPurItemsSummary] = useState("");
  const [purTotalAmount, setPurTotalAmount] = useState<number>(0);
  const [purPurchaseDate, setPurPurchaseDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [purPaymentStatus, setPurPaymentStatus] = useState<'paid' | 'unpaid'>('paid');
  const [purPaymentMethod, setPurPaymentMethod] = useState<'cash' | 'pos' | 'card_to_card' | 'cheque'>('pos');
  const [purNotes, setPurNotes] = useState("");
  const [purItems, setPurItems] = useState<Array<{ name: string; price: number; quantity: number }>>([
    { name: "", price: 0, quantity: 1 }
  ]);
  const [selectedPurchaseReceipt, setSelectedPurchaseReceipt] = useState<any | null>(null);
  const [purSearchQuery, setPurSearchQuery] = useState("");
  const [invoiceListSearchQuery, setInvoiceListSearchQuery] = useState("");
  
  const [selectedUserDetail, setSelectedUserDetail] = useState<any | null>(null);
  const [selectedOnlineOrderDetail, setSelectedOnlineOrderDetail] = useState<any | null>(null);
  const [selectedInvoiceItems, setSelectedInvoiceItems] = useState<Array<{
    item: MenuItemType;
    quantity: number;
    vatPercent: number;
  }>>([]);
  const [invDiscount, setInvDiscount] = useState<number>(0);
  const [invServiceFee, setInvServiceFee] = useState<number>(0);
  const [invPaymentMethod, setInvPaymentMethod] = useState<'cash' | 'pos' | 'card_to_card' | 'credit'>('pos');
  const [invoicesList, setInvoicesList] = useState<any[]>([]);
  const [debtsList, setDebtsList] = useState<Record<string, { name: string; phone: string; balance: number; transactions: any[] }>>({});
  const [loadingAccounting, setLoadingAccounting] = useState(false);
  const [invoiceCategoryFilter, setInvoiceCategoryFilter] = useState("همه");
  const [invoiceSearchProduct, setInvoiceSearchProduct] = useState("");
  const [createdInvoiceReceipt, setCreatedInvoiceReceipt] = useState<any | null>(null);
  const [selectedDebtor, setSelectedDebtor] = useState<any | null>(null);
  const [repayAmount, setRepayAmount] = useState("");
  const [repayMethod, setRepayMethod] = useState<'cash' | 'pos' | 'card_to_card'>('pos');
  const [debtSearchQuery, setDebtSearchQuery] = useState("");

  // --- Cash Register (صندوق روزانه) States ---
  const [activeRegister, setActiveRegister] = useState<{ id: string; openedAt: string; nextInvoiceNum: number; initialBalance: number } | null>(null);
  const [registersHistory, setRegistersHistory] = useState<any[]>([]);
  const [registerOpenInitialBalance, setRegisterOpenInitialBalance] = useState<number>(0);

  // --- Invoice Printing Dialog States ---
  const [invoicePrintConfirm, setInvoicePrintConfirm] = useState<any | null>(null);
  const [selectedReceiptType, setSelectedReceiptType] = useState<'customer' | 'kitchen' | 'both'>('customer');

  // --- Date Range & Selected Goods Reports ---
  const [reportStartDate, setReportStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 7); // Default to last 7 days for a cozy start
    return d.toISOString().split('T')[0];
  });
  const [reportEndDate, setReportEndDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [reportSelectedProducts, setReportSelectedProducts] = useState<number[]>([]);
  const [reportSearchProductText, setReportSearchProductText] = useState("");

  const [editingCategory, setEditingCategory] = useState<{ id: string; name: string; icon: string } | null>(null);
  const [editCategoryName, setEditCategoryName] = useState("");
  const [editCategoryIcon, setEditCategoryIcon] = useState("");
  const [userSearchQuery, setUserSearchQuery] = useState("");
  const [customApiKey, setCustomApiKey] = useState(() => localStorage.getItem("ravaq_custom_api_key") || "");

  const [apiPasswordPrompt, setApiPasswordPrompt] = useState("");
  const [apiUnlocked, setApiUnlocked] = useState(false);
  const [dbApiKey, setDbApiKey] = useState("");
  const [loadingApiKey, setLoadingApiKey] = useState(false);

  const [notifTitle, setNotifTitle] = useState("شگفتانه کافه رَواق ☕🎉");
  const [notifMsg, setNotifMsg] = useState("");
  const [notifImg, setNotifImg] = useState("https://images.unsplash.com/photo-1541167760496-1628856ab772?w=500&q=80");
  const [notifTarget, setNotifTarget] = useState<'all' | 'specific'>('all');
  const [selectedUserPhones, setSelectedUserPhones] = useState<string[]>([]);
  const [isSendingNotif, setIsSendingNotif] = useState(false);
  const [notifHistory, setNotifHistory] = useState<any[]>([]);
  const [loadingNotifs, setLoadingNotifs] = useState(false);

  const fetchNotifs = async () => {
    setLoadingNotifs(true);
    try {
      const { data, error } = await supabase
        .from('ravaq_notifications')
        .select('*')
        .order('created_at', { ascending: false });
      if (!error && data) {
        setNotifHistory(data);
      }
    } catch (e) {
      console.error("Failed to load notifications:", e);
    } finally {
      setLoadingNotifs(false);
    }
  };

  const handleSendNotification = async () => {
    if (!notifMsg) {
       showToast("لطفاً متن اعلان را بنویسید");
       return;
    }
    setIsSendingNotif(true);
    try {
       const payload = {
          title: notifTitle,
          message: notifMsg,
          image_url: notifImg,
          target_users: notifTarget === 'all' ? 'all' : selectedUserPhones.join(',')
       };
       
       const { error } = await supabase
          .from('ravaq_notifications')
          .insert(payload);
          
       if (error) throw error;
       
       showToast("اعلان گوگل با موفقیت ارسال شد 🚀");
       try { playSuccessSound(); } catch(e) {}
       setNotifMsg("");
       fetchNotifs();
    } catch(e: any) {
       console.error(e);
       // Fallback simulation in case DB table is not created yet
       showToast("⚠️ اعلان محلی شبیه‌سازی شد! خطای دیتابیس رخ داد.");
       try { playSuccessSound(); } catch(e) {}
       // Simulate locally anyway so they can see the push notification!
       const localPayload = {
          id: 'simulated-' + Date.now(),
          title: notifTitle,
          message: notifMsg,
          image_url: notifImg,
          target_users: notifTarget === 'all' ? 'all' : selectedUserPhones.join(','),
          created_at: new Date().toISOString()
       };
       setNotifHistory(prev => [localPayload, ...prev]);
       setNotifMsg("");
    } finally {
       setIsSendingNotif(false);
    }
  };

  const handleDeleteNotif = async (id: string) => {
    if (id.startsWith('simulated-')) {
       setNotifHistory(prev => prev.filter(n => n.id !== id));
       showToast("اعلان موقت پاک شد");
       return;
    }
    try {
       const { error } = await supabase
          .from('ravaq_notifications')
          .delete()
          .eq('id', id);
       if (!error) {
          showToast("اعلان با موفقیت حذف شد");
          fetchNotifs();
       } else {
          throw error;
       }
    } catch (e) {
       showToast("خطا در حذف اعلان");
    }
  };

  // --- Accounting & Invoice Helper Logic ---
  const normalizePersianDigits = (str: string) => {
    const persianDigits = [/۰/g, /۱/g, /۲/g, /۳/g, /۴/g, /۵/g, /۶/g, /۷/g, /۸/g, /۹/g];
    const englishDigits = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
    let out = str;
    for (let i = 0; i < 10; i++) {
      out = out.replace(persianDigits[i], englishDigits[i]);
    }
    return out;
  };

  const loadAccountingData = async () => {
    setLoadingAccounting(true);
    let localInvoices: any[] = [];
    let localDebts: Record<string, any> = {};
    let localActiveReg: any = null;
    let localRegHistory: any[] = [];
    let localPurchaseInvoices: any[] = [];
    
    try {
      const savedInvoices = localStorage.getItem('ravaq_invoices_data');
      const savedDebts = localStorage.getItem('ravaq_debts_data');
      const savedActiveReg = localStorage.getItem('ravaq_active_register');
      const savedRegHistory = localStorage.getItem('ravaq_registers_history');
      const savedPurchases = localStorage.getItem('ravaq_purchase_invoices_data');
      
      if (savedInvoices) localInvoices = JSON.parse(savedInvoices);
      if (savedDebts) localDebts = JSON.parse(savedDebts);
      if (savedActiveReg) localActiveReg = JSON.parse(savedActiveReg);
      if (savedRegHistory) localRegHistory = JSON.parse(savedRegHistory);
      if (savedPurchases) localPurchaseInvoices = JSON.parse(savedPurchases);
    } catch (e) {
      console.error(e);
    }
    
    setInvoicesList(localInvoices);
    setDebtsList(localDebts);
    setActiveRegister(localActiveReg);
    setRegistersHistory(localRegHistory);
    setPurchaseInvoicesList(localPurchaseInvoices);

    try {
      const { data: invData, error: invErr } = await supabase
        .from('ravaq_settings')
        .select('value')
        .eq('key', 'ravaq_invoices')
        .maybeSingle();
      if (!invErr && invData && invData.value) {
        const parsed = JSON.parse(invData.value);
        setInvoicesList(parsed);
        localStorage.setItem('ravaq_invoices_data', JSON.stringify(parsed));
      }

      const { data: debtData, error: debtErr } = await supabase
        .from('ravaq_settings')
        .select('value')
        .eq('key', 'ravaq_debts')
        .maybeSingle();
      if (!debtErr && debtData && debtData.value) {
        const parsed = JSON.parse(debtData.value);
        setDebtsList(parsed);
        localStorage.setItem('ravaq_debts_data', JSON.stringify(parsed));
      }

      const { data: activeRegData, error: activeRegErr } = await supabase
        .from('ravaq_settings')
        .select('value')
        .eq('key', 'ravaq_active_register')
        .maybeSingle();
      if (!activeRegErr && activeRegData && activeRegData.value) {
        const parsed = JSON.parse(activeRegData.value);
        setActiveRegister(parsed);
        localStorage.setItem('ravaq_active_register', JSON.stringify(parsed));
      }

      const { data: regHistData, error: regHistErr } = await supabase
        .from('ravaq_settings')
        .select('value')
        .eq('key', 'ravaq_registers_history')
        .maybeSingle();
      if (!regHistErr && regHistData && regHistData.value) {
        const parsed = JSON.parse(regHistData.value);
        setRegistersHistory(parsed);
        localStorage.setItem('ravaq_registers_history', JSON.stringify(parsed));
      }

      const { data: purData, error: purErr } = await supabase
        .from('ravaq_settings')
        .select('value')
        .eq('key', 'ravaq_purchase_invoices')
        .maybeSingle();
      if (!purErr && purData && purData.value) {
        const parsed = JSON.parse(purData.value);
        setPurchaseInvoicesList(parsed);
        localStorage.setItem('ravaq_purchase_invoices_data', JSON.stringify(parsed));
      }
    } catch (e) {
      console.error("Failed to load invoices or debts or registers from Supabase:", e);
    } finally {
      setLoadingAccounting(false);
    }
  };

  const savePurchaseInvoicesData = async (nextPurchaseInvoices: any[]) => {
    setPurchaseInvoicesList(nextPurchaseInvoices);
    localStorage.setItem('ravaq_purchase_invoices_data', JSON.stringify(nextPurchaseInvoices));
    try {
      await supabase
        .from('ravaq_settings')
        .upsert({ key: 'ravaq_purchase_invoices', value: JSON.stringify(nextPurchaseInvoices) });
    } catch (e) {
      console.error("Failed to save purchase invoices to Supabase:", e);
    }
  };

  const saveAccountingData = async (nextInvoices: any[], nextDebts: any) => {
    setInvoicesList(nextInvoices);
    setDebtsList(nextDebts);
    localStorage.setItem('ravaq_invoices_data', JSON.stringify(nextInvoices));
    localStorage.setItem('ravaq_debts_data', JSON.stringify(nextDebts));

    try {
      await supabase
        .from('ravaq_settings')
        .upsert({ key: 'ravaq_invoices', value: JSON.stringify(nextInvoices) });
      
      await supabase
        .from('ravaq_settings')
        .upsert({ key: 'ravaq_debts', value: JSON.stringify(nextDebts) });
    } catch (e) {
      console.error("Failed to save invoices or debts to Supabase settings:", e);
    }
  };

  const saveRegisterData = async (newActive: any, newHistory: any[]) => {
    setActiveRegister(newActive);
    setRegistersHistory(newHistory);
    localStorage.setItem('ravaq_active_register', JSON.stringify(newActive));
    localStorage.setItem('ravaq_registers_history', JSON.stringify(newHistory));

    try {
      await supabase
        .from('ravaq_settings')
        .upsert({ key: 'ravaq_active_register', value: JSON.stringify(newActive) });
      await supabase
        .from('ravaq_settings')
        .upsert({ key: 'ravaq_registers_history', value: JSON.stringify(newHistory) });
    } catch (e) {
      console.error("Failed to save register data to Supabase:", e);
    }
  };

  const handlePhoneChange = (val: string) => {
    setInvCustomerPhone(val);
    const cleaned = normalizePersianDigits(val);
    
    if (cleaned.length >= 4) {
      const matched = allUsers.find(u => {
        const uCleaned = normalizePersianDigits(u.phone);
        return uCleaned.includes(cleaned) || cleaned.includes(uCleaned);
      });
      if (matched) {
        setInvCustomerMatched(matched);
        setInvCustomerName(matched.name);
      } else {
        setInvCustomerMatched(null);
      }
    } else {
      setInvCustomerMatched(null);
    }
  };

  const handleRegisterClubUserInAccounting = async () => {
    if (!invCustomerPhone || !invCustomerName) {
      showToast("لطفا نام و شماره همراه مشتری را کامل وارد کنید");
      return;
    }
    showToast("در حال ثبت عضویت جدید...");
    try {
      const { error } = await supabase
        .from('profiles')
        .insert({
          id: Math.random().toString(36).substring(2, 11),
          phone: invCustomerPhone,
          name: invCustomerName,
          pin: '1234',
          is_admin: false
        });
      
      if (!error) {
        showToast(`مشتری "${invCustomerName}" با موفقیت در باشگاه ثبت شد`);
        try {
          await checkDbConnection();
        } catch(ee) {}
        setInvRegisterToClub(false);
        setTimeout(() => {
          handlePhoneChange(invCustomerPhone);
        }, 800);
      } else {
        throw error;
      }
    } catch (e: any) {
      console.error(e);
      showToast("خطا در ثبت: شماره تلفن ممکن است از قبل وجود داشته باشد");
    }
  };

  useEffect(() => {
    if (adminTab === 'accounting') {
      loadAccountingData();
    }
  }, [adminTab]);

  useEffect(() => {
    if (adminTab === 'notifications') {
      fetchNotifs();
    }
  }, [adminTab]);

  useEffect(() => {
    if (adminTab !== 'api') {
      setApiUnlocked(false);
      setApiPasswordPrompt("");
    }
  }, [adminTab]);

  const fetchDbApiKey = async () => {
    setLoadingApiKey(true);
    try {
      const { data, error } = await supabase
        .from('ravaq_settings')
        .select('value')
        .eq('key', 'gemini_api_key')
        .maybeSingle();
      if (!error && data) {
        setDbApiKey(data.value);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingApiKey(false);
    }
  };

  const saveDbApiKey = async (newKey: string) => {
    try {
      const { error } = await supabase
        .from('ravaq_settings')
        .upsert({ key: 'gemini_api_key', value: newKey });
      if (error) {
        console.error("Failed to save API key", error);
        showToast("خطا در ذخیره کلید API در دیتابیس");
      } else {
        setDbApiKey(newKey);
        showToast("کلید API با موفقیت در دیتابیس همگام شد");
      }
    } catch (e) {
      console.error(e);
      showToast("خطا در ارتباط کلاینت با دیتابیس");
    }
  };

  useEffect(() => {
     setIsAnyModalOpen(activeModal !== null);
     return () => setIsAnyModalOpen(false);
  }, [activeModal, setIsAnyModalOpen]);

  if (!isLoggedIn) {
     return (
        <motion.div 
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
            className="flex flex-col items-center justify-center px-8 pt-32"
        >
             <div className="w-24 h-24 bg-white/80   rounded-full flex items-center justify-center text-[#7FA980] mb-8 border border-[#2D3A2D]/5 shadow-sm">
                <User size={36} />
             </div>
             
             {loginStep === 'phone' ? (
                 <>
                     <h2 className="text-3xl font-serif text-[#1B261B] mb-3">ورود یا ثبت‌نام</h2>
                     <p className="text-[12px] font-bold text-[#2D3A2D]/40 text-center mb-10 leading-relaxed max-w-[250px] uppercase tracking-widest">برای مشاهده سفارش‌ها و دسترسی به منوی ویژه کافه رَواق، وارد شوید.</p>
                     
                     <input value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} type="tel" placeholder="شماره موبایل" className="w-full bg-white border border-[#2D3A2D]/10 rounded-[1.2rem] px-5 py-4 text-center text-[#1B261B] font-bold text-sm focus:outline-none focus:border-[#7FA980] transition-colors mb-4 shadow-sm" />
                     
                     <button onClick={() => { 
                         if(phoneNumber) {
                             (async () => { try { const { data: prof } = await supabase.from('profiles').select('id').eq('phone', phoneNumber).maybeSingle(); setIsNewUser(!prof); } catch(e) { setIsNewUser(true); } })();
                             setLoginStep('pin'); 
                         }
                     }} disabled={!phoneNumber} className="w-full bg-[#7FA980] text-white rounded-[1.2rem] py-4 font-bold text-sm shadow-lg shadow-green-900/10 hover:bg-[#688E69] transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                         مرحله بعد
                     </button>
                 </>
             ) : (
                 <>
                     <h2 className="text-3xl font-serif text-[#1B261B] mb-3">{isNewUser ? 'تعیین رمز عبور' : 'رمز عبور'}</h2>
                     <p className="text-[12px] font-bold text-[#2D3A2D]/40 text-center mb-10 leading-relaxed max-w-[250px] uppercase tracking-widest">
                         {isNewUser ? 'لطفاً یک رمز عبور ۴ رقمی جدید برای حساب خود وارد کنید.' : 'لطفاً رمز عبور ۴ رقمی خود را وارد کنید.'}
                     </p>
                     
                     <input value={pin} onChange={(e) => setPin(e.target.value)} type="password" maxLength={4} placeholder="کد ۴ رقمی" className="w-full bg-white border border-[#2D3A2D]/10 rounded-[1.2rem] px-5 py-4 text-center text-[#1B261B] font-bold tracking-widest text-lg focus:outline-none focus:border-[#7FA980] transition-colors mb-4 shadow-sm" />
                      {isNewUser && (
                          <input value={registerName} onChange={(e) => setRegisterName(e.target.value)} type="text" placeholder="نام و نام خانوادگی" className="w-full bg-white border border-[#2D3A2D]/10 rounded-[1.2rem] px-5 py-4 text-center text-[#1B261B] font-bold text-sm focus:outline-none focus:border-[#7FA980] transition-colors mb-4 shadow-sm" />
                      )}

                     
                     <button onClick={async () => { 
                          if(pin.length === 4 && !isSubmitting) {
                              setIsSubmitting(true);
                              try {
                                  if (isNewUser) {
                                      const res = await registerUser(phoneNumber, pin, registerName || 'همراه رَواق');
                                      if (!res.success) showToast(res.message || 'خطا در ثبت‌نام');
                                  } else {
                                      const res = await loginUser(phoneNumber, pin);
                                      if (!res.success) showToast(res.message || 'رمز عبور اشتباه است');
                                  }
                              } catch (e) {
                                  showToast('خطا در ارتباط با سرور');
                              } finally {
                                  setIsSubmitting(false);
                              }
                          }
                      }} disabled={pin.length < 4 || isSubmitting} className="w-full bg-[#7FA980] text-white rounded-[1.2rem] py-4 font-bold text-sm shadow-lg shadow-green-900/10 hover:bg-[#688E69] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2">
                          {isSubmitting ? (
                              <>
                                  <div className="w-4 h-4 rounded-full border-2 border-white/20 border-t-white animate-spin" />
                                  <span>در حال ورود...</span>
                              </>
                          ) : (
                              'ورود به حساب'
                          )}
                      </button>
                      <button onClick={() => setLoginStep('phone')} className="mt-4 text-xs font-bold text-[#7FA980]">بازگشت</button>
                 </>
             )}
        </motion.div>
     )
  }

  if (isAdmin) {
      return (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="p-6 pt-24 pb-24 relative"
          >
              <header className="flex justify-between items-center mb-8 pl-12">
                  <h2 className="text-[2rem] font-serif text-[#1B261B] leading-[1.1]">پنل مدیریت</h2>
                  <button onClick={() => { setIsLoggedIn(false); setIsAdmin(false); clearCart(); }} className="w-10 h-10 bg-white/80   border border-[#2D3A2D]/10 rounded-full flex items-center justify-center text-[#2D3A2D]/60 hover:bg-red-50 hover:text-red-500 hover:border-red-100 transition-colors">
                      <LogOut size={18} />
                  </button>
              </header>

              <div className="flex gap-2 bg-white/50 p-2 rounded-[2rem] mb-8 border border-[#2D3A2D]/5 overflow-x-auto no-scrollbar scroll-smooth">
                  <button onClick={() => setAdminTab('orders')} className={`px-4 sm:px-5 py-2.5 rounded-[1.5rem] text-xs sm:text-sm font-bold transition-all shrink-0 ${adminTab === 'orders' ? 'bg-[#7FA980] text-white shadow-md' : 'text-[#2D3A2D]/60 hover:bg-white/60'}`}>سفارشات</button>
                  <button onClick={() => setAdminTab('products')} className={`px-4 sm:px-5 py-2.5 rounded-[1.5rem] text-xs sm:text-sm font-bold transition-all shrink-0 ${adminTab === 'products' ? 'bg-[#7FA980] text-white shadow-md' : 'text-[#2D3A2D]/60 hover:bg-white/60'}`}>محصولات</button>
                  <button onClick={() => setAdminTab('categories')} className={`px-4 sm:px-5 py-2.5 rounded-[1.5rem] text-xs sm:text-sm font-bold transition-all shrink-0 ${adminTab === 'categories' ? 'bg-[#7FA980] text-white shadow-md' : 'text-[#2D3A2D]/60 hover:bg-white/60'}`}>دسته‌بندی‌ها</button>
                  <button onClick={() => setAdminTab('users')} className={`px-4 sm:px-5 py-2.5 rounded-[1.5rem] text-xs sm:text-sm font-bold transition-all shrink-0 ${adminTab === 'users' ? 'bg-[#7FA980] text-white shadow-md' : 'text-[#2D3A2D]/60 hover:bg-white/60'}`}>کاربران</button>
                  <button onClick={() => setAdminTab('accounting')} className={`px-4 sm:px-5 py-2.5 rounded-[1.5rem] text-xs sm:text-sm font-bold transition-all shrink-0 ${adminTab === 'accounting' ? 'bg-[#7FA980] text-white shadow-md' : 'text-[#2D3A2D]/60 hover:bg-white/60'}`}>حسابداری</button>
                  <button onClick={() => setAdminTab('notifications')} className={`px-4 sm:px-5 py-2.5 rounded-[1.5rem] text-xs sm:text-sm font-bold transition-all shrink-0 ${adminTab === 'notifications' ? 'bg-[#7FA980] text-white shadow-md' : 'text-[#2D3A2D]/60 hover:bg-white/60'}`}>ارسال اعلان</button>
                  <button onClick={() => setAdminTab('api')} className={`px-4 sm:px-5 py-2.5 rounded-[1.5rem] text-xs sm:text-sm font-bold transition-all shrink-0 ${adminTab === 'api' ? 'bg-[#7FA980] text-white shadow-md' : 'text-[#2D3A2D]/60 hover:bg-white/60'}`}>کلید API</button>
              </div>

              {adminTab === 'orders' && (
                  <>
                      <h3 className="text-[12px] font-bold text-[#7FA980] mb-4 mr-2 uppercase tracking-widest">سفارشات اخیر ({orders.length})</h3>
                      <div className="space-y-4 mb-8">
                          {orders.length === 0 ? (
                              <p className="text-center text-xs text-[#2D3A2D]/40 font-bold py-8 bg-white/50 rounded-[1.5rem]">سفارشی ثبت نشده است</p>
                          ) : (
                              orders.map(order => (
                                  <div key={order.id} className="bg-white rounded-[1.5rem] p-5 shadow-sm border border-[#2D3A2D]/5">
                                      <div className="flex justify-between items-center mb-4">
                                          <span className="font-bold text-sm">سفارش #{order.id}</span>
                                          {order.status === 0 ? (
                                              <button onClick={() => confirmOrder(order.id)} className="text-[10px] bg-[#EBF4EB] text-[#7FA980] px-3 py-1.5 rounded-full font-bold flex items-center gap-1 hover:bg-[#7FA980] hover:text-white transition-colors">
                                                  <CheckCircle size={12} />
                                                  تایید سفارش
                                              </button>
                                          ) : (
                                              <span className="text-[10px] bg-[#F9FBF9] text-[#2D3A2D]/40 px-3 py-1.5 rounded-full font-bold">تایید شده</span>
                                          )}
                                      </div>
                                      <div className="text-[11px] text-[#2D3A2D]/60 leading-relaxed font-medium bg-[#F9FBF9] p-3 rounded-[1rem] border border-[#2D3A2D]/5 mb-3">
                                          {order.items.map(i => `${i.item.name} (${i.quantity})`).join("، ")}
                                      </div>
                                      <div className="text-[12px] font-bold text-[#7FA980] text-left">
                                          {order.total.toLocaleString("fa-IR")} تومان
                                      </div>
                                  </div>
                              ))
                          )}
                      </div>
                  </>
              )}

              {adminTab === 'products' && (
                  <>
                      <div className="flex justify-between items-center mb-4">
                          <h3 className="text-[12px] font-bold text-[#7FA980] mr-2 uppercase tracking-widest">مدیریت محصولات</h3>
                          <div className="flex gap-2">
                              <button onClick={async () => {
                                  if(confirm("آیا مایلید تمام دسته‌بندی‌ها و محصولات پیش‌فرض اولیه دیتابیس رَواق مجدداً کپی و راه‌اندازی شوند؟ (محصولات فعلی پاک خواهند شد)")) {
                                      showToast("در حال بازنشانی داده‌های نمونه...");
                                      const ok = await seedDatabase();
                                      if(ok) showToast("داده‌های نمونه با موفقیت در دیتابیس کپی شدند!");
                                      else showToast("خطا در کپی داده‌ها");
                                  }
                              }} className="text-[10px] border border-[#7FA980] text-[#7FA980] bg-white px-3 py-1.5 rounded-full font-bold hover:bg-[#EBF4EB] transition-colors">
                                  کپی داده‌های نمونه
                              </button>
                              <button onClick={() => { setEditingItem(null); setActiveModal('addProduct'); }} className="text-[10px] bg-[#7FA980] text-white px-3 py-1.5 rounded-full font-bold flex items-center gap-1 hover:bg-[#688E69] transition-colors">
                                  <PackagePlus size={12} />
                                  افزودن
                              </button>
                          </div>
                      </div>
                      
                      {/* Add Category Section */}
                      <CategoryAddSection />

                      <div className="space-y-4 mb-8">
                          {menuItems.map((item, idx) => (
                              <div key={item.id} className="bg-white rounded-[1.5rem] p-4 shadow-sm border border-[#2D3A2D]/5 flex gap-3 items-center flex-wrap sm:flex-nowrap">
                                  {/* Reorder Arrows */}
                                  <div className="flex flex-col gap-1 shrink-0 mr-1">
                                      <button 
                                          disabled={idx === 0}
                                          onClick={() => {
                                              const nextItems = [...menuItems];
                                              const temp = nextItems[idx];
                                              nextItems[idx] = nextItems[idx - 1];
                                              nextItems[idx - 1] = temp;
                                              reorderMenuItems(nextItems.map(i => i.id));
                                          }}
                                          className={`w-6 h-6 rounded-full flex items-center justify-center border transition-all ${idx === 0 ? 'text-gray-300 border-gray-100 bg-gray-50/50 cursor-not-allowed' : 'text-[#7FA980] border-[#7FA980]/20 bg-[#EBF4EB]/40 hover:bg-[#7FA980] hover:text-white'}`}
                                          title="انتقال به بالا"
                                      >
                                          <ChevronUp size={12} />
                                      </button>
                                      <button 
                                          disabled={idx === menuItems.length - 1}
                                          onClick={() => {
                                              const nextItems = [...menuItems];
                                              const temp = nextItems[idx];
                                              nextItems[idx] = nextItems[idx + 1];
                                              nextItems[idx + 1] = temp;
                                              reorderMenuItems(nextItems.map(i => i.id));
                                          }}
                                          className={`w-6 h-6 rounded-full flex items-center justify-center border transition-all ${idx === menuItems.length - 1 ? 'text-gray-300 border-gray-100 bg-gray-50/50 cursor-not-allowed' : 'text-[#7FA980] border-[#7FA980]/20 bg-[#EBF4EB]/40 hover:bg-[#7FA980] hover:text-white'}`}
                                          title="انتقال به پایین"
                                      >
                                          <ChevronDown size={12} />
                                      </button>
                                  </div>

                                  <div className="w-16 h-16 rounded-[1rem] overflow-hidden shrink-0">
                                      <img src={item.image || "https://uploadkon.ir/uploads/b1a023_262026-05-28-01-37-IMG-1699-1-.jpg"} alt={item.name} className="w-full h-full object-cover" />
                                  </div>
                                  <div className="flex-1 min-w-[120px]">
                                      <h4 className="font-serif font-bold text-[#1B261B] text-[15px] mb-1">{item.name}</h4>
                                      <div className="flex gap-2 items-center flex-wrap">
                                          <span className="text-[10px] text-[#2D3A2D]/50 bg-[#F9FBF9] border border-[#2D3A2D]/5 px-2 py-0.5 rounded-full font-bold">{item.category}</span>
                                          {item.discount && item.discount > 0 ? (
                                              <>
                                                <span className="text-[12px] font-bold text-[#7FA980]">{(item.price * (1 - item.discount / 100)).toLocaleString("fa-IR")} تومان</span>
                                                <span className="text-[10px] text-[#2D3A2D]/40 line-through font-bold">{item.priceStr}</span>
                                                <span className="bg-[#7FA980]/10 text-[#7FA980] text-[9px] font-bold px-1.5 py-0.5 rounded-md">٪{item.discount}</span>
                                              </>
                                          ) : (
                                              <span className="text-[12px] font-bold text-[#7FA980]">{item.priceStr} تومان</span>
                                          )}
                                      </div>
                                  </div>
                                  <button onClick={() => { setEditingItem(item); setActiveModal('addProduct'); }} className="w-10 h-10 bg-[#F9FBF9] rounded-full flex items-center justify-center text-[#2D3A2D]/60 hover:text-[#7FA980] hover:bg-[#EBF4EB] transition-colors shrink-0">
                                      <Edit size={16} />
                                  </button>
                                  
                                  {/* Availability Toggle / Checkbox */}
                                  <div className="flex items-center gap-1 shrink-0">
                                      <label className="flex items-center gap-1 cursor-pointer select-none">
                                          <input 
                                              type="checkbox" 
                                              checked={item.isAvailable !== false} 
                                              onChange={() => updateMenuItem(item.id, { isAvailable: item.isAvailable === false ? true : false })}
                                              className="sr-only peer" 
                                          />
                                          <div className="w-5 h-5 rounded-md border border-[#2D3A2D]/20 flex items-center justify-center bg-[#F9FBF9] peer-checked:bg-[#7FA980] peer-checked:border-[#7FA980] transition-colors relative">
                                              <svg className="w-3.5 h-3.5 text-white stroke-[3] opacity-0 peer-checked:opacity-100 transition-opacity" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                              </svg>
                                          </div>
                                          <span className="text-[11px] font-bold text-[#1B261B]/60 peer-checked:text-[#7FA980] min-w-[32px] text-right">
                                              {item.isAvailable !== false ? 'موجود' : 'ناموجود'}
                                          </span>
                                      </label>
                                  </div>

                                  {/* Delete Button */}
                                  <button 
                                      onClick={() => {
                                          if (window.confirm(`آیا از حذف "${item.name}" مطمئن هستید؟`)) {
                                              deleteMenuItem(item.id);
                                          }
                                      }}
                                      className="w-10 h-10 bg-red-50 hover:bg-red-500 rounded-full flex items-center justify-center text-red-500 hover:text-white transition-colors border border-red-100 shrink-0"
                                      title="حذف محصول"
                                  >
                                      <Trash2 size={16} />
                                  </button>
                              </div>
                          ))}
                      </div>
                  </>
              )}

              {adminTab === 'users' && (
                  <>
                      <h3 className="text-[12px] font-bold text-[#7FA980] mb-4 mr-2 uppercase tracking-widest">جستجو و لیست کاربران ({allUsers.length})</h3>
                      
                      {/* Search Bar */}
                      <div className="relative mb-6">
                          <input 
                              value={userSearchQuery}
                              onChange={e => setUserSearchQuery(e.target.value)}
                              type="text" 
                              placeholder="جستجوی کاربر با نام یا شماره موبایل..." 
                              className="w-full bg-white border border-[#2D3A2D]/10 rounded-[1.5rem] pr-12 pl-4 py-3 text-sm font-bold text-[#2D3A2D] placeholder-[#2D3A2D]/40 focus:outline-none focus:border-[#7FA980] shadow-sm text-right"
                          />
                          <div className="absolute right-4 top-1/2 -translate-y-1/2 text-[#2D3A2D]/40">
                              <Search size={18} />
                          </div>
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                          {/* Right: Interactive Users List */}
                          <div className="lg:col-span-5 space-y-3">
                              {allUsers.filter(u => 
                                  u.name.toLowerCase().includes(userSearchQuery.toLowerCase()) || 
                                  u.phone.includes(userSearchQuery)
                              ).length === 0 ? (
                                  <p className="text-center text-xs text-gray-400 py-8 bg-white/50 rounded-[1.5rem] font-bold">هیچ کاربری یافت نشد</p>
                              ) : (
                                  allUsers.filter(u => 
                                      u.name.toLowerCase().includes(userSearchQuery.toLowerCase()) || 
                                      u.phone.includes(userSearchQuery)
                                  ).map((user, idx) => {
                                      const isSelected = selectedUserDetail?.phone === user.phone;
                                      return (
                                          <div 
                                              key={idx} 
                                              onClick={() => {
                                                  setSelectedUserDetail(user);
                                                  setSelectedOnlineOrderDetail(null);
                                              }}
                                              className={`rounded-[1.5rem] p-4 shadow-sm border transition-all cursor-pointer select-none ${
                                                  isSelected 
                                                      ? 'bg-[#E8F5E9]/80 border-[#7FA980] scale-[1.01] ring-2 ring-[#7FA980]/20' 
                                                      : 'bg-white hover:bg-gray-50/70 border-[#2D3A2D]/5'
                                              } flex justify-between items-center`}
                                          >
                                              <div className="flex items-center gap-3">
                                                  <div className="w-10 h-10 bg-[#E8F5E9] rounded-full flex items-center justify-center text-[#7FA980] font-bold border border-[#7FA980]/10">
                                                      <User size={18} />
                                                  </div>
                                                  <div className="flex flex-col text-right">
                                                      <span className="font-bold text-[#1B261B] text-sm">{user.name}</span>
                                                      <span className="text-[11px] font-mono mt-0.5 font-medium text-[#2D3A2D]/50 bg-[#F9FBF9] px-2 py-0.5 rounded-md" dir="ltr">{user.phone}</span>
                                                  </div>
                                              </div>
                                              <div className="flex flex-col items-end">
                                                  <span className="text-[10px] text-[#2D3A2D]/40 font-bold mb-1">کل سفارشات</span>
                                                  <span className="text-[14px] font-bold text-[#7FA980]">{user.purchases}</span>
                                              </div>
                                          </div>
                                      );
                                  })
                              )}
                          </div>

                          {/* Left: Interactive User Detail Panel with Online Orders and Manual Store Invoices */}
                          <div className="lg:col-span-7 space-y-4">
                              {selectedUserDetail ? (() => {
                                  // Gather user online orders
                                  const userOnlineOrders = orders.filter(o => o.userId === selectedUserDetail.id);
                                  // Gather customer manual/in-store invoices from invoicesList matching customerPhone
                                  const userManualInvoices = invoicesList.filter(inv => inv.customerPhone && inv.customerPhone.trim() === selectedUserDetail.phone.trim());

                                  const handlePreFillManualInvoice = () => {
                                      setInvCustomerPhone(selectedUserDetail.phone);
                                      setInvCustomerName(selectedUserDetail.name);
                                      // Switch to Accounting tab
                                      setAccountingSubTab('new_invoice');
                                      setAdminTab('accounting');
                                      showToast(`فاکتور جدید برای ${selectedUserDetail.name} آماده شد ✔`);
                                  };

                                  return (
                                      <div className="bg-[#FAF9F6] border border-gray-150/60 rounded-[2rem] p-6 text-right space-y-6 shadow-sm">
                                          {/* Customer Profile Header */}
                                          <div className="flex items-center justify-between border-b border-gray-150 pb-4">
                                              <div className="flex items-center gap-3.5">
                                                  <div className="w-12 h-12 bg-[#7FA980] text-white rounded-2xl flex items-center justify-center font-bold text-lg shadow-sm">
                                                      {selectedUserDetail.name.charAt(0)}
                                                  </div>
                                                  <div>
                                                      <h4 className="font-serif font-black text-sm text-[#1B261B]">{selectedUserDetail.name}</h4>
                                                      <p className="text-[11px] text-gray-500 font-mono mt-0.5" dir="ltr">{selectedUserDetail.phone}</p>
                                                  </div>
                                              </div>
                                              <button 
                                                  onClick={() => setSelectedUserDetail(null)}
                                                  className="bg-gray-200/60 hover:bg-gray-300 text-gray-600 px-3 py-1.5 rounded-xl text-[10px] font-bold transition-all"
                                              >
                                                  بستن پنل ✖
                                              </button>
                                          </div>

                                          {/* Key Actions Block */}
                                          <div className="bg-white rounded-2xl p-4 border border-gray-100 flex items-center justify-between gap-4">
                                              <div className="space-y-0.5">
                                                  <span className="text-[10px] text-gray-400 block font-bold">ثبت سفارشات فیزیکی</span>
                                                  <p className="text-xs text-[#2D3A2D]/70 font-semibold leading-relaxed">ثبت سریع و صدور مستقیم فاکتور دستی</p>
                                              </div>
                                              <button 
                                                  onClick={handlePreFillManualInvoice}
                                                  className="bg-[#7FA980] hover:bg-[#688E69] text-white text-[11px] font-bold px-4 py-2.5 rounded-xl transition-all shadow-sm shrink-0 flex items-center gap-1"
                                              >
                                                  📝 ثبت سفارش دستی جدید
                                              </button>
                                          </div>

                                          {/* Core History Tabs Container */}
                                          <div className="space-y-5">
                                              
                                              {/* 1. Online Menu Orders Column */}
                                              <div className="space-y-3">
                                                  <h5 className="font-serif font-black text-xs text-[#7FA980] border-r-2 border-[#7FA980] pr-2">سفارشات آنلاین سایت ({userOnlineOrders.length})</h5>
                                                  {userOnlineOrders.length === 0 ? (
                                                      <p className="text-[11px] text-gray-400 font-bold bg-white p-4 rounded-xl border border-gray-100">هیچ سفارش آنلاینی برای این کاربر یافت نشد.</p>
                                                  ) : (
                                                      <div className="space-y-2">
                                                          {userOnlineOrders.map((order) => {
                                                              const isExpanded = selectedOnlineOrderDetail === order.id;
                                                              const orderDateStr = new Date(order.date).toLocaleDateString("fa-IR", {
                                                                  year: 'numeric',
                                                                  month: 'short',
                                                                  day: 'numeric',
                                                                  hour: '2-digit',
                                                                  minute: '2-digit'
                                                              });
                                                              return (
                                                                  <div 
                                                                      key={order.id}
                                                                      className="bg-white border border-gray-100 p-3 rounded-xl shadow-sm space-y-2"
                                                                  >
                                                                      <div 
                                                                          onClick={() => setSelectedOnlineOrderDetail(isExpanded ? null : order.id)}
                                                                          className="flex items-center justify-between cursor-pointer select-none"
                                                                      >
                                                                          <div className="flex flex-col text-right">
                                                                              <span className="text-xs font-bold text-gray-800">کد سفارش: {order.id}</span>
                                                                              <span className="text-[10px] text-gray-400 mt-0.5">{orderDateStr}</span>
                                                                          </div>
                                                                          <div className="text-left font-serif font-black text-xs text-[#1B261B]">
                                                                              {order.total.toLocaleString("fa-IR")} تومان
                                                                              <span className="text-[10px] text-indigo-500 font-sans font-bold block mt-1 hover:underline">
                                                                                  {isExpanded ? '▲ پنهان‌سازی جزئیات' : '▼ نمایش جزئیات'}
                                                                               </span>
                                                                          </div>
                                                                      </div>

                                                                      {/* Order Items Detail Droplist */}
                                                                      {isExpanded && (
                                                                          <div className="pt-2 border-t border-gray-50 mt-2 space-y-1 bg-gray-50 p-2.5 rounded-lg text-[11px]">
                                                                              {order.items.map((i, k) => (
                                                                                  <div key={k} className="flex justify-between items-center text-gray-600 py-0.5">
                                                                                      <span className="font-bold text-right">{i.item.name}</span>
                                                                                      <span className="font-mono" dir="ltr">x{i.quantity} — {(Number(i.item.price) * i.quantity).toLocaleString("fa-IR")} تومان</span>
                                                                                  </div>
                                                                              ))}
                                                                              <div className="pt-1.5 border-t border-gray-200 flex justify-between items-center text-xs font-serif font-black text-[#1B261B]">
                                                                                  <span>مجموع تسویه شده:</span>
                                                                                  <span>{order.total.toLocaleString("fa-IR")} تومان</span>
                                                                              </div>
                                                                          </div>
                                                                      )}
                                                                  </div>
                                                              );
                                                          })}
                                                      </div>
                                                  )}
                                              </div>

                                              {/* 2. Manual Cashier Invoices Column */}
                                              <div className="space-y-3">
                                                  <h5 className="font-serif font-black text-xs text-orange-600 border-r-2 border-orange-600 pr-2">سفارشات/فاکتورهای دستی و حضوری ({userManualInvoices.length})</h5>
                                                  {userManualInvoices.length === 0 ? (
                                                      <p className="text-[11px] text-gray-400 font-bold bg-white p-4 rounded-xl border border-gray-100">هیچ فاکتور دستی یا خرید حضوری ثبت نشده است.</p>
                                                  ) : (
                                                      <div className="space-y-2">
                                                          {userManualInvoices.map((inv) => {
                                                              const invDateStr = new Date(inv.date).toLocaleDateString("fa-IR", {
                                                                  year: 'numeric',
                                                                  month: 'short',
                                                                  day: 'numeric',
                                                                  hour: '2-digit',
                                                                  minute: '2-digit'
                                                              });
                                                              return (
                                                                  <div 
                                                                      key={inv.id}
                                                                      className="bg-white border border-gray-100 p-3 rounded-xl shadow-sm space-y-2 flex items-center justify-between"
                                                                  >
                                                                      <div className="flex flex-col text-right">
                                                                          <span className="text-xs font-bold text-gray-800 font-mono">فاکتور: {inv.id}</span>
                                                                          <span className="text-[10px] text-gray-400 mt-0.5">{invDateStr}</span>
                                                                          <span className="text-[9px] text-[#7FA980] font-bold mt-0.5">طرز پرداخت: {
                                                                              inv.paymentMethod === 'pos' ? 'دستگاه کارتخوان' :
                                                                              inv.paymentMethod === 'cash' ? 'نقدی' :
                                                                              inv.paymentMethod === 'card_to_card' ? 'کارت به کارت' : 'نسیه دفتری'
                                                                          }</span>
                                                                      </div>
                                                                      <div className="text-left space-y-1.5 shrink-0">
                                                                          <p className="font-serif font-black text-xs text-[#1B261B]">{inv.grandTotal.toLocaleString("fa-IR")} تومان</p>
                                                                          <button
                                                                              type="button" 
                                                                              onClick={() => setCreatedInvoiceReceipt(inv)}
                                                                              className="bg-gray-100 hover:bg-orange-100 text-orange-600 hover:text-orange-700 px-2.5 py-1 rounded-lg text-[9px] font-bold block text-left transition-colors"
                                                                          >
                                                                              🖨️ فیش پرینتر
                                                                          </button>
                                                                      </div>
                                                                  </div>
                                                              );
                                                          })}
                                                      </div>
                                                  )}
                                              </div>

                                          </div>
                                      </div>
                                  );
                              })() : (
                                  <div className="h-full bg-slate-50 border border-dashed border-gray-200 rounded-[2rem] flex flex-col items-center justify-center p-8 text-center min-h-[300px]">
                                      <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center text-gray-300 shadow-sm mb-4">
                                          <User size={22} className="opacity-60" />
                                      </div>
                                      <p className="text-xs text-gray-400 font-bold leading-relaxed">برای مشاهده کلیه جزئیات، سفارشات آنلاین و فاکتورهای دستی هر مشتری، روی نام یکی از کاربران در لیست سمت راست کلیک نمایید.</p>
                                  </div>
                              )}
                          </div>
                      </div>
                  </>
              )}

              {adminTab === 'categories' && (
                  <>
                      <div className="flex justify-between items-center mb-4">
                          <h3 className="text-[12px] font-bold text-[#7FA980] mr-2 uppercase tracking-widest">تغییر ترتیب، ویرایش و حذف دسته‌بندی‌ها ({categories.length})</h3>
                      </div>

                      {/* Create Class Section */}
                      <CategoryAddSection />

                      {/* Display Categories with order/edit/delete */}
                      <div className="space-y-3 mb-8">
                          {categories.map((cat, idx) => {
                              const isEditing = editingCategory?.id === cat.id;
                              return (
                                  <div key={cat.id || idx} className="bg-white rounded-[1.5rem] p-4 shadow-sm border border-[#2D3A2D]/5 flex flex-col gap-4">
                                      {isEditing ? (
                                          <div className="flex flex-col gap-3">
                                              <span className="text-xs font-bold text-[#7FA980]">ویرایش دسته‌بندی</span>
                                              <div className="flex gap-2 w-full overflow-x-auto pb-2 no-scrollbar">
                                                  {AVAILABLE_ICONS.map(icon => (
                                                      <button 
                                                          key={icon} 
                                                          type="button"
                                                          onClick={() => setEditCategoryIcon(icon)}
                                                          className={`w-9 h-9 shrink-0 rounded-full flex items-center justify-center transition-colors ${editCategoryIcon === icon ? 'bg-[#7FA980] text-white' : 'bg-[#F9FBF9] text-[#2D3A2D]/50 border border-[#2D3A2D]/10'}`}
                                                      >
                                                          {getIconComponent(icon, 14)}
                                                      </button>
                                                  ))}
                                              </div>
                                              <div className="flex gap-2">
                                                  <input 
                                                      value={editCategoryName} 
                                                      onChange={e => setEditCategoryName(e.target.value)} 
                                                      type="text" 
                                                      className="flex-1 bg-[#F9FBF9] border border-[#2D3A2D]/10 rounded-[1rem] px-4 py-2.5 text-sm font-bold focus:outline-none focus:border-[#7FA980]"
                                                  />
                                                  <button 
                                                      onClick={() => {
                                                          if (editCategoryName) {
                                                              updateCategory(cat.id, { name: editCategoryName, icon: editCategoryIcon });
                                                              setEditingCategory(null);
                                                          }
                                                      }} 
                                                      className="bg-[#7FA980] text-white px-4 rounded-[1rem] font-bold text-sm hover:bg-[#688E69] transition-colors"
                                                  >
                                                      ذخیره
                                                  </button>
                                                  <button 
                                                      onClick={() => setEditingCategory(null)} 
                                                      className="bg-gray-100 text-gray-500 px-4 rounded-[1rem] font-bold text-xs hover:bg-gray-200 transition-colors"
                                                  >
                                                      انصراف
                                                  </button>
                                              </div>
                                          </div>
                                      ) : (
                                          <div className="flex items-center gap-3 justify-between w-full">
                                              <div className="flex items-center gap-3">
                                                  {/* Reorder arrows */}
                                                  <div className="flex flex-col gap-0.5 shrink-0 ml-1">
                                                      <button 
                                                          disabled={idx === 0}
                                                          onClick={() => {
                                                              const nextCats = [...categories];
                                                              const temp = nextCats[idx];
                                                              nextCats[idx] = nextCats[idx - 1];
                                                              nextCats[idx - 1] = temp;
                                                              reorderCategories(nextCats.map(c => c.id));
                                                          }}
                                                          className={`w-5 h-5 rounded-full flex items-center justify-center border transition-all ${idx === 0 ? 'text-gray-300 border-gray-100 cursor-not-allowed' : 'text-[#7FA980] border-[#7FA980]/20 bg-[#EBF4EB]/40 hover:bg-[#7FA980] hover:text-white'}`}
                                                          title="انتقال به بالا"
                                                      >
                                                          <ChevronUp size={10} />
                                                      </button>
                                                      <button 
                                                          disabled={idx === categories.length - 1}
                                                          onClick={() => {
                                                              const nextCats = [...categories];
                                                              const temp = nextCats[idx];
                                                              nextCats[idx] = nextCats[idx + 1];
                                                              nextCats[idx + 1] = temp;
                                                              reorderCategories(nextCats.map(c => c.id));
                                                          }}
                                                          className={`w-5 h-5 rounded-full flex items-center justify-center border transition-all ${idx === categories.length - 1 ? 'text-gray-300 border-gray-100 cursor-not-allowed' : 'text-[#7FA980] border-[#7FA980]/20 bg-[#EBF4EB]/40 hover:bg-[#7FA980] hover:text-white'}`}
                                                          title="انتقال به پایین"
                                                      >
                                                          <ChevronDown size={10} />
                                                      </button>
                                                  </div>

                                                  <div className="w-10 h-10 bg-[#EBF4EB] text-[#7FA980] rounded-full flex items-center justify-center shrink-0 border border-[#7FA980]/10">
                                                      {getIconComponent(cat.icon, 18)}
                                                  </div>
                                                  <span className="font-serif font-bold text-[#1B261B] text-sm">{cat.name}</span>
                                              </div>

                                              <div className="flex gap-2">
                                                  <button 
                                                      onClick={() => {
                                                          setEditingCategory(cat);
                                                          setEditCategoryName(cat.name);
                                                          setEditCategoryIcon(cat.icon);
                                                      }} 
                                                      className="w-8 h-8 bg-gray-50 text-gray-500 hover:bg-[#EBF4EB] hover:text-[#7FA980] rounded-full flex items-center justify-center transition-colors border border-gray-100 shrink-0"
                                                      title="ویرایش دسته‌بندی"
                                                  >
                                                      <Edit size={12} />
                                                  </button>
                                                  <button 
                                                      onClick={() => {
                                                          if (window.confirm(`آیا از حذف دسته‌بندی "${cat.name}" مطمئن هستید؟ با حذف این دسته‌بندی، دسته‌بندی محصولات متصل به آن خالی خواهد شد.`)) {
                                                              deleteCategory(cat.id);
                                                          }
                                                      }} 
                                                      className="w-8 h-8 bg-red-50 text-red-500 hover:bg-red-500 hover:text-white rounded-full flex items-center justify-center transition-colors border border-red-100 shrink-0"
                                                      title="حذف دسته‌بندی"
                                                  >
                                                      <Trash2 size={12} />
                                                  </button>
                                              </div>
                                          </div>
                                      )}
                                  </div>
                              );
                          })}
                      </div>
                  </>
              )}

              {adminTab === 'accounting' && (() => {
                  const confirmedOrders = orders.filter(o => o.status !== 0);
                  const totalRevenue = confirmedOrders.reduce((sum, o) => sum + o.total, 0);
                  const averageOrder = confirmedOrders.length ? Math.round(totalRevenue / confirmedOrders.length) : 0;
                  
                  // Construct AreaChart daily sales data using localized Persian date strings
                  const dailySalesMap: Record<string, number> = {};
                  orders.forEach(o => {
                      if (o.status !== 0) {
                          const dateObj = new Date(o.date);
                          const formatted = dateObj.toLocaleDateString("fa-IR", { month: "short", day: "numeric" });
                          dailySalesMap[formatted] = (dailySalesMap[formatted] || 0) + o.total;
                      }
                  });
                  // Also include the invoices that were registered with Cash, POS, or Card-to-Card (non-credit / paid invoices)
                  invoicesList.forEach(inv => {
                      if (inv.paymentMethod !== 'credit') {
                          try {
                              const dObj = new Date(inv.date);
                              const formatted = dObj.toLocaleDateString("fa-IR", { month: "short", day: "numeric" });
                              dailySalesMap[formatted] = (dailySalesMap[formatted] || 0) + inv.grandTotal;
                          } catch (e) {}
                      }
                  });

                  const chartData = Object.entries(dailySalesMap).map(([name, sales]) => ({
                      name,
                      sales
                  })).reverse();

                  // Fallback data if empty, to ensure the chart is beautiful and never blank
                  const finalChartData = chartData.length ? chartData : [
                      { name: "۱ خرداد", sales: 250000 },
                      { name: "۵ خرداد", sales: 480000 },
                      { name: "۱۰ خرداد", sales: 620000 },
                      { name: "۱۵ خرداد", sales: 910000 },
                      { name: "۲۰ خرداد", sales: 1250000 }
                  ];

                   // Filtered menu items for Quick Add
                   let filteredMenuItems = menuItems;
                   if (invoiceCategoryFilter !== "همه") {
                       filteredMenuItems = menuItems.filter(item => item.category === invoiceCategoryFilter);
                   }
                   if (invoiceSearchProduct.trim()) {
                       filteredMenuItems = filteredMenuItems.filter(item => item.name.includes(invoiceSearchProduct));
                   }

                   // Calculations for Current Invoice
                   const invSubtotal = selectedInvoiceItems.reduce((sum, entry) => sum + (entry.item.price * entry.quantity), 0);
                   const invVatTotal = selectedInvoiceItems.reduce((sum, entry) => {
                       const itemTotal = entry.item.price * entry.quantity;
                       // Apply potential menu discount to VAT base
                       const discountedTotal = entry.item.discount ? itemTotal * (1 - entry.item.discount / 100) : itemTotal;
                       return sum + Math.round(discountedTotal * (entry.vatPercent / 100));
                   }, 0);
                   
                   const invGrandTotal = Math.max(0, invSubtotal + invVatTotal + Number(invServiceFee) - Number(invDiscount));

                   // Matching suggestion clients list
                   const matchedUserSuggestions = allUsers.filter(u => {
                       if (!invCustomerPhone.trim()) return false;
                       const cleanedPhone = normalizePersianDigits(u.phone);
                       const cleanedSearch = normalizePersianDigits(invCustomerPhone);
                       return cleanedPhone.includes(cleanedSearch) || u.name.includes(invCustomerPhone);
                   }).slice(0, 5);

                   // Handle Final Invoice Issue
                   const handleCreateInvoice = async () => {
                       if (!activeRegister) {
                           showToast("⚠️ صندوق روزانه در حال حاضر بسته است. برای ثبت فاکتور جدید ابتدا از منوی «صندوق روزانه» صندوق را باز کنید.");
                           return;
                       }

                       if (selectedInvoiceItems.length === 0) {
                           showToast("لطفا حداقل یک کالا به فاکتور خود اضافه کنید ☕");
                           return;
                       }

                       // Check for credit payment requirements
                       if (invPaymentMethod === 'credit' && !invCustomerPhone.trim()) {
                           showToast("برای ثبت نسیه، وارد کردن شماره همراه مشتری جهت مدیریت بدهی الزامی است ⚠️");
                           return;
                       }

                       const currentSeqNum = activeRegister.nextInvoiceNum;
                       const invoiceId = `FAC-${String(currentSeqNum).padStart(3, '0')}`;
                       const dateNow = new Date().toISOString();
                       
                       const newInvoice = {
                           id: invoiceId,
                           sequenceNo: currentSeqNum,
                           registerId: activeRegister.id,
                           customerName: invCustomerName.trim() || 'مشتری پذیرایی',
                           customerPhone: invCustomerPhone.trim(),
                           items: selectedInvoiceItems.map(entry => ({
                               itemId: entry.item.id,
                               name: entry.item.name,
                               price: entry.item.price,
                               quantity: entry.quantity,
                               vatPercent: entry.vatPercent,
                               discountPercent: entry.item.discount || 0,
                               rowTotal: entry.item.price * entry.quantity
                           })),
                           subtotal: invSubtotal,
                           vatTotal: invVatTotal,
                           discount: Number(invDiscount),
                           serviceFee: Number(invServiceFee),
                           grandTotal: invGrandTotal,
                           paymentMethod: invPaymentMethod,
                           date: dateNow
                       };

                       // Handle user registration if requested and not matched
                       if (invRegisterToClub && invCustomerPhone.trim() && !invCustomerMatched) {
                           try {
                               await supabase.from('profiles').insert({
                                   id: Math.random().toString(36).substring(2, 11),
                                   phone: invCustomerPhone.trim(),
                                   name: invCustomerName.trim() || 'عضو جدید رواق',
                                   pin: '1234',
                                   is_admin: false
                               });
                           } catch (e) {
                               console.error(e);
                           }
                       }

                       const nextInvoices = [newInvoice, ...invoicesList];
                       const nextDebts = { ...debtsList };

                       // Handle credit logs
                       if (invPaymentMethod === 'credit') {
                           const phoneKey = invCustomerPhone.trim();
                           const debtName = invCustomerName.trim() || 'مشتری نسیه پرداز';
                           if (!nextDebts[phoneKey]) {
                               nextDebts[phoneKey] = {
                                   name: debtName,
                                   phone: phoneKey,
                                   balance: 0,
                                   transactions: []
                               };
                           }
                           nextDebts[phoneKey].balance += invGrandTotal;
                           nextDebts[phoneKey].transactions.push({
                               id: invoiceId,
                               type: 'purchase',
                               amount: invGrandTotal,
                               description: 'خرید چکی/نسیه اقلام فاکتور',
                               date: dateNow
                           });
                       }

                       // Persist Invoices & Debts
                       await saveAccountingData(nextInvoices, nextDebts);

                       // Upgrade Active Register sequence
                       const updatedActiveReg = {
                           ...activeRegister,
                           nextInvoiceNum: activeRegister.nextInvoiceNum + 1
                       };
                       await saveRegisterData(updatedActiveReg, registersHistory);

                       playSuccessSound();
                       showToast(`فاکتور ${invoiceId} با موفقیت ثبت شد 🎉`);

                       // Open print confirmation dialogue as requested
                       setCreatedInvoiceReceipt(newInvoice);

                       // Reset Invoicing Form states
                       setSelectedInvoiceItems([]);
                       setInvCustomerPhone("");
                       setInvCustomerName("");
                       setInvCustomerMatched(null);
                       setInvRegisterToClub(false);
                       setInvDiscount(0);
                       setInvServiceFee(0);
                       setInvPaymentMethod('pos');
                       
                       // Reload user list to catch new client memberships if any
                       try {
                           await checkDbConnection();
                       } catch (err) {}
                   };

                  // Debt Repay helper
                  const handleRepayDebt = async () => {
                      if (!selectedDebtor) return;
                      const amountNum = Number(repayAmount);
                      if (isNaN(amountNum) || amountNum <= 0) {
                          showToast("لطفا مبلغ پرداختی معتبری وارد کنید 🪙");
                          return;
                      }

                      const nextDebts = { ...debtsList };
                      const phoneKey = selectedDebtor.phone;

                      if (nextDebts[phoneKey]) {
                          nextDebts[phoneKey].balance = Math.max(0, nextDebts[phoneKey].balance - amountNum);
                          nextDebts[phoneKey].transactions.push({
                              id: `PAY-${Math.floor(1000 + Math.random() * 9000)}`,
                              type: 'payment',
                              amount: amountNum,
                              method: repayMethod,
                              description: `بازپرداخت بدهی از طریق روش: ${repayMethod === 'pos' ? 'کارتخوان' : repayMethod === 'cash' ? 'نقدی' : 'کارت به کارت'}`,
                              date: new Date().toISOString()
                          });

                          await saveAccountingData(invoicesList, nextDebts);
                          playSoftChime();
                          showToast(`بازپرداخت با موفقیت ثبت شد و از حساب کسر گردید.`);
                          setRepayAmount("");
                          setSelectedDebtor(nextDebts[phoneKey]);
                      }
                  };

                  const debtorsArray = Object.values(debtsList) as Array<{ name: string; phone: string; balance: number; transactions: any[] }>;
                  const filteredDebtors = debtorsArray.filter(d => 
                      d.name.includes(debtSearchQuery) || d.phone.includes(debtSearchQuery)
                  );

                  return (
                      <div className="space-y-6">
                          <div className="flex flex-col md:flex-row md:items-center md:justify-between border-b border-gray-100 pb-4">
                              <div>
                                  <h3 className="text-base font-serif font-black text-[#1B261B] text-right">سامانه هوشمند مالی و فاکتور کافه رَواق</h3>
                                  <p className="text-[10px] text-[#2D3A2D]/55 text-right mt-1 font-bold">مدیریت فاکتورها، مالیات کالایی، باشگاه مشتریان و تسویه حساب نسیه (دفتر کل)</p>
                              </div>
                              
                              {/* Sub-tab Selectors */}
                              <div className="flex flex-wrap items-center gap-1 bg-[#F1F6F1] rounded-2xl p-1 mt-4 md:mt-0 font-medium">
                                  <button 
                                      onClick={() => {
                                          setAccountingSubTab('new_invoice');
                                          setCreatedInvoiceReceipt(null);
                                      }}
                                      className={`px-4 py-2 text-xs rounded-xl transition-all duration-300 flex items-center gap-1.5 ${
                                          accountingSubTab === 'new_invoice' 
                                              ? 'bg-white text-[#7FA980] shadow-sm font-bold' 
                                              : 'text-[#2D3A2D]/60 hover:text-gray-900'
                                      }`}
                                  >
                                      <Receipt size={14} />
                                      ثبت فاکتور جدید
                                  </button>
                                  <button 
                                      onClick={() => {
                                          setAccountingSubTab('invoices_list');
                                          setCreatedInvoiceReceipt(null);
                                      }}
                                      className={`px-4 py-2 text-xs rounded-xl transition-all duration-300 flex items-center gap-1.5 ${
                                          accountingSubTab === 'invoices_list' 
                                              ? 'bg-white text-[#7FA980] shadow-sm font-bold' 
                                              : 'text-[#2D3A2D]/60 hover:text-gray-900'
                                      }`}
                                  >
                                      <ListOrdered size={14} />
                                      فاکتورهای ثبت‌شده
                                  </button>
                                  <button 
                                      onClick={() => {
                                          setAccountingSubTab('purchase_invoices');
                                          setCreatedInvoiceReceipt(null);
                                      }}
                                      className={`px-4 py-2 text-xs rounded-xl transition-all duration-300 flex items-center gap-1.5 ${
                                          accountingSubTab === 'purchase_invoices' 
                                              ? 'bg-white text-[#7FA980] shadow-sm font-bold' 
                                              : 'text-[#2D3A2D]/60 hover:text-gray-900'
                                      }`}
                                  >
                                      <PackagePlus size={14} />
                                      خرید کالا (بار)
                                  </button>
                                  <button 
                                      onClick={() => {
                                          setAccountingSubTab('debts');
                                          setSelectedDebtor(null);
                                      }}
                                      className={`px-4 py-2 text-xs rounded-xl transition-all duration-300 flex items-center gap-1.5 ${
                                          accountingSubTab === 'debts' 
                                              ? 'bg-white text-[#7FA980] shadow-sm font-bold' 
                                              : 'text-[#2D3A2D]/60 hover:text-gray-900'
                                      }`}
                                  >
                                      <Users size={14} />
                                      دفتر نسیه و بدهکاران
                                      {debtorsArray.filter(d => d.balance > 0).length > 0 && (
                                          <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
                                      )}
                                  </button>
                                  <button 
                                      onClick={() => setAccountingSubTab('stats')}
                                      className={`px-4 py-2 text-xs rounded-xl transition-all duration-300 flex items-center gap-1.5 ${
                                          accountingSubTab === 'stats' 
                                              ? 'bg-white text-[#7FA980] shadow-sm font-bold' 
                                              : 'text-[#2D3A2D]/60 hover:text-gray-900'
                                      }`}
                                  >
                                      <DollarSign size={14} />
                                      آمار و گزارش فروش
                                   </button>
                                   <button 
                                       onClick={() => {
                                           setAccountingSubTab('register');
                                           setCreatedInvoiceReceipt(null);
                                       }}
                                       className={`px-4 py-2 text-xs rounded-xl transition-all duration-300 flex items-center gap-1.5 ${
                                           accountingSubTab === 'register' 
                                               ? 'bg-white text-[#7FA980] shadow-sm font-bold' 
                                               : 'text-[#2D3A2D]/60 hover:text-gray-900'
                                       }`}
                                   >
                                       <Clock size={14} />
                                       صندوق روزانه
                                       {!activeRegister && (
                                           <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                                       )}
                                   </button>
                                   <button className="hidden">
                                       خالی
                                  </button>
                              </div>
                          </div>

                          {/* SUBTAB CONTENT 1: REGISTER NEW INVOICE */}
                          {accountingSubTab === 'new_invoice' && (
                              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-right">
                                  
                                  {/* Left side: Invoice Details Form / Table of selected items (7 cols) */}
                                  <div className="lg:col-span-7 space-y-6">
                                      {/* Customer Info Card */}
                                      <div className="bg-white rounded-3xl p-5 shadow-sm border border-gray-100 space-y-4">
                                          <div className="flex items-center justify-between border-b border-gray-50 pb-2">
                                              <span className="text-xs font-serif font-black text-[#1B261B]">۱. اطلاعات شخصی مشتری</span>
                                              <span className="text-[10px] text-gray-400 font-bold">باهماهنگی هوشمند باشگاه رَواق</span>
                                          </div>

                                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                              <div className="relative space-y-1">
                                                  <label className="text-[10px] text-gray-500 font-bold block">شماره همراه</label>
                                                  <div className="relative">
                                                      <input 
                                                          type="text"
                                                          value={invCustomerPhone}
                                                          onChange={e => handlePhoneChange(e.target.value)}
                                                          placeholder="مثال: ۰۹۱۲۳۴۵۶۷۸۹"
                                                          className="w-full bg-[#fcfdfc] border border-gray-150 rounded-2xl py-2.5 px-3.5 text-xs text-right focus:outline-none focus:border-[#7FA980]"
                                                      />
                                                      {invCustomerMatched && (
                                                          <div className="absolute left-3 top-2.5">
                                                              <span className="bg-emerald-50 text-emerald-600 text-[9px] px-2 py-0.5 rounded-full font-serif font-black flex items-center gap-1 border border-emerald-100">
                                                                  عضو باشگاه
                                                              </span>
                                                          </div>
                                                      )}
                                                  </div>

                                                  {/* Phone Matching dropdown suggestions */}
                                                  {matchedUserSuggestions.length > 0 && !invCustomerMatched && (
                                                      <div className="absolute right-0 left-0 z-30 bg-white border border-gray-100 rounded-2xl shadow-lg p-2 mt-1 space-y-1 max-h-48 overflow-y-auto">
                                                          <p className="text-[9px] text-gray-400 pb-1 border-b border-gray-50 mb-1 font-bold">مشتریان پیشنهادی باشگاه:</p>
                                                          {matchedUserSuggestions.map(user => (
                                                              <button
                                                                  key={user.id}
                                                                  type="button"
                                                                  onClick={() => {
                                                                      setInvCustomerPhone(user.phone);
                                                                      setInvCustomerName(user.name);
                                                                      setInvCustomerMatched(user);
                                                                      showToast(`مشتری "${user.name}" انتخاب شد`);
                                                                  }}
                                                                  className="w-full text-right p-2.5 text-xs hover:bg-[#F9FBF9] rounded-xl flex justify-between items-center transition-colors"
                                                              >
                                                                  <span className="font-bold text-gray-800">{user.name}</span>
                                                                  <span className="text-[10px] font-mono text-gray-400">{user.phone}</span>
                                                              </button>
                                                          ))}
                                                      </div>
                                                  )}
                                              </div>

                                              <div className="space-y-1">
                                                  <label className="text-[10px] text-gray-500 font-bold block">نام و نام خانوادگی</label>
                                                  <input 
                                                      type="text"
                                                      value={invCustomerName}
                                                      onChange={e => setInvCustomerName(e.target.value)}
                                                      placeholder="مثال: علی رضایی (نام گویای مشتری)"
                                                      className="w-full bg-[#fcfdfc] border border-gray-150 rounded-2xl py-2.5 px-3.5 text-xs text-right focus:outline-none focus:border-[#7FA980]"
                                                  />
                                              </div>
                                          </div>

                                          {/* Duplicate notification & automatic club adder options */}
                                          {invCustomerPhone.trim().length >= 4 && (
                                              <div>
                                                  {invCustomerMatched ? (
                                                      <div className="bg-emerald-50/50 rounded-2xl p-3 border border-emerald-100/30 text-emerald-800 text-[11px] leading-relaxed flex items-center justify-between">
                                                          <span>
                                                              ✨ <strong>مشتری تکراری تشخیص داده شد:</strong> فاکتور جدید همگام‌سازی شده و در پیشخوان حساب آقای/خانم <strong>{invCustomerMatched.name}</strong> ثبت خواهد شد.
                                                          </span>
                                                      </div>
                                                  ) : (
                                                      <div className="bg-[#FAEFEF]/45 rounded-2xl p-3 border border-red-50 text-[#C0392B] text-[11px] flex items-center justify-between flex-wrap gap-2">
                                                          <span>
                                                              ⚠️ شماره همراه جدید است. آیا این شخص را در باشگاه مشتریان رَواق ثبت نام می‌کنید؟
                                                          </span>
                                                          <button
                                                              type="button"
                                                              onClick={handleRegisterClubUserInAccounting}
                                                              className="bg-white hover:bg-red-50 text-red-700 px-3 py-1.5 rounded-xl border border-red-100 text-[10px] font-bold flex items-center gap-1 transition-all"
                                                          >
                                                              <UserPlus size={11} />
+ عضویت سریع در باشگاه مشتریان
                                                          </button>
                                                      </div>
                                                  )}
                                              </div>
                                          )}
                                      </div>

                                      {/* Bill items table card */}
                                      <div className="bg-white rounded-3xl p-5 shadow-sm border border-gray-100 space-y-4">
                                          <div className="flex items-center justify-between border-b border-gray-50 pb-2">
                                              <span className="text-xs font-serif font-black text-[#1B261B]">۲. اقلام انتخاب شده فاکتور</span>
                                              <span className="text-[10px] text-[#7FA980] font-black">{selectedInvoiceItems.length} عنوان کالا</span>
                                          </div>

                                          {selectedInvoiceItems.length === 0 ? (
                                              <div className="py-12 text-center text-gray-400 space-y-2">
                                                  <Receipt size={32} className="mx-auto text-gray-200" />
                                                  <p className="text-xs font-bold">بخش فاکتور خالی است!</p>
                                                  <p className="text-[10px] text-gray-400">از کالاهای منوی کافه در سمت راست، آیتم‌های مورد نظر را اضافه کنید.</p>
                                              </div>
                                          ) : (
                                              <div className="space-y-3">
                                                  {/* Responsive Desktop and Mobile Item Rows */}
                                                  <div className="divide-y divide-gray-100">
                                                      {selectedInvoiceItems.map((entry, idx) => {
                                                          const basePrice = entry.item.price * entry.quantity;
                                                          const discAmt = entry.item.discount ? basePrice * (entry.item.discount / 100) : 0;
                                                          const taxAmt = Math.round((basePrice - discAmt) * (entry.vatPercent / 100));
                                                          
                                                          return (
                                                              <div key={idx} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-right">
                                                                  <div className="flex-1">
                                                                      <h5 className="text-xs font-bold text-gray-800">{entry.item.name}</h5>
                                                                      <span className="text-[10px] text-gray-400 font-bold block mt-0.5">
                                                                          هر واحد: {entry.item.price.toLocaleString("fa-IR")} تومان
                                                                          {entry.item.discount && (
                                                                              <span className="text-red-500 mr-1.5">
                                                                                  ({entry.item.discount}٪ تخفیف منو)
                                                                              </span>
                                                                          )}
                                                                      </span>
                                                                  </div>

                                                                  {/* Individual VAT and Qty controls */}
                                                                  <div className="flex items-center gap-4 justify-between sm:justify-end">
                                                                      {/* Custom Tax selection */}
                                                                      <div className="flex items-center gap-1">
                                                                          <span className="text-[10px] text-gray-400 font-bold whitespace-nowrap">ارزش افزوده:</span>
                                                                          <div className="flex items-center bg-[#F9FBF9] border border-gray-150 rounded-xl px-1.5 py-1">
                                                                              <input 
                                                                                  type="number"
                                                                                  min={0}
                                                                                  max={100}
                                                                                  value={entry.vatPercent}
                                                                                  onChange={e => {
                                                                                      const copy = [...selectedInvoiceItems];
                                                                                      copy[idx].vatPercent = Number(e.target.value);
                                                                                      setSelectedInvoiceItems(copy);
                                                                                  }}
                                                                                  className="w-8 text-center bg-transparent text-xs font-bold leading-tight select-all focus:outline-none"
                                                                              />
                                                                              <span className="text-[10px] text-gray-400">%</span>
                                                                          </div>
                                                                      </div>

                                                                      {/* Quantity adjustor */}
                                                                      <div className="flex items-center bg-[#F1F6F1] rounded-xl px-1 py-0.5">
                                                                          <button 
                                                                              onClick={() => {
                                                                                  const copy = [...selectedInvoiceItems];
                                                                                  copy[idx].quantity += 1;
                                                                                  setSelectedInvoiceItems(copy);
                                                                              }}
                                                                              className="w-6 h-6 text-[#7FA980] hover:bg-white rounded-lg flex items-center justify-center transition-all"
                                                                          >
                                                                              <Plus size={12} />
                                                                          </button>
                                                                          <span className="text-xs font-bold text-gray-800 min-w-[20px] text-center">
                                                                              {entry.quantity}
                                                                          </span>
                                                                          <button 
                                                                              onClick={() => {
                                                                                  const copy = [...selectedInvoiceItems];
                                                                                  if (copy[idx].quantity > 1) {
                                                                                      copy[idx].quantity -= 1;
                                                                                  } else {
                                                                                      copy.splice(idx, 1);
                                                                                  }
                                                                                  setSelectedInvoiceItems(copy);
                                                                              }}
                                                                              className="w-6 h-6 text-gray-500 hover:bg-white rounded-lg flex items-center justify-center transition-all"
                                                                          >
                                                                              <Minus size={12} />
                                                                          </button>
                                                                      </div>

                                                                      {/* Calculated Totals for Row */}
                                                                      <div className="text-left min-w-[80px]">
                                                                          <span className="text-xs font-bold text-[#1B261B]">
                                                                              {((entry.item.price * entry.quantity) + taxAmt).toLocaleString("fa-IR")}
                                                                          </span>
                                                                          <span className="text-[9px] text-gray-400 block font-bold">تومان با مالیات</span>
                                                                      </div>
                                                                  </div>
                                                              </div>
                                                          );
                                                      })}
                                                  </div>
                                              </div>
                                          )}
                                      </div>

                                      {/* Service fee and Manual discount Card */}
                                      <div className="bg-white rounded-3xl p-5 shadow-sm border border-gray-100 grid grid-cols-1 sm:grid-cols-2 gap-4">
                                          <div className="space-y-1">
                                              <label className="text-[10px] text-gray-500 font-bold block flex items-center justify-between">
                                                  <span>تخفیف دستی منصفانه (تومان)</span>
                                                  <span className="text-[9px] text-[#7FA980] font-black">قابل کسر از جمع</span>
                                              </label>
                                              <div className="relative">
                                                  <input 
                                                      type="number"
                                                      value={invDiscount || ""}
                                                      onChange={e => setInvDiscount(Number(e.target.value))}
                                                      placeholder="به عدد..."
                                                      className="w-full bg-[#fcfdfc] border border-gray-150 rounded-2xl py-2 px-3.5 text-xs text-right focus:outline-none focus:border-[#7FA980]"
                                                  />
                                              </div>
                                          </div>

                                          <div className="space-y-1">
                                              <label className="text-[10px] text-gray-500 font-bold block flex items-center justify-between">
                                                  <span>هزینه سرویس بیرون‌بر یا کافه (تومان)</span>
                                                  <span className="text-[9px] text-[#7FA980] font-black">تعرفه‌گذار سالن</span>
                                              </label>
                                              <div className="relative">
                                                  <input 
                                                      type="number"
                                                      value={invServiceFee || ""}
                                                      onChange={e => setInvServiceFee(Number(e.target.value))}
                                                      placeholder="به عدد..."
                                                      className="w-full bg-[#fcfdfc] border border-gray-150 rounded-2xl py-2 px-3.5 text-xs text-right focus:outline-none focus:border-[#7FA980]"
                                                  />
                                              </div>
                                          </div>
                                      </div>
                                  </div>

                                  {/* Right side: Quick Add Item Menus & Summary Checkout (5 cols) */}
                                  <div className="lg:col-span-5 space-y-6">
                                      
                                      {/* Cafe Menu Quick Selector */}
                                      <div className="bg-white rounded-3xl p-5 shadow-sm border border-gray-100 space-y-4">
                                          <span className="text-xs font-serif font-black text-[#1B261B] block border-b border-gray-50 pb-2">اقلام منوی رَواق جهت ثبت سفارش</span>
                                          
                                          {/* Filters */}
                                          <div className="space-y-3">
                                              <div className="relative">
                                                  <span className="absolute right-3.5 top-2 text-gray-400">
                                                      <Search size={14} />
                                                  </span>
                                                  <input 
                                                      type="text" 
                                                      placeholder="جستجوی کالا با نام دستی..."
                                                      value={invoiceSearchProduct}
                                                      onChange={e => setInvoiceSearchProduct(e.target.value)}
                                                      className="w-full bg-[#F9FBF9] border border-gray-100 rounded-xl py-1.5 pr-9 pl-3 text-[11px] text-right focus:outline-none focus:border-[#7FA980]"
                                                  />
                                              </div>

                                              {/* Categories chips horizontal scroll */}
                                              <div className="flex gap-1.5 overflow-x-auto pb-1.5 scrollbar-thin scrollbar-thumb-gray-200">
                                                  <button 
                                                      onClick={() => setInvoiceCategoryFilter("همه")}
                                                      className={`px-3 py-1 rounded-full text-[10px] font-bold whitespace-nowrap transition-all ${
                                                          invoiceCategoryFilter === "همه" 
                                                              ? 'bg-[#7FA980] text-white' 
                                                              : 'bg-gray-50 text-gray-500 hover:bg-gray-100'
                                                      }`}
                                                  >
                                                      همه منو
                                                  </button>
                                                  {categories.map(cat => (
                                                      <button
                                                          key={cat.id}
                                                          onClick={() => setInvoiceCategoryFilter(cat.name)}
                                                          className={`px-3 py-1 rounded-full text-[10px] font-bold whitespace-nowrap transition-all ${
                                                              invoiceCategoryFilter === cat.name
                                                                  ? 'bg-[#7FA980] text-white'
                                                                  : 'bg-gray-50 text-gray-500 hover:bg-gray-100'
                                                          }`}
                                                      >
                                                          {cat.name}
                                                      </button>
                                                  ))}
                                              </div>
                                          </div>

                                          <div className="max-h-72 overflow-y-auto pr-1 space-y-2 divide-y divide-gray-50">
                                              {filteredMenuItems.map(item => {
                                                  const inCartCount = selectedInvoiceItems.find(entry => entry.item.id === item.id)?.quantity || 0;
                                                  
                                                  return (
                                                      <div 
                                                          key={item.id}
                                                          onClick={() => {
                                                              const copy = [...selectedInvoiceItems];
                                                              const existing = copy.find(entry => entry.item.id === item.id);
                                                              if (existing) {
                                                                  existing.quantity += 1;
                                                              } else {
                                                                  copy.push({ item, quantity: 1, vatPercent: 0 });
                                                              }
                                                              setSelectedInvoiceItems(copy);
                                                              playSoftChime();
                                                          }}
                                                          className="pt-2 flex items-center justify-between hover:bg-[#F9FBF9] p-2.5 rounded-2xl cursor-pointer transition-all"
                                                      >
                                                          <div className="text-right flex items-center gap-2">
                                                              {item.image ? (
                                                                  <img 
                                                                      src={item.image} 
                                                                      alt={item.name} 
                                                                      referrerPolicy="no-referrer"
                                                                      className="w-10 h-10 object-cover rounded-xl border border-gray-100"
                                                                  />
                                                              ) : (
                                                                  <div className="w-10 h-10 bg-gray-50 flex items-center justify-center rounded-xl text-gray-400">
                                                                      <Coffee size={14} />
                                                                  </div>
                                                              )}
                                                              <div>
                                                                  <h6 className="text-[11px] font-bold text-gray-800">{item.name}</h6>
                                                                  <span className="text-[9px] text-[#7FA980] font-black">{item.price.toLocaleString("fa-IR")} تومان</span>
                                                              </div>
                                                          </div>

                                                          {/* Add feedback badge */}
                                                          {inCartCount > 0 ? (
                                                              <span className="bg-[#7FA980] text-white text-[10px] w-5 h-5 rounded-full flex items-center justify-center font-bold">
                                                                  {inCartCount}
                                                              </span>
                                                          ) : (
                                                              <span className="text-[10px] text-gray-400 bg-gray-50 hover:bg-[#7FA980] hover:text-white px-2 py-1 rounded-xl transition-all font-bold">
                                                                  + افزودن
                                                              </span>
                                                          )}
                                                      </div>
                                                  );
                                              })}
                                          </div>
                                      </div>

                                      {/* Total Settlement CheckOut Card */}
                                      <div className="bg-white rounded-3xl p-5 shadow-sm border border-gray-100 space-y-4">
                                          <span className="text-xs font-serif font-black text-[#1B261B] block border-b border-gray-50 pb-2">۳. جمع‌بندی فاکتور و پرداخت نهایی</span>
                                          
                                          <div className="space-y-2 text-xs font-bold text-gray-600">
                                              <div className="flex justify-between">
                                                  <span>جمع خرید ناخالص کالا:</span>
                                                  <span>{invSubtotal.toLocaleString("fa-IR")} تومان</span>
                                              </div>
                                              <div className="flex justify-between text-yellow-700">
                                                  <span>ارزش افزوده تفکیکی (VAT):</span>
                                                  <span>{invVatTotal.toLocaleString("fa-IR")} تومان</span>
                                              </div>
                                              {invServiceFee > 0 && (
                                                  <div className="flex justify-between">
                                                      <span>هزینه سرویس:</span>
                                                      <span>{Number(invServiceFee).toLocaleString("fa-IR")} تومان</span>
                                                  </div>
                                              )}
                                              {invDiscount > 0 && (
                                                  <div className="flex justify-between text-[#8E44AD]">
                                                      <span>کسر تخفیف دستی:</span>
                                                      <span>{Number(invDiscount).toLocaleString("fa-IR")} - تومان</span>
                                                  </div>
                                              )}
                                              <hr className="border-dashed border-gray-100 my-2" />
                                              <div className="flex justify-between text-[#1B261B] text-sm font-serif font-black">
                                                  <span>مبلغ نهایی فاکتور:</span>
                                                  <span className="text-[#388E3C]">{invGrandTotal.toLocaleString("fa-IR")} تومان</span>
                                              </div>
                                          </div>

                                          {/* Payment Gateways Selection */}
                                          <div className="space-y-1.5 pt-3">
                                              <label className="text-[10px] text-gray-500 font-bold block">درگاه تسویه و نوع پرداخت:</label>
                                              <div className="grid grid-cols-2 gap-2 text-xs">
                                                  <button 
                                                      type="button"
                                                      onClick={() => setInvPaymentMethod('pos')}
                                                      className={`py-2 px-3 rounded-xl border font-bold flex items-center justify-center gap-1.5 transition-all ${
                                                          invPaymentMethod === 'pos' 
                                                              ? 'bg-[#E8F5E9] border-[#7FA980] text-[#2E7D32]' 
                                                              : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                                                      }`}
                                                  >
                                                      💳 کارتخوان
                                                  </button>
                                                  <button 
                                                      type="button"
                                                      onClick={() => setInvPaymentMethod('cash')}
                                                      className={`py-2 px-3 rounded-xl border font-bold flex items-center justify-center gap-1.5 transition-all ${
                                                          invPaymentMethod === 'cash' 
                                                              ? 'bg-[#EBF4EB] border-[#7FA980] text-[#1E824C]' 
                                                              : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                                                      }`}
                                                  >
                                                      💵 نقدی
                                                  </button>
                                                  <button 
                                                      type="button"
                                                      onClick={() => setInvPaymentMethod('card_to_card')}
                                                      className={`py-2 px-3 rounded-xl border font-bold flex items-center justify-center gap-1.5 transition-all ${
                                                          invPaymentMethod === 'card_to_card' 
                                                              ? 'bg-[#E3F2FD] border-blue-400 text-blue-700' 
                                                              : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                                                      }`}
                                                  >
                                                      🔄 کارت به کارت
                                                  </button>
                                                  <button 
                                                      type="button"
                                                      onClick={() => setInvPaymentMethod('credit')}
                                                      className={`py-2 px-3 rounded-xl border font-bold flex items-center justify-center gap-1.5 transition-all ${
                                                          invPaymentMethod === 'credit' 
                                                              ? 'bg-amber-50 border-amber-300 text-amber-800' 
                                                              : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                                                      }`}
                                                  >
                                                      ⏳ نسیه دفتری
                                                  </button>
                                              </div>
                                              
                                              {invPaymentMethod === 'credit' && (
                                                  <span className="text-[9px] text-amber-700 font-bold block mt-1 leading-relaxed bg-amber-50/50 p-2 rounded-lg">
                                                      💡 فاکتورهای نیسیه‌ای باید مستقیما به نام یک پرونده همراه با شماره موبایل ثبت گردند تا دفتر کل بدهی مشتری فعال بماند.
                                                  </span>
                                              )}
                                          </div>

                                          {/* Submit Button */}
                                          <button 
                                              type="button"
                                              onClick={handleCreateInvoice}
                                              className="w-full bg-[#7FA980] hover:bg-[#688E69] text-white py-3.5 rounded-[1.2rem] text-xs font-serif font-black transition-colors block shadow-md mt-4"
                                          >
                                              ثبت نهایی و صدور فاکتور رسمی
                                          </button>
                                      </div>

                                  </div>
                              </div>
                          )}

                           {/* SUBTAB CONTENT: REGISTERED INVOICES LIST (with Dates and click details) */}
                           {accountingSubTab === 'invoices_list' && (
                               <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 text-right space-y-6">
                                   <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-gray-50 pb-4">
                                       <div>
                                           <h4 className="text-sm font-serif font-black text-[#1B261B]">آرشیو و جستجوی فاکتورهای فروخته شده</h4>
                                           <p className="text-[10px] text-gray-400 font-bold mt-1">با فیلتر جستجوی هوشمند شماره فاکتور، نام و همراه خریدار</p>
                                       </div>
                                       <div className="relative">
                                           <input 
                                               type="text"
                                               placeholder="جستجو با نام فاکتور / شماره همراه..."
                                               value={invoiceListSearchQuery}
                                               onChange={e => setInvoiceListSearchQuery(e.target.value)}
                                               className="w-full sm:w-64 bg-gray-50 border border-gray-100 rounded-2xl py-2 px-4 text-xs pr-8 text-right focus:outline-none focus:ring-1 focus:ring-[#7FA980]"
                                           />
                                           <Search size={14} className="absolute right-3 top-2.5 text-gray-400" />
                                       </div>
                                   </div>

                                   <div className="overflow-x-auto">
                                       <table className="w-full text-xs text-right border-collapse">
                                           <thead>
                                               <tr className="bg-[#F1F6F1] text-[#2D3A2D] font-bold border-b border-gray-250 select-none">
                                                   <th className="py-3 px-4 font-serif font-black">شماره فاکتور</th>
                                                   <th className="py-3 px-4">تاریخ ثبت (شمسی)</th>
                                                   <th className="py-3 px-4">نام خریدار</th>
                                                   <th className="py-3 px-4">شماره تماس</th>
                                                   <th className="py-3 px-4">طرز تسویه</th>
                                                   <th className="py-3 px-4 text-left">مجموع مبلغ</th>
                                                   <th className="py-3 px-4 text-center">عملیات</th>
                                               </tr>
                                           </thead>
                                           <tbody className="divide-y divide-gray-100">
                                               {invoicesList.filter(inv => {
                                                   const match = invoiceListSearchQuery.trim().toLowerCase();
                                                   if (!match) return true;
                                                   return (
                                                       inv.id.toLowerCase().includes(match) ||
                                                       inv.customerName.toLowerCase().includes(match) ||
                                                       (inv.customerPhone && inv.customerPhone.includes(match))
                                                   );
                                               }).length === 0 ? (
                                                   <tr>
                                                       <td colSpan={8} className="text-center py-8 text-gray-400 font-bold">هیچ فاکتوری موافق معیار جستجوی شما یافت نشد.</td>
                                                   </tr>
                                               ) : (
                                                   invoicesList.filter(inv => {
                                                       const match = invoiceListSearchQuery.trim().toLowerCase();
                                                       if (!match) return true;
                                                       return (
                                                           inv.id.toLowerCase().includes(match) ||
                                                           inv.customerName.toLowerCase().includes(match) ||
                                                           (inv.customerPhone && inv.customerPhone.includes(match))
                                                       );
                                                   }).map((inv) => {
                                                       const shamsiDate = new Date(inv.date).toLocaleDateString("fa-IR", {
                                                           year: 'numeric',
                                                           month: 'long',
                                                           day: 'numeric',
                                                           hour: '2-digit',
                                                           minute: '2-digit'
                                                       });
                                                       return (
                                                           <tr key={inv.id} className="hover:bg-gray-50 transition-colors">
                                                               <td className="py-3 px-4 font-mono font-bold text-gray-600">{inv.id}</td>
                                                               <td className="py-3 px-4">{shamsiDate}</td>
                                                               <td className="py-3 px-4 font-bold">{inv.customerName}</td>
                                                               <td className="py-3 px-4 font-mono">{inv.customerPhone || 'ثبت نشده'}</td>
                                                               <td className="py-3 px-4">
                                                                   <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                                                       inv.paymentMethod === 'pos' ? 'bg-indigo-50 text-indigo-600' :
                                                                       inv.paymentMethod === 'cash' ? 'bg-amber-50 text-amber-600' :
                                                                       inv.paymentMethod === 'card_to_card' ? 'bg-orange-50 text-orange-600' : 'bg-red-50 text-red-600'
                                                                   }`}>
                                                                       {inv.paymentMethod === 'pos' ? 'دستگاه کارتخوان' :
                                                                        inv.paymentMethod === 'cash' ? 'نقدی' :
                                                                        inv.paymentMethod === 'card_to_card' ? 'کارت به کارت' : 'نسیه دفتری'}
                                                                   </span>
                                                               </td>
                                                               <td className="py-3 px-4 text-left font-serif font-black text-[#1B261B]">{inv.grandTotal.toLocaleString("fa-IR")} تومان</td>
                                                               <td className="py-3 px-4 text-center">
                                                                   <button 
                                                                       onClick={() => setCreatedInvoiceReceipt(inv)}
                                                                       className="bg-[#1B261B] text-white hover:bg-[#7FA980] px-3.5 py-1.5 rounded-xl text-[10px] font-bold transition-all inline-flex items-center gap-1 shadow-sm"
                                                                   >
                                                                       🖨️ نمایش و چاپ فیش
                                                                   </button>
                                                               </td>
                                                            </tr>
                                                       );
                                                   })
                                               )}
                                           </tbody>
                                       </table>
                                   </div>
                               </div>
                           )}

                           {/* SUBTAB CONTENT: STOCK/GOODS PURCHASE INVOICES (فاکتورهای خرید کالا/بار) */}
                           {accountingSubTab === 'purchase_invoices' && (() => {
                               const overallSpent = purchaseInvoicesList.reduce((sum, item) => sum + Number(item.totalAmount || 0), 0);
                               const unpaidTotal = purchaseInvoicesList.filter(p => p.status === 'unpaid').reduce((sum, item) => sum + Number(item.totalAmount || 0), 0);
                               const paidTotal = overallSpent - unpaidTotal;

                               const handleRegisterPurchaseInvoice = (e: React.FormEvent) => {
                                    e.preventDefault();
                                    if (!purSupplierName.trim()) {
                                        showToast("لطفا نام شخص یا شرکت تامین‌کننده را وارد کنید");
                                        return;
                                    }
                                    
                                    const validItems = purItems.filter(item => item.name.trim() !== "");
                                    const calculatedTotal = validItems.reduce((sum, item) => sum + (Number(item.price || 0) * Number(item.quantity || 1)), 0);
                                    const finalTotalAmount = validItems.length > 0 ? calculatedTotal : Number(purTotalAmount);

                                    if (finalTotalAmount <= 0) {
                                        showToast("لطفا مبلغ یا اقلام فاکتور خرید را مشخص کنید");
                                        return;
                                    }

                                    const itemsSummaryString = validItems.length > 0
                                        ? validItems.map(item => item.name + " (" + item.quantity + "×)").join(" + ")
                                        : (purItemsSummary.trim() || "خرید متفرقه اقلام بار");

                                    const storeItems = validItems.length > 0 
                                        ? validItems.map(item => ({
                                            name: item.name.trim(),
                                            price: Number(item.price || 0),
                                            quantity: Number(item.quantity || 1)
                                          }))
                                        : [{
                                            name: purItemsSummary.trim() || "خرید متفرقه اقلام بار",
                                            price: Number(purTotalAmount),
                                            quantity: 1
                                          }];

                                    const newPurInvoice = {
                                        id: "PUR-" + Math.floor(100000 + Math.random() * 900000),
                                        supplierName: purSupplierName.trim(),
                                        itemsSummary: itemsSummaryString,
                                        items: storeItems,
                                        totalAmount: finalTotalAmount,
                                        date: purPurchaseDate,
                                        status: purPaymentStatus,
                                        paymentMethod: purPaymentMethod,
                                        notes: purNotes.trim()
                                    };

                                    const nextPurchaseList = [newPurInvoice, ...purchaseInvoicesList];
                                    savePurchaseInvoicesData(nextPurchaseList);

                                    // Play sound & Toast
                                    playSoftChime();
                                    showToast("فاکتور خرید " + newPurInvoice.id + " با موفقیت ثبت شد ✔");

                                    // Reset fields
                                    setPurSupplierName("");
                                    setPurItemsSummary("");
                                    setPurTotalAmount(0);
                                    setPurNotes("");
                                    setPurItems([{ name: "", price: 0, quantity: 1 }]);
                                };

                                const handleDeletePurchaseInvoice = (id: string) => {
                                   const confirmed = window.confirm("آیا از حذف این فاکتور خرید اطمینان دارید؟");
                                   if (confirmed) {
                                       const list = purchaseInvoicesList.filter(item => item.id !== id);
                                       savePurchaseInvoicesData(list);
                                       showToast("فاکتور خرید با موفقیت حذف گردید");
                                   }
                               };

                               return (
                                   <div className="space-y-6 text-right font-sans">
                                       
                                       {/* Overview Stats Widgets */}
                                       <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                           <div className="bg-[#FAF9F6] border border-gray-100 rounded-3xl p-5 shadow-sm space-y-1.5">
                                               <span className="text-[10px] text-gray-400 block font-bold">مجموع کل خریدهای ثبت‌شده</span>
                                               <p className="text-xl font-serif font-black text-[#1B261B]">{overallSpent.toLocaleString("fa-IR")} تومان</p>
                                               <div className="w-full bg-[#E5E7EB] h-1.5 rounded-full overflow-hidden mt-2">
                                                   <div className="bg-[#7FA980] h-full rounded-full" style={{ width: '100%' }}></div>
                                               </div>
                                           </div>
                                           <div className="bg-emerald-50/50 border border-emerald-100/40 rounded-3xl p-5 shadow-sm space-y-1.5">
                                               <span className="text-[10px] text-emerald-600 block font-bold">پرداختی‌های تسویه شده</span>
                                               <p className="text-xl font-serif font-black text-emerald-800">{paidTotal.toLocaleString("fa-IR")} تومان</p>
                                               <div className="w-full bg-[#E5E7EB] h-1.5 rounded-full overflow-hidden mt-2">
                                                   <div className="bg-[#7FA980] h-full rounded-full" style={{ width: overallSpent > 0 ? `${(paidTotal / overallSpent) * 100}%` : '0%' }}></div>
                                               </div>
                                           </div>
                                           <div className="bg-red-50/50 border border-red-100/40 rounded-3xl p-5 shadow-sm space-y-1.5">
                                               <span className="text-[10px] text-red-500 block font-bold">بدهی معوقه پرداخت‌نشده</span>
                                               <p className="text-xl font-serif font-black text-red-800">{unpaidTotal.toLocaleString("fa-IR")} تومان</p>
                                               <div className="w-full bg-[#E5E7EB] h-1.5 rounded-full overflow-hidden mt-2">
                                                   <div className="bg-[#7FA980] h-full rounded-full" style={{ width: overallSpent > 0 ? `${(unpaidTotal / overallSpent) * 100}%` : '0%' }}></div>
                                               </div>
                                           </div>
                                       </div>

                                       <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                                           {/* Right: Add New Purchase Invoice Form */}
                                           <form onSubmit={handleRegisterPurchaseInvoice} className="lg:col-span-4 bg-white rounded-3xl p-5 shadow-sm border border-gray-100 space-y-4">
                                               <div className="border-b border-gray-50 pb-2">
                                                   <h4 className="text-xs font-serif font-black text-[#1B261B]">ثبت فاکتور خرید جدید</h4>
                                               </div>

                                               <div className="space-y-1">
                                                   <label className="text-[10px] text-gray-500 font-bold block">فروشنده / تامین‌کننده کالا/بار</label>
                                                   <input 
                                                       type="text"
                                                       value={purSupplierName}
                                                       onChange={e => setPurSupplierName(e.target.value)}
                                                       placeholder="مثال: بازرگانی قهوه شریف"
                                                       className="w-full bg-[#fcfdfc] border border-gray-150 rounded-2xl py-2.5 px-3.5 text-xs text-right focus:outline-none focus:border-[#7FA980]"
                                                   />
                                               </div>

                                               <div className="space-y-1">
                                                   <label className="text-[10px] text-gray-500 font-bold block">شرح بارهای خریداری شده (اختیاری)</label>
                                                   <input 
                                                       type="text"
                                                       value={purItemsSummary}
                                                       onChange={e => setPurItemsSummary(e.target.value)}
                                                       placeholder="مثال: ۲۰ کیلو دانه قهوه جامائیکا + شیرآلات"
                                                       className="w-full bg-[#fcfdfc] border border-gray-150 rounded-2xl py-2.5 px-3.5 text-xs text-right focus:outline-none focus:border-[#7FA980]"
                                                   />
                                               </div>

                                               {/* Interactive Dynamic Purchases Items Builder */}
                                               <div className="space-y-2 border-t border-gray-50 pt-3">
                                                   <div className="flex items-center justify-between">
                                                       <label className="text-[11px] text-[#1B261B] font-black block">اقلام تفکیکی فاکتور خرید</label>
                                                       <button 
                                                           type="button"
                                                           onClick={() => setPurItems([...purItems, { name: "", price: 0, quantity: 1 }])}
                                                           className="text-[10px] text-[#7FA980] hover:text-[#5E835F] font-bold flex items-center gap-0.5"
                                                       >
                                                           + افزودن قلم کالا
                                                       </button>
                                                   </div>

                                                   <div className="space-y-2.5 max-h-48 overflow-y-auto pr-1">
                                                       {purItems.map((item, index) => (
                                                           <div key={index} className="bg-[#FAF9F6]/50 p-2.5 rounded-2xl space-y-2 border border-gray-100 relative">
                                                               {purItems.length > 1 && (
                                                                   <button 
                                                                       type="button"
                                                                       onClick={() => {
                                                                           const copy = [...purItems];
                                                                           copy.splice(index, 1);
                                                                           setPurItems(copy);
                                                                       }}
                                                                       className="absolute left-2 top-2 w-4 h-4 bg-red-50 text-red-600 rounded-full flex items-center justify-center text-[9px] hover:bg-red-500 hover:text-white transition-all shadow-sm border border-red-100 font-black"
                                                                   >
                                                                       ×
                                                                   </button>
                                                               )}
                                                               <div className="grid grid-cols-1">
                                                                   <input 
                                                                       type="text"
                                                                       value={item.name}
                                                                       onChange={e => {
                                                                           const copy = [...purItems];
                                                                           copy[index].name = e.target.value;
                                                                           setPurItems(copy);
                                                                       }}
                                                                       placeholder="نام کالا (مثلا: پودر کاکائو غلیظ)"
                                                                       className="w-full bg-white border border-gray-150 rounded-xl py-1.5 px-3 text-[10px] text-right focus:outline-none focus:border-[#7FA980]"
                                                                   />
                                                               </div>
                                                               <div className="grid grid-cols-2 gap-2">
                                                                   <div className="space-y-0.5">
                                                                       <span className="text-[8.5px] text-gray-400 font-bold block">قیمت خرید (تومان)</span>
                                                                       <input 
                                                                           type="number"
                                                                           value={item.price || ""}
                                                                           onChange={e => {
                                                                               const copy = [...purItems];
                                                                               copy[index].price = Math.max(0, Number(e.target.value));
                                                                               setPurItems(copy);
                                                                           }}
                                                                           placeholder="قیمت واحد"
                                                                           className="w-full bg-white border border-gray-150 rounded-xl py-1 px-2 text-[10px] text-right focus:outline-none focus:border-[#7FA980]"
                                                                       />
                                                                   </div>
                                                                   <div className="space-y-0.5">
                                                                       <span className="text-[8.5px] text-gray-400 font-bold block">تعداد / مقدار</span>
                                                                       <input 
                                                                           type="number"
                                                                           value={item.quantity || ""}
                                                                           onChange={e => {
                                                                               const copy = [...purItems];
                                                                               copy[index].quantity = Math.max(1, Number(e.target.value));
                                                                               setPurItems(copy);
                                                                           }}
                                                                           placeholder="تعداد"
                                                                           className="w-full bg-white border border-gray-150 rounded-xl py-1 px-2 text-[10px] text-right focus:outline-none focus:border-[#7FA980]"
                                                                       />
                                                                   </div>
                                                               </div>
                                                           </div>
                                                       ))}
                                                   </div>
                                               </div>

                                               {/* Subtotal input / output */}
                                               <div className="grid grid-cols-2 gap-3">
                                                   <div className="space-y-1">
                                                       <label className="text-[10px] text-gray-500 font-bold block">مبلغ کل فاکتور (تومان)</label>
                                                       <input 
                                                           type="number"
                                                           disabled={purItems.some(i => i.name.trim() !== "")}
                                                           value={purItems.some(i => i.name.trim() !== "") 
                                                               ? purItems.reduce((sum, i) => sum + (Number(i.price || 0) * Number(i.quantity || 1)), 0)
                                                               : (purTotalAmount || "")}
                                                           onChange={e => setPurTotalAmount(Math.max(0, Number(e.target.value)))}
                                                           placeholder="قیمت کل فاکتور"
                                                           className="w-full bg-[#fcfdfc] border border-gray-150 rounded-2xl py-2.5 px-3.5 text-xs text-right font-black focus:outline-none focus:border-[#7FA980] disabled:bg-gray-100 disabled:text-gray-700"
                                                       />
                                                   </div>

                                                   <div className="space-y-1">
                                                       <label className="text-[10px] text-gray-500 font-bold block">تاریخ ثبت فاکتور</label>
                                                       <input 
                                                           type="date"
                                                           value={purPurchaseDate}
                                                           onChange={e => setPurPurchaseDate(e.target.value)}
                                                           className="w-full bg-[#fcfdfc] border border-gray-150 rounded-2xl py-2.5 px-3.5 text-xs text-right focus:outline-none focus:border-[#7FA980]"
                                                       />
                                                   </div>
                                               </div>

                                               <div className="grid grid-cols-2 gap-3">
                                                   <div className="space-y-1">
                                                       <label className="text-[10px] text-gray-500 font-bold block">وضعیت پرداخت فاکتور</label>
                                                       <select 
                                                           value={purPaymentStatus}
                                                           onChange={e => setPurPaymentStatus(e.target.value as 'paid' | 'unpaid')}
                                                           className="w-full bg-[#fcfdfc] border border-gray-150 rounded-2xl py-2.5 px-3.5 text-xs text-right focus:outline-none focus:border-[#7FA980]"
                                                       >
                                                           <option value="paid">تسویه شده</option>
                                                           <option value="unpaid">بدهکار / معوقه</option>
                                                       </select>
                                                   </div>

                                                   <div className="space-y-1">
                                                       <label className="text-[10px] text-gray-500 font-bold block">طرز پرداخت / تسویه</label>
                                                       <select 
                                                           value={purPaymentMethod}
                                                           onChange={e => setPurPaymentMethod(e.target.value as any)}
                                                           className="w-full bg-[#fcfdfc] border border-gray-150 rounded-2xl py-2.5 px-3.5 text-xs text-right focus:outline-none focus:border-[#7FA980]"
                                                       >
                                                           <option value="pos">دستگاه کارتخوان</option>
                                                           <option value="cash">نقدی</option>
                                                           <option value="card_to_card">کارت به کارت</option>
                                                           <option value="cheque">چک بانکی صیادی</option>
                                                       </select>
                                                   </div>
                                               </div>

                                               <div className="space-y-1">
                                                   <label className="text-[10px] text-gray-500 font-bold block">توضیحات تکمیلی نهایی</label>
                                                   <textarea 
                                                       value={purNotes}
                                                       onChange={e => setPurNotes(e.target.value)}
                                                       placeholder="وارد کردن جزئیات مثل شماره چک یا سررسید قرارها..."
                                                       rows={2}
                                                       className="w-full bg-[#fcfdfc] border border-gray-150 rounded-2xl p-3 text-xs text-right focus:outline-none focus:border-[#7FA980]"
                                                   />
                                               </div>

                                               <button 
                                                   type="submit"
                                                   className="w-full bg-[#1B261B] hover:bg-black text-white text-xs font-bold py-3 rounded-2xl transition-all shadow-md mt-2 flex items-center justify-center gap-1"
                                               >
                                                   📥 ثبت و بارگذاری خرید بار
                                               </button>
                                           </form>

                                           {/* Left: Purchase Invoices List */}
                                           <div className="lg:col-span-8 bg-white rounded-3xl p-5 shadow-sm border border-gray-100 space-y-4">
                                               <div className="flex items-center justify-between border-b border-gray-50 pb-2">
                                                   <h5 className="font-serif font-black text-xs text-[#1B261B]">آرشیو فاکتورهای فیزیکی خرید کالا</h5>
                                                   <input 
                                                       type="text"
                                                       placeholder="جستجوی فروشنده یا کالا..."
                                                       value={purSearchQuery}
                                                       onChange={e => setPurSearchQuery(e.target.value)}
                                                       className="bg-gray-50 border border-gray-100 rounded-xl py-1 text-xs px-3 focus:outline-none"
                                                   />
                                               </div>

                                               <div className="overflow-x-auto">
                                                   <table className="w-full text-xs text-right border-collapse">
                                                       <thead>
                                                           <tr className="bg-gray-50 text-gray-500 font-bold border-b border-gray-100">
                                                               <th className="py-2.5 px-3">شماره خرید</th>
                                                               <th className="py-2.5 px-3">فروشنده / تامین‌کننده</th>
                                                               <th className="py-2.5 px-3">شرح بارهای خریداری شده</th>
                                                               <th className="py-2.5 px-3">تاریخ ثبت (شمسی)</th>
                                                               <th className="py-2.5 px-3">وضعیت حساب</th>
                                                               <th className="py-2.5 px-3 text-left">مجموع مبلغ خرید</th>
                                                               <th className="py-2.5 px-3 text-center">مشاهده و چاپ</th>
                                                                <th className="py-2.5 px-3 text-center">حذف</th>
                                                           </tr>
                                                       </thead>
                                                       <tbody className="divide-y divide-gray-50">
                                                           {purchaseInvoicesList.filter(p => {
                                                               const key = purSearchQuery.trim().toLowerCase();
                                                               if (!key) return true;
                                                               return p.supplierName.toLowerCase().includes(key) || p.itemsSummary.toLowerCase().includes(key);
                                                           }).length === 0 ? (
                                                               <tr>
                                                                   <td colSpan={7} className="text-center py-6 text-gray-400 font-bold">هیچ فاکتور خریدی یافت نشد.</td>
                                                               </tr>
                                                           ) : (
                                                               purchaseInvoicesList.filter(p => {
                                                                   const key = purSearchQuery.trim().toLowerCase();
                                                                   if (!key) return true;
                                                                   return p.supplierName.toLowerCase().includes(key) || p.itemsSummary.toLowerCase().includes(key);
                                                               }).map((p) => {
                                                                   const shamsiPurchDate = new Date(p.date).toLocaleDateString("fa-IR", {
                                                                       year: 'numeric',
                                                                       month: 'short',
                                                                       day: 'numeric'
                                                                   });
                                                                   return (
                                                                       <tr key={p.id} className="hover:bg-gray-50/40">
                                                                           <td className="py-2.5 px-3 font-mono font-bold text-gray-550">{p.id}</td>
                                                                           <td className="py-2.5 px-3 font-bold text-gray-800">{p.supplierName}</td>
                                                                           <td className="py-2.5 px-3 text-gray-600 max-w-xs truncate">{p.itemsSummary}</td>
                                                                           <td className="py-2.5 px-3 font-sans">{shamsiPurchDate}</td>
                                                                           <td className="py-2.5 px-3">
                                                                               <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${p.status === 'paid' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600 animate-pulse'}`}>
                                                                                   {p.status === 'paid' ? 'تسویه کامل' : 'بدهکار دفتری'}
                                                                               </span>
                                                                           </td>
                                                                           <td className="py-2.5 px-3 text-left font-serif font-black text-gray-800">{p.totalAmount.toLocaleString("fa-IR")} تومان</td>
                                                                           <td className="py-2.5 px-3 text-center">
                                                                                <button 
                                                                                    type="button"
                                                                                    onClick={() => setSelectedPurchaseReceipt(p)}
                                                                                    className="w-7 h-7 bg-emerald-50 hover:bg-emerald-500 rounded-lg flex items-center justify-center text-emerald-600 hover:text-white transition-colors border border-emerald-100 mx-auto"
                                                                                    title="مشاهده جزئیات فاکتور و چاپ"
                                                                                >
                                                                                    <Printer size={12} />
                                                                                </button>
                                                                            </td>
                                                                            <td className="py-2.5 px-3 text-center">
                                                                                <button 
                                                                                    type="button"
                                                                                    onClick={() => handleDeletePurchaseInvoice(p.id)}
                                                                                    className="w-7 h-7 bg-red-50 hover:bg-red-500 rounded-lg flex items-center justify-center text-red-500 hover:text-white transition-colors border border-red-100 mx-auto"
                                                                                >
                                                                                    <Trash2 size={12} />
                                                                                </button>
                                                                            </td>
                                                                        </tr>
                                                                   );
                                                               })
                                                           )}
                                                       </tbody>
                                                   </table>
                                               </div>
                                           </div>
                                       </div>
                                   </div>
                               );
                           })}

                          {/* SUBTAB CONTENT: DAILY CASH REGISTER (صندوق روزانه) */}
                          {accountingSubTab === 'register' && (() => {
                              // Calculate metrics for current active register session
                              const activeSessionInvoices = activeRegister 
                                  ? invoicesList.filter(inv => inv.registerId === activeRegister.id)
                                  : [];
                              
                              const sessionCashTotal = activeSessionInvoices
                                  .filter(inv => inv.paymentMethod === 'cash')
                                  .reduce((sum, inv) => sum + inv.grandTotal, 0);

                              const sessionPosTotal = activeSessionInvoices
                                  .filter(inv => inv.paymentMethod === 'pos')
                                  .reduce((sum, inv) => sum + inv.grandTotal, 0);

                              const sessionCardToCardTotal = activeSessionInvoices
                                  .filter(inv => inv.paymentMethod === 'card_to_card')
                                  .reduce((sum, inv) => sum + inv.grandTotal, 0);

                              const sessionCreditTotal = activeSessionInvoices
                                  .filter(inv => inv.paymentMethod === 'credit')
                                  .reduce((sum, inv) => sum + inv.grandTotal, 0);

                              const sessionGrandTotal = sessionCashTotal + sessionPosTotal + sessionCardToCardTotal + sessionCreditTotal;

                              const handleOpenSession = async () => {
                                  const initBal = Number(registerOpenInitialBalance) || 0;
                                  const newSession = {
                                      id: `REG-${Date.now().toString().slice(-6)}`,
                                      openedAt: new Date().toISOString(),
                                      closedAt: null,
                                      nextInvoiceNum: 1,
                                      initialBalance: initBal
                                  };
                                  await saveRegisterData(newSession, registersHistory);
                                  setRegisterOpenInitialBalance(0);
                                  showToast(`🟢 صندوق روز جدید باز شد! فاکتورگیری فعال گردید.`);
                                  try { playSuccessSound(); } catch (e) {}
                              };

                              const handleCloseSession = async () => {
                                  if (!activeRegister) return;
                                  
                                  const confirmMsg = `آیا مطمئن هستید که می‌خواهید صندوق امروز (${activeRegister.id}) را ببندید؟ با این کار شماره فاکتور فاکتورهای بعدی مجدداً از ۱ شروع خواهد شد.`;
                                  if (!window.confirm(confirmMsg)) return;

                                  const closedSession = {
                                      ...activeRegister,
                                      closedAt: new Date().toISOString(),
                                      cashTotal: sessionCashTotal,
                                      posTotal: sessionPosTotal,
                                      cardToCardTotal: sessionCardToCardTotal,
                                      creditTotal: sessionCreditTotal,
                                      grandTotal: sessionGrandTotal,
                                      invoiceCount: activeSessionInvoices.length
                                  };

                                  const nextHistory = [closedSession, ...registersHistory];
                                  await saveRegisterData(null, nextHistory);
                                  showToast(`🔴 صندوق با موفقیت بسته شد. آمار این شیفت در بایگانی ثبت گردید.`);
                                  try { playSoftChime(); } catch (e) {}
                              };

                              return (
                                  <div className="space-y-6 text-right fade-in">
                                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                                          
                                          {/* Session Controller Panel (Left side 5 cols) */}
                                          <div className="lg:col-span-5 bg-white rounded-3xl p-5 shadow-sm border border-gray-100 space-y-4">
                                              <div className="border-b border-gray-50 pb-3 flex items-center justify-between">
                                                  <span className="text-xs font-serif font-black text-[#1B261B]">وضعیت صندوق روزانه</span>
                                                  {activeRegister ? (
                                                      <span className="bg-emerald-50 text-emerald-600 text-[9px] px-2 py-0.5 rounded-full font-bold flex items-center gap-1 border border-emerald-100 animate-pulse">
                                                          ● صندوق باز است
                                                      </span>
                                                  ) : (
                                                      <span className="bg-red-50 text-red-500 text-[9px] px-2 py-0.5 rounded-full font-bold flex items-center gap-1 border border-red-100">
                                                          ● صندوق بسته است
                                                      </span>
                                                  )}
                                              </div>

                                              {activeRegister ? (
                                                  <div className="space-y-4">
                                                      <div className="bg-emerald-50/40 p-4 rounded-2xl border border-emerald-100/30 text-xs space-y-2 text-gray-700 font-medium">
                                                          <div className="flex justify-between">
                                                              <span>کد شناسه صندوق:</span>
                                                              <span className="font-bold font-mono text-[#1B261B]">{activeRegister.id}</span>
                                                          </div>
                                                          <div className="flex justify-between">
                                                              <span>زمان بازگشایی:</span>
                                                              <span className="font-bold">{new Date(activeRegister.openedAt).toLocaleDateString("fa-IR")} - {new Date(activeRegister.openedAt).toLocaleTimeString("fa-IR", {hour: '2-digit', minute:'2-digit'})}</span>
                                                          </div>
                                                          <div className="flex justify-between border-t border-emerald-100/40 pt-2 text-[#1B261B]">
                                                              <span>تنخواه/موجودی اولیه:</span>
                                                              <span className="font-bold font-mono">{activeRegister.initialBalance.toLocaleString("fa-IR")} تومان</span>
                                                          </div>
                                                          <div className="flex justify-between text-emerald-800">
                                                              <span>شماره فاکتور بعدی:</span>
                                                              <span className="font-bold font-mono">{activeRegister.nextInvoiceNum.toLocaleString("fa-IR")}</span>
                                                          </div>
                                                      </div>

                                                      {/* Quick shift balances breakdown */}
                                                      <div className="space-y-2">
                                                          <span className="text-[10px] text-gray-400 font-bold block">مبالغ دریافتی صندوق در این شیفت:</span>
                                                          <div className="grid grid-cols-2 gap-2 text-xs">
                                                              <div className="bg-gray-50 p-2.5 rounded-xl border border-gray-100 text-center">
                                                                  <span className="text-[9px] text-gray-400 block mb-0.5">نقدی (کش)</span>
                                                                  <span className="font-bold font-mono text-gray-700">{sessionCashTotal.toLocaleString("fa-IR")}</span>
                                                              </div>
                                                              <div className="bg-gray-50 p-2.5 rounded-xl border border-gray-100 text-center">
                                                                  <span className="text-[9px] text-gray-400 block mb-0.5">کارتخوان POS</span>
                                                                  <span className="font-bold font-mono text-gray-700">{sessionPosTotal.toLocaleString("fa-IR")}</span>
                                                              </div>
                                                              <div className="bg-gray-50 p-2.5 rounded-xl border border-gray-100 text-center">
                                                                  <span className="text-[9px] text-gray-400 block mb-0.5">کارت به کارت</span>
                                                                  <span className="font-bold font-mono text-gray-700">{sessionCardToCardTotal.toLocaleString("fa-IR")}</span>
                                                              </div>
                                                              <div className="bg-gray-50 p-2.5 rounded-xl border border-gray-100 text-center">
                                                                  <span className="text-[9px] text-gray-400 block mb-0.5">نسیه دفتری</span>
                                                                  <span className="font-bold font-mono text-[#7FA980]">{sessionCreditTotal.toLocaleString("fa-IR")}</span>
                                                              </div>
                                                          </div>
                                                          
                                                          <div className="bg-emerald-500 text-white p-3.5 rounded-2xl text-center space-y-0.5 mt-2">
                                                              <span className="text-[9px] text-emerald-100 block">جمع کل کارکرد امروز صندوق (فروش خالص)</span>
                                                              <h4 className="font-serif font-black text-sm">{sessionGrandTotal.toLocaleString("fa-IR")} تومان</h4>
                                                          </div>
                                                      </div>

                                                      <button
                                                          type="button"
                                                          onClick={handleCloseSession}
                                                          className="w-full bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 py-3 rounded-2xl text-xs font-bold transition-all text-center flex items-center justify-center gap-1 px-4 mt-2"
                                                      >
                                                          🔴 بستن نهایی صندوق و پایان شیفت روز
                                                      </button>
                                                  </div>
                                              ) : (
                                                  <div className="space-y-4">
                                                      <div className="bg-red-50/50 p-4 rounded-2xl border border-red-100/40 text-xs text-red-700 leading-relaxed">
                                                          ⚠️ کاربر گرامی، صندوق مالی فروشگاه برای این دوره بسته شده است. جهت ثبت فاکتورهای جدید یا کار با بخش مالی، حتماً ابتدا موجودی صندوق خود را مشخص کرده و اقدام به بازگشایی صندوق نمایید.
                                                      </div>

                                                      <div className="space-y-1">
                                                          <label className="text-[10px] text-gray-500 font-bold block">مبلغ موجودی اولیه / تنخواه نقدی صندوق امروز (تومان):</label>
                                                          <input 
                                                              type="number"
                                                              value={registerOpenInitialBalance || ""}
                                                              onChange={e => setRegisterOpenInitialBalance(Number(e.target.value))}
                                                              placeholder="مثلاً: ۵۰۰,۰۰۰"
                                                              className="w-full bg-[#fcfdfc] border border-gray-150 rounded-2xl py-2.5 px-3.5 text-xs text-right focus:outline-none focus:border-[#7FA980]"
                                                          />
                                                      </div>

                                                      <button
                                                          type="button"
                                                          onClick={handleOpenSession}
                                                          className="w-full bg-[#7FA980] hover:bg-[#6a906b] text-white py-3.5 rounded-2xl text-xs font-serif font-black transition-all flex items-center justify-center gap-1.5 shadow-md"
                                                      >
                                                          🟢 باز کردن صندوق روز و شروع فاکتورگیری
                                                      </button>
                                                  </div>
                                              )}
                                          </div>

                                          {/* Closed Shifts Archive Logs (Right side 7 cols) */}
                                          <div className="lg:col-span-7 bg-white rounded-3xl p-5 shadow-sm border border-gray-100 space-y-4">
                                              <div className="space-y-1 pb-3 border-b border-gray-50">
                                                  <h4 className="text-xs font-serif font-black text-[#1B261B]">تاریخچه سوابق صندوق رویدادها</h4>
                                                  <p className="text-[9px] text-gray-400 font-bold">بایگانی تمام دوره‌های کاری متوالی با تفکیک درگاه پرداخت</p>
                                              </div>

                                              <div className="max-h-[380px] overflow-y-auto space-y-2.5 pr-1">
                                                  {registersHistory.length === 0 ? (
                                                      <div className="text-center py-12 text-xs text-gray-400">
                                                          📂 هنوز هیچ صندوقی در بایگانی ثبت نشده است.
                                                      </div>
                                                  ) : (
                                                      registersHistory.map((reg, idx) => (
                                                          <div key={idx} className="bg-gray-50/50 hover:bg-gray-50 border border-gray-100 rounded-2.5xl p-4 text-xs space-y-3 transition-all">
                                                              <div className="flex justify-between items-center border-b border-gray-100 pb-2">
                                                                  <span className="font-bold text-[#1B261B] bg-gray-100 px-2.5 py-0.5 rounded-lg text-[10px] font-mono">{reg.id}</span>
                                                                  <span className="text-[10px] text-gray-400 font-medium">خط شماره ۱ شیفت</span>
                                                              </div>

                                                              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-[10px] text-gray-600 text-center">
                                                                  <div className="bg-white p-1.5 rounded-lg">
                                                                      <span className="text-[8px] text-gray-400 block mb-0.5">تنخواه</span>
                                                                      <span className="font-bold font-mono text-gray-800">{(reg.initialBalance || 0).toLocaleString("fa-IR")}</span>
                                                                  </div>
                                                                  <div className="bg-white p-1.5 rounded-lg">
                                                                      <span className="text-[8px] text-gray-400 block mb-0.5">دریافتی نقدی</span>
                                                                      <span className="font-bold font-mono text-gray-800">{(reg.cashTotal || 0).toLocaleString("fa-IR")}</span>
                                                                  </div>
                                                                  <div className="bg-white p-1.5 rounded-lg">
                                                                      <span className="text-[8px] text-gray-400 block mb-0.5">درگاه کارتخوان</span>
                                                                      <span className="font-bold font-mono text-gray-800">{(reg.posTotal || 0).toLocaleString("fa-IR")}</span>
                                                                  </div>
                                                                  <div className="bg-white p-1.5 rounded-lg">
                                                                      <span className="text-[8px] text-gray-400 block mb-0.5">کل شیفت</span>
                                                                      <span className="font-bold font-mono text-[#7FA980]">{(reg.grandTotal || 0).toLocaleString("fa-IR")}</span>
                                                                  </div>
                                                              </div>

                                                              <div className="flex justify-between text-[9px] text-gray-400 border-t border-gray-100 pt-2 font-medium">
                                                                  <span>شروع: {new Date(reg.openedAt).toLocaleDateString("fa-IR")} ⏰</span>
                                                                  <span>پایان: {new Date(reg.closedAt).toLocaleDateString("fa-IR")} 📂</span>
                                                                  <span className="font-bold text-gray-500">{reg.invoiceCount || 0} فاکتور ثبت شده</span>
                                                              </div>
                                                          </div>
                                                      ))
                                                  )}
                                              </div>
                                          </div>

                                      </div>
                                  </div>
                              );
                          })()}

                          {/* SUBTAB CONTENT 2: CREDIT BOOK & DEBTORS */}
                          {accountingSubTab === 'debts' && (
                              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-right">
                                  
                                  {/* Left side: Debtors List Search */}
                                  <div className="lg:col-span-4 bg-white rounded-3xl p-5 shadow-sm border border-gray-100 space-y-4">
                                      <div className="space-y-1">
                                          <span className="text-xs font-serif font-black text-[#1B261B] block">جستجوی پرونده بدهکاران</span>
                                          <p className="text-[10px] text-gray-400 font-bold">براساس نام یا شماره همراه</p>
                                      </div>

                                      <div className="relative">
                                          <span className="absolute right-3.5 top-2.5 text-gray-400">
                                              <Search size={14} />
                                          </span>
                                          <input 
                                              type="text"
                                              value={debtSearchQuery}
                                              onChange={e => setDebtSearchQuery(e.target.value)}
                                              placeholder="مثال: علی رضایی..."
                                              className="w-full bg-[#F9FBF9] border border-gray-100 rounded-xl py-2 pr-9 pl-3 text-xs text-right focus:outline-none focus:border-[#7FA980]"
                                          />
                                      </div>

                                      {/* Debtors List */}
                                      <div className="max-h-[420px] overflow-y-auto space-y-2 pr-1 pt-2 divide-y divide-gray-50">
                                          {filteredDebtors.length === 0 ? (
                                              <div className="py-12 text-center text-gray-400 space-y-1">
                                                  <Users size={24} className="mx-auto text-gray-300" />
                                                  <p className="text-[11px] font-bold">بدهکاری یافت نشد.</p>
                                              </div>
                                          ) : (
                                              filteredDebtors.map((debtor, idx) => (
                                                  <div 
                                                      key={idx}
                                                      onClick={() => {
                                                          setSelectedDebtor(debtor);
                                                          setRepayAmount("");
                                                      }}
                                                      className={`pt-2.5 flex items-center justify-between p-3 rounded-2xl cursor-pointer transition-all ${
                                                          selectedDebtor?.phone === debtor.phone 
                                                              ? 'bg-[#E8F5E9] border border-[#7FA980]/25' 
                                                              : 'hover:bg-gray-50'
                                                      }`}
                                                  >
                                                      <div>
                                                          <h6 className="text-xs font-bold text-gray-800">{debtor.name}</h6>
                                                          <span className="text-[10px] text-gray-400 font-mono tracking-wider">{debtor.phone}</span>
                                                      </div>
                                                      <div className="text-left font-bold">
                                                          <span className={`text-xs ${debtor.balance > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                                                              {debtor.balance.toLocaleString("fa-IR")}
                                                          </span>
                                                          <span className="text-[9px] text-gray-400 block">تومان بدهی</span>
                                                      </div>
                                                  </div>
                                              ))
                                          )}
                                      </div>
                                  </div>

                                  {/* Right side: Selected Debtor Details, logs & Repay section */}
                                  <div className="lg:col-span-8 space-y-6">
                                      {selectedDebtor ? (
                                          <div className="space-y-6">
                                              
                                              {/* Debtor Profile Information */}
                                              <div className="bg-white rounded-[2rem] p-5 shadow-sm border border-gray-100 grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                                                  <div>
                                                      <span className="text-[10px] text-gray-400 block font-bold">نام بدهکار پرونده:</span>
                                                      <h4 className="text-sm font-serif font-black text-[#1B261B] mt-1">{selectedDebtor.name}</h4>
                                                      <span className="text-xs text-gray-500 font-mono mt-0.5 block">{selectedDebtor.phone}</span>
                                                  </div>
                                                  
                                                  <div className="bg-[#FAEFEF] px-4 py-3 rounded-2xl text-center md:border-r md:border-l border-red-50">
                                                      <span className="text-[9px] text-red-700 block font-bold">بدهکاری دفتری کل:</span>
                                                      <span className="text-base font-serif font-black text-red-600 mt-1 block">
                                                          {selectedDebtor.balance.toLocaleString("fa-IR")} تومان
                                                      </span>
                                                  </div>

                                                  {/* Debt Repay Quick action block */}
                                                  <div className="space-y-2">
                                                      <span className="text-[10px] text-gray-400 block font-bold">کاهش دفتری و تسویه (تومان):</span>
                                                      <div className="flex gap-1.5">
                                                          <input 
                                                              type="number"
                                                              value={repayAmount}
                                                              onChange={e => setRepayAmount(e.target.value)}
                                                              placeholder="مبلغ پرداختی..."
                                                              className="w-full bg-[#fcfdfc] border border-gray-150 rounded-xl py-2 px-3 text-xs text-right focus:outline-none"
                                                          />
                                                          <button 
                                                              type="button"
                                                              onClick={handleRepayDebt}
                                                              className="bg-[#7FA980] hover:bg-[#688E69] text-white px-3 py-1 rounded-xl text-[10px] font-bold shrink-0 transition-all"
                                                          >
                                                              ثبت پرداخت
                                                          </button>
                                                      </div>
                                                      <div className="flex gap-2 justify-center pt-1 text-[9px] font-bold">
                                                          <label className="flex items-center gap-1 cursor-pointer">
                                                              <input type="radio" checked={repayMethod === 'pos'} onChange={() => setRepayMethod('pos')} className="accent-[#7FA980]" />
                                                              کارتخوان
                                                          </label>
                                                          <label className="flex items-center gap-1 cursor-pointer">
                                                              <input type="radio" checked={repayMethod === 'cash'} onChange={() => setRepayMethod('cash')} className="accent-[#7FA980]" />
                                                              نقدی
                                                          </label>
                                                          <label className="flex items-center gap-1 cursor-pointer">
                                                              <input type="radio" checked={repayMethod === 'card_to_card'} onChange={() => setRepayMethod('card_to_card')} className="accent-[#7FA980]" />
                                                              کارت به کارت
                                                          </label>
                                                      </div>
                                                  </div>
                                              </div>

                                              {/* Debtor Transaction History */}
                                              <div className="bg-white rounded-3xl p-5 shadow-sm border border-gray-100 space-y-4">
                                                  <span className="text-xs font-serif font-black text-[#1B261B] block border-b border-gray-50 pb-2">تاریخچه تراکنش‌های مالی و واریزها</span>
                                                  
                                                  <div className="space-y-2">
                                                      {selectedDebtor.transactions.length === 0 ? (
                                                          <p className="py-6 text-center text-xs text-gray-400 font-bold">تراکنشی جهت نمایش وجود ندارد.</p>
                                                      ) : (
                                                          <div className="divide-y divide-gray-100 max-h-64 overflow-y-auto pr-1">
                                                              {selectedDebtor.transactions.map((tx: any, tidx: number) => {
                                                                  const txDate = tx.date ? new Date(tx.date).toLocaleDateString("fa-IR", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "";
                                                                  
                                                                  return (
                                                                      <div key={tidx} className="py-3 flex items-center justify-between text-xs text-right">
                                                                          <div>
                                                                              <span className={`font-serif font-black px-2 py-0.5 rounded-lg text-[9px] ${
                                                                                  tx.type === 'purchase' ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'
                                                                              }`}>
                                                                                  {tx.type === 'purchase' ? 'خرید نسیه' : 'واریز/بازپرداخت'}
                                                                              </span>
                                                                              <p className="text-[10px] text-gray-400 mt-1 font-bold">{tx.description}</p>
                                                                          </div>
                                                                          <div className="text-left">
                                                                              <span className={`font-bold ${tx.type === 'purchase' ? 'text-red-600' : 'text-emerald-600'}`}>
                                                                                  {tx.type === 'purchase' ? '+' : '-'}{tx.amount.toLocaleString("fa-IR")} تومان
                                                                              </span>
                                                                              <span className="text-[9px] text-gray-400 block font-mono mt-0.5">{txDate}</span>
                                                                          </div>
                                                                      </div>
                                                                  );
                                                              })}
                                                          </div>
                                                      )}
                                                  </div>
                                              </div>

                                          </div>
                                      ) : (
                                          <div className="bg-white rounded-3xl p-12 shadow-sm border border-gray-100 text-center space-y-3">
                                              <Users size={36} className="mx-auto text-gray-200" />
                                              <h5 className="text-xs font-serif font-black text-[#1B261B]">انتخاب پرونده مشتری</h5>
                                              <p className="text-[10px] text-gray-400 max-w-sm mx-auto leading-relaxed">
                                                  برای ورود به تاریخچه تراکنش‌ها، کسر دفتری بدهی، افزایش حساب و تسویه نسیه مالی، لطفا یکی از دفاتر مشتریان بدهکار را از لیست سمت راست انتخاب کنید.
                                              </p>
                                          </div>
                                      )}
                                  </div>

                              </div>
                          )}

                          {/* SUBTAB CONTENT 3: STATS & GRAPHS */}
                           {accountingSubTab === 'stats' && (() => {
                               // Calculate date-range states
                               const isWithinDateRange = (dateStr: string) => {
                                   const dateObj = new Date(dateStr);
                                   if (reportStartDate) {
                                       const start = new Date(reportStartDate);
                                       start.setHours(0, 0, 0, 0);
                                       if (dateObj < start) return false;
                                   }
                                   if (reportEndDate) {
                                       const end = new Date(reportEndDate);
                                       end.setHours(23, 59, 59, 999);
                                       if (dateObj > end) return false;
                                   }
                                   return true;
                               };

                               // Filter invoices and confirmed store orders
                               const rangeInvoices = invoicesList.filter(inv => isWithinDateRange(inv.date));
                               const rangeOrders = orders.filter(o => o.status !== 0 && isWithinDateRange(o.date));

                               // Gateway totals calculation in this selected range
                               const rangeCashTotal = rangeInvoices
                                   .filter(inv => inv.paymentMethod === 'cash')
                                   .reduce((sum, inv) => sum + inv.grandTotal, 0);

                               const rangePosTotal = rangeInvoices
                                   .filter(inv => inv.paymentMethod === 'pos')
                                   .reduce((sum, inv) => sum + inv.grandTotal, 0);

                               const rangeCardToCardTotal = rangeInvoices
                                   .filter(inv => inv.paymentMethod === 'card_to_card')
                                   .reduce((sum, inv) => sum + inv.grandTotal, 0);

                               const rangeCreditTotal = rangeInvoices
                                   .filter(inv => inv.paymentMethod === 'credit')
                                   .reduce((sum, inv) => sum + inv.grandTotal, 0);

                               const rangeInvoicesTotal = rangeCashTotal + rangePosTotal + rangeCardToCardTotal + rangeCreditTotal;
                               const rangeOrdersTotal = rangeOrders.reduce((sum, o) => sum + o.total, 0);
                               const rangeGrandRevenue = rangeInvoicesTotal + rangeOrdersTotal;

                               // Product Sales aggregation (count & earnings)
                               const productStats: Record<string, { name: string; count: number; earnings: number }> = {};

                               // 1. Gather from range invoices
                               rangeInvoices.forEach(inv => {
                                   inv.items.forEach((item: any) => {
                                       const prodName = item.name;
                                       if (!productStats[prodName]) {
                                           productStats[prodName] = { name: prodName, count: 0, earnings: 0 };
                                       }
                                       productStats[prodName].count += item.qty;
                                       productStats[prodName].earnings += ((item.price * item.qty) - (item.discount || 0));
                                   });
                               });

                               // 2. Gather from range orders
                               rangeOrders.forEach(o => {
                                   o.items.forEach((item: any) => {
                                       const prodName = item.name;
                                       if (!productStats[prodName]) {
                                           productStats[prodName] = { name: prodName, count: 0, earnings: 0 };
                                       }
                                       productStats[prodName].count += item.qty;
                                       productStats[prodName].earnings += item.price * item.qty;
                                   });
                               });

                               const rawProductsList = Object.values(productStats);

                               // Apply selected product name filters if any are active
                               const isFilteringProducts = reportSelectedProducts.length > 0;
                               const finalProductReportList = isFilteringProducts
                                   ? rawProductsList.filter(p => reportSelectedProducts.includes(p.name))
                                   : rawProductsList;

                               // Sort by count descending
                               finalProductReportList.sort((a,b) => b.count - a.count);

                               return (
                                   <div className="space-y-6 text-right fade-in">
                                       
                                       {/* Range and Product Advanced Filter Panel */}
                                       <div className="bg-white rounded-3xl p-5 shadow-sm border border-gray-150 space-y-4">
                                           <div className="flex flex-col md:flex-row md:items-center md:justify-between border-b border-gray-50 pb-3 gap-2">
                                               <div>
                                                   <span className="text-xs font-serif font-black text-[#1B261B] block">فیلترهای گزارش‌گیری ادواری</span>
                                                   <span className="text-[10px] text-gray-400 font-bold block mt-0.5">انتخاب محدوده تاریخ و فیلتر روی کالاها جهت آمارگیری دقیق</span>
                                               </div>
                                               
                                               {/* Presets */}
                                               <div className="flex gap-1.5 items-center">
                                                   <button
                                                       type="button"
                                                       onClick={() => {
                                                           const today = new Date().toISOString().split('T')[0];
                                                           setReportStartDate(today);
                                                           setReportEndDate(today);
                                                       }}
                                                       className="bg-gray-50 hover:bg-gray-100 text-[#7FA980] text-[10px] px-2.5 py-1.5 rounded-xl border border-gray-100 font-bold"
                                                   >
                                                       صندوق امروز
                                                   </button>
                                                   <button
                                                       type="button"
                                                       onClick={() => {
                                                           const end = new Date().toISOString().split('T')[0];
                                                           const start = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
                                                           setReportStartDate(start);
                                                           setReportEndDate(end);
                                                       }}
                                                       className="bg-gray-50 hover:bg-gray-100 text-[#7FA980] text-[10px] px-2.5 py-1.5 rounded-xl border border-gray-100 font-bold"
                                                   >
                                                       ۷ روز اخیر
                                                   </button>
                                                   <button
                                                       type="button"
                                                       onClick={() => {
                                                           const end = new Date().toISOString().split('T')[0];
                                                           const start = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
                                                           setReportStartDate(start);
                                                           setReportEndDate(end);
                                                       }}
                                                       className="bg-gray-50 hover:bg-gray-100 text-[#7FA980] text-[10px] px-2.5 py-1.5 rounded-xl border border-gray-100 font-bold"
                                                   >
                                                       ۳۰ روز اخیر
                                                   </button>
                                                   <button
                                                       type="button"
                                                       onClick={() => {
                                                           setReportStartDate("");
                                                           setReportEndDate("");
                                                           setReportSelectedProducts([]);
                                                           setReportSearchProductText("");
                                                       }}
                                                       className="text-red-500 hover:bg-red-50 text-[10px] px-2.5 py-1.5 rounded-xl font-bold flex items-center gap-1 border border-transparent hover:border-red-100"
                                                   >
                                                       پاکسازی فیلترها
                                                   </button>
                                               </div>
                                           </div>

                                           <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                                               {/* Datepickers (5 cols) */}
                                               <div className="md:col-span-5 grid grid-cols-2 gap-3 text-xs">
                                                   <div className="space-y-1">
                                                       <label className="text-[10px] text-gray-500 font-bold block">از تاریخ:</label>
                                                       <input 
                                                           type="date"
                                                           value={reportStartDate}
                                                           onChange={e => setReportStartDate(e.target.value)}
                                                           className="w-full bg-[#fcfdfc] border border-gray-150 rounded-2xl py-2 px-3 text-[11px] text-right focus:outline-none focus:border-[#7FA980]"
                                                       />
                                                   </div>
                                                   <div className="space-y-1">
                                                       <label className="text-[10px] text-gray-500 font-bold block">تا تاریخ:</label>
                                                       <input 
                                                           type="date"
                                                           value={reportEndDate}
                                                           onChange={e => setReportEndDate(e.target.value)}
                                                           className="w-full bg-[#fcfdfc] border border-gray-150 rounded-2xl py-2 px-3 text-[11px] text-right focus:outline-none focus:border-[#7FA980]"
                                                       />
                                                   </div>
                                               </div>

                                               {/* Product search filter tagger (7 cols) */}
                                               <div className="md:col-span-7 space-y-1 text-xs relative" dir="rtl">
                                                   <label className="text-[10px] text-gray-500 font-bold block text-right">فیلتر کالای انتخابی (تایپ کنید و کلیک کنید):</label>
                                                   <div className="relative">
                                                       <input 
                                                           type="text"
                                                           value={reportSearchProductText}
                                                           onChange={e => setReportSearchProductText(e.target.value)}
                                                           placeholder="جستجو و انتخاب کالا جهت فیلتر گزارش..."
                                                           className="w-full bg-[#fcfdfc] border border-gray-150 rounded-2xl py-2 px-3 text-[11px] text-right focus:outline-none focus:border-[#7FA980]"
                                                       />
                                                       {reportSearchProductText.trim() && (
                                                           <div className="absolute right-0 left-0 bg-white border border-gray-100 rounded-2xl mt-1 shadow-lg p-2 max-h-40 overflow-y-auto z-40 space-y-1">
                                                               {menuItems.filter(item => item.name.includes(reportSearchProductText)).length === 0 ? (
                                                                   <div className="text-gray-400 text-center py-2 text-[10px]">کالایی یافت نشد</div>
                                                               ) : (
                                                                   menuItems.filter(item => item.name.includes(reportSearchProductText)).slice(0, 5).map(item => (
                                                                       <button
                                                                           type="button"
                                                                           key={item.id}
                                                                           onClick={() => {
                                                                               if (!reportSelectedProducts.includes(item.name)) {
                                                                                   setReportSelectedProducts([...reportSelectedProducts, item.name]);
                                                                               }
                                                                               setReportSearchProductText("");
                                                                           }}
                                                                           className="w-full text-right p-1.5 px-3 hover:bg-[#EBF4EB] rounded-lg text-[10px] text-gray-700 block font-bold transition-all"
                                                                       >
                                                                           {item.name}
                                                                       </button>
                                                                   ))
                                                               )}
                                                           </div>
                                                       )}
                                                   </div>
                                                   
                                                   {/* Selected product tag chips */}
                                                   {reportSelectedProducts.length > 0 && (
                                                       <div className="flex flex-wrap gap-1.5 mt-2 justify-start" dir="rtl">
                                                           {reportSelectedProducts.map((pName, idx) => (
                                                               <span key={idx} className="bg-gray-100 text-gray-700 text-[9px] px-2.5 py-1 rounded-full font-serif font-black flex items-center gap-1 border border-gray-200">
                                                                   {pName}
                                                                   <button 
                                                                       type="button" 
                                                                       onClick={() => setReportSelectedProducts(reportSelectedProducts.filter(item => item !== pName))}
                                                                       className="text-gray-400 hover:text-red-500 font-bold ml-1 text-[11px]"
                                                                   >
                                                                       ×
                                                                   </button>
                                                               </span>
                                                           ))}
                                                       </div>
                                                   )}
                                               </div>
                                           </div>
                                       </div>

                                       {/* Core statistical report panels */}
                                       <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                           <div className="bg-white rounded-3xl p-5 border border-gray-100 flex items-center gap-4">
                                               <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center shrink-0 border border-emerald-100">
                                                   <DollarSign size={20} />
                                               </div>
                                               <div>
                                                   <span className="text-[9px] text-gray-400 font-bold block">کل درآمد بازه زمانی</span>
                                                   <h5 className="font-serif font-black text-sm text-[#1B261B] mt-0.5">{rangeGrandRevenue.toLocaleString("fa-IR")} تومان</h5>
                                               </div>
                                           </div>
                                           <div className="bg-white rounded-3xl p-5 border border-gray-100 flex items-center gap-4">
                                               <div className="w-12 h-12 bg-[#FAF9F6] text-[#7FA980] rounded-full flex items-center justify-center shrink-0 border border-gray-100">
                                                   <Receipt size={20} />
                                               </div>
                                               <div>
                                                   <span className="text-[9px] text-gray-400 font-bold block">فاکتورهای ثبت شده صندوق</span>
                                                   <h5 className="font-serif font-black text-sm text-[#1B261B] mt-0.5">{rangeInvoices.length} فاکتور</h5>
                                               </div>
                                           </div>
                                           <div className="bg-white rounded-3xl p-5 border border-gray-100 flex items-center gap-4">
                                               <div className="w-12 h-12 bg-gray-50 text-gray-500 rounded-full flex items-center justify-center shrink-0 border border-gray-100">
                                                   <Clock size={20} />
                                               </div>
                                               <div>
                                                   <span className="text-[9px] text-gray-400 font-bold block">سفارشات بیرون‌بر تایید شده</span>
                                                   <h5 className="font-serif font-black text-sm text-[#1B261B] mt-0.5">{rangeOrders.length} سفارش</h5>
                                               </div>
                                           </div>
                                           <div className="bg-white rounded-3xl p-5 border border-gray-100 flex items-center gap-4">
                                               <div className="w-12 h-12 bg-red-50 text-red-500 rounded-full flex items-center justify-center shrink-0 border border-red-100">
                                                   <Users size={20} />
                                               </div>
                                               <div>
                                                   <span className="text-[9px] text-gray-400 font-bold block">تراکنش‌های دفتری نسیه</span>
                                                   <h5 className="font-serif font-black text-sm text-red-600 mt-0.5">{rangeInvoices.filter(inv => inv.paymentMethod === 'credit').length} پرونده</h5>
                                               </div>
                                           </div>
                                       </div>

                                       <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" dir="rtl">
                                           {/* Gateway breakdowns (5 cols) */}
                                           <div className="lg:col-span-5 bg-white rounded-3xl p-5 shadow-sm border border-gray-150 space-y-4">
                                               <div className="border-b border-gray-50 pb-2.5">
                                                   <span className="text-xs font-serif font-black text-[#1B261B]">گزارش تسهیم درگاهی مبالغ دریافتی</span>
                                                   <span className="text-[9px] text-gray-400 font-bold block mt-0.5">تفکیک صندوق در زمان انتخابی (تومان)</span>
                                               </div>

                                               <div className="space-y-3 font-medium">
                                                   <div className="flex items-center justify-between text-xs p-3.5 bg-gray-50 rounded-2xl border border-gray-100">
                                                       <span className="text-gray-600">دستگاه کارتخوان (POS):</span>
                                                       <span className="font-bold text-[#1B261B] font-mono">{rangePosTotal.toLocaleString("fa-IR")}</span>
                                                   </div>
                                                   <div className="flex items-center justify-between text-xs p-3.5 bg-gray-50 rounded-2xl border border-gray-100">
                                                       <span className="text-gray-600">دریافتی نقدی (صندوق):</span>
                                                       <span className="font-bold text-[#1B261B] font-mono">{rangeCashTotal.toLocaleString("fa-IR")}</span>
                                                   </div>
                                                   <div className="flex items-center justify-between text-xs p-3.5 bg-gray-50 rounded-2xl border border-gray-100">
                                                       <span className="text-gray-600">کارت به کارت دستی (بانک):</span>
                                                       <span className="font-bold text-[#1B261B] font-mono">{rangeCardToCardTotal.toLocaleString("fa-IR")}</span>
                                                   </div>
                                                   <div className="flex items-center justify-between text-xs p-3.5 bg-red-50/50 rounded-2xl border border-red-100/30">
                                                       <span className="text-red-700">تعهد مالی نسیه‌ دفتری:</span>
                                                       <span className="font-bold text-red-600 font-mono">{rangeCreditTotal.toLocaleString("fa-IR")}</span>
                                                   </div>

                                                   <div className="pt-2 border-t border-dashed border-gray-100"></div>

                                                   <div className="flex items-center justify-between text-xs p-4 bg-emerald-500 text-white rounded-2xl">
                                                       <span className="font-bold">جمع کل مبالغ فاکتوری فروش:</span>
                                                       <span className="font-serif font-black text-sm">{rangeInvoicesTotal.toLocaleString("fa-IR")} تومان</span>
                                                   </div>
                                               </div>
                                           </div>

                                           {/* Sold Products Ranking Log (7 cols) */}
                                           <div className="lg:col-span-7 bg-white rounded-3xl p-5 shadow-sm border border-gray-150 space-y-4">
                                               <div className="border-b border-gray-50 pb-2.5 flex justify-between items-center text-xs">
                                                   <div>
                                                       <span className="text-xs font-serif font-black text-[#1B261B] block">گزارش فروش کالاهای انتخابی</span>
                                                       {isFilteringProducts && (
                                                           <span className="text-[9px] text-emerald-600 font-bold block mt-0.5">● فیلتر روی کالاها فعال است</span>
                                                       )}
                                                   </div>
                                                   <span className="bg-gray-100 text-gray-500 text-[10px] px-2.5 py-1 rounded-xl font-bold">بازهزمانی انتخابی</span>
                                               </div>

                                               <div className="max-h-[300px] overflow-y-auto space-y-2 pr-1 text-xs">
                                                   {finalProductReportList.length === 0 ? (
                                                       <div className="text-center py-16 text-gray-400 font-medium">
                                                           📂 هیچ سفارشی برای کالاهای انتخابی در این بازه زمانی وجود ندارد.
                                                       </div>
                                                   ) : (
                                                       finalProductReportList.map((prod, index) => (
                                                           <div key={index} className="flex justify-between items-center p-3 bg-gray-50/40 hover:bg-gray-50 rounded-2xl border border-gray-100 transition-all font-sans">
                                                               <div className="space-y-0.5">
                                                                   <h6 className="font-bold text-gray-800 flex items-center gap-1.5">
                                                                        <span className="w-5 h-5 rounded-lg bg-gray-200/50 text-gray-600 text-[9px] flex items-center justify-center font-mono">{(index + 1).toLocaleString("fa-IR")}</span>
                                                                       {prod.name}
                                                                   </h6>
                                                                   <span className="text-[9px] text-gray-400 block font-medium">ارزش کل ناخالص: {(prod.earnings).toLocaleString("fa-IR")} تومان</span>
                                                               </div>
                                                               <span className="bg-[#EBF4EB] text-[#7FA980] text-[10px] px-3.5 py-1.5 rounded-xl font-serif font-black font-mono">
                                                                   {prod.count.toLocaleString("fa-IR")} عدد
                                                               </span>
                                                           </div>
                                                       ))
                                                   )}



                                                </div>
                                            </div>
                                        </div>
                                        
                                        {/* Traditional Chart Visual (Main Trend) */}
                                        <div className="bg-white rounded-3xl p-5 shadow-sm border border-gray-150 text-right space-y-4">
                                            <h4 className="text-xs font-serif font-black text-[#1B261B]">نمودار روند نوسان تقاضای فروش (تومان)</h4>
                                            <div className="w-full h-56" dir="ltr">
                                                <ResponsiveContainer width="100%" height="100%">
                                                    <AreaChart data={finalChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                                        <defs>
                                                            <linearGradient id="colorSales2" x1="0" y1="0" x2="0" y2="1">
                                                                <stop offset="5%" stopColor="#7FA980" stopOpacity={0.4}/>
                                                                <stop offset="95%" stopColor="#7FA980" stopOpacity={0}/>
                                                            </linearGradient>
                                                        </defs>
                                                        <XAxis dataKey="name" stroke="#94A3B8" fontSize={9} tickLine={false} axisLine={false} />
                                                        <YAxis stroke="#94A3B8" fontSize={9} tickLine={false} axisLine={false} />
                                                        <RechartsTooltip contentStyle={{ borderRadius: '1rem', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', backgroundColor: '#fff', fontSize: '11px', textAlign: 'right' }} />
                                                        <Area type="monotone" dataKey="sales" name="فروش" stroke="#7FA980" strokeWidth={2.5} fillOpacity={1} fill="url(#colorSales2)" />
                                                    </AreaChart>
                                                </ResponsiveContainer>
                                            </div>
                                        </div>

                                    </div>
                                );
                            })()}

                                                    {/* DYNAMIC PURCHASE RECEIPT VIEW AND PRINT */}
                          {selectedPurchaseReceipt && (
                              <div className="fixed inset-0 bg-[#1B261B]/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                                  <style dangerouslySetInnerHTML={{ __html: 
                                      "@media print { body * { visibility: hidden !important; } #purchase-print-section, #purchase-print-section * { visibility: visible !important; } #purchase-print-section { position: absolute !important; left: 0 !important; top: 0 !important; width: 100% !important; direction: rtl !important; font-family: inherit !important; } .no-print { display: none !important; } }" 
                                  }} />

                                  <div className="bg-white rounded-[2.5rem] shadow-2xl border border-gray-100 max-w-lg w-full overflow-hidden flex flex-col font-sans transition-all text-right no-print">
                                      <div className="bg-[#FAF9F6] p-6 border-b border-gray-100 flex items-center justify-between">
                                          <button 
                                              type="button"
                                              onClick={() => setSelectedPurchaseReceipt(null)}
                                              className="w-10 h-10 bg-white hover:bg-gray-100 text-gray-500 hover:text-black rounded-full flex items-center justify-center transition-all border border-gray-150"
                                          >
                                              <X size={16} />
                                          </button>
                                          <div className="text-right">
                                              <span className="text-[10px] text-[#7FA980] font-black uppercase tracking-wider block">فاکتور خرید کالا و بار</span>
                                              <h3 className="font-serif font-black text-[#1B261B] text-base">{selectedPurchaseReceipt.id}</h3>
                                          </div>
                                      </div>

                                      <div id="purchase-print-section" className="p-6 space-y-6 overflow-y-auto max-h-[70vh] bg-white">
                                          <div className="text-center pb-4 border-b border-dashed border-gray-200">
                                              <h1 className="font-serif font-black text-lg text-emerald-950 tracking-tight">رواق کافه</h1>
                                              <p className="text-[10px] text-gray-400 font-bold mt-1">سامانه تأمین اقلام و مدیریت و لجستیک کالا و بارهای ورودی</p>
                                          </div>

                                          <div className="grid grid-cols-2 gap-4 text-xs bg-gray-50 p-4 rounded-3xl border border-gray-100">
                                              <div className="space-y-1">
                                                  <span className="text-gray-400 block text-[9px] font-bold">شماره خرید</span>
                                                  <span className="font-bold text-gray-800 font-mono text-[11px]">{selectedPurchaseReceipt.id}</span>
                                              </div>
                                              <div className="space-y-1">
                                                  <span className="text-gray-400 block text-[9px] font-bold">فروشنده / شرکت تأمین‌کننده</span>
                                                  <span className="font-bold text-gray-800">{selectedPurchaseReceipt.supplierName}</span>
                                              </div>
                                              <div className="space-y-1">
                                                  <span className="text-gray-400 block text-[9px] font-bold">تاریخ ثبت</span>
                                                  <span className="font-bold text-gray-800">
                                                      {new Date(selectedPurchaseReceipt.date).toLocaleDateString("fa-IR", {
                                                          year: "numeric",
                                                          month: "long",
                                                          day: "numeric"
                                                      })}
                                                  </span>
                                              </div>
                                              <div className="space-y-1">
                                                  <span className="text-gray-400 block text-[9px] font-bold">وضعیت تسویه</span>
                                                  <span className={"px-2 py-0.5 rounded-full text-[9px] font-bold inline-block " + (selectedPurchaseReceipt.status === "paid" ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600 animate-pulse")}>
                                                      {selectedPurchaseReceipt.status === "paid" ? "تسویه کامل" : "بدهکار دفتری"}
                                                  </span>
                                              </div>
                                              <div className="space-y-1">
                                                  <span className="text-gray-400 block text-[9px] font-bold">روش پرداخت</span>
                                                  <span className="font-bold text-gray-800">
                                                      {selectedPurchaseReceipt.paymentMethod === "pos" ? "کارتخوان" : 
                                                       selectedPurchaseReceipt.paymentMethod === "cash" ? "نقدی" : 
                                                       selectedPurchaseReceipt.paymentMethod === "card_to_card" ? "کارت به کارت" : "چک صیادی"}
                                                  </span>
                                              </div>
                                              <div className="space-y-1">
                                                  <span className="text-gray-400 block text-[9px] font-bold">شرح بار کالا</span>
                                                  <span className="font-bold text-gray-800 block truncate">{selectedPurchaseReceipt.itemsSummary}</span>
                                              </div>
                                          </div>

                                          <div className="space-y-2">
                                              <h4 className="text-[11px] text-[#1B261B] font-black">اقلام فاکتور خرید</h4>
                                              <div className="border border-gray-100 rounded-3xl overflow-hidden shadow-sm">
                                                  <table className="w-full text-xs text-right border-collapse">
                                                      <thead>
                                                          <tr className="bg-gray-50 text-gray-500 font-bold border-b border-gray-100">
                                                              <th className="py-2.5 px-3">ردیف</th>
                                                              <th className="py-2.5 px-3">شرح قلم کالا</th>
                                                              <th className="py-2.5 px-3 text-center">تعداد</th>
                                                              <th className="py-2.5 px-3 text-left">قیمت واحد</th>
                                                              <th className="py-2.5 px-3 text-left">جمع کل (تومان)</th>
                                                          </tr>
                                                      </thead>
                                                      <tbody className="divide-y divide-gray-50">
                                                          {selectedPurchaseReceipt.items && selectedPurchaseReceipt.items.length > 0 ? (
                                                              selectedPurchaseReceipt.items.map((row: any, rIdx: number) => (
                                                                  <tr key={rIdx} className="hover:bg-gray-50/20">
                                                                      <td className="py-2.5 px-3 text-gray-400 font-mono">{(rIdx + 1).toLocaleString("fa-IR")}</td>
                                                                      <td className="py-2.5 px-3 font-bold text-gray-800">{row.name}</td>
                                                                      <td className="py-2.5 px-3 text-center font-mono">{row.quantity.toLocaleString("fa-IR")}</td>
                                                                      <td className="py-2.5 px-3 text-left font-mono">{Number(row.price || 0).toLocaleString("fa-IR")}</td>
                                                                      <td className="py-2.5 px-3 text-left font-bold text-gray-800 font-mono">{(Number(row.price || 0) * Number(row.quantity || 1)).toLocaleString("fa-IR")}</td>
                                                                  </tr>
                                                              ))
                                                          ) : (
                                                              <tr>
                                                                  <td className="py-2.5 px-3 text-gray-400 font-mono">۱</td>
                                                                  <td className="py-2.5 px-3 font-bold text-gray-800">{selectedPurchaseReceipt.itemsSummary}</td>
                                                                  <td className="py-2.5 px-3 text-center font-mono">۱</td>
                                                                  <td className="py-2.5 px-3 text-left font-mono">{Number(selectedPurchaseReceipt.totalAmount || 0).toLocaleString("fa-IR")}</td>
                                                                  <td className="py-2.5 px-3 text-left font-bold text-gray-800 font-mono">{Number(selectedPurchaseReceipt.totalAmount || 0).toLocaleString("fa-IR")}</td>
                                                              </tr>
                                                          )}
                                                      </tbody>
                                                  </table>
                                              </div>
                                          </div>

                                          <div className="border-t border-gray-100 pt-4 flex items-center justify-between text-sm">
                                              <span className="font-bold text-[#1B261B]">مجموع نهایی فاکتور خرید:</span>
                                              <span className="font-serif font-black text-rose-700 text-base">{Number(selectedPurchaseReceipt.totalAmount).toLocaleString("fa-IR")} تومان</span>
                                          </div>

                                          {selectedPurchaseReceipt.notes && (
                                              <div className="bg-[#FAF9F6] p-3 rounded-2xl border border-gray-100 text-xs space-y-1">
                                                  <span className="text-[9px] text-[#7FA980] font-black">یادداشت فنی:</span>
                                                  <p className="text-gray-600 leading-relaxed font-bold">{selectedPurchaseReceipt.notes}</p>
                                              </div>
                                          )}

                                          <div className="text-center pt-4 text-[9px] text-gray-400 font-bold border-t border-dashed border-gray-100">
                                              مهر و امضای تحویل‌گیرنده اقلام بار کافه
                                          </div>
                                      </div>

                                      <div className="p-6 bg-gray-50 border-t border-gray-100 flex items-center gap-3">
                                          <button 
                                              type="button"
                                              onClick={() => setSelectedPurchaseReceipt(null)}
                                              className="flex-1 bg-white hover:bg-gray-100 text-gray-700 font-bold py-3 px-4 rounded-2xl text-xs transition-colors border border-gray-150 shadow-sm"
                                          >
                                              خروج و انصراف
                                          </button>
                                          <button 
                                              type="button"
                                              onClick={() => window.print()}
                                              className="flex-1 bg-[#1B261B] hover:bg-black text-white font-bold py-3 px-4 rounded-2xl text-xs transition-colors shadow-md flex items-center justify-center gap-1.5"
                                          >
                                              <Printer size={13} />
                                              چاپ نسخه کاغذی
                                          </button>
                                      </div>
                                  </div>
                              </div>
                          )}

{/* THERMAL PRINT RECEIPT POPUP VIEW */}
                          {createdInvoiceReceipt && (
                               <div className="fixed inset-0 bg-[#1B261B]/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                                   {/* Print-only CSS injection to ensure standard styling and block-by-block rendering */}
                                   <style dangerouslySetInnerHTML={{ __html: `
                                       @media print {
                                           body * {
                                               visibility: hidden !important;
                                           }
                                           #print-area, #print-area * {
                                               visibility: visible !important;
                                           }
                                           #print-area {
                                               position: absolute !important;
                                               left: 0 !important;
                                               top: 0 !important;
                                               width: 72mm !important;
                                               margin: 0 auto !important;
                                               padding: 2mm !important;
                                               font-family: monospace !important;
                                               color: #000 !important;
                                               background: #fff !important;
                                               display: block !important;
                                           }
                                           .no-print {
                                               display: none !important;
                                           }
                                       }
                                   ` }} />

                                   <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl relative border border-gray-100 max-h-[90vh] overflow-y-auto no-print">
                                       <button 
                                           onClick={() => setCreatedInvoiceReceipt(null)}
                                           className="absolute left-4 top-4 text-gray-400 hover:text-gray-600 transition-colors"
                                       >
                                           <X size={18} />
                                       </button>

                                       <div className="text-right space-y-1 mb-4 select-none">
                                           <h3 className="font-serif font-black text-base text-[#1B261B]">تنظیمات و صدور فیش</h3>
                                           <p className="text-[10px] text-gray-400 block font-medium">نوع قبض چاپگر حرارتی را مشخص کنید:</p>
                                       </div>

                                       {/* Segmented controls for print types */}
                                       <div className="grid grid-cols-3 gap-1.5 p-1 bg-gray-50 rounded-2xl border border-gray-100 mb-4 select-none font-sans font-bold text-xs" dir="rtl">
                                           <button
                                               type="button"
                                               onClick={() => setSelectedReceiptType('customer')}
                                               className={`py-2 px-1 text-center rounded-xl transition-all ${selectedReceiptType === 'customer' ? 'bg-[#1B261B] text-white shadow-sm' : 'text-gray-500 hover:text-gray-800'}`}
                                           >
                                               قبض مشتری
                                           </button>
                                           <button
                                               type="button"
                                               onClick={() => setSelectedReceiptType('kitchen')}
                                               className={`py-2 px-1 text-center rounded-xl transition-all ${selectedReceiptType === 'kitchen' ? 'bg-[#1B261B] text-white shadow-sm' : 'text-gray-500 hover:text-gray-800'}`}
                                           >
                                               فیش آشپزخانه
                                           </button>
                                           <button
                                               type="button"
                                               onClick={() => setSelectedReceiptType('both')}
                                               className={`py-2 px-1 text-center rounded-xl transition-all ${selectedReceiptType === 'both' ? 'bg-[#1B261B] text-white shadow-sm' : 'text-gray-500 hover:text-gray-800'}`}
                                           >
                                               هر دو فیش
                                           </button>
                                       </div>
                                       
                                       {/* Thermal Design Mockup (Reflective of Screen preview) */}
                                       <div className="bg-[#FAF9F6] border-2 border-dashed border-gray-300 p-5 rounded-2xl text-center font-mono text-gray-800 space-y-4 my-2 text-xs max-h-[48vh] overflow-y-auto" dir="rtl">
                                           
                                           {/* PREVIEW CUSTOMER RECEIPT SECTION */}
                                           {(selectedReceiptType === 'customer' || selectedReceiptType === 'both') && (
                                               <div className="space-y-3 pb-4 border-b border-dashed border-gray-350">
                                                   <div className="space-y-1">
                                                       <span className="font-serif font-black text-sm text-[#1B261B] block">کافه رَواق</span>
                                                       <span className="text-[10px] text-gray-550 block bg-gray-100 py-0.5 rounded-md font-sans">فاکتور فروش رسمی نقدی/اعتباری (مشتری)</span>
                                                       <div className="text-[10px] text-gray-500 flex justify-between px-1 pt-1 font-bold font-sans">
                                                           <span>تاریخ: {new Date(createdInvoiceReceipt.date).toLocaleDateString("fa-IR", { hour: "2-digit", minute: "2-digit" })}</span>
                                                           <span>شماره فاکتور: {createdInvoiceReceipt.id}</span>
                                                       </div>
                                                   </div>
                                                   
                                                   <hr className="border-t border-dashed border-gray-300 my-1"/>

                                                   <div className="text-right text-[10px] space-y-1 font-bold text-gray-650 font-sans">
                                                       <p>خریدار محترم: {createdInvoiceReceipt.customerName}</p>
                                                       {createdInvoiceReceipt.customerPhone && (
                                                           <p>تلفن همراه: {createdInvoiceReceipt.customerPhone}</p>
                                                       )}
                                                       <p>طرز تسویه حساب: {
                                                           createdInvoiceReceipt.paymentMethod === 'pos' ? 'کارتخوان' : 
                                                           createdInvoiceReceipt.paymentMethod === 'cash' ? 'نقدی' : 
                                                           createdInvoiceReceipt.paymentMethod === 'card_to_card' ? 'کارت به کارت' : 'نسیه دفتری'
                                                       }</p>
                                                   </div>

                                                   <hr className="border-t border-dashed border-gray-300 my-1"/>

                                                   {/* Table of Items */}
                                                   <div className="space-y-1 text-right text-[10px]">
                                                       <div className="bg-gray-100 p-1.5 rounded-lg font-bold text-[9px] grid grid-cols-12 gap-1 text-center text-gray-700 font-sans">
                                                           <span className="col-span-1">ردیف</span>
                                                           <span className="col-span-4 text-right">عنوان کالا</span>
                                                           <span className="col-span-1">تعداد</span>
                                                           <span className="col-span-2">قیمت واحد</span>
                                                           <span className="col-span-2">تخفیف٪</span>
                                                           <span className="col-span-2 text-left">مجموع</span>
                                                       </div>
                                                       {createdInvoiceReceipt.items.map((row: any, rIdx: number) => {
                                                           const unitDiscount = row.discount || 0;
                                                           const quantityRatio = row.qty || row.quantity || 1;
                                                           const discPct = unitDiscount > 0 ? Math.round((unitDiscount / (row.price * quantityRatio)) * 100) : 0;
                                                           return (
                                                               <div key={rIdx} className="grid grid-cols-12 gap-1 text-[9px] py-1 border-b border-dashed border-gray-150 last:border-0 text-center font-mono">
                                                                   <span className="col-span-1 text-gray-400">{(rIdx + 1).toLocaleString("fa-IR")}</span>
                                                                   <span className="col-span-4 text-right font-sans font-bold text-gray-800 break-words">{row.name}</span>
                                                                   <span className="col-span-1 font-bold">{(row.qty || row.quantity || 0).toLocaleString("fa-IR")}</span>
                                                                   <span className="col-span-2">{row.price.toLocaleString("fa-IR")}</span>
                                                                   <span className="col-span-2">{discPct > 0 ? `${discPct.toLocaleString("fa-IR")}%` : '۰'}</span>
                                                                   <span className="col-span-2 text-left font-bold text-gray-800">{row.rowTotal.toLocaleString("fa-IR")}</span>
                                                               </div>
                                                           );
                                                       })}
                                                   </div>

                                                   <hr className="border-t border-dashed border-gray-300 my-1"/>

                                                   {/* Pricing totals */}
                                                   <div className="text-left text-[10px] space-y-1 font-bold text-gray-700 font-sans">
                                                       <div className="flex justify-between">
                                                           <span>جمع خالص اقلام کالا:</span>
                                                           <span>{createdInvoiceReceipt.subtotal.toLocaleString("fa-IR")} تومان</span>
                                                       </div>
                                                       <div className="flex justify-between">
                                                           <span>ارزش افزوده تفکیکی (مالیات):</span>
                                                           <span>{createdInvoiceReceipt.vatTotal.toLocaleString("fa-IR")} تومان</span>
                                                       </div>
                                                       {createdInvoiceReceipt.serviceFee > 0 && (
                                                           <div className="flex justify-between">
                                                               <span>هزینه خدمات / سرویس:</span>
                                                               <span>{createdInvoiceReceipt.serviceFee.toLocaleString("fa-IR")} تومان</span>
                                                           </div>
                                                       )}
                                                       {createdInvoiceReceipt.discount > 0 && (
                                                           <div className="flex justify-between text-red-650">
                                                               <span>تخفیف دستی ثبت شده:</span>
                                                               <span>{createdInvoiceReceipt.discount.toLocaleString("fa-IR")} - تومان</span>
                                                           </div>
                                                       )}
                                                       <div className="flex justify-between text-xs font-serif font-black text-[#1B261B] pt-1.5 border-t border-dashed border-gray-300">
                                                           <span>جمع کل فاکتور نهایی:</span>
                                                           <span>{createdInvoiceReceipt.grandTotal.toLocaleString("fa-IR")} تومان</span>
                                                       </div>
                                                   </div>

                                                   <hr className="border-t border-dashed border-gray-300 my-1"/>
                                                   <div className="text-center text-[9px] text-gray-500 font-bold space-y-0.5 font-sans">
                                                       <p>آدرس: تهران، خیابان ولیعصر، روبروی پارک ملت، فرعی دهم</p>
                                                       <p>تلفن: ۰۲۱۸۸۸۸۴۴۴۴ / پیج اینستاگرام: ravaq.cafe@</p>
                                                   </div>
                                               </div>
                                           )}

                                           {/* PREVIEW KITCHEN RECEIPT SECTION */}
                                           {(selectedReceiptType === 'kitchen' || selectedReceiptType === 'both') && (
                                               <div className={`space-y-3 ${selectedReceiptType === 'both' ? 'pt-4 border-t border-dashed border-gray-400 mt-4' : ''}`}>
                                                   <div className="space-y-1">
                                                       <span className="font-serif font-black text-sm text-[#1B261B] block border-2 border-black p-1 rounded-xl bg-gray-50 font-sans">قبض بخش آشپزخانه / بوفه</span>
                                                       <div className="text-[10px] text-gray-500 flex justify-between px-1 pt-1 font-bold font-sans">
                                                           <span>زمان صدور: {new Date().toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</span>
                                                           <span>فاکتور: {createdInvoiceReceipt.id}</span>
                                                       </div>
                                                   </div>

                                                   <hr className="border-t-2 border-black my-1"/>

                                                   {/* Kitchen Items table (Row, Item Name, Qty) */}
                                                   <div className="space-y-1 text-right text-[11px] font-sans">
                                                       <div className="bg-gray-200 p-1 rounded font-bold text-gray-800 flex justify-between px-2 text-[9px]">
                                                           <span>ردیف</span>
                                                           <span className="w-1/2 text-right">نام کالا</span>
                                                           <span>تعداد</span>
                                                       </div>
                                                       {createdInvoiceReceipt.items.map((row: any, rIdx: number) => (
                                                           <div key={rIdx} className="flex justify-between items-center py-2 px-2 border-b border-dashed border-gray-300 text-gray-900 font-bold font-sans">
                                                               <span className="font-mono text-gray-400">{(rIdx + 1).toLocaleString("fa-IR")}</span>
                                                               <span className="w-1/2 text-right text-xs font-serif font-black text-gray-800">{row.name}</span>
                                                               <span className="font-mono text-base font-black text-red-600 bg-red-50 px-2 py-0.5 rounded-lg border border-red-100">{(row.qty || row.quantity || 0).toLocaleString("fa-IR")} عدد</span>
                                                           </div>
                                                       ))}
                                                   </div>
                                               </div>
                                           )}

                                           <hr className="border-t border-dashed border-gray-300 my-1"/>
                                           <p className="text-[9px] text-gray-400 font-bold font-sans">پیش‌نمایش قبض به صورت آنی هماهنگ است.</p>
                                       </div>

                                       <div className="mt-4 flex gap-2 no-print">
                                           <button 
                                               type="button"
                                               onClick={() => {
                                                   window.print();
                                               }}
                                               className="flex-[2] bg-[#1B261B] hover:bg-black text-white text-xs font-bold py-3.5 rounded-2xl transition-all shadow-md flex items-center justify-center gap-1.5"
                                           >
                                               🖨️ چاپ با فیش پرینتر
                                           </button>
                                           <button 
                                               type="button"
                                               onClick={() => setCreatedInvoiceReceipt(null)}
                                               className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold py-3.5 rounded-2xl transition-all"
                                           >
                                               بستن
                                           </button>
                                       </div>
                                   </div>

                                   {/* SEAMLESS PRINTABLE PORTAL ROOT (ONLY RENDERED DURING PRINT WINDOW) */}
                                   <div id="print-area" className="hidden print:block">
                                       
                                       {/* Render Customer Receipt printable format */}
                                       {(selectedReceiptType === 'customer' || selectedReceiptType === 'both') && (
                                           <div style={{ wordBreak: 'break-word', borderBottom: selectedReceiptType === 'both' ? '2px dashed #000' : 'none', paddingBottom: '8mm', marginBottom: '8mm' }}>
                                               <div style={{ textAlign: 'center', marginBottom: '4mm' }}>
                                                   <h2 style={{ fontSize: '16px', fontWeight: 'bold', margin: '1px 0' }}>کافه رَواق</h2>
                                                   <p style={{ fontSize: '10px', margin: '2px 0' }}>فاکتور رسمی نقدی و اعتباری</p>
                                                   <p style={{ fontSize: '10px', margin: '1px 0' }}>تاریخ و ساعت: {new Date(createdInvoiceReceipt.date).toLocaleDateString("fa-IR", { hour: "2-digit", minute: "2-digit" })}</p>
                                                   <p style={{ fontSize: '11px', fontWeight: 'bold', margin: '2px 0' }}>شماره فاکتور: {createdInvoiceReceipt.id}</p>
                                               </div>

                                               <div style={{ fontSize: '10px', margin: '4mm 0', borderTop: '1px dashed #000', borderBottom: '1px dashed #000', padding: '1.5mm 0', lineHeight: '1.4' }}>
                                                   <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                                       <span>نام خریدار: {createdInvoiceReceipt.customerName}</span>
                                                       {createdInvoiceReceipt.customerPhone && (
                                                           <span>تلفن همراه: {createdInvoiceReceipt.customerPhone}</span>
                                                       )}
                                                   </div>
                                                   <div>طرز تسویه حساب: {
                                                       createdInvoiceReceipt.paymentMethod === 'pos' ? 'دستگاه کارتخوان (POS)' : 
                                                       createdInvoiceReceipt.paymentMethod === 'cash' ? 'نقدی (پرداخت در محل)' : 
                                                       createdInvoiceReceipt.paymentMethod === 'card_to_card' ? 'کارت به کارت دستی' : 'نسیه دفتری باشگاه'
                                                   }</div>
                                               </div>

                                               <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '9px', textAlign: 'right' }}>
                                                   <thead>
                                                       <tr style={{ borderBottom: '1px dashed #000' }}>
                                                           <th style={{ padding: '1mm 0' }}>ردیف</th>
                                                           <th style={{ padding: '1mm 0' }}>کالا</th>
                                                           <th style={{ padding: '1mm 0', textAlign: 'center' }}>تعداد</th>
                                                           <th style={{ padding: '1mm 0', textAlign: 'left' }}>قیمت</th>
                                                           <th style={{ padding: '1mm 0', textAlign: 'center' }}>تخفیف٪</th>
                                                           <th style={{ padding: '1mm 0', textAlign: 'left' }}>جمع</th>
                                                       </tr>
                                                   </thead>
                                                   <tbody>
                                                       {createdInvoiceReceipt.items.map((row: any, rIdx: number) => {
                                                           const unitDiscount = row.discount || 0;
                                                           const quantityRatio = row.qty || row.quantity || 1;
                                                           const discPct = unitDiscount > 0 ? Math.round((unitDiscount / (row.price * quantityRatio)) * 100) : 0;
                                                           return (
                                                               <tr key={rIdx} style={{ borderBottom: '1px dashed #ccc' }}>
                                                                   <td style={{ padding: '1mm 0' }}>{(rIdx + 1).toLocaleString("fa-IR")}</td>
                                                                   <td style={{ padding: '1mm 0', fontWeight: 'bold' }}>{row.name}</td>
                                                                   <td style={{ padding: '1mm 0', textAlign: 'center' }}>{(row.qty || row.quantity || 0).toLocaleString("fa-IR")}</td>
                                                                   <td style={{ padding: '1mm 0', textAlign: 'left' }}>{row.price.toLocaleString("fa-IR")}</td>
                                                                   <td style={{ padding: '1mm 0', textAlign: 'center' }}>{discPct > 0 ? `${discPct.toLocaleString("fa-IR")}%` : '۰'}</td>
                                                                   <td style={{ padding: '1mm 0', textAlign: 'left', fontWeight: 'bold' }}>{row.rowTotal.toLocaleString("fa-IR")}</td>
                                                               </tr>
                                                           );
                                                       })}
                                                   </tbody>
                                               </table>

                                               <div style={{ marginTop: '4mm', fontSize: '10px', borderTop: '1px dashed #000', paddingTop: '2mm', lineHeight: '1.5' }}>
                                                   <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                                       <span>جمع خالص اقلام کالا:</span>
                                                       <span>{createdInvoiceReceipt.subtotal.toLocaleString("fa-IR")} تومان</span>
                                                   </div>
                                                   <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                                       <span>ارزش افزوده تفکیکی (مالیات):</span>
                                                       <span>{createdInvoiceReceipt.vatTotal.toLocaleString("fa-IR")} تومان</span>
                                                   </div>
                                                   {createdInvoiceReceipt.serviceFee > 0 && (
                                                       <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                                           <span>هزینه خدمات / سرویس بوفه:</span>
                                                           <span>{createdInvoiceReceipt.serviceFee.toLocaleString("fa-IR")} تومان</span>
                                                       </div>
                                                   )}
                                                   {createdInvoiceReceipt.discount > 0 && (
                                                       <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                                           <span>تخفیف دستی ثبت شده:</span>
                                                           <span>{createdInvoiceReceipt.discount.toLocaleString("fa-IR")} - تومان</span>
                                                       </div>
                                                   )}
                                                   <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', fontWeight: 'bold', borderTop: '1px solid #000', paddingTop: '1mm', marginTop: '1mm' }}>
                                                       <span>مبلغ نهایی فاکتور:</span>
                                                       <span>{createdInvoiceReceipt.grandTotal.toLocaleString("fa-IR")} تومان</span>
                                                   </div>
                                               </div>

                                               <div style={{ marginTop: '6mm', borderTop: '1px dashed #000', paddingTop: '3mm', textAlign: 'center', fontSize: '8px', lineHeight: '1.4' }}>
                                                   <p style={{ margin: '1px 0' }}>آدرس: تهران، خیابان ولیعصر، روبروی پارک ملت، فرعی دهم</p>
                                                   <p style={{ margin: '1px 0' }}>تلفن: ۰۲۱۸۸۸۸۴۴۴۴ / پیج اینستاگرام: ravaq.cafe@</p>
                                                   <p style={{ margin: '2px 0', fontWeight: 'bold', fontSize: '9px' }}>از انتخاب پیوسته و گرانبهای شما سپاسگزاریم.</p>
                                               </div>
                                           </div>
                                       )}

                                       {/* Render Kitchen Receipt printable format */}
                                       {(selectedReceiptType === 'kitchen' || selectedReceiptType === 'both') && (
                                           <div style={{ wordBreak: 'break-word', paddingTop: selectedReceiptType === 'both' ? '6mm' : '0' }}>
                                               <div style={{ textAlign: 'center', marginBottom: '4mm' }}>
                                                   <h2 style={{ fontSize: '14px', fontWeight: 'bold', border: '1px solid #000', padding: '1mm 0', margin: '1px 0' }}>فیش سفارش بخش آشپزخانه (بوفه)</h2>
                                                   <p style={{ fontSize: '10px', margin: '2px 0' }}>زمان صدور: {new Date().toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" })}</p>
                                                   <p style={{ fontSize: '12px', fontWeight: 'bold', margin: '1px 0' }}>شماره فاکتور: {createdInvoiceReceipt.id}</p>
                                               </div>

                                               <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px', textAlign: 'right', marginTop: '4mm' }}>
                                                   <thead>
                                                       <tr style={{ borderBottom: '2px solid #000' }}>
                                                           <th style={{ padding: '1.5mm 0', width: '15%' }}>ردیف</th>
                                                           <th style={{ padding: '1.5mm 0' }}>نام کالا / آیتم بوفه</th>
                                                           <th style={{ padding: '1.5mm 0', textAlign: 'center', width: '25%' }}>تعداد سفارش</th>
                                                       </tr>
                                                   </thead>
                                                   <tbody>
                                                       {createdInvoiceReceipt.items.map((row: any, rIdx: number) => (
                                                           <tr key={rIdx} style={{ borderBottom: '1px dashed #000' }}>
                                                               <td style={{ padding: '2mm 0', fontSize: '10px' }}>{(rIdx + 1).toLocaleString("fa-IR")}</td>
                                                               <td style={{ padding: '2mm 0', fontWeight: 'bold', fontSize: '13px' }}>{row.name}</td>
                                                               <td style={{ padding: '2mm 0', textAlign: 'center', fontSize: '14px', fontWeight: 'black' }}>* {(row.qty || row.quantity || 0).toLocaleString("fa-IR")} *</td>
                                                           </tr>
                                                       ))}
                                                   </tbody>
                                               </table>
                                               
                                               <div style={{ marginTop: '6mm', borderTop: '2px dashed #000', paddingTop: '3mm', textAlign: 'center', fontSize: '9px' }}>
                                                   <p>فیش سفارش آشپزخانه کافه رواق</p>
                                               </div>
                                           </div>
                                       )}

                                   </div>

                               </div>
                           )}
                           {false && (
                              <div className="fixed inset-0 bg-[#1B261B]/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                                  <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl relative border border-gray-100 max-h-[90vh] overflow-y-auto">
                                      <button 
                                          onClick={() => setCreatedInvoiceReceipt(null)}
                                          className="absolute left-4 top-4 text-gray-400 hover:text-gray-600 transition-colors"
                                      >
                                          <X size={18} />
                                      </button>
                                      
                                      {/* Thermal Design Mockup */}
                                      <div className="bg-[#FAF9F6] border-2 border-dashed border-gray-300 p-5 rounded-2xl text-center font-mono text-gray-800 space-y-4 my-2 text-xs" dir="rtl">
                                          <div>
                                              <span className="font-serif font-black text-sm text-[#1B261B] block">کافه رَواق</span>
                                              <span className="text-[10px] text-gray-500 block">فاکتور فروش رسمی نقدی/اعتباری</span>
                                              <span className="text-[9px] text-gray-400 block mt-1">شماره: {createdInvoiceReceipt.id}</span>
                                          </div>
                                          
                                          <hr className="border-t border-dashed border-gray-300 my-1"/>

                                          <div className="text-right text-[10px] space-y-1 font-bold text-gray-600">
                                              <p>تاریخ فاکتور: {new Date(createdInvoiceReceipt.date).toLocaleDateString("fa-IR", { hour: "2-digit", minute: "2-digit", month: "long", day: "numeric" })}</p>
                                              <p>مشتری: {createdInvoiceReceipt.customerName}</p>
                                              {createdInvoiceReceipt.customerPhone && (
                                                  <p>همراه: {createdInvoiceReceipt.customerPhone}</p>
                                              )}
                                              <p>طرز تسویه: {
                                                  createdInvoiceReceipt.paymentMethod === 'pos' ? 'کارتخوان' : 
                                                  createdInvoiceReceipt.paymentMethod === 'cash' ? 'نقدی' : 
                                                  createdInvoiceReceipt.paymentMethod === 'card_to_card' ? 'کارت به کارت' : 'نسیه دفتری'
                                              }</p>
                                          </div>

                                          <hr className="border-t border-dashed border-gray-300 my-1"/>

                                          {/* Items lists */}
                                          <div className="space-y-1.5 text-right text-[10px]">
                                              {createdInvoiceReceipt.items.map((row: any, rIdx: number) => (
                                                  <div key={rIdx} className="justify-between flex">
                                                      <span>{row.quantity} × {row.name} ({row.vatPercent}٪ VAT)</span>
                                                      <span>{row.rowTotal.toLocaleString("fa-IR")} تومان</span>
                                                  </div>
                                              ))}
                                          </div>

                                          <hr className="border-t border-dashed border-gray-300 my-1"/>

                                          {/* Pricing totals */}
                                          <div className="text-left text-[10px] space-y-1 font-bold text-gray-700">
                                              <div className="flex justify-between">
                                                  <span>جمع کل خالص کالا:</span>
                                                  <span>{createdInvoiceReceipt.subtotal.toLocaleString("fa-IR")} تومان</span>
                                              </div>
                                              <div className="flex justify-between">
                                                  <span>ارزش افزوده تفکیکی:</span>
                                                  <span>{createdInvoiceReceipt.vatTotal.toLocaleString("fa-IR")} تومان</span>
                                              </div>
                                              {createdInvoiceReceipt.serviceFee > 0 && (
                                                  <div className="flex justify-between">
                                                      <span>هزینه سرویس:</span>
                                                      <span>{createdInvoiceReceipt.serviceFee.toLocaleString("fa-IR")} تومان</span>
                                                  </div>
                                              )}
                                              {createdInvoiceReceipt.discount > 0 && (
                                                  <div className="flex justify-between text-purple-700">
                                                      <span>تخفیف دستی ثبت شده:</span>
                                                      <span>{createdInvoiceReceipt.discount.toLocaleString("fa-IR")} - تومان</span>
                                                  </div>
                                              )}
                                              <div className="flex justify-between text-sm font-serif font-black text-emerald-800 pt-1">
                                                  <span>مبلغ نهایی پرداخت:</span>
                                                  <span>{createdInvoiceReceipt.grandTotal.toLocaleString("fa-IR")} تومان</span>
                                              </div>
                                          </div>

                                          <hr className="border-t border-dashed border-gray-300 my-1"/>
                                          <p className="text-[9px] text-gray-400 font-bold">از انتخاب پیوسته کافه رَواق سپاسگزاریم.</p>
                                      </div>

                                      <div className="mt-4 flex gap-2">
                                          <button 
                                              type="button"
                                              onClick={() => {
                                                  window.print();
                                              }}
                                              className="flex-1 bg-[#1B261B] hover:bg-black text-white text-xs font-bold py-3 rounded-2xl transition-all"
                                          >
                                              چاپ نسخه فیزیکی فاکتور
                                          </button>
                                          <button 
                                              type="button"
                                              onClick={() => setCreatedInvoiceReceipt(null)}
                                              className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold py-3 rounded-2xl transition-all"
                                          >
                                              بستن پیش‌نمایش
                                          </button>
                                      </div>
                                  </div>
                              </div>
                          )}

                      </div>
                  );
              })()}

              {adminTab === 'api' && !apiUnlocked && (
                  <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-[#2D3A2D]/5 mb-8 text-center max-w-sm mx-auto space-y-4">
                      <div className="w-12 h-12 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto border border-red-100">
                          <Key size={24} />
                      </div>
                      <h4 className="font-serif font-black text-base text-[#1B261B]">ورود به بخش کلیدهای API</h4>
                      <p className="text-xs text-[#2D3A2D]/60 font-bold leading-relaxed">این بخش دارای دسترسی امنیتی بالا است. لطفا رمز ورود بخش API را وارد نمایید:</p>
                      <div className="space-y-3">
                          <input 
                              type="password" 
                              maxLength={6}
                              value={apiPasswordPrompt}
                              onChange={e => setApiPasswordPrompt(e.target.value)}
                              placeholder="رمز عبور..."
                              className="w-full bg-[#F9FBF9] border border-[#2D3A2D]/10 rounded-[1.2rem] px-4 py-3 text-center font-mono focus:outline-none focus:border-[#7FA980] text-sm"
                              dir="ltr"
                          />
                          <button 
                              onClick={() => {
                                  if (apiPasswordPrompt === "6767") {
                                      setApiUnlocked(true);
                                      showToast("بخش API با موفقیت باز شد");
                                      fetchDbApiKey();
                                  } else {
                                      showToast("رمز عبور نادرست است ❌");
                                  }
                              }}
                              className="w-full bg-[#7FA980] text-white hover:bg-[#688E69] font-bold text-xs py-3 rounded-[1.2rem] transition-colors"
                          >
                              تایید و بررسی رمز
                          </button>
                      </div>
                  </div>
              )}

              {adminTab === 'api' && apiUnlocked && (
                  <>
                      <h3 className="text-[12px] font-bold text-[#7FA980] mb-4 mr-2 uppercase tracking-widest">مدیریت کلید API دستیار هوشمند</h3>
                      <div className="bg-white rounded-[2rem] p-5 shadow-sm border border-[#2D3A2D]/5 mb-8 text-right space-y-6">
                          <div className="flex items-center gap-3">
                              <div className="w-10 h-10 bg-[#E8F5E9] text-[#7FA980] rounded-full flex items-center justify-center shrink-0">
                                  <Key size={18} />
                              </div>
                              <div className="flex flex-col">
                                  <span className="font-bold text-sm text-[#1B261B]">کلید دستیار هوش مصنوعی (متصل به دیتابیس)</span>
                                  <span className="text-[10px] text-emerald-500 font-bold">● ذخیره ابری و اشتراکی تمامی کاربران</span>
                              </div>
                          </div>

                          <p className="text-xs text-[#2D3A2D]/60 leading-relaxed font-bold">
                              این کلید مستقیماً در پایگاه‌داده امن رَواق ذخیره می‌شود. باریستای هوشمند برای تمامی کاربران به‌صورت اشتراکی از این کلید استفاده می‌کند تا نیازی به ورود کلید شخصی در دستگاه بازدیدکنندگان نباشد.
                          </p>

                          <div className="pt-4 border-t border-[#2D3A2D]/5 space-y-4">
                              <div>
                                  <span className="text-[10px] text-[#2D3A2D]/40 font-bold block mb-2">کلید اصلی باریستا (LLM7 / Gemini API Key)</span>
                                  <div className="flex gap-2">
                                      <input 
                                          type="password" 
                                          value={dbApiKey}
                                          onChange={e => setDbApiKey(e.target.value)}
                                          placeholder="وارد کردن کلید API رسمی یا کلید پروکسی LLM7..." 
                                          className="flex-1 bg-[#F9FBF9] border border-[#2D3A2D]/10 rounded-[1.2rem] px-4 py-2.5 text-xs font-mono focus:outline-none focus:border-[#7FA980]"
                                          dir="ltr"
                                      />
                                      <button 
                                          onClick={() => saveDbApiKey(dbApiKey)}
                                          className="bg-[#7FA980] hover:bg-[#688E69] text-white font-bold text-xs px-4 rounded-[1.2rem] transition-colors whitespace-nowrap"
                                      >
                                          ثبت کلید جدید
                                      </button>
                                  </div>
                                  <span className="text-[9px] text-gray-400 font-bold mt-1 block">
                                      {loadingApiKey ? "در حال دریافت وضعیت از پایگاه‌داده..." : "کلید ورودی در سرورهای ابری امن شده و هدرهای کلاینت پنهان باقی می‌مانند."}
                                  </span>
                              </div>

                              <div className="pt-4 border-t border-[#2D3A2D]/5">
                                  <span className="text-[10px] text-[#2D3A2D]/40 font-bold block mb-2">کلید API شخصی (پشتیبان محلی در مرورگر شما)</span>
                                  <div className="flex gap-2">
                                      <input 
                                          type="password" 
                                          value={customApiKey}
                                          onChange={e => {
                                              setCustomApiKey(e.target.value);
                                              localStorage.setItem("ravaq_custom_api_key", e.target.value);
                                          }}
                                          placeholder="کلید اختیاری لوکال..." 
                                          className="flex-1 bg-[#F9FBF9] border border-[#2D3A2D]/10 rounded-[1.2rem] px-4 py-2.5 text-xs font-mono focus:outline-none focus:border-[#7FA980]"
                                          dir="ltr"
                                      />
                                      <button onClick={() => {
                                          localStorage.removeItem("ravaq_custom_api_key");
                                          setCustomApiKey("");
                                          showToast("کلید پشتیبان با موفقیت پاک شد");
                                      }} className="bg-red-50 text-red-500 hover:bg-red-500 hover:text-white font-bold text-xs px-4 rounded-[1.2rem] transition-colors border border-red-100 whitespace-nowrap">پاک کردن</button>
                                  </div>
                              </div>
                          </div>
                      </div>
                  </>
              )}

              {adminTab === 'notifications' && (
                  <>
                      <h3 className="text-[12px] font-bold text-[#7FA980] mb-4 mr-2 uppercase tracking-widest">ارسال اعلان گوگل و سیستم رَواق</h3>
                      
                      <div className="bg-white rounded-[2rem] p-5 shadow-sm border border-[#2D3A2D]/5 mb-8 text-right space-y-6">
                          <div className="flex items-center gap-3">
                              <div className="w-10 h-10 bg-[#E8F5E9] text-[#7FA980] rounded-full flex items-center justify-center shrink-0">
                                  <Megaphone size={18} />
                              </div>
                              <div className="flex flex-col">
                                  <span className="font-bold text-sm text-[#1B261B]">تنظیم محتوای اعلان سیستم</span>
                                  <span className="text-[10px] text-[#2D3A2D]/40 font-bold">ارسال پیام‌های فشاری (Push) روی موبایل و دسکتاپ مشتریان</span>
                              </div>
                          </div>

                          <div className="space-y-4 pt-2">
                              <div>
                                  <label className="text-[10px] text-[#2D3A2D]/50 font-bold block mb-1.5 mr-2">عنوان اعلان</label>
                                  <input 
                                      type="text" 
                                      value={notifTitle}
                                      onChange={e => setNotifTitle(e.target.value)}
                                      placeholder="مثال: شگفتانه امروز کافه رَواق ☕..." 
                                      className="w-full bg-[#F9FBF9] border border-[#2D3A2D]/10 rounded-[1.2rem] px-4 py-2.5 text-xs font-bold focus:outline-none focus:border-[#7FA980]"
                                  />
                              </div>

                              <div>
                                  <label className="text-[10px] text-[#2D3A2D]/50 font-bold block mb-1.5 mr-2">متن اعلان</label>
                                  <textarea 
                                      value={notifMsg}
                                      onChange={e => setNotifMsg(e.target.value)}
                                      placeholder="پیام یا طرح تخفیفی خود را برای کاربران بنویسید..." 
                                      className="w-full bg-[#F9FBF9] border border-[#2D3A2D]/10 rounded-[1.2rem] px-4 py-2.5 text-xs font-bold focus:outline-none focus:border-[#7FA980] min-h-[80px]"
                                  />
                              </div>

                              <div>
                                  <label className="text-[10px] text-[#2D3A2D]/50 font-bold block mb-1.5 mr-2">لینک عکس اعلان</label>
                                  <input 
                                      type="text" 
                                      value={notifImg}
                                      onChange={e => setNotifImg(e.target.value)}
                                      placeholder="لینک آدرس تصویر اعلان..." 
                                      className="w-full bg-[#F9FBF9] border border-[#2D3A2D]/10 rounded-[1.2rem] px-4 py-2.5 text-xs font-mono focus:outline-none focus:border-[#7FA980]"
                                      dir="ltr"
                                  />
                                  <div className="flex flex-wrap gap-2 mt-2">
                                      <span className="text-[9px] text-[#2D3A2D]/40 ml-2 font-bold flex items-center">تصاویر آماده قهوه رَواق:</span>
                                      <button type="button" onClick={() => setNotifImg("https://images.unsplash.com/photo-1541167760496-1628856ab772?w=500&q=80")} className="text-[9px] bg-[#EBF4EB] text-[#7FA980] font-bold px-2 py-1 rounded-full hover:bg-[#7FA980] hover:text-white transition-colors">آیس لته</button>
                                      <button type="button" onClick={() => setNotifImg("https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=500&q=80")} className="text-[9px] bg-[#EBF4EB] text-[#7FA980] font-bold px-2 py-1 rounded-full hover:bg-[#7FA980] hover:text-white transition-colors">اسپرسو داغ</button>
                                      <button type="button" onClick={() => setNotifImg("https://images.unsplash.com/photo-1508737027454-e6454ef45afd?w=500&q=80")} className="text-[9px] bg-[#EBF4EB] text-[#7FA980] font-bold px-2 py-1 rounded-full hover:bg-[#7FA980] hover:text-white transition-colors">چیزکیک</button>
                                  </div>
                              </div>

                              <div className="pt-2">
                                  <label className="text-[10px] text-[#2D3A2D]/50 font-bold block mb-2 mr-2">مخاطبین اعلان</label>
                                  <div className="grid grid-cols-2 gap-3 mb-3">
                                      <button 
                                          type="button" 
                                          onClick={() => setNotifTarget('all')}
                                          className={`py-3 rounded-[1.2rem] text-xs font-bold transition-all border ${notifTarget === 'all' ? 'bg-[#7FA980] text-white border-[#7FA980] shadow-md' : 'bg-[#F9FBF9] text-[#2D3A2D]/60 border-[#2D3A2D]/10 hover:bg-[#EBF4EB]'}`}
                                      >
                                          همه کاربران (سراسری)
                                      </button>
                                      <button 
                                          type="button" 
                                          onClick={() => setNotifTarget('specific')}
                                          className={`py-3 rounded-[1.2rem] text-xs font-bold transition-all border ${notifTarget === 'specific' ? 'bg-[#7FA980] text-white border-[#7FA980] shadow-md' : 'bg-[#F9FBF9] text-[#2D3A2D]/60 border-[#2D3A2D]/10 hover:bg-[#EBF4EB]'}`}
                                      >
                                          فقط کاربران خاص ({selectedUserPhones.length})
                                      </button>
                                  </div>

                                  {notifTarget === 'specific' && (
                                      <motion.div 
                                          initial={{ opacity: 0, height: 0 }} 
                                          animate={{ opacity: 1, height: 'auto' }} 
                                          className="bg-[#F9FBF9]/80 border border-[#2D3A2D]/5 rounded-[1.5rem] p-4 max-h-[220px] overflow-y-auto space-y-2 no-scrollbar"
                                      >
                                          <span className="text-[10px] text-[#2D3A2D]/50 font-bold block mb-2">کاربر مورد نظر را انتخاب و علامت‌گذاری کنید:</span>
                                          
                                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full">
                                              {allUsers.length === 0 ? (
                                                  <span className="text-xs text-gray-400 font-bold text-center py-4 col-span-2">کاربری یافت نشد.</span>
                                              ) : (
                                                  allUsers.map(user => {
                                                      const isSelected = selectedUserPhones.includes(user.phone);
                                                      return (
                                                          <button 
                                                              key={user.id} 
                                                              type="button"
                                                              onClick={() => {
                                                                  if (isSelected) {
                                                                      setSelectedUserPhones(selectedUserPhones.filter(p => p !== user.phone));
                                                                  } else {
                                                                      setSelectedUserPhones([...selectedUserPhones, user.phone]);
                                                                  }
                                                              }}
                                                              className={`p-2.5 rounded-[1rem] text-right flex items-center justify-between border transition-all ${isSelected ? 'border-[#7FA980]/50 bg-[#EBF4EB]' : 'border-gray-200 bg-white'}`}
                                                           >
                                                              <div className="flex flex-col text-right">
                                                                  <span className="text-xs font-bold text-[#1B261B]">{user.name || "کاربر ناشناس"}</span>
                                                                  <span className="text-[9px] text-[#2D3A2D]/50 font-mono" dir="ltr">{user.phone}</span>
                                                              </div>
                                                              <div className={`w-4 h-4 rounded-full border flex items-center justify-center transition-all ${isSelected ? 'bg-[#7FA980] border-[#7FA980] text-white' : 'border-gray-300'}`}>
                                                                  {isSelected && <CheckCircle size={10} />}
                                                              </div>
                                                          </button>
                                                      );
                                                  })
                                              )}
                                          </div>
                                      </motion.div>
                                  )}
                              </div>

                              <button 
                                  onClick={handleSendNotification}
                                  disabled={isSendingNotif}
                                  className="w-full bg-[#7FA980] text-white hover:bg-[#688E69] font-bold text-xs py-4 rounded-[1.2rem] transition-colors shadow-md flex items-center justify-center gap-2 mt-4"
                              >
                                  <BellRing size={16} />
                                  {isSendingNotif ? "درحال مخابره اعلان..." : "ارسال و مخابره اعلان گوگل"}
                              </button>
                          </div>
                      </div>

                      {/* Notifications History List */}

                      {/* Notifications History List */}
                      <h3 className="text-[12px] font-bold text-[#7FA980] mb-4 mr-2 uppercase tracking-widest">تاریخچه اعلان‌های ارسال شده ({notifHistory.length})</h3>
                      <div className="space-y-4 mb-12">
                          {loadingNotifs ? (
                              <p className="text-center text-xs text-gray-400 font-bold py-6">در حال دریافت اعلان‌ها...</p>
                          ) : notifHistory.length === 0 ? (
                              <p className="text-center text-xs text-[#2D3A2D]/40 font-bold py-8 bg-white/50 rounded-[1.5rem]">تاکنون اعلانی ارسال نشده است</p>
                          ) : (
                              notifHistory.map((notif: any) => (
                                  <div key={notif.id} className="bg-white rounded-[1.5rem] p-4 shadow-sm border border-[#2D3A2D]/5 flex gap-4 items-center justify-between">
                                      <div className="flex items-center gap-3">
                                          {notif.image_url && (
                                              <div className="w-12 h-12 rounded-[1rem] overflow-hidden border border-[#2D3A2D]/5 shrink-0">
                                                  <img src={notif.image_url} alt={notif.title} className="w-full h-full object-cover" />
                                              </div>
                                          )}
                                          <div className="flex flex-col text-right">
                                              <span className="font-bold text-sm text-[#1B261B]">{notif.title || "اعلان کافه رواق"}</span>
                                              <span className="text-[11px] text-[#2D3A2D]/60 mt-0.5 leading-relaxed">{notif.message}</span>
                                              <div className="flex gap-2 items-center mt-1 text-[9px] font-bold text-[#7FA980]">
                                                  <span>گیرنده: {notif.target_users === 'all' ? 'همه کاربران' : 'کاربران خاص'}</span>
                                                  <span>•</span>
                                                  <span className="text-gray-400">{new Date(notif.created_at).toLocaleTimeString('fa-IR')}</span>
                                              </div>
                                          </div>
                                      </div>
                                      <button 
                                          onClick={() => handleDeleteNotif(notif.id)}
                                          className="w-8 h-8 rounded-full bg-red-50 text-red-500 hover:bg-red-200 flex items-center justify-center transition-colors border border-red-100/50 shrink-0"
                                      >
                                          <Trash2 size={14} />
                                      </button>
                                  </div>
                              ))
                          )}
                      </div>
                  </>
              )}

              <AnimatePresence>
                  {activeModal === 'addProduct' && (
                      <AddProductModal 
                         onClose={() => { setActiveModal(null); setEditingItem(null); }} 
                         existingItem={editingItem} 
                      />
                  )}
              </AnimatePresence>
          </motion.div>
      )
  }

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
      className="p-6 pt-24 pb-24 relative"
    >
      <header className="flex justify-between items-center mb-8 pl-12">
          <h2 className="text-[2rem] font-serif text-[#1B261B] leading-[1.1]">حساب کاربری</h2>
          <button onClick={() => { logout(); }} className="w-10 h-10 bg-white/80   border border-[#2D3A2D]/10 rounded-full flex items-center justify-center text-[#2D3A2D]/60 hover:bg-red-50 hover:text-red-500 hover:border-red-100 transition-colors">
              <LogOut size={18} />
          </button>
      </header>
      
      <motion.div 
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.1, type: "spring" }}
        className="bg-white/80   rounded-[2rem] p-6 shadow-xl border border-[#2D3A2D]/5 mb-8 flex items-center gap-5 relative overflow-hidden group"
      >
        <div className="absolute -right-10 -top-10 w-40 h-40 opacity-60 rounded-full transition-colors" style={{ background: 'radial-gradient(circle, rgba(209,231,221,1) 0%, rgba(209,231,221,0) 70%)' }}></div>
        <div className="w-20 h-20 bg-[#E8F5E9] rounded-full flex items-center justify-center text-[#7FA980] font-black text-2xl ring-4 ring-white shadow-lg z-10 shrink-0">
          {(currentProfile?.name || "همراه").slice(0, 2)}
        </div>
        <div className="z-10 bg-white/40 p-2 rounded-2xl w-full">
          <h3 className="font-serif font-extrabold text-xl text-[#1B261B]">{currentProfile?.name || "همراه رَواق"}</h3>
          <p className="text-[13px] text-[#2D3A2D]/60 font-mono mt-1 font-medium bg-[#EBF4EB] inline-block px-2 py-1 rounded-[6px] text-left" dir="ltr">{currentProfile?.phone || phoneNumber || '۰۹۱۲ ۳۴۵ ۶۷۸۹'}</p>
        </div>
      </motion.div>

      <h3 className="text-[12px] font-bold text-[#7FA980] mb-4 mt-8 mr-2 uppercase tracking-widest">تایم‌لاین سفارشات</h3>
      
      {orders.length === 0 ? (
          <div className="bg-white/80   border border-[#2D3A2D]/5 rounded-[2rem] p-8 flex flex-col items-center justify-center shadow-sm text-center mb-8">
              <Coffee size={40} className="text-[#2D3A2D]/20 mb-4" />
              <p className="text-[#2D3A2D]/40 text-xs font-bold uppercase tracking-wider">سفارشی در جریان نیست</p>
          </div>
      ) : (
          <div className="space-y-4 mb-8">
              <AnimatePresence>
                  {orders.map(order => (
                      <OrderHistoryItem key={order.id} order={order} />
                  ))}
              </AnimatePresence>
          </div>
      )}

      <h3 className="text-[12px] font-bold text-[#7FA980] mb-4 mt-8 mr-2 uppercase tracking-widest">امکانات حساب</h3>
      <motion.div 
         initial={{ y: 15, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.4 }}
         className="space-y-3 pb-8"
      >
        <ProfileOption onClick={() => setActiveModal('profile')} icon={<User size={18} />} title="مشخصات فردی" />
        <ProfileOption onClick={() => setActiveModal('favorites')} icon={<Heart size={18} />} title="علاقه‌مندی‌ها" />
        <ProfileOption icon={<CreditCard size={18} />} title="کیف پول" subtitle="موجودی: ۰ تومان" />
      </motion.div>

      <AnimatePresence>
         {activeModal === 'profile' && (
              <EditProfileModal 
                  currentName={currentProfile?.name || "همراه رَواق"} 
                  currentPhone={currentProfile?.phone || phoneNumber || "۰۹۱۲۳۴۵۶۷۸۹"} 
                  onSave={async (name) => { 
                      const success = await updateProfileName(name);
                      if (success) { 
                          try { playSuccessSound(); } catch(e) {}
                          showToast('اطلاعات با موفقیت ذخیره شد');
                          setActiveModal(null); 
                          return true;
                      } else {
                          showToast('خطا در ذخیره اطلاعات'); 
                          return false;
                      }
                  }} 
                  onClose={() => setActiveModal(null)} 
              />
          )}
         
         {activeModal === 'favorites' && (
              <FavoritesModal onClose={() => setActiveModal(null)} />
          )}
       </AnimatePresence>
     </motion.div>
  );
}

function OrderHistoryItem({ order }: { key?: React.Key, order: Order }) {
   const statusWidth = order.status === 0 ? '5%' : '100%';
   
   return (
      <motion.div 
        initial={{ opacity: 0, y: 10, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }}
        className="bg-white rounded-[1.5rem] p-5 border border-[#2D3A2D]/5 shadow-md relative overflow-hidden"
      >
         <div className="flex justify-between items-center mb-6 relative z-10">
             <div className="flex items-center gap-3">
                 <div className="w-10 h-10 rounded-[12px] bg-[#F9FBF9] text-[#7FA980] flex items-center justify-center border border-[#2D3A2D]/5">
                     <Clock size={16} />
                 </div>
                 <div className="flex flex-col">
                     <span className="font-bold text-[#1B261B] text-sm">سفارش #{order.id}</span>
                     <span className="text-[10px] text-[#2D3A2D]/40 font-bold mt-0.5">همین الان</span>
                 </div>
             </div>
             <span className="text-[11px] font-bold text-[#7FA980] bg-[#F9FBF9] border border-[#7FA980]/20 px-2 py-1 rounded-md shadow-sm">{order.total.toLocaleString("fa-IR")} تومان</span>
         </div>
         
         <div className="flex text-[10px] font-bold text-[#2D3A2D]/30 mb-2.5 justify-between px-1 relative z-10">
             <span className={order.status >= 0 ? "text-[#7FA980]" : ""}>در انتظار</span>
             <span className={order.status >= 1 ? "text-[#7FA980]" : ""}>تایید شده</span>
         </div>
         
         <div className="relative h-2 bg-[#F9FBF9] rounded-full overflow-hidden mb-5 border border-[#2D3A2D]/5 inset-shadow-sm">
             <motion.div 
                className="absolute top-0 right-0 h-full bg-[#7FA980] rounded-full"
                initial={{ width: 0 }}
                animate={{ width: statusWidth }}
                transition={{ duration: 0.8, ease: "easeInOut" }}
             />
         </div>
         
         <div className="text-[11px] text-[#2D3A2D]/60 leading-relaxed font-medium bg-[#F9FBF9] p-3 rounded-[1rem] border border-[#2D3A2D]/5 relative z-10">
             {order.items.map(i => `${i.item.name} (${i.quantity})`).join("، ")}
         </div>
      </motion.div>
   )
}

function ProfileOption({ icon, title, subtitle, onClick }: { icon: React.ReactNode, title: string, subtitle?: string, onClick?: () => void }) {
    return (
        <button onClick={onClick} className="w-full bg-white/80   rounded-[1.5rem] p-4 flex items-center justify-between text-[#2D3A2D] font-bold hover:bg-white transition-all border border-[#2D3A2D]/5 shadow-sm group hover:shadow-md hover:border-[#7FA980]/30 focus:scale-[0.98]">
            <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-[#F9FBF9] group-hover:bg-[#EBF4EB] group-hover:text-[#7FA980] rounded-full flex items-center justify-center text-[#2D3A2D]/40 border border-[#2D3A2D]/5 transition-colors">
                    {icon}
                </div>
                <div className="flex flex-col items-start gap-1">
                    <span>{title}</span>
                    {subtitle && <span className="text-[10px] text-[#7FA980] font-medium">{subtitle}</span>}
                </div>
            </div>
            <div className="w-8 h-8 rounded-full bg-[#F9FBF9] border border-[#2D3A2D]/5 flex items-center justify-center group-hover:bg-[#EBF4EB] transition-colors">
                <ChevronLeft size={16} className="text-[#2D3A2D]/40 group-hover:text-[#7FA980]" />
            </div>
        </button>
    )
}

function EditProfileModal({ currentName, currentPhone, onSave, onClose }: { currentName: string, currentPhone: string, onSave: (name: string) => Promise<boolean>, onClose: () => void }) {
    const [name, setName] = useState(currentName);
    const [isSaving, setIsSaving] = useState(false);

    const handleSave = async () => {
        if (!name.trim() || isSaving) return;
        setIsSaving(true);
        try {
            await onSave(name);
        } catch (e) {
            console.error(e);
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[105] bg-[#1B261B]/60   flex justify-center flex-col items-center px-4"
        >
             <div className="absolute inset-0" onClick={onClose}></div>
             <motion.div 
                initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
                transition={{ type: "spring", damping: 25, stiffness: 200 }}
                className="bg-[#F9FBF9] rounded-t-[2.5rem] mt-auto p-6 shadow-2xl relative w-full h-auto pb-12"
             >
                 <div className="w-12 h-1 bg-[#2D3A2D]/10 rounded-full mx-auto mt-2 mb-6"></div>
                 
                 <div className="flex flex-col relative z-10">
                     <h3 className="font-serif text-2xl text-[#1B261B] mb-2">ویرایش مشخصات</h3>
                     <p className="text-[12px] font-bold text-[#2D3A2D]/40 mb-8 leading-relaxed uppercase tracking-widest">نام نمایش داده شده را تغییر دهید.</p>
                     
                     <div className="mb-4">
                        <label className="text-xs font-bold text-[#7FA980] mr-2 mb-2 block">نام نمایشی</label>
                        <input value={name} onChange={(e) => setName(e.target.value)} type="text" placeholder="نام خود را وارد کنید" className="w-full bg-white border border-[#2D3A2D]/10 rounded-[1.2rem] px-5 py-4 text-[#1B261B] font-bold text-sm focus:outline-none focus:border-[#7FA980] transition-colors shadow-sm" disabled={isSaving} />
                     </div>
                     
                     <div className="mb-8">
                        <label className="text-xs font-bold text-[#7FA980] mr-2 mb-2 block">شماره موبایل</label>
                        <input value={currentPhone} readOnly type="tel" className="w-full bg-[#EBF4EB] border border-[#2D3A2D]/5 rounded-[1.2rem] px-5 py-4 text-[#1B261B] font-bold text-sm focus:outline-none opacity-70 cursor-not-allowed text-left" dir="ltr" />
                     </div>
                     
                     <button onClick={handleSave} disabled={isSaving || !name.trim()} className="w-full bg-[#7FA980] text-white rounded-[1.2rem] py-4 font-bold text-sm shadow-lg shadow-green-900/10 hover:bg-[#688E69] transition-colors flex items-center justify-center gap-2">
                         {isSaving ? (
                             <>
                                 <div className="w-4 h-4 rounded-full border-2 border-white/20 border-t-white animate-spin" />
                                 <span>در حال ذخیره...</span>
                             </>
                         ) : (
                             'ذخیره تغییرات'
                         )}
                     </button>
                 </div>
             </motion.div>
        </motion.div>
    )
}

function FavoritesModal({ onClose }: { onClose: () => void }) {
    const { favorites, menuItems, addToCart } = useAppContext();
    const favoriteItems = menuItems.filter(item => favorites.includes(item.id));

    return (
        <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[105] bg-[#1B261B]/60   flex justify-center flex-col items-center px-4"
        >
             <div className="absolute inset-0" onClick={onClose}></div>
             <motion.div 
                initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
                transition={{ type: "spring", damping: 25, stiffness: 200 }}
                className="bg-[#F9FBF9] rounded-t-[2.5rem] mt-auto p-6 shadow-2xl relative w-full h-auto pb-12 max-h-[80vh] overflow-y-auto"
             >
                 <div className="w-12 h-1 bg-[#2D3A2D]/10 rounded-full mx-auto mt-2 mb-6 shrink-0"></div>
                 
                 <div className="flex flex-col relative z-10 w-full mb-6">
                     <h3 className="font-serif text-2xl text-[#1B261B] mb-2 flex items-center gap-3">
                         <Heart className="text-[#7FA980] fill-[#7FA980]" size={24} />
                         علاقه‌مندی‌ها
                     </h3>
                     <p className="text-[12px] font-bold text-[#2D3A2D]/40 leading-relaxed uppercase tracking-widest">محصولات مورد علاقه شما</p>
                 </div>
                 
                 <div className="relative z-10 space-y-4">
                     {favoriteItems.length === 0 ? (
                         <div className="flex flex-col items-center justify-center py-10 opacity-50">
                             <Heart size={48} className="mb-4 text-[#2D3A2D]/30" />
                             <p className="text-sm font-bold text-[#2D3A2D]">علاقه‌مندی ثبت نشده است.</p>
                         </div>
                     ) : (
                         favoriteItems.map(item => (
                             <div key={item.id} className="bg-white p-3 rounded-[1.5rem] border border-[#2D3A2D]/5 shadow-sm flex items-center justify-between gap-4">
                                <div className="flex items-center gap-4 flex-1">
                                    <div className={`w-16 h-16 rounded-[1rem] overflow-hidden shrink-0 ${item.bg}`}>
                                        <img src={item.image || "https://uploadkon.ir/uploads/b1a023_262026-05-28-01-37-IMG-1699-1-.jpg"} alt={item.name} className="w-full h-full object-cover" />
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-sm text-[#1B261B] mb-1">{item.name}</h4>
                                        <span className="text-[11px] font-bold text-[#7FA980]">{item.priceStr} تومان</span>
                                    </div>
                                </div>
                                <button onClick={() => { addToCart(item); playSoftChime(); }} className="w-10 h-10 bg-[#EBF4EB] text-[#7FA980] rounded-full flex items-center justify-center hover:bg-[#7FA980] hover:text-white transition-colors shrink-0">
                                    <PackagePlus size={18} />
                                </button>
                             </div>
                         ))
                     )}
                 </div>
             </motion.div>
        </motion.div>
    )
}

const AVAILABLE_ICONS = [
    'Coffee', 'Utensils', 'CookingPot', 'ChefHat', 'Egg', 'GlassWater', 
    'Beer', 'Wine', 'CupSoda', 'Flame', 'Droplets', 'Cake', 'Pizza', 
    'Sandwich', 'IceCream', 'Croissant', 'Sparkles', 'Cookie', 'Donut', 
    'Soup', 'Salad', 'Fish', 'Beef', 'Cherry', 'Apple', 'Candy'
];

export function getIconComponent(iconName: string, size=24) {
    switch (iconName) {
        case 'Coffee': return <Coffee size={size} />;
        case 'Utensils': return <Utensils size={size} />;
        case 'CookingPot': return <CookingPot size={size} />;
        case 'ChefHat': return <ChefHat size={size} />;
        case 'Egg': return <Egg size={size} />;
        case 'GlassWater': return <GlassWater size={size} />;
        case 'Beer': return <Beer size={size} />;
        case 'Wine': return <Wine size={size} />;
        case 'CupSoda': return <CupSoda size={size} />;
        case 'Flame': return <Flame size={size} />;
        case 'Droplets': return <Droplets size={size} />;
        case 'Cake': return <Cake size={size} />;
        case 'Pizza': return <Pizza size={size} />;
        case 'Sandwich': return <Sandwich size={size} />;
        case 'IceCream': return <IceCream size={size} />;
        case 'Croissant': return <Croissant size={size} />;
        case 'Sparkles': return <Sparkles size={size} />;
        case 'Cookie': return <Cookie size={size} />;
        case 'Donut': return <Donut size={size} />;
        case 'Soup': return <Soup size={size} />;
        case 'Salad': return <Salad size={size} />;
        case 'Fish': return <Fish size={size} />;
        case 'Beef': return <Beef size={size} />;
        case 'Cherry': return <Cherry size={size} />;
        case 'Apple': return <Apple size={size} />;
        case 'Candy': return <Candy size={size} />;
        default: return <Coffee size={size} />;
    }
}

function CategoryAddSection() {
    const { addCategory } = useAppContext();
    const [name, setName] = useState('');
    const [selectedIcon, setSelectedIcon] = useState('Coffee');

    return (
        <div className="bg-white rounded-[1.5rem] p-4 shadow-sm border border-[#2D3A2D]/5 mb-6">
            <h4 className="text-xs font-bold text-[#1B261B] mb-3">افزودن دسته‌بندی جدید</h4>
            <div className="flex flex-col gap-4">
                <div className="flex gap-2 w-full overflow-x-auto pb-2 no-scrollbar">
                    {AVAILABLE_ICONS.map(icon => (
                        <button 
                            key={icon} 
                            onClick={() => setSelectedIcon(icon)}
                            className={`w-10 h-10 shrink-0 rounded-full flex items-center justify-center transition-colors ${selectedIcon === icon ? 'bg-[#7FA980] text-white' : 'bg-[#F9FBF9] text-[#2D3A2D]/50 border border-[#2D3A2D]/10'}`}
                        >
                            {getIconComponent(icon, 16)}
                        </button>
                    ))}
                </div>
                <div className="flex gap-2">
                    <input value={name} onChange={e => setName(e.target.value)} type="text" placeholder="نام دسته‌بندی..." className="flex-1 bg-[#F9FBF9] border border-[#2D3A2D]/10 rounded-[1rem] px-4 py-2.5 text-sm font-bold focus:outline-none focus:border-[#7FA980]" />
                    <button onClick={() => { 
                        if(name) { addCategory({ name, icon: selectedIcon }); setName(''); } 
                    }} className="bg-[#7FA980] text-white px-4 rounded-[1rem] font-bold text-sm hover:bg-[#688E69] transition-colors">ثبت</button>
                </div>
            </div>
        </div>
    )
}

function AddProductModal({ onClose, existingItem }: { onClose: () => void, existingItem: MenuItemType | null }) {
    const { addMenuItem, updateMenuItem, categories } = useAppContext();
    
    const cleanDescForInput = (rawDesc: string) => {
        return rawDesc.replace(/<!--RAVAQ_META:.*-->/, '').trim();
    };

    const [name, setName] = useState(existingItem?.name || "");
    const [desc, setDesc] = useState(existingItem ? cleanDescForInput(existingItem.desc) : "");
    const [price, setPrice] = useState(existingItem?.price?.toString() || "");
    const [discount, setDiscount] = useState(existingItem?.discount?.toString() || "");
    const [tag, setTag] = useState(existingItem?.tag || "");
    const [image, setImage] = useState(existingItem?.image || "");
    const [category, setCategory] = useState(existingItem?.category || (categories.length > 0 ? categories[0].name : ""));

    const [toppingName, setToppingName] = useState("");
    const [toppingPrice, setToppingPrice] = useState("");
    const [toppings, setToppings] = useState<{ name: string; price: number }[]>(existingItem?.toppings || []);

    const [variantName, setVariantName] = useState("");
    const [variantPrice, setVariantPrice] = useState("");
    const [variants, setVariants] = useState<{ name: string; price?: number }[]>(existingItem?.variants || []);

    const handleAddTopping = () => {
        if (!toppingName || !toppingPrice) return;
        setToppings([...toppings, { name: toppingName, price: parseInt(toppingPrice) }]);
        setToppingName("");
        setToppingPrice("");
    };

    const handleRemoveTopping = (index: number) => {
        setToppings(toppings.filter((_, i) => i !== index));
    };

    const handleAddVariant = () => {
        if (!variantName) return;
        setVariants([...variants, { name: variantName, price: variantPrice ? parseInt(variantPrice) : undefined }]);
        setVariantName("");
        setVariantPrice("");
    };

    const handleRemoveVariant = (index: number) => {
        setVariants(variants.filter((_, i) => i !== index));
    };
    
    const handleSave = () => {
        const itemData = {
            name: name,
            desc: desc || "توضیحات کوتاه محصول",
            price: parseInt(price),
            discount: discount ? parseInt(discount) : undefined,
            priceStr: parseInt(price).toLocaleString("fa-IR"),
            tag: tag || undefined,
            image: image || "https://images.unsplash.com/photo-1541167760496-1628856ab772?w=500&q=80",
            category: category,
            bg: existingItem?.bg || "bg-[#F9FBF9]",
            toppings: toppings,
            variants: variants
        };

        if (existingItem) {
            updateMenuItem(existingItem.id, itemData);
        } else {
            addMenuItem(itemData as unknown as Omit<MenuItemType, 'id'>);
        }
        onClose();
    };

    return (
        <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[105] bg-[#1B261B]/60   flex justify-center flex-col items-center px-4"
        >
             <div className="absolute inset-0" onClick={onClose}></div>
             <motion.div 
                initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
                transition={{ type: "spring", damping: 25, stiffness: 200 }}
                className="bg-[#F9FBF9] rounded-t-[2.5rem] mt-auto p-6 shadow-2xl relative w-full h-auto pb-12 max-h-[90vh] overflow-y-auto"
             >
                 <div className="w-12 h-1 bg-[#2D3A2D]/10 rounded-full mx-auto mt-2 mb-6 shrink-0"></div>
                 
                 <div className="flex flex-col relative z-10 w-full mb-6">
                     <h3 className="font-serif text-2xl text-[#1B261B] mb-2">{existingItem ? 'ویرایش محصول' : 'افزودن محصول'}</h3>
                     <p className="text-[12px] font-bold text-[#2D3A2D]/40 mb-8 leading-relaxed uppercase tracking-widest">{existingItem ? 'اطلاعات محصول را ویرایش کنید.' : 'اطلاعات محصول جدید را وارد کنید.'}</p>
                     
                     <div className="space-y-4">
                         <div>
                            <label className="text-xs font-bold text-[#7FA980] mr-2 mb-2 block">نام محصول</label>
                            <input value={name} onChange={(e) => setName(e.target.value)} type="text" placeholder="مثال: لاته" className="w-full bg-white border border-[#2D3A2D]/10 rounded-[1.2rem] px-5 py-4 text-[#1B261B] font-bold text-sm focus:outline-none focus:border-[#7FA980] transition-colors shadow-sm" />
                         </div>
                         <div>
                            <label className="text-xs font-bold text-[#7FA980] mr-2 mb-2 block">توضیحات</label>
                            <input value={desc} onChange={(e) => setDesc(e.target.value)} type="text" placeholder="توضیحات محصول" className="w-full bg-white border border-[#2D3A2D]/10 rounded-[1.2rem] px-5 py-4 text-[#1B261B] font-bold text-sm focus:outline-none focus:border-[#7FA980] transition-colors shadow-sm" />
                         </div>
                         <div className="flex gap-4">
                             <div className="flex-1">
                                <label className="text-xs font-bold text-[#7FA980] mr-2 mb-2 block">قیمت (تومان)</label>
                                <input value={price} onChange={(e) => setPrice(e.target.value)} type="number" placeholder="مثال: 95000" className="w-full bg-white border border-[#2D3A2D]/10 rounded-[1.2rem] px-5 py-4 text-[#1B261B] font-bold text-sm focus:outline-none focus:border-[#7FA980] transition-colors shadow-sm" dir="ltr" />
                             </div>
                             <div className="w-[100px] shrink-0">
                                <label className="text-xs font-bold text-[#7FA980] mr-2 mb-2 block">٪ تخفیف</label>
                                <input value={discount} onChange={(e) => setDiscount(e.target.value)} type="number" placeholder="درصد" className="w-full bg-white border border-[#2D3A2D]/10 rounded-[1.2rem] px-5 py-4 text-[#1B261B] font-bold text-sm focus:outline-none focus:border-[#7FA980] transition-colors shadow-sm text-center" dir="ltr" />
                             </div>
                         </div>
                         <div className="flex gap-4">
                             <div className="flex-1">
                                <label className="text-xs font-bold text-[#7FA980] mr-2 mb-2 block">دسته‌بندی</label>
                                <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full bg-white border border-[#2D3A2D]/10 rounded-[1.2rem] px-5 py-4 text-[#1B261B] font-bold text-sm focus:outline-none focus:border-[#7FA980] transition-colors shadow-sm appearance-none">
                                    {categories.map(c => (
                                        <option key={c.name} value={c.name}>{c.name}</option>
                                    ))}
                                </select>
                             </div>
                             <div className="flex-1">
                                <label className="text-xs font-bold text-[#7FA980] mr-2 mb-2 block">برچسب (مثلا: ویژه)</label>
                                <input value={tag} onChange={(e) => setTag(e.target.value)} type="text" placeholder="مثال: جدید" className="w-full bg-white border border-[#2D3A2D]/10 rounded-[1.2rem] px-5 py-4 text-[#1B261B] font-bold text-sm focus:outline-none focus:border-[#7FA980] transition-colors shadow-sm" />
                             </div>
                         </div>
                         <div>
                            <label className="text-xs font-bold text-[#7FA980] mr-2 mb-2 block">لینک تصویر</label>
                            <input value={image} onChange={(e) => setImage(e.target.value)} type="text" placeholder="https://..." className="w-full bg-white border border-[#2D3A2D]/10 rounded-[1.2rem] px-5 py-4 text-[#1B261B] font-bold text-sm focus:outline-none focus:border-[#7FA980] transition-colors shadow-sm text-left" dir="ltr" />
                         </div>
                     </div>
                     
                     <button onClick={handleSave} disabled={!name || !price || isNaN(Number(price))} className="hidden">ثبت</button>

                          {/* Toppings Section */}
                          <div className="border-t border-[#2D3A2D]/5 pt-4">
                              <label className="text-xs font-bold text-[#7FA980] mr-2 mb-2 block">تاپینگ‌ها (اختیاری)</label>
                              <div className="flex gap-2 mb-3">
                                  <input 
                                      value={toppingName} 
                                      onChange={e => setToppingName(e.target.value)} 
                                      type="text" 
                                      placeholder="نام تاپینگ (مثلا: سس شکلات)" 
                                      className="flex-1 bg-white border border-[#2D3A2D]/10 rounded-[1rem] px-4 py-3 text-xs font-bold focus:outline-none focus:border-[#7FA980] text-[#1B261B]" 
                                  />
                                  <input 
                                      value={toppingPrice} 
                                      onChange={e => setToppingPrice(e.target.value)} 
                                      type="number" 
                                      placeholder="قیمت" 
                                      className="w-24 bg-white border border-[#2D3A2D]/10 rounded-[1rem] px-4 py-3 text-xs font-bold focus:outline-none focus:border-[#7FA980] text-center text-[#1B261B]" 
                                      dir="ltr"
                                  />
                                  <button 
                                      onClick={handleAddTopping} 
                                      type="button" 
                                      className="bg-[#7FA980]/10 hover:bg-[#7FA980]/20 text-[#7FA980] px-3.5 rounded-[1rem] font-bold text-xs transition-colors shrink-0"
                                  >
                                      افزودن
                                  </button>
                              </div>
                              <div className="flex flex-wrap gap-2">
                                  {toppings.map((top, index) => (
                                      <span key={index} className="inline-flex items-center gap-1.5 bg-[#EBF4EB] text-[#2D3A2D] text-xs font-bold px-3 py-1.5 rounded-full border border-[#7FA980]/20">
                                          {top.name} (+{top.price.toLocaleString('fa-IR')} تومان)
                                          <button 
                                              onClick={() => handleRemoveTopping(index)} 
                                              type="button" 
                                              className="text-red-500 hover:text-red-700 w-4 h-4 rounded-full flex items-center justify-center bg-white shadow-sm font-bold text-sm mr-1"
                                          >
                                              ×
                                          </button>
                                      </span>
                                  ))}
                                  {toppings.length === 0 && <p className="text-[11px] text-[#2D3A2D]/35 italic mr-2">هیچ تاپینگی تعریف نشده است.</p>}
                              </div>
                          </div>

                          {/* Variants Section */}
                          <div className="border-t border-[#2D3A2D]/5 pt-4">
                              <label className="text-xs font-bold text-[#7FA980] mr-2 mb-2 block">نوع‌ها / گزینه‌ها (اختیاری)</label>
                              <div className="flex gap-2 mb-3">
                                  <input 
                                      value={variantName} 
                                      onChange={e => setVariantName(e.target.value)} 
                                      type="text" 
                                      placeholder="نام نوع (مثلا: ۵۰/۵۰)" 
                                      className="flex-1 bg-white border border-[#2D3A2D]/10 rounded-[1rem] px-4 py-3 text-xs font-bold focus:outline-none focus:border-[#7FA980] text-[#1B261B]" 
                                  />
                                  <input 
                                      value={variantPrice} 
                                      onChange={e => setVariantPrice(e.target.value)} 
                                      type="number" 
                                      placeholder="قیمت اختیاری" 
                                      className="w-24 bg-white border border-[#2D3A2D]/10 rounded-[1rem] px-4 py-3 text-xs font-bold focus:outline-none focus:border-[#7FA980] text-center text-[#1B261B]" 
                                      dir="ltr"
                                  />
                                  <button 
                                      onClick={handleAddVariant} 
                                      type="button" 
                                      className="bg-[#7FA980]/10 hover:bg-[#7FA980]/20 text-[#7FA980] px-3.5 rounded-[1rem] font-bold text-xs transition-colors shrink-0"
                                  >
                                      افزودن
                                  </button>
                              </div>
                              <div className="flex flex-wrap gap-2">
                                  {variants.map((v, index) => (
                                      <span key={index} className="inline-flex items-center gap-1.5 bg-[#EBF4EB] text-[#2D3A2D] text-xs font-bold px-3 py-1.5 rounded-full border border-[#7FA980]/20">
                                          {v.name} {v.price !== undefined ? `(${v.price.toLocaleString('fa-IR')} تومان)` : '(قیمت پایه)'}
                                          <button 
                                              onClick={() => handleRemoveVariant(index)} 
                                              type="button" 
                                              className="text-red-500 hover:text-red-700 w-4 h-4 rounded-full flex items-center justify-center bg-white shadow-sm font-bold text-sm mr-1"
                                          >
                                              ×
                                          </button>
                                      </span>
                                  ))}
                                  {variants.length === 0 && <p className="text-[11px] text-[#2D3A2D]/35 italic mr-2">هیچ نوعی تعریف نشده است.</p>}
                              </div>
                          </div>

                      <button onClick={handleSave} disabled={!name || !price || isNaN(Number(price))} className="w-full bg-[#7FA980] text-white rounded-[1.2rem] py-4 mt-8 font-bold text-sm shadow-lg shadow-green-900/10 hover:bg-[#688E69] transition-colors disabled:opacity-50">
                          {existingItem ? 'ذخیره تغییرات' : 'ثبت محصول'}
                      </button>
                 </div>
             </motion.div>
        </motion.div>
    )
}

