import { motion, AnimatePresence } from 'motion/react';
import { Menu, X, User, ShoppingBag, Home, Coffee, Settings, Bot } from 'lucide-react';
import React, { useState } from 'react';
import { useAppContext } from '../context/AppContext';

export default function Header({ activeTab, onChangeTab, onOpenCart }: { key?: React.Key, activeTab: string, onChangeTab: (t: any) => void, onOpenCart: () => void }) {
    const { isAdmin, cart, isLoggedIn } = useAppContext();
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const totalItems = cart.reduce((acc, item) => acc + item.quantity, 0);

    const TABS = [
        { id: 'home', title: 'صفحه اصلی', icon: <Home size={20} /> },
        { id: 'menu', title: 'منو کافه', icon: <Coffee size={20} /> },
        { id: 'assistant', title: 'دستیار رَواق', icon: <Bot size={20} /> },
        { id: 'settings', title: 'تنظیمات', icon: <Settings size={20} /> },
    ];

    const handleTabClick = (id: string) => {
        onChangeTab(id);
        setIsMenuOpen(false);
    };

    return (
        <>
            <motion.header 
                initial={{ y: -50, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -50, opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="fixed top-4 left-4 right-4 md:left-8 md:right-8 lg:left-1/2 lg:right-auto lg:w-full lg:max-w-5xl lg:-translate-x-1/2 z-40 bg-white/90 backdrop-blur-md border border-[#2D3A2D]/10 shadow-lg px-6 py-4 flex items-center justify-between rounded-[2rem]"
            >
                <div className="flex items-center gap-4">
                    <button onClick={() => setIsMenuOpen(true)} className="w-10 h-10 bg-[#F9FBF9] rounded-full flex items-center justify-center text-[#2D3A2D] hover:text-[#7FA980] hover:bg-[#EBF4EB] transition-colors border border-[#2D3A2D]/10">
                        <Menu size={20} />
                    </button>
                    <span className="font-serif text-xl font-bold text-[#7FA980]">کافه رَواق</span>
                </div>

                {!isAdmin && (
                    <button onClick={onOpenCart} className="w-10 h-10 bg-[#F9FBF9] rounded-full flex items-center justify-center text-[#2D3A2D] hover:text-[#7FA980] hover:bg-[#EBF4EB] transition-colors border border-[#2D3A2D]/10 relative">
                        <ShoppingBag size={20} />
                        {totalItems > 0 && (
                            <span className="absolute -top-1 -right-1 bg-[#7FA980] text-white text-[10px] w-5 h-5 flex items-center justify-center rounded-full font-bold border-2 border-white">{totalItems}</span>
                        )}
                    </button>
                )}
            </motion.header>

            <AnimatePresence>
                {isMenuOpen && (
                    <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 bg-[#1B261B]/60 backdrop-blur-sm"
                        onClick={() => setIsMenuOpen(false)}
                    >
                        <motion.div 
                            initial={{ x: "100%" }}
                            animate={{ x: 0 }}
                            exit={{ x: "100%" }}
                            transition={{ type: "spring", damping: 25, stiffness: 200 }}
                            onClick={e => e.stopPropagation()}
                            className="absolute top-0 right-0 bottom-0 w-80 bg-[#F9FBF9] shadow-2xl flex flex-col p-6 border-l border-[#2D3A2D]/5"
                        >
                            <div className="flex justify-between items-center mb-10">
                                <span className="font-serif text-2xl font-bold text-[#1B261B]">منوی سایت</span>
                                <button onClick={() => setIsMenuOpen(false)} className="w-10 h-10 rounded-full bg-white border border-[#2D3A2D]/10 flex items-center justify-center text-[#2D3A2D]/50 hover:text-[#7FA980] hover:bg-[#E8F5E9] transition-colors">
                                    <X size={20} />
                                </button>
                            </div>

                            <div className="flex flex-col gap-3 flex-1">
                                {TABS.map((tab, i) => (
                                    <motion.button
                                        key={tab.id}
                                        initial={{ opacity: 0, x: 20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: 0.1 * i }}
                                        onClick={() => handleTabClick(tab.id)}
                                        className={`flex items-center gap-4 p-4 rounded-[1.2rem] font-bold transition-colors shadow-sm border border-[#2D3A2D]/5 ${activeTab === tab.id ? 'bg-[#7FA980] text-white' : 'bg-white text-[#2D3A2D] hover:bg-[#EBF4EB]'}`}
                                    >
                                        {tab.icon}
                                        {tab.title}
                                    </motion.button>
                                ))}
                            </div>

                            <motion.div 
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.4 }}
                                className="mt-8 pt-6 border-t border-[#2D3A2D]/10"
                            >
                                <button onClick={() => handleTabClick('profile')} className="w-full flex items-center gap-4 p-4 rounded-[1.2rem] font-bold transition-colors bg-white border border-[#2D3A2D]/5 text-[#2D3A2D] hover:bg-[#EBF4EB] shadow-sm">
                                    <div className="w-10 h-10 rounded-full bg-[#EBF4EB] flex items-center justify-center text-[#7FA980]">
                                        <User size={20} />
                                    </div>
                                    <div className="flex flex-col text-right items-start">
                                        <span className="text-sm">
                                            {isLoggedIn ? 'حساب کاربری من' : 'ورود / ثبت‌نام'}
                                        </span>
                                        <span className="text-[10px] text-[#2D3A2D]/50 mt-1">
                                            {isLoggedIn ? 'مشاهده و ویرایش مشخصات' : 'برای ادامه وارد شوید'}
                                        </span>
                                    </div>
                                </button>
                            </motion.div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
}
