import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { MenuItemType, CartItem, Order, CategoryType } from '../types';
import { playSuccessSound } from '../utils/audio';
import { supabase, generateUUID } from '../lib/supabase';

interface AppUser {
  id: string;
  name: string;
  phone: string;
  purchases: number;
}

interface AppContextType {
  isLoggedIn: boolean;
  setIsLoggedIn: (v: boolean) => void;
  isAdmin: boolean;
  setIsAdmin: (v: boolean) => void;
  cart: CartItem[];
  addToCart: (item: MenuItemType, selectedVariant?: { name: string; price?: number }, selectedToppings?: { name: string; price: number }[]) => void;
  removeFromCart: (itemId: number, selectedVariant?: { name: string; price?: number }, selectedToppings?: { name: string; price: number }[]) => void;
  clearCart: () => void;
  orders: Order[];
  addOrder: (order: Omit<Order, 'id' | 'status' | 'date'>) => void;
  confirmOrder: (id: string) => void;
  menuItems: MenuItemType[];
  addMenuItem: (item: Omit<MenuItemType, 'id'>) => void;
  updateMenuItem: (id: number, item: Partial<MenuItemType>) => void;
  deleteMenuItem: (id: number) => void;
  allUsers: AppUser[];
  categories: CategoryType[];
  addCategory: (cat: Omit<CategoryType, 'id'>) => void;
  deleteCategory: (id: string) => Promise<void>;
  updateCategory: (id: string, updated: Partial<CategoryType>) => Promise<void>;
  reorderCategories: (orderedIds: string[]) => void;
  reorderMenuItems: (orderedIds: number[]) => void;
  isAnyModalOpen: boolean;
  setIsAnyModalOpen: (v: boolean) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  favorites: number[];
  toggleFavorite: (id: number) => void;
  isDbConnected: boolean;
  dbErrors: { categories?: string; menuItems?: string; orders?: string; url?: string; general?: string } | null;
  checkDbConnection: () => Promise<void>;
  currentProfile: { id: string; name: string; phone: string; pin: string; is_admin: boolean } | null;
  loginUser: (phone: string, pin: string) => Promise<{ success: boolean; isNew: boolean; message?: string }>;
  registerUser: (phone: string, pin: string, name: string) => Promise<{ success: boolean; message?: string }>;
  changePassword: (newPin: string) => Promise<boolean>;
  updateProfileName: (name: string) => Promise<boolean>;
  logout: () => void;
  seedDatabase: () => Promise<boolean>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const parseItemMetadata = (desc?: string) => {
  if (!desc) return null;
  try {
    const match = desc.match(/<!--RAVAQ_META:(.*)-->/);
    if (match) {
      return JSON.parse(match[1]);
    }
  } catch (e) {
    console.error("Failed to parse metadata", e);
  }
  return null;
};

export const appendItemMetadata = (desc: string, toppings: any[], variants: any[]) => {
  const cleanDesc = desc.replace(/<!--RAVAQ_META:.*-->/, '').trim();
  if ((!toppings || toppings.length === 0) && (!variants || variants.length === 0)) {
    return cleanDesc;
  }
  return `${cleanDesc} <!--RAVAQ_META:${JSON.stringify({ toppings, variants })}-->`;
};

const isSameToppings = (a?: { name: string; price: number }[], b?: { name: string; price: number }[]) => {
  const toppingsA = a || [];
  const toppingsB = b || [];
  if (toppingsA.length !== toppingsB.length) return false;
  const sortedNamesA = toppingsA.map(t => t.name).sort();
  const sortedNamesB = toppingsB.map(t => t.name).sort();
  return sortedNamesA.every((name, i) => name === sortedNamesB[i]);
};

const isSameVariant = (a?: { name: string; price?: number }, b?: { name: string; price?: number }) => {
  if (!a && !b) return true;
  if (!a || !b) return false;
  return a.name === b.name;
};

const MOCK_USERS: AppUser[] = [
  { id: '1', name: 'علی رضایی', phone: '۰۹۱۲۳۴۵۶۷۸۹', purchases: 12 },
  { id: '2', name: 'سارا احمدی', phone: '۰۹۳۵۱۱۲۲۳۳۴', purchases: 5 },
  { id: '3', name: 'مریم حسینی', phone: '۰۹۱۹۹۸۸۷۷۶۶', purchases: 24 },
];

const DEFAULT_CATEGORIES: CategoryType[] = [
  { id: 'cat_coffee', name: 'قهوه', icon: 'Coffee' },
  { id: 'cat_cold', name: 'نوشیدنی خنک', icon: 'Droplets' },
  { id: 'cat_dessert', name: 'دسر و شیرینی', icon: 'Cake' },
  { id: 'cat_special', name: 'پیشنهاد ویژه', icon: 'Sparkles' }
];

const DEFAULT_MENU_ITEMS: MenuItemType[] = [
  {
    id: 1,
    name: "اسپرسو دبل",
    desc: "شات دوبل اسپرسو ۱۰۰٪ عربیکا با طعم‌یاد کاکائویی و غلظت عالی",
    price: 55000,
    priceStr: "۵۵,۰۰۰",
    image: "https://images.unsplash.com/photo-151097252790b-af4f42d914a9?w=500&q=80",
    tag: "پرفروش",
    category: "قهوه",
    isAvailable: true
  },
  {
    id: 2,
    name: "کاپوچینو",
    desc: "ترکیب متعادل اسپرسو، شیر مخملی و فوم شیر غلیظ همراه پودر شکلات",
    price: 75000,
    priceStr: "۷۵,۰۰۰",
    image: "https://images.unsplash.com/photo-1572442388796-11668a67e13a?w=500&q=80",
    tag: "ویژه",
    category: "قهوه",
    isAvailable: true
  },
  {
    id: 3,
    name: "لته فرانسوی",
    desc: "یک شات اسپرسو خوش‌عطر به همراه شیر تازه فوم‌گرفته شده",
    price: 82000,
    priceStr: "۸۲,۰۰۰",
    image: "https://images.unsplash.com/photo-1541167760496-1628856ab772?w=500&q=80",
    category: "قهوه",
    isAvailable: true
  },
  {
    id: 4,
    name: "آیس لته کارامل",
    desc: "نوشیدنی خنک و شیرین ترکیب قهوه اسپرسو، شیر، سس کارامل دست‌ساز و یخ",
    price: 88000,
    priceStr: "۸۸,۰۰۰",
    image: "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=500&q=80",
    tag: "ویژه",
    category: "نوشیدنی خنک",
    isAvailable: true
  },
  {
    id: 5,
    name: "موهیتو نعناع",
    desc: "ترکیب خنک‌کننده نعناع تازه، لیموترش شیرازی، شکر قهوه‌ای و آب گازدار",
    price: 68000,
    priceStr: "۶۸,۰۰۰",
    image: "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=500&q=80",
    category: "نوشیدنی خنک",
    isAvailable: true
  },
  {
    id: 6,
    name: "چیزکیک نیویورکی",
    desc: "کیک پنیر پخته کلاسیک با بافت کرمی غلیظ و سس تمشک وحشی",
    price: 95000,
    priceStr: "۹۵,۰۰۰",
    image: "https://images.unsplash.com/photo-1508737027454-e6454ef45afd?w=500&q=80",
    category: "دسر و شیرینی",
    isAvailable: true
  },
  {
    id: 7,
    name: "کرواسان شکلاتی",
    desc: "نان لایه‌ای فرانسوی کره ای تازه پخت با تکه‌های شکلات بلژیکی درجه یک",
    price: 65000,
    priceStr: "۶۵,۰۰۰",
    image: "https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=500&q=80",
    category: "دسر و شیرینی",
    isAvailable: true
  }
];

export function AppProvider({ children }: { children: ReactNode }) {
  const [isLoggedIn, setIsLoggedIn] = useState(() => {
    return localStorage.getItem('ravaq_is_logged_in') === 'true';
  });
  const [isAdmin, setIsAdmin] = useState(() => {
    return localStorage.getItem('ravaq_is_admin') === 'true';
  });
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItemType[]>([]);
  const [categories, setCategories] = useState<CategoryType[]>([]);
  const [isAnyModalOpen, setIsAnyModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<number[]>(() => {
    const saved = localStorage.getItem('ravaq_favorites');
    try {
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });
  const [allUsers, setAllUsers] = useState<AppUser[]>(MOCK_USERS);
  const [currentProfile, setCurrentProfile] = useState<{ id: string; name: string; phone: string; pin: string; is_admin: boolean } | null>(() => {
    const saved = localStorage.getItem('ravaq_current_profile');
    try {
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  });
  const [isDbConnected, setIsDbConnected] = useState(false);
  const [dbErrors, setDbErrors] = useState<{ categories?: string; menuItems?: string; orders?: string; url?: string; general?: string } | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const checkDbConnection = async () => {
    const errorsList: { categories?: string; menuItems?: string; orders?: string; url?: string; general?: string } = {};
    let connectedAny = false;

    try {
      // 1. Fetch categories
      const { data: catData, error: catErr } = await supabase
        .from('categories')
        .select('*');
      
      let fetchedCategories = [];
      if (catErr) {
        errorsList.categories = `جدول دسته‌بندی‌ها وجود ندارد یا خطایی رخ داد: ${catErr.message} (کد: ${catErr.code})`;
        fetchedCategories = DEFAULT_CATEGORIES; // Fallback only if offline or table doesn't exist
      } else {
        connectedAny = true;
        if (catData) {
          fetchedCategories = catData.map(c => ({
             id: c.id?.toString(),
             name: c.name,
             icon: c.icon
          }));

          // Sort categories according to ravaq_categories_order, preferring database ravaq_settings
          let savedCatOrder = null;
          try {
            const { data: ordSettings } = await supabase
              .from('ravaq_settings')
              .select('value')
              .eq('key', 'categories_order')
              .maybeSingle();
            if (ordSettings && ordSettings.value) {
              savedCatOrder = ordSettings.value;
              localStorage.setItem('ravaq_categories_order', savedCatOrder);
            }
          } catch (e) {
            console.error("Failed to fetch categories_order from db", e);
          }

          if (!savedCatOrder) {
            savedCatOrder = localStorage.getItem('ravaq_categories_order');
          }

          if (savedCatOrder) {
            try {
              const orderedIds = JSON.parse(savedCatOrder) as string[];
              fetchedCategories.sort((a, b) => {
                const idxA = orderedIds.indexOf(a.id);
                const idxB = orderedIds.indexOf(b.id);
                if (idxA === -1 && idxB === -1) return 0;
                if (idxA === -1) return 1;
                if (idxB === -1) return -1;
                return idxA - idxB;
              });
            } catch (e) {
              console.error("Failed to parse category order", e);
            }
          }
        }
      }
      setCategories(fetchedCategories);

      // 2. Fetch menu items
      const { data: itemsData, error: itemsErr } = await supabase
        .from('menu_items')
        .select('*')
        .order('id');

      let fetchedItems = [];
      if (itemsErr) {
        errorsList.menuItems = `جدول محصولات وجود ندارد یا خطایی رخ داد: ${itemsErr.message} (کد: ${itemsErr.code})`;
        fetchedItems = DEFAULT_MENU_ITEMS; // Fallback only if offline or table doesn't exist
      } else {
        connectedAny = true;
        if (itemsData) {
          fetchedItems = itemsData.map(item => {
            let toppings = item.toppings 
              ? (typeof item.toppings === 'string' ? JSON.parse(item.toppings) : item.toppings) 
              : [];
            let variants = item.variants 
              ? (typeof item.variants === 'string' ? JSON.parse(item.variants) : item.variants) 
              : [];
            
            if ((!toppings || toppings.length === 0) && (!variants || variants.length === 0) && item.desc) {
              const meta = parseItemMetadata(item.desc);
              if (meta) {
                if (meta.toppings) toppings = meta.toppings;
                if (meta.variants) variants = meta.variants;
              }
            }

            return {
              id: Number(item.id),
              name: item.name,
              desc: item.desc,
              price: Number(item.price),
              priceStr: item.pricestr || item.priceStr || Number(item.price).toLocaleString("fa-IR"),
              image: item.image,
              tag: item.tag || undefined,
              bg: item.bg || "bg-[#F9FBF9]",
              category: item.category,
              discount: item.discount ? Number(item.discount) : undefined,
              isAvailable: item.isavailable !== false && item.isAvailable !== false,
              toppings: toppings,
              variants: variants
            };
          });

          // Sort menu items according to ravaq_menu_items_order, preferring database ravaq_settings
          let savedItemOrder = null;
          try {
            const { data: ordSettings } = await supabase
              .from('ravaq_settings')
              .select('value')
              .eq('key', 'menu_items_order')
              .maybeSingle();
            if (ordSettings && ordSettings.value) {
              savedItemOrder = ordSettings.value;
              localStorage.setItem('ravaq_menu_items_order', savedItemOrder);
            }
          } catch (e) {
            console.error("Failed to fetch menu_items_order from db", e);
          }

          if (!savedItemOrder) {
            savedItemOrder = localStorage.getItem('ravaq_menu_items_order');
          }

          if (savedItemOrder) {
            try {
              const orderedIds = JSON.parse(savedItemOrder) as number[];
              fetchedItems.sort((a, b) => {
                const idxA = orderedIds.indexOf(a.id);
                const idxB = orderedIds.indexOf(b.id);
                if (idxA === -1 && idxB === -1) return 0;
                if (idxA === -1) return 1;
                if (idxB === -1) return -1;
                return idxA - idxB;
              });
            } catch (e) {
              console.error("Failed to parse menu items order", e);
            }
          }
        }
      }
      setMenuItems(fetchedItems);

      // 3. Fetch orders
      const { data: ordsData, error: ordsErr } = await supabase
        .from('orders')
        .select('*')
        .order('date', { ascending: false });

      if (ordsErr) {
        errorsList.orders = `جدول سفارشات وجود ندارد یا خطایی رخ داد: ${ordsErr.message} (کد: ${ordsErr.code})`;
      } else {
        connectedAny = true;
        if (ordsData) {
          const activeProfileStr = localStorage.getItem('ravaq_current_profile');
          let activeProfile = null;
          if (activeProfileStr) {
            try { activeProfile = JSON.parse(activeProfileStr); } catch(e) {}
          }

          let filteredOrds = ordsData;
          if (activeProfile && !activeProfile.is_admin) {
            filteredOrds = ordsData.filter(o => o.user_id === activeProfile.id);
          } else if (!activeProfile) {
            // Unauthenticated user should not see orders
            filteredOrds = [];
          }

          setOrders(filteredOrds.map(o => ({
            id: o.id,
            total: Number(o.total),
            status: Number(o.status) as 0 | 1 | 2,
            date: o.date,
            items: typeof o.items === 'string' ? JSON.parse(o.items) : o.items,
            userId: o.user_id
          })));
        }
      }

      // 4. Fetch profiles (all users)
      try {
        const { data: profilesData, error: profilesErr } = await supabase
          .from('profiles')
          .select('*');

        if (!profilesErr && profilesData) {
          const userOrdCounts: Record<string, number> = {};
          if (ordsData) {
            ordsData.forEach((o: any) => {
              if (o.user_id) {
                userOrdCounts[o.user_id] = (userOrdCounts[o.user_id] || 0) + 1;
              }
            });
          }

          setAllUsers(profilesData.map((p: any) => ({
            id: p.id,
            name: p.name || 'همراه رَواق',
            phone: p.phone,
            purchases: userOrdCounts[p.id] || 0
          })));
        }
      } catch (profileLoadErr) {
        console.warn("Failed to retrieve profiles list from database", profileLoadErr);
      }

      // 5. Fetch favorites if user is persistently logged in
      const activeProfileStr = localStorage.getItem('ravaq_current_profile');
      if (activeProfileStr) {
        try {
          const activeProfile = JSON.parse(activeProfileStr);
          const { data: favs, error: favsErr } = await supabase
            .from('favorites')
            .select('menu_item_id')
            .eq('user_id', activeProfile.id);
          if (!favsErr && favs) {
            const list = favs.map(f => Number(f.menu_item_id));
            setFavorites(list);
            localStorage.setItem('ravaq_favorites', JSON.stringify(list));
          }
        } catch (e) {
          console.error("Failed to load user favorites on start:", e);
        }
      }

      setIsDbConnected(connectedAny && Object.keys(errorsList).length === 0);
      setDbErrors(Object.keys(errorsList).length > 0 ? errorsList : null);

    } catch (e: any) {
      console.error("Error connecting to Supabase:", e);
      errorsList.general = `ارتباط ناموفق با پایگاه‌داده: ${e.message || String(e)}`;
      setDbErrors(errorsList);
      setIsDbConnected(false);
      // Fallbacks
      setCategories(DEFAULT_CATEGORIES);
      setMenuItems(DEFAULT_MENU_ITEMS);
    }
  };

  useEffect(() => {
    checkDbConnection();
  }, []);

  const toggleFavorite = async (id: number) => {
    const isFav = favorites.includes(id);
    const updatedFavorites = isFav ? favorites.filter(f => f !== id) : [...favorites, id];
    
    // Quick local state update for fast UX feedback
    setFavorites(updatedFavorites);
    localStorage.setItem('ravaq_favorites', JSON.stringify(updatedFavorites));

    if (isLoggedIn && currentProfile) {
      try {
        if (isFav) {
          const { error } = await supabase
            .from('favorites')
            .delete()
            .eq('user_id', currentProfile.id)
            .eq('menu_item_id', id);
          if (error) console.error("Failed to remove favorite from DB", error);
        } else {
          const { error } = await supabase
            .from('favorites')
            .insert({
              id: generateUUID(),
              user_id: currentProfile.id,
              menu_item_id: id
            });
          if (error) console.error("Failed to add favorite to DB", error);
        }
      } catch (err) {
        console.error("Favorite sync error:", err);
      }
    }
  };

  const loginUser = async (phone: string, pin: string): Promise<{ success: boolean; isNew: boolean; message?: string }> => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('phone', phone)
        .maybeSingle();

      if (error) {
        console.error("Login lookup failed", error);
        return { success: false, isNew: false, message: error.message };
      }

      if (!data) {
        return { success: true, isNew: true };
      }

      if (data.pin === pin) {
        setIsLoggedIn(true);
        setIsAdmin(!!data.is_admin);
        setCurrentProfile(data);
        localStorage.setItem('ravaq_is_logged_in', 'true');
        localStorage.setItem('ravaq_is_admin', data.is_admin ? 'true' : 'false');
        localStorage.setItem('ravaq_current_profile', JSON.stringify(data));
        
        // Also fetch favorites for this user
        const { data: favs, error: favsErr } = await supabase
          .from('favorites')
          .select('menu_item_id')
          .eq('user_id', data.id);
        if (!favsErr && favs) {
          const list = favs.map(f => Number(f.menu_item_id));
          setFavorites(list);
          localStorage.setItem('ravaq_favorites', JSON.stringify(list));
        }

        // Also reload orders, filtering for user if not admin
        if (!data.is_admin) {
          const { data: userOrds, error: userOrdsErr } = await supabase
            .from('orders')
            .select('*')
            .eq('user_id', data.id)
            .order('date', { ascending: false });
          if (!userOrdsErr && userOrds) {
            setOrders(userOrds.map(o => ({
              id: o.id,
              total: Number(o.total),
              status: Number(o.status) as 0 | 1 | 2,
              date: o.date,
              items: typeof o.items === 'string' ? JSON.parse(o.items) : o.items,
              userId: o.user_id
            })));
          }
        }

        return { success: true, isNew: false };
      } else {
        return { success: false, isNew: false, message: 'رمز عبور وارد شده نادرست است' };
      }
    } catch (err: any) {
      console.error(err);
      return { success: false, isNew: false, message: err.message || String(err) };
    }
  };

  const registerUser = async (phone: string, pin: string, name: string): Promise<{ success: boolean; message?: string }> => {
    try {
      const newId = generateUUID();
      const { data, error } = await supabase
        .from('profiles')
        .insert({
          id: newId,
          phone,
          pin,
          name,
          is_admin: phone === '00000000090' && pin === '4444'
        })
        .select()
        .single();

      if (error) {
        console.error("Failed to register user", error);
        return { success: false, message: error.message };
      }

      setIsLoggedIn(true);
      setIsAdmin(data.is_admin);
      setCurrentProfile(data);
      localStorage.setItem('ravaq_is_logged_in', 'true');
      localStorage.setItem('ravaq_is_admin', data.is_admin ? 'true' : 'false');
      localStorage.setItem('ravaq_current_profile', JSON.stringify(data));
      setFavorites([]);
      setOrders([]);
      
      await checkDbConnection();
      return { success: true };
    } catch (err: any) {
      console.error(err);
      return { success: false, message: err.message || String(err) };
    }
  };

  const changePassword = async (newPin: string): Promise<boolean> => {
    if (!currentProfile) return false;
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ pin: newPin })
        .eq('id', currentProfile.id);

      if (error) {
        console.error("Failed to update pin", error);
        return false;
      }

      await supabase.from('security_logs').insert({
        id: generateUUID(),
        user_id: currentProfile.id,
        action_type: 'password_change'
      });

      const updatedProfile = { ...currentProfile, pin: newPin };
      setCurrentProfile(updatedProfile);
      localStorage.setItem('ravaq_current_profile', JSON.stringify(updatedProfile));
      showToast('رمز عبور شما با موفقیت تغییر کرد');
      return true;
    } catch (err) {
      console.error(err);
      return false;
    }
  };

  const updateProfileName = async (name: string): Promise<boolean> => {
    if (!currentProfile) return false;
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ name })
        .eq('id', currentProfile.id);

      if (error) {
        console.error("Failed to update name", error);
        return false;
      }

      const updatedProfile = { ...currentProfile, name };
      setCurrentProfile(updatedProfile);
      localStorage.setItem('ravaq_current_profile', JSON.stringify(updatedProfile));
      await checkDbConnection();
      return true;
    } catch (err) {
      console.error(err);
      return false;
    }
  };

  const seedDatabase = async (): Promise<boolean> => {
    try {
      await supabase.from('menu_items').delete().gte('id', 0);
      await supabase.from('categories').delete().neq('id', 'dummy');

      const catsToInsert = DEFAULT_CATEGORIES.map(c => ({
        id: c.id,
        name: c.name,
        icon: c.icon
      }));
      const { error: catErr } = await supabase.from('categories').insert(catsToInsert);
      if (catErr) {
        console.error("Error inserting categories", catErr);
        return false;
      }

      const itemsToInsert = DEFAULT_MENU_ITEMS.map(item => ({
        id: item.id,
        name: item.name,
        price: item.price,
        image: item.image,
        desc: item.desc,
        isavailable: item.isAvailable !== false,
        discount: item.discount || 0,
        category: item.category,
        pricestr: item.priceStr || item.price.toLocaleString("fa-IR")
      }));
      const { error: itemsErr } = await supabase.from('menu_items').insert(itemsToInsert);
      if (itemsErr) {
        console.error("Error inserting menu items", itemsErr);
        return false;
      }

      await checkDbConnection();
      return true;
    } catch (e) {
      console.error("Seeding failed", e);
      return false;
    }
  };

  const logout = () => {
    setIsLoggedIn(false);
    setIsAdmin(false);
    setCurrentProfile(null);
    setFavorites([]);
    setOrders([]);
    clearCart();
    localStorage.removeItem('ravaq_is_logged_in');
    localStorage.removeItem('ravaq_is_admin');
    localStorage.removeItem('ravaq_current_profile');
    showToast('با موفقیت خارج شدید');
  };

  const addToCart = (
    item: MenuItemType, 
    selectedVariant?: { name: string; price?: number }, 
    selectedToppings?: { name: string; price: number }[]
  ) => {
    setCart(prev => {
      const exists = prev.find(i => 
        i.item.id === item.id && 
        isSameVariant(i.selectedVariant, selectedVariant) && 
        isSameToppings(i.selectedToppings, selectedToppings)
      );
      if (exists) {
        return prev.map(i => 
          (i.item.id === item.id && 
           isSameVariant(i.selectedVariant, selectedVariant) && 
           isSameToppings(i.selectedToppings, selectedToppings)) 
            ? { ...i, quantity: i.quantity + 1 } 
            : i
        );
      }
      return [...prev, { item, quantity: 1, selectedVariant, selectedToppings }];
    });
  };

  const removeFromCart = (
    itemId: number, 
    selectedVariant?: { name: string; price?: number }, 
    selectedToppings?: { name: string; price: number }[]
  ) => {
    setCart(prev => {
      const exists = prev.find(i => 
        i.item.id === itemId && 
        isSameVariant(i.selectedVariant, selectedVariant) && 
        isSameToppings(i.selectedToppings, selectedToppings)
      );
      if (exists && exists.quantity > 1) {
         return prev.map(i => 
           (i.item.id === itemId && 
            isSameVariant(i.selectedVariant, selectedVariant) && 
            isSameToppings(i.selectedToppings, selectedToppings)) 
             ? { ...i, quantity: i.quantity - 1 } 
             : i
         );
      }
      return prev.filter(i => 
        !(i.item.id === itemId && 
          isSameVariant(i.selectedVariant, selectedVariant) && 
          isSameToppings(i.selectedToppings, selectedToppings))
      );
    });
  };

  const clearCart = () => setCart([]);

  const addOrder = async (orderData: Omit<Order, 'id' | 'status' | 'date'>) => {
    const newId = Math.random().toString(36).substring(2, 8).toUpperCase();
    const newOrder: Order = {
      ...orderData,
      id: newId,
      status: 0,
      date: new Date().toISOString()
    };

    setOrders(prev => [newOrder, ...prev]);

    // Async sync to Supabase
    try {
      const { error } = await supabase.from('orders').insert({
        id: newOrder.id,
        user_id: currentProfile ? currentProfile.id : null,
        total: newOrder.total,
        status: newOrder.status,
        date: newOrder.date,
        items: JSON.stringify(newOrder.items)
      });
      if (error) {
        console.error("Could not sync new order to Supabase", error);
      } else {
        await supabase.from('order_timeline').insert({
          id: generateUUID(),
          order_id: newOrder.id,
          status: 0,
          title: "سفارش شما ثبت شد",
          description: "در انتظار تایید مدیریت کافه رَواق"
        });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const confirmOrder = async (id: string) => {
    setOrders(prev => prev.map(o => o.id === id ? { ...o, status: 1 } : o));
    try { playSuccessSound(); } catch(e) {}
    showToast('سفارشت تایید شد');

    // Async sync to Supabase
    try {
      const { error } = await supabase
        .from('orders')
        .update({ status: 1 })
        .eq('id', id);
      if (error) {
        console.error("Could not confirm order in Supabase", error);
      } else {
        await supabase.from('order_timeline').insert({
          id: generateUUID(),
          order_id: id,
          status: 1,
          title: "سفارش تایید شد",
          description: "باریستا سفارش شما را قبول کرد و در حال آماده‌سازی آن است"
        });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const addMenuItem = async (item: Omit<MenuItemType, 'id'>) => {
    const generatedId = Date.now();
    // Augment description with toppings and variants metadata for bulletproof persistence
    const metaDesc = appendItemMetadata(item.desc || "", item.toppings || [], item.variants || []);
    const newItem: MenuItemType = { ...item, id: generatedId, isAvailable: true, desc: metaDesc };
    setMenuItems(prev => [...prev, newItem]);

    // Sync to Supabase
    try {
      const payload: any = {
        id: newItem.id,
        name: newItem.name,
        desc: newItem.desc,
        price: newItem.price,
        pricestr: newItem.priceStr || newItem.price.toLocaleString("fa-IR"),
        image: newItem.image,
        tag: newItem.tag || null,
        bg: newItem.bg || "bg-[#F9FBF9]",
        category: newItem.category,
        discount: newItem.discount || null,
        isavailable: true,
        toppings: newItem.toppings || [],
        variants: newItem.variants || []
      };

      let { error } = await supabase.from('menu_items').insert(payload);
      
      if (error && error.code === '42703') {
        // Retry without toppings and variants columns
        console.warn("Supabase relation doesn't have custom columns 'toppings' or 'variants'. Falling back to description metadata storage.");
        delete payload.toppings;
        delete payload.variants;
        const retryResult = await supabase.from('menu_items').insert(payload);
        error = retryResult.error;
      }

      if (error) {
        console.error("Failed to add menu item in Supabase", error);
        showToast("خطا در همگام‌سازی با پایگاه‌داده");
      } else {
        showToast("محصول با موفقیت اضافه شد");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const updateMenuItem = async (id: number, item: Partial<MenuItemType>) => {
    // If desc or toppings or variants are modified, we update description metadata
    let finalDesc = item.desc;
    if (item.desc !== undefined || item.toppings !== undefined || item.variants !== undefined) {
      const original = menuItems.find(m => m.id === id);
      const descVal = item.desc !== undefined ? item.desc : (original?.desc || "");
      const toppingsVal = item.toppings !== undefined ? item.toppings : (original?.toppings || []);
      const variantsVal = item.variants !== undefined ? item.variants : (original?.variants || []);
      finalDesc = appendItemMetadata(descVal, toppingsVal, variantsVal);
    }

    const updatedItem = { ...item };
    if (finalDesc !== undefined) updatedItem.desc = finalDesc;

    setMenuItems(prev => prev.map(m => m.id === id ? { ...m, ...updatedItem } : m));

    // Sync to Supabase
    try {
      const payload: any = {};
      if (updatedItem.name !== undefined) payload.name = updatedItem.name;
      if (updatedItem.desc !== undefined) payload.desc = updatedItem.desc;
      if (updatedItem.price !== undefined) {
        payload.price = updatedItem.price;
        payload.pricestr = updatedItem.price.toLocaleString("fa-IR");
      }
      if (updatedItem.image !== undefined) payload.image = updatedItem.image;
      if (updatedItem.tag !== undefined) payload.tag = updatedItem.tag;
      if (updatedItem.bg !== undefined) payload.bg = updatedItem.bg;
      if (updatedItem.category !== undefined) payload.category = updatedItem.category;
      if (updatedItem.discount !== undefined) payload.discount = updatedItem.discount;
      if (updatedItem.isAvailable !== undefined) payload.isavailable = updatedItem.isAvailable;
      if (updatedItem.toppings !== undefined) payload.toppings = updatedItem.toppings;
      if (updatedItem.variants !== undefined) payload.variants = updatedItem.variants;

      let { error } = await supabase
        .from('menu_items')
        .update(payload)
        .eq('id', id);

      if (error && error.code === '42703') {
        // Retry without toppings and variants columns
        delete payload.toppings;
        delete payload.variants;
        const retryResult = await supabase
          .from('menu_items')
          .update(payload)
          .eq('id', id);
        error = retryResult.error;
      }

      if (error) {
        console.error("Failed to update menu item in Supabase", error);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const deleteMenuItem = async (id: number) => {
    setMenuItems(prev => prev.filter(m => m.id !== id));

    // Sync to Supabase
    try {
      const { error } = await supabase
        .from('menu_items')
        .delete()
        .eq('id', id);

      if (error) {
        console.error("Failed to delete menu item in Supabase", error);
        showToast("خطا در حذف از پایگاه‌داده");
      } else {
        showToast("محصول حذف شد");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const addCategory = async (cat: Omit<CategoryType, 'id'>) => {
    if (!categories.find(c => c.name === cat.name)) {
      const gId = Date.now().toString();
      const newCat: CategoryType = { ...cat, id: gId };
      setCategories([...categories, newCat]);

      // Sync to Supabase
      try {
        const { error } = await supabase.from('categories').insert({
          id: newCat.id,
          name: newCat.name,
          icon: newCat.icon
        });
        if (error) {
          console.error("Failed to add category in Supabase", error);
        } else {
          showToast("دسته‌بندی با موفقیت اضافه شد");
        }
      } catch (err) {
        console.error(err);
      }
    }
  };

  const deleteCategory = async (id: string) => {
    const catToDelete = categories.find(c => c.id === id);
    if (!catToDelete) return;
    setCategories(prev => prev.filter(c => c.id !== id));
    try {
      const { error } = await supabase.from('categories').delete().eq('id', id);
      if (error) {
        console.error("Failed to delete category in Supabase", error);
        showToast("خطا در حذف دسته‌بندی از دیتابیس");
      } else {
        showToast(`دسته‌بندی "${catToDelete.name}" حذف شد`);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const updateCategory = async (id: string, updated: Partial<CategoryType>) => {
    setCategories(prev => prev.map(c => c.id === id ? { ...c, ...updated } : c));
    try {
      const { error } = await supabase.from('categories').update(updated).eq('id', id);
      if (error) {
        console.error("Failed to update category in Supabase", error);
        showToast("خطا در ویرایش دسته‌بندی");
      } else {
        showToast("دسته‌بندی با موفقیت ویرایش شد");
      }
    } catch (e) {
      console.error(e);
    }
  };

  const reorderCategories = async (orderedIds: string[]) => {
    localStorage.setItem('ravaq_categories_order', JSON.stringify(orderedIds));
    setCategories(prev => {
      const sorted = [...prev];
      sorted.sort((a, b) => {
        const idxA = orderedIds.indexOf(a.id);
        const idxB = orderedIds.indexOf(b.id);
        if (idxA === -1 && idxB === -1) return 0;
        if (idxA === -1) return 1;
        if (idxB === -1) return -1;
        return idxA - idxB;
      });
      return sorted;
    });
    
    try {
      await supabase
        .from('ravaq_settings')
        .upsert({ key: 'categories_order', value: JSON.stringify(orderedIds) });
    } catch (e) {
      console.error("Failed to sync category order to base", e);
    }
    showToast("ترتیب دسته‌بندی‌ها ذخیره و همگام شد");
  };

  const reorderMenuItems = async (orderedIds: number[]) => {
    localStorage.setItem('ravaq_menu_items_order', JSON.stringify(orderedIds));
    setMenuItems(prev => {
      const sorted = [...prev];
      sorted.sort((a, b) => {
        const idxA = orderedIds.indexOf(a.id);
        const idxB = orderedIds.indexOf(b.id);
        if (idxA === -1 && idxB === -1) return 0;
        if (idxA === -1) return 1;
        if (idxB === -1) return -1;
        return idxA - idxB;
      });
      return sorted;
    });

    try {
      await supabase
        .from('ravaq_settings')
        .upsert({ key: 'menu_items_order', value: JSON.stringify(orderedIds) });
    } catch (e) {
      console.error("Failed to sync products order to base", e);
    }
    showToast("ترتیب محصولات ذخیره و همگام شد");
  };

  useEffect(() => {
    if (!isDbConnected) return;

    // Real-time WebSocket Subscription for instant notification
    const channel = supabase
      .channel('schema-db-changes')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'orders'
        },
        (payload) => {
          console.log('Order update received in real-time:', payload);
          const updatedOrder = payload.new;
          if (updatedOrder) {
            setOrders(prev => {
              const isRelevant = isAdmin || (currentProfile && updatedOrder.user_id === currentProfile.id);
              if (!isRelevant) return prev;

              const exists = prev.some(o => o.id === updatedOrder.id);
              if (exists) {
                return prev.map(o => {
                  if (o.id === updatedOrder.id) {
                    const nextStatus = Number(updatedOrder.status) as 0 | 1 | 2;
                    if (o.status !== nextStatus && nextStatus === 1 && !isAdmin) {
                      showToast('سفارش شما تایید شد! 🎉');
                      try { playSuccessSound(); } catch (e) {}
                    }
                    return {
                      ...o,
                      status: nextStatus
                    };
                  }
                  return o;
                });
              } else {
                return [
                  {
                    id: updatedOrder.id,
                    total: Number(updatedOrder.total),
                    status: Number(updatedOrder.status) as 0 | 1 | 2,
                    date: updatedOrder.date,
                    items: typeof updatedOrder.items === 'string' ? JSON.parse(updatedOrder.items) : updatedOrder.items
                  },
                  ...prev
                ];
              }
            });
          }
        }
      )
      .subscribe();

    // Fallback self-healing background poller (runs every 6 seconds) to guarantee real-time update
    const pollInterval = setInterval(async () => {
      try {
        let query = supabase.from('orders').select('*');
        if (!isAdmin && currentProfile) {
          query = query.eq('user_id', currentProfile.id);
        }
        const { data: ordsData, error } = await query.order('date', { ascending: false });

        if (!error && ordsData) {
          setOrders(prev => {
            const nextOrds = ordsData.map(o => ({
              id: o.id,
              total: Number(o.total),
              status: Number(o.status) as 0 | 1 | 2,
              date: o.date,
              items: typeof o.items === 'string' ? JSON.parse(o.items) : o.items,
              userId: o.user_id
            }));

            // Alert user of status upgrades (e.g. pending 0 to confirmed 1)
            nextOrds.forEach(no => {
              const po = prev.find(o => o.id === no.id);
              if (po && po.status === 0 && no.status === 1 && !isAdmin) {
                showToast('سفارش شما تایید شد! 🎉');
                try { playSuccessSound(); } catch (e) {}
              }
            });

            return nextOrds;
          });
        }
      } catch (err) {
        console.error("Order polling errored:", err);
      }
    }, 6000);

    return () => {
      supabase.removeChannel(channel);
      clearInterval(pollInterval);
    };
  }, [isDbConnected, currentProfile?.id, isAdmin]);

  return (
    <AppContext.Provider value={{
      isLoggedIn, setIsLoggedIn, isAdmin, setIsAdmin, cart, addToCart, removeFromCart, clearCart, orders, addOrder, confirmOrder, menuItems, addMenuItem, updateMenuItem, deleteMenuItem, allUsers, categories, addCategory, deleteCategory, updateCategory, reorderCategories, reorderMenuItems, isAnyModalOpen, setIsAnyModalOpen, toastMessage, showToast, favorites, toggleFavorite, isDbConnected, dbErrors, checkDbConnection, currentProfile, loginUser, registerUser, changePassword, updateProfileName, logout, seedDatabase
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (!context) throw new Error("useAppContext must be used within AppProvider");
  return context;
}
