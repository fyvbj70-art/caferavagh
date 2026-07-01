import { motion, AnimatePresence } from 'motion/react';
import { Heart, Plus, Minus, X } from 'lucide-react';
import React from 'react';
import { useAppContext } from '../context/AppContext';
import { MenuItemType } from '../types';
import { playSoftChime } from '../utils/audio';
import { getIconComponent } from './ProfilePage';

const cleanDesc = (rawDesc?: string) => {
  if (!rawDesc) return '';
  return rawDesc.replace(/<!--RAVAQ_META:.*-->/g, '').trim();
};

export default function MenuPage() {
  const { cart, addToCart, removeFromCart, menuItems, categories, toggleFavorite, favorites, setIsAnyModalOpen } = useAppContext();
  const [activeCategory, setActiveCategory] = React.useState(categories.length > 0 ? categories[0].name : '');
  const [selectedProduct, setSelectedProduct] = React.useState<MenuItemType | null>(null);

  React.useEffect(() => {
     if(activeCategory === '' && categories.length > 0) setActiveCategory(categories[0].name);
  }, [categories, activeCategory]);

  React.useEffect(() => {
     setIsAnyModalOpen(selectedProduct !== null);
     return () => setIsAnyModalOpen(false);
  }, [selectedProduct, setIsAnyModalOpen]);

  const filteredItems = menuItems
    .filter(item => item.category === activeCategory || (activeCategory === 'پیشنهاد ویژه' && item.tag === 'ویژه'))
    .sort((a, b) => {
        if (a.tag && !b.tag) return -1;
        if (!a.tag && b.tag) return 1;
        return 0;
    });

  return (
    <motion.div 
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -30 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="flex flex-col h-full px-2 lg:px-6 pb-24 pt-0 w-full"
    >
      {/* Category Scrolling Header */}
      <div 
        className="w-full overflow-x-auto no-scrollbar py-3 border-b border-[#2D3A2D]/5 bg-[#FAFAF7]/95 backdrop-blur-md sticky top-[80px] z-30 mb-4 rounded-b-3xl"
        dir="rtl"
      >
        <motion.div 
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ type: "spring", damping: 25, stiffness: 180 }}
          className="flex flex-row gap-4 px-4 items-center justify-start min-w-max"
        >
          {categories.map((cat) => {
            const isActive = activeCategory === cat.name;
            return (
              <button 
                key={cat.id || cat.name}
                onClick={() => setActiveCategory(cat.name)}
                className={`flex flex-col items-center justify-center gap-1.5 transition-all duration-300 group px-2 shrink-0 ${
                  isActive ? 'text-[#7FA980]' : 'text-[#2D3A2D]/50 hover:text-[#7FA980]'
                }`}
              >
                <div className={`w-14 h-14 shrink-0 rounded-full flex items-center justify-center transition-all duration-300 ${
                  isActive 
                    ? 'bg-[#7FA980] text-white shadow-lg shadow-[#7FA980]/30 scale-110 border-0' 
                    : 'bg-white border text-[#2D3A2D]/60 border-[#2D3A2D]/10 group-hover:border-[#7FA980]/30 group-hover:bg-[#EBF4EB]'
                }`}>
                  {getIconComponent(cat.icon, 24)}
                </div>
                <span className={`text-[11px] font-bold tracking-tight whitespace-nowrap transition-all duration-300`}>{cat.name}</span>
              </button>
            )
          })}
        </motion.div>
      </div>

      {/* List of Items */}
      <motion.div 
         key={activeCategory}
         initial={{ opacity: 0, y: 20 }}
         animate={{ opacity: 1, y: 0 }}
         transition={{ duration: 0.4, ease: "easeOut" }}
         className="flex-1 flex flex-col gap-4 py-2 px-1 w-full overflow-hidden"
      >
        {filteredItems.map((item, i) => (
          <MenuItemCard key={item.id} item={item} index={i} onSelect={() => setSelectedProduct(item)} />
        ))}
      </motion.div>

      <AnimatePresence>
         {selectedProduct && (
             <ProductDetailModal item={selectedProduct} onClose={() => setSelectedProduct(null)} />
         )}
      </AnimatePresence>
    </motion.div>
  );
}

