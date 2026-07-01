import { motion, AnimatePresence } from 'motion/react';
import React, { useState, useEffect } from 'react';
import { ArrowLeft, MapPin, Instagram, Phone, Share2, Clock } from 'lucide-react';

const IMAGES = [
    "https://cdn.imgurl.ir/uploads/u678631_copy_2E92C55C-14F3-42B4-8FB0-23740EF61A88_1.jpeg", 
    "https://cdn.imgurl.ir/uploads/o49845_copy_37C08C42-F191-4B5D-B157-7259783335EA.jpeg", 
    "https://cdn.imgurl.ir/uploads/l442940_2026_05_23_11_00_IMG_1447.png", 
    "https://cdn.imgurl.ir/uploads/y36389_2A909011-4F1A-47AD-953D-ACF4A5C30678_1.jpeg" 
];

export default function LandingPage({ onGoToMenu }: { key?: React.Key, onGoToMenu: () => void }) {
    const [currentImage, setCurrentImage] = useState(0);

    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentImage((prev) => (prev + 1) % IMAGES.length);
        }, 4000);
        return () => clearInterval(timer);
    }, []);

    const handleShare = async () => {
        if (navigator.share) {
            try {
                await navigator.share({
                    title: 'کافه رَواق',
                    text: 'بهترین قهوه تخصصی و صبحانه در کافه رَواق',
                    url: window.location.href,
                });
            } catch (err) {
                console.log('Error sharing', err);
            }
        }
    };

    return (
        <div className="flex flex-col w-full h-[100svh] overflow-hidden bg-black relative">
            {/* BACKGROUND SLIDESHOW */}
            <AnimatePresence mode="popLayout">
                <motion.img
                    key={currentImage}
                    src={IMAGES[currentImage]}
                    initial={{ opacity: 0, scale: 1.05 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 1.5, ease: "easeInOut" }}
                    className="absolute inset-0 w-full h-full object-cover z-0"
                    alt="Cafe Background"
                />
            </AnimatePresence>
            
            {/* GRADIENT OVERLAY */}
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-black/30 z-10" />

            {/* CONTENT */}
            <div className="relative z-20 w-full h-full flex flex-col justify-end px-6 pb-20 mt-auto">
                <motion.h1 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                    className="font-serif text-5xl font-black text-white leading-[1.2] mb-3 text-center"
                >
                    کافه <span className="text-[#7FA980]">رَواق</span>
                </motion.h1>

                <motion.p 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.2 }}
                    className="text-white/80 text-base mb-10 text-center font-medium"
                >
                    شروع یک روز زیبا با طعم‌های اصیل و بی‌نظیر
                </motion.p>

                {/* ICONS ROW */}
                <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.4 }}
                    className="flex flex-col items-center justify-center gap-4 mb-8"
                >
                    <div className="w-auto px-5 h-12 bg-[#F9FBF9] rounded-full flex items-center justify-center text-[#7FA980] border border-white/20 shadow-lg font-bold text-sm gap-2">
                        <Clock size={20} />
                        <span className="pt-0.5">ساعت کاری: ۷ تا ۱۱ شب</span>
                    </div>
                    
                    <div className="flex items-center justify-center gap-4">
                        <a href="https://instagram.com/ravaghcafe" target="_blank" rel="noreferrer" className="w-12 h-12 bg-[#F9FBF9] rounded-full flex items-center justify-center text-[#7FA980] border border-white/20 hover:bg-white transition-colors shadow-lg">
                            <Instagram size={24} />
                        </a>
                        <a href="tel:09015831053" className="w-12 h-12 bg-[#F9FBF9] rounded-full flex items-center justify-center text-[#7FA980] border border-white/20 hover:bg-white transition-colors shadow-lg">
                            <Phone size={24} />
                        </a>
                        <button onClick={handleShare} className="w-12 h-12 bg-[#F9FBF9] rounded-full flex items-center justify-center text-[#7FA980] border border-white/20 hover:bg-white transition-colors shadow-lg">
                            <Share2 size={24} />
                        </button>
                        <a href="https://nshn.ir/55rb1j-iNJG5SZ" target="_blank" rel="noreferrer" className="w-12 h-12 bg-[#F9FBF9] rounded-full flex items-center justify-center text-[#7FA980] border border-white/20 hover:bg-white transition-colors shadow-lg">
                            <MapPin size={24} />
                        </a>
                    </div>
                </motion.div>

                {/* ENTER MENU BUTTON */}
                <motion.button 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.6 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={onGoToMenu}
                    className="bg-[#7FA980] text-white w-full py-4 rounded-full font-bold text-lg shadow-[0_5px_30px_rgba(127,169,128,0.3)] flex items-center justify-center gap-3 relative"
                >
                    مشاهده منو
                    <div className="absolute left-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-white">
                        <ArrowLeft size={20} />
                    </div>
                </motion.button>
            </div>
        </div>
    );
}
