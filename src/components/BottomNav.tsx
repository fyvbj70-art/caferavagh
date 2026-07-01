import { motion } from 'motion/react';
import { Coffee, User, Settings } from 'lucide-react';
import React from 'react';

interface BottomNavProps {
  activeTab: 'profile' | 'menu' | 'settings';
  onChangeTab: (tab: 'profile' | 'menu' | 'settings') => void;
}

export default function BottomNav({ activeTab, onChangeTab }: BottomNavProps) {
  return (
    <div className="fixed bottom-0 left-0 w-full z-50 flex justify-center pb-6 md:pb-8 px-4 pointer-events-none">
      <motion.div 
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: "spring", damping: 20, stiffness: 100 }}
        className="bg-white border border-[#2D3A2D]/5 rounded-[50px] shadow-2xl shadow-green-900/5 px-8 py-3 flex items-end justify-between w-full max-w-sm pointer-events-auto relative"
      >
        {/* Profile */}
        <NavItem 
          icon={<User size={26} />} 
          label="پروفایل" 
          isActive={activeTab === 'profile'} 
          onClick={() => onChangeTab('profile')} 
        />

        {/* Menu (Center Floating) */}
        <div className="relative flex flex-col items-center mx-2 -mt-12">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => onChangeTab('menu')}
            className={`w-[72px] h-[72px] rounded-full flex items-center justify-center transition-all duration-300 relative ${
              activeTab === 'menu' 
                ? 'bg-[#7FA980] shadow-green-900/20 text-white translate-y-0 border-4 border-white' 
                : 'bg-white text-[#7FA980] shadow-green-900/10 translate-y-2 border border-[#2D3A2D]/5'
            }`}
          >
            <Coffee size={32} strokeWidth={activeTab === 'menu' ? 2 : 1.5} />
            {activeTab !== 'menu' && (
              <div className="absolute inset-0 rounded-full ring-1 ring-[#2D3A2D]/5"></div>
            )}
          </motion.button>
          <span className={`text-[10px] font-bold mt-3 transition-colors duration-300 ${activeTab === 'menu' ? 'text-[#1B261B]' : 'text-[#2D3A2D]/40'} uppercase tracking-widest`}>منو</span>
          {activeTab === 'menu' && (
             <motion.div layoutId="nav-indicator" className="absolute -bottom-2 w-1.5 h-1.5 rounded-full bg-[#7FA980]" />
          )}
        </div>

        {/* Settings */}
        <NavItem 
          icon={<Settings size={26} strokeWidth={2} />} 
          label="تنظیمات" 
          isActive={activeTab === 'settings'} 
          onClick={() => onChangeTab('settings')} 
        />
      </motion.div>
    </div>
  );
}

function NavItem({ icon, label, isActive, onClick }: { icon: React.ReactNode, label: string, isActive: boolean, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={`flex flex-col items-center justify-end h-16 w-16 relative transition-all duration-300 ${isActive ? 'text-[#7FA980]' : 'text-[#2D3A2D]/40 hover:text-[#7FA980]/70'}`}
    >
      <div className={`relative transition-transform duration-300 ${isActive ? '-translate-y-1' : ''}`}>
        {icon}
      </div>
      <span className={`text-[10px] font-bold mt-2 transition-opacity duration-300 ${isActive ? 'opacity-100' : 'opacity-70'} uppercase tracking-widest`}>{label}</span>
      {isActive && (
        <motion.div layoutId="nav-indicator" className="absolute -bottom-1 w-1.5 h-1.5 rounded-full bg-[#7FA980]" />
      )}
    </button>
  );
}