function MenuItemCard({ item, index, onSelect }: { item: MenuItemType, index: number, onSelect: () => void }) {
  const { addToCart, removeFromCart, cart, favorites, toggleFavorite } = useAppContext();

  // Aggregate total quantity of this item in the cart across all configurations
  const quantity = cart
    .filter(c => c.item.id === item.id)
    .reduce((sum, c) => sum + c.quantity, 0);

  const isFav = favorites.includes(item.id);

  const handleAdd = (e: React.MouseEvent) => {
     e.stopPropagation();
     // If the product has options, prompt customization by opening the detail modal
     if ((item.toppings && item.toppings.length > 0) || (item.variants && item.variants.length > 0)) {
         onSelect();
     } else {
         addToCart(item);
     }
  };

  const handleRemove = (e: React.MouseEvent) => {
     e.stopPropagation();
     const existing = cart.filter(c => c.item.id === item.id);
     if (existing.length > 0) {
         // Remove the last customized or added option
         const lastItem = existing[existing.length - 1];
         removeFromCart(item.id, lastItem.selectedVariant, lastItem.selectedToppings);
     }
  };

  return (
    <motion.div
      onClick={onSelect}
      initial={{ opacity: 0, scale: 0.96, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ delay: index * 0.04, duration: 0.35, ease: "easeOut" }}
      className="bg-white rounded-[1.8rem] p-3 border border-[#2D3A2D]/5 transition-shadow duration-500 flex flex-row items-center gap-4 group relative overflow-hidden cursor-pointer active:scale-[0.98] shadow-sm"
    >
      <div className={`relative shrink-0 w-[110px] h-[110px] rounded-[1.3rem] overflow-hidden ${item.bg}`}>
        <img src={item.image || "https://uploadkon.ir/uploads/b1a023_262026-05-28-01-37-IMG-1699-1-.jpg"} alt={item.name} className={`w-full h-full object-cover transition-all ${item.isAvailable === false ? 'grayscale opacity-60' : ''}`} />
        {item.tag && (
            <div className="absolute bottom-2 right-2 bg-[#7FA980]/90 text-white text-[9px] font-bold px-2 py-1 rounded-full z-10 uppercase tracking-wider">
                {item.tag}
            </div>
        )}
        {item.isAvailable === false && (
            <div className="absolute inset-0 bg-black/35 flex items-center justify-center z-[5]">
                <span className="text-white text-[9px] font-bold bg-[#1B261B]/80 px-2 py-0.5 rounded-md">اتمام موجودی</span>
            </div>
        )}
      </div>
      
      <div className="flex-1 flex flex-col py-1 pr-1">
          <div className="flex justify-between items-start mb-1">
              <h3 className="font-serif font-semibold text-[#1B261B] text-[16px] leading-tight flex-1 pl-2">{item.name}</h3>
              <button onClick={(e) => { e.stopPropagation(); toggleFavorite(item.id); }} className={`w-8 h-8 shrink-0 rounded-full flex items-center justify-center transition-colors z-10 bg-[#F9FBF9] ${isFav ? 'text-red-500 hover:text-red-600' : 'text-[#2D3A2D]/30 hover:text-[#7FA980]'}`}>
                  <Heart size={16} className={isFav ? "fill-red-500" : ""} />
              </button>
          </div>
          
          <p className="text-[11px] text-[#2D3A2D]/60 font-medium mb-3 line-clamp-2 leading-relaxed pl-4">{cleanDesc(item.desc)}</p>
          
          <div className="flex flex-col mt-auto pb-1 gap-1">
            {item.discount !== undefined && item.discount > 0 && (
                <div className="flex items-center gap-2">
                    <span className="text-[#2D3A2D]/40 text-[11px] line-through font-bold">{item.priceStr}</span>
                    <span className="bg-[#7FA980]/10 text-[#7FA980] text-[9px] font-bold px-1.5 py-0.5 rounded-md">٪{item.discount}</span>
                </div>
            )}
            <div className="flex items-center justify-between">
              <span className="text-[#7FA980] font-bold text-[14px] tracking-tight ml-2">
                  {item.discount ? (item.price * (1 - item.discount / 100)).toLocaleString("fa-IR") : item.priceStr} 
                  <span className="text-[9px] font-normal text-[#2D3A2D]/50 border-r border-[#2D3A2D]/10 pr-1 mr-1">تومان</span>
              </span>
              
              {item.isAvailable === false ? (
                  <span className="text-[10px] font-bold text-red-500 bg-red-50 border border-red-200/40 px-2 py-1 rounded-md shrink-0">اتمام موجودی</span>
              ) : quantity > 0 ? (
                  <div className="flex items-center overflow-hidden bg-[#EBF4EB] border border-[#7FA980]/30 rounded-[1rem] h-8" onClick={e => e.stopPropagation()}>
                      <button onClick={handleAdd} className="w-7 h-full flex items-center justify-center text-[#2D3A2D] hover:bg-[#7FA980]/20 transition-colors active:scale-90">
                          <Plus size={14} strokeWidth={2.5} />
                      </button>
                      <span className="font-bold text-xs min-w-[16px] text-center text-[#1B261B]">{quantity}</span>
                      <button onClick={handleRemove} className="w-7 h-full flex items-center justify-center text-[#2D3A2D] hover:bg-[#7FA980]/20 transition-colors active:scale-90">
                          <Minus size={14} strokeWidth={2.5} />
                      </button>
                  </div>
              ) : (
                  <button onClick={handleAdd} className="w-8 h-8 rounded-full bg-[#EBF4EB] flex items-center justify-center text-[#7FA980] hover:bg-[#7FA980] hover:text-white transition-colors active:scale-95 shrink-0">
                    <Plus size={16} strokeWidth={2.5} />
                  </button>
              )}
            </div>
          </div>
      </div>
    </motion.div>
  );
}

