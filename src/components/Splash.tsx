import { motion, AnimatePresence } from 'motion/react';
import React, { useEffect, useState } from 'react';
import { playPouringSound } from '../utils/audio';

export default function Splash({ onFinish }: { onFinish: () => void }) {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
        setIsVisible(false);
        setTimeout(onFinish, 600); // give time for exit animation
    }, 4000); // 4 seconds of splash screen
    
    return () => {
        clearTimeout(timer);
    };
  }, [onFinish]);

  return (
    <AnimatePresence>
        {isVisible && (
            <motion.div 
                exit={{ opacity: 0, scale: 1.05 }} 
                transition={{ duration: 0.8, ease: "easeIn" }}
                className="fixed inset-0 z-[100] bg-[#F9FBF9] flex flex-col items-center justify-center overflow-hidden"
            >
                <motion.div
                    initial={{ opacity: 0, scale: 0.9, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    transition={{ duration: 0.8, type: "spring" }}
                    className="relative w-40 h-40 rounded-full bg-white shadow-2xl border border-[#2D3A2D]/5 overflow-hidden flex items-center justify-center mb-8"
                >
                    {/* Grayscale Background Image */}
                    <img 
                        src="https://cdn.imgurl.ir/uploads/y201973_2026_05_28_01_37_IMG_1699_1.jpg" 
                        alt="Coffee" 
                        className="absolute inset-0 w-full h-full object-cover opacity-20 grayscale" 
                    />
                    
                    {/* Colored Filling Image */}
                    <motion.div
                        className="absolute inset-0 z-10"
                        initial={{ clipPath: "inset(100% 0 0 0)" }}
                        animate={{ clipPath: "inset(0% 0 0 0)" }}
                        transition={{ duration: 3, ease: [0.25, 1, 0.5, 1], delay: 0.6 }}
                    >
                        <img 
                            src="https://cdn.imgurl.ir/uploads/y201973_2026_05_28_01_37_IMG_1699_1.jpg" 
                            alt="Coffee Filled" 
                            className="w-full h-full object-cover" 
                        />
                    </motion.div>
                </motion.div>
                
                <motion.div 
                    initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1 }}
                    className="text-[#1B261B] font-serif text-4xl tracking-tighter"
                >
                    کافه رَواق
                </motion.div>
                
                <motion.div 
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.5 }}
                    className="mt-4 text-[#7FA980] font-bold text-[11px] uppercase tracking-widest"
                >
                    در حال آماده‌سازی...
                </motion.div>
            </motion.div>
        )}
    </AnimatePresence>
  );
}
