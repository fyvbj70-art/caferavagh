import { motion, AnimatePresence } from 'motion/react';
import { X, Plus, Minus, ShoppingBag } from 'lucide-react';
import React from 'react';
import { playSoftChime, playSuccessSound } from '../utils/audio';
import { useAppContext } from '../context/AppContext';

export default function CartModal({ isOpen, onClose, onNavigateToOrders }: { isOpen: boolean, onClose: () => void, onNavigateToOrders: () => void }) {
   const { cart, addToCart, removeFromCart, addOrder, isLoggedIn, clearCart, showToast } = useAppContext();

   // Helper to calculate total price of a single customized item config
   const getItemTotalPrice = (c: any) => {
       let base = c.item.price;
       if (c.selectedVariant && c.selectedVariant.price !== undefined) {
           base = c.selectedVariant.price;
       }
       let finalBase = c.item.discount ? (base * (1 - c.item.discount / 100)) : base;
       const toppingsTotal = c.selectedToppings ? c.selectedToppings.reduce((total: number, t: any) => total + t.price, 0) : 0;
       return finalBase + toppingsTotal;
   };

   const total = cart.reduce((acc, c) => acc + (getItemTotalPrice(c) * c.quantity), 0);

   const handleCheckout = () => {
       if (cart.length === 0) return;
       if (!isLoggedIn) {
           onClose();
           onNavigateToOrders(); 
           return;
       }
       addOrder({ items: [...cart], total });
       clearCart();
       setIsPurchased(true);
       try { playSuccessSound(); } catch(e) {}
       showToast('سفارش شما با موفقیت ثبت شد!');
       setTimeout(() => {
           setIsPurchased(false);
           onClose();
           onNavigateToOrders();
       }, 1500);
   };

   const [isPurchased, setIsPurchased] = React.useState(false);

   return (
       <AnimatePresence>
           {isOpen && (
               <>
                   <motion.div initial={{opacity: 0}} animate={{opacity: 1}} exit={{opacity: 0}} className="fixed inset-0 bg-[#1B261B]/60 z-[100]" onClick={onClose} />
                   <motion.div 
                     initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
                     transition={{ type: "spring", damping: 25, stiffness: 200 }}
                     className="fixed bottom-0 left-0 w-full max-h-[85vh] bg-[#F9FBF9] rounded-t-[2.5rem] z-[101] flex flex-col shadow-2xl overflow-hidden"
                     dir="rtl"
                   >
                       <div className="p-6 pb-4 flex justify-between items-center border-b border-[#2D3A2D]/5 shadow-sm bg-white relative z-10">
                            <h2 className="text-xl font-serif text-[#1B261B] flex items-center gap-3">
                                <ShoppingBag className="text-[#7FA980]" />
                                سبد خرید
                            </h2>
                            <button onClick={onClose} className="w-10 h-10 rounded-full bg-[#F9FBF9] text-[#2D3A2D] flex items-center justify-center hover:bg-[#EBF4EB] hover:text-[#7FA980] transition-colors border border-[#2D3A2D]/5"><X size={20} /></button>
                       </div>

                       <div className="flex-1 overflow-y-auto p-6 space-y-4 relative">
                           {cart.length === 0 ? (
                               <div className="flex flex-col items-center justify-center py-20 opacity-50">
                                    <ShoppingBag size={48} className="mb-4 text-[#2D3A2D]/30" />
                                    <p className="text-sm font-bold text-[#2D3A2D]">سبد خرید شما خالی است.</p>
                               </div>
                           ) : (
                               cart.map((c, i) => {
                                   const configPrice = getItemTotalPrice(c);
                                   return (
                                       <div key={i} className="flex items-center gap-4 bg-white p-3.5 rounded-[1.5rem] border border-[#2D3A2D]/5 shadow-sm">
                                            <div className="w-16 h-16 rounded-[1rem] overflow-hidden bg-[#EBF4EB] shrink-0">
                                                <img src={c.item.image || "https://uploadkon.ir/uploads/b1a023_262026-05-28-01-37-IMG-1699-1-.jpg"} alt={c.item.name} className="w-full h-full object-cover" />
                                            </div>
                                            <div className="flex-1 min-w-0 text-right">
                                                <h3 className="font-bold text-[#1B261B] text-[14px] truncate">{c.item.name}</h3>
                                                
                                                {/* Variant Badge */}
                                                {c.selectedVariant && (
                                                    <div className="inline-block bg-[#EBF4EB] text-[#2D3A2D] text-[10px] font-bold px-2 py-0.5 rounded-md mt-1 ml-1.5">
                                                        نوع: {c.selectedVariant.name}
                                                    </div>
                                                )}

                                                {/* Toppings Badges */}
                                                {c.selectedToppings && c.selectedToppings.length > 0 && (
                                                    <div className="flex flex-wrap gap-1 mt-1">
                                                        {c.selectedToppings.map((t: any, idx: number) => (
                                                            <span key={idx} className="bg-[#2D3A2D]/5 text-[#2D3A2D]/70 text-[9px] font-bold px-1.5 py-0.5 rounded">
                                                                + {t.name} ({t.price.toLocaleString('fa-IR')} تومان)
                                                            </span>
                                                        ))}
                                                    </div>
                                                )}

                                                <p className="text-[11px] text-[#7FA980] font-bold mt-1.5">
                                                    {(configPrice).toLocaleString('fa-IR')} تومان
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-2 bg-[#F9FBF9] rounded-full p-1 border border-[#2D3A2D]/5 shrink-0">
                                                <button onClick={() => { addToCart(c.item, c.selectedVariant, c.selectedToppings); playSoftChime(); }} className="w-6 h-6 rounded-full bg-white text-[#1B261B] shadow-sm flex items-center justify-center hover:bg-[#7FA980] hover:text-white transition-colors"><Plus size={14} /></button>
                                                <span className="text-xs font-bold w-4 text-center">{c.quantity}</span>
                                                <button onClick={() => removeFromCart(c.item.id, c.selectedVariant, c.selectedToppings)} className="w-6 h-6 rounded-full bg-white text-[#1B261B] shadow-sm flex items-center justify-center hover:bg-red-500 hover:text-white transition-colors"><Minus size={14} /></button>
                                            </div>
                                       </div>
                                   );
                               })
                           )}
                       </div>

                       <div className="p-6 bg-white border-t border-[#2D3A2D]/5 shadow-[0_-10px_40px_rgba(0,0,0,0.03)] relative z-10">
                           <div className="flex justify-between items-center mb-5">
                               <span className="text-[11px] font-bold text-[#2D3A2D]/60 uppercase tracking-widest">مجموع قابل پرداخت</span>
                               <span className="text-xl font-bold text-[#7FA980] font-serif">{total.toLocaleString('fa-IR')} <span className="text-[11px] font-sans text-[#2D3A2D] mr-1">تومان</span></span>
                           </div>
                           <button onClick={handleCheckout} disabled={cart.length === 0 || isPurchased} className="w-full py-4 bg-[#7FA980] text-white rounded-[1.2rem] py-4 mt-8 font-bold text-sm shadow-lg shadow-green-900/10 hover:bg-[#688E69] transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                               {isPurchased ? 'سفارش با موفقیت ثبت شد!' : (isLoggedIn ? 'تایید نهایی سفارش' : 'ورود و ثبت سفارش')}
                           </button>
                       </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
   );
}