function ProductDetailModal({ item, onClose }: { item: MenuItemType, onClose: () => void }) {
    const { addToCart, toggleFavorite, favorites } = useAppContext();
    const isFav = favorites.includes(item.id);

    // Default variant selected is the first variant, if variants are available
    const [selectedVariant, setSelectedVariant] = React.useState<{ name: string; price?: number } | undefined>(
        item.variants && item.variants.length > 0 ? item.variants[0] : undefined
    );
    const [selectedToppings, setSelectedToppings] = React.useState<{ name: string; price: number }[]>([]);

    const handleToggleTopping = (top: { name: string; price: number }) => {
        setSelectedToppings(prev => {
            const exists = prev.some(t => t.name === top.name);
            if (exists) {
                return prev.filter(t => t.name !== top.name);
            } else {
                return [...prev, top];
            }
        });
    };

    const getFinalPrice = () => {
        let base = item.price;
        if (selectedVariant && selectedVariant.price !== undefined) {
            base = selectedVariant.price;
        }
        let finalBase = item.discount ? (base * (1 - item.discount / 100)) : base;
        const toppingsTotal = selectedToppings.reduce((total, t) => total + t.price, 0);
        return finalBase + toppingsTotal;
    };

    return (
        <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[105] bg-[#1B261B]/60 flex justify-center flex-col items-center px-4"
        >
             <div className="absolute inset-0" onClick={onClose}></div>
             <motion.div 
                initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
                transition={{ type: "spring", damping: 25, stiffness: 200 }}
                className="bg-[#F9FBF9] rounded-[2.5rem] p-4 shadow-2xl relative w-full h-[90vh] overflow-y-auto flex flex-col"
             >
                 <div className="flex justify-between items-center mb-4 relative z-10 w-full shrink-0">
                     <button onClick={onClose} className="w-10 h-10 rounded-full bg-white border border-[#2D3A2D]/10 flex items-center justify-center text-[#2D3A2D]/50 hover:text-[#7FA980]">
                         <X size={20} />
                     </button>
                     <button onClick={() => toggleFavorite(item.id)} className={`w-10 h-10 rounded-full bg-white border border-[#2D3A2D]/10 flex items-center justify-center transition-colors ${isFav ? 'text-red-500 hover:text-red-600' : 'text-[#2D3A2D]/50 hover:text-[#7FA980]'}`}>
                         <Heart size={20} className={isFav ? "fill-red-500" : ""} />
                     </button>
                 </div>
                 
                 <div className={`w-full aspect-square rounded-[2rem] overflow-hidden shrink-0 mb-6 border border-[#2D3A2D]/5 shadow-inner relative ${item.bg}`}>
                      <img src={item.image || "https://uploadkon.ir/uploads/b1a023_262026-05-28-01-37-IMG-1699-1-.jpg"} alt={item.name} className={`w-full h-full object-cover transition-all ${item.isAvailable === false ? 'grayscale opacity-60' : ''}`} />
                      {item.isAvailable === false && (
                          <div className="absolute inset-0 bg-black/35 flex items-center justify-center z-[5]">
                              <span className="text-white text-base font-bold bg-[#1B261B]/90 px-4 py-2 rounded-xl">اتمام موجودی</span>
                          </div>
                      )}
                 </div>
                 
                 <div className="flex flex-col flex-1 pb-20">
                     <div className="flex justify-between items-start mb-2">
                         <h2 className="font-serif text-3xl font-bold text-[#1B261B]">{item.name}</h2>
                         {item.tag && (
                            <div className="bg-[#EBF4EB] text-[#7FA980] px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap">
                                {item.tag}
                            </div>
                         )}
                     </div>
                     
                     <p className="text-[#2D3A2D]/60 text-sm leading-relaxed mb-6 font-medium text-justify">{cleanDesc(item.desc)}</p>
                     
                     {/* Product Customization (Variants and Toppings) */}
                     <div className="space-y-6 mb-8 border-t border-[#2D3A2D]/5 pt-6" dir="rtl">
                         {/* Variant Picker */}
                         {item.variants && item.variants.length > 0 && (
                             <div>
                                 <h4 className="text-sm font-bold text-[#1B261B] mb-3">انتخاب نوع</h4>
                                 <div className="grid grid-cols-2 gap-3">
                                     {item.variants.map((v) => {
                                         const isSel = selectedVariant?.name === v.name;
                                         return (
                                             <button 
                                                 key={v.name}
                                                 type="button"
                                                 onClick={() => setSelectedVariant(v)}
                                                 className={`px-4 py-3 rounded-2xl border text-xs font-bold transition-all text-center ${
                                                     isSel 
                                                         ? 'bg-[#7FA980] text-white border-[#7FA980] shadow-md shadow-[#7FA980]/25' 
                                                         : 'bg-white text-[#2D3A2D] border-[#2D3A2D]/10 hover:border-[#7FA980]/30'
                                                 }`}
                                             >
                                                 {v.name} {v.price !== undefined && `(${v.price.toLocaleString('fa-IR')} تومان)`}
                                             </button>
                                         );
                                     })}
                                 </div>
                             </div>
                         )}

                         {/* Toppings Multi-Selector */}
                         {item.toppings && item.toppings.length > 0 && (
                             <div>
                                 <h4 className="text-sm font-bold text-[#1B261B] mb-3">افزودن تاپینگ (اختیاری)</h4>
                                 <div className="space-y-2">
                                     {item.toppings.map((top) => {
                                         const isSel = selectedToppings.some(t => t.name === top.name);
                                         return (
                                             <button 
                                                 key={top.name}
                                                 type="button"
                                                 onClick={() => handleToggleTopping(top)}
                                                 className={`w-full flex items-center justify-between px-4 py-3.5 rounded-2xl border text-xs font-bold transition-all ${
                                                     isSel 
                                                         ? 'bg-[#EBF4EB] text-[#2D3A2D] border-[#7FA980]' 
                                                         : 'bg-white text-[#2D3A2D] border-[#2D3A2D]/10 hover:border-[#7FA980]/30'
                                                 }`}
                                             >
                                                 <div className="flex items-center gap-3">
                                                     <div className={`w-5 h-5 rounded-md flex items-center justify-center border transition-all ${
                                                         isSel ? 'bg-[#7FA980] border-[#7FA980] text-white' : 'border-[#2D3A2D]/20 bg-white text-transparent'
                                                     }`}>
                                                         ✓
                                                     </div>
                                                     <span>{top.name}</span>
                                                 </div>
                                                 <span className="text-[#7FA980]">+{top.price.toLocaleString('fa-IR')} تومان</span>
                                             </button>
                                         );
                                     })}
                                 </div>
                             </div>
                         )}
                     </div>

                     <div className="mt-auto pt-6 border-t border-[#2D3A2D]/5 flex items-center justify-between" dir="rtl">
                          <div className="flex flex-col">
                              <span className="text-[12px] font-bold text-[#2D3A2D]/40 uppercase tracking-widest mb-1">قیمت نهایی</span>
                              <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="text-2xl font-bold text-[#7FA980]">
                                      {getFinalPrice().toLocaleString("fa-IR")}
                                  </span>
                                  <span className="text-sm font-bold text-[#2D3A2D]/70">تومان</span>
                              </div>
                          </div>
                          {item.isAvailable === false ? (
                              <button disabled className="bg-red-50 text-red-500 border border-red-200 px-8 py-4 rounded-[1.2rem] font-bold text-sm cursor-not-allowed">
                                  اتمام موجودی
                              </button>
                          ) : (
                              <button onClick={() => { addToCart(item, selectedVariant, selectedToppings); try { playSoftChime(); } catch(e) {} onClose(); }} className="bg-[#7FA980] text-white px-8 py-4 rounded-[1.2rem] font-bold text-sm shadow-lg shadow-green-900/10 hover:bg-[#688E69] transition-colors active:scale-95">
                                  افزودن به سبد
                              </button>
                          )}
                     </div>
                 </div>
                 
             </motion.div>
         </motion.div>
    );
}
