import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { supabase } from './services/supabase';

// Types
import type { Theme, Receipt, Person, Product, Expense, BusinessInfo, Profile, User, ReceiptItem, Subscription, Message, AdminSettings, BillingCycle, SubscriptionPlan, AllPlanDetails, SubscriptionTransaction } from './types';
import { Page, ReceiptType, PersonType } from './types';

// Components
import Header from './components/Header';
import ReceiptList from './components/ReceiptList';
import ReceiptDetail from './components/ReceiptDetail';
import ReceiptForm from './components/ReceiptForm';
import ProductForm from './components/ProductForm';
import PersonForm from './components/PersonForm';
import PeoplePage from './components/PeoplePage';
import ExpenseForm from './components/ExpenseForm';
import SettingsPage from './components/SettingsPage';
import BottomNavBar from './components/BottomNavBar';
import LoginPage from './components/LoginPage';
import SignUpPage from './components/SignUpPage';
import SplashScreen from './components/SplashScreen';
import Toast from './components/Toast';
import AdminUsersPage from './components/AdminUsersPage';
import AdminRequestsPage from './components/AdminRequestsPage';
import AdminMessagesPage from './components/AdminMessagesPage';
import AdminSettingsPage from './components/AdminSettingsPage';
import MessagingModal from './components/MessagingModal';
import TreasuryPage from './components/TreasuryPage';
import { PlusIcon } from './components/icons/PlusIcon';
import { EditIcon } from './components/icons/EditIcon';
import { TrashIcon } from './components/icons/TrashIcon';
import SideBar from './components/SideBar';
import AdminTreasury from './components/AdminTreasury';
import TrialExpiredBanner from './components/TrialExpiredBanner';
import ConfirmationModal from './components/ConfirmationModal';


// Data & Context
import { useLocalization } from './contexts/LocalizationContext';
import { TranslationKeys } from './translations';

function useLocalStorage<T>(key: string, initialValue: T): [T, React.Dispatch<React.SetStateAction<T>>] {
    const [storedValue, setStoredValue] = useState<T>(() => {
        try { const item = window.localStorage.getItem(key); return item ? JSON.parse(item) : initialValue; } 
        catch (error) { console.error(error); return initialValue; }
    });
    const setValue = (value: T | ((val: T) => T)) => {
        try {
            const valueToStore = value instanceof Function ? value(storedValue) : value;
            setStoredValue(valueToStore);
            window.localStorage.setItem(key, JSON.stringify(valueToStore));
        } catch (error) { console.error(error); }
    };
    return [storedValue, setValue];
}

const App: React.FC = () => {
    const { t, lang } = useLocalization();
    const [theme, setTheme] = useLocalStorage<Theme>('theme', 'light');
    const [currentPage, setCurrentPage] = useState<Page>(Page.Sales);
    const [hasSeenOnboarding, setHasSeenOnboarding] = useLocalStorage('hasSeenOnboarding', false);
    const [toastMessage, setToastMessage] = useState<string>('');
    const [isLoading, setIsLoading] = useState(true);
    const [authUser, setAuthUser] = useState<User | null>(null);
    const [currentUser, setCurrentUser] = useState<Profile | null>(null);
    const [authView, setAuthView] = useState<'login' | 'signup'>('login');

    // User Data
    const [receipts, setReceipts] = useState<Receipt[]>([]);
    const [products, setProducts] = useState<Product[]>([]);
    const [people, setPeople] = useState<Person[]>([]);
    const [expenses, setExpenses] = useState<Expense[]>([]);
    const [businessInfo, setBusinessInfo] = useLocalStorage<BusinessInfo>('businessInfo', { companyName: '', logo: '', phone: '', email: '', address: '' });
    const [userSubscription, setUserSubscription] = useState<Subscription | null>(null);
    const [userMessages, setUserMessages] = useState<Message[]>([]);

    // Admin Data
    const [allProfiles, setAllProfiles] = useState<Profile[]>([]);
    const [allSubscriptions, setAllSubscriptions] = useState<Subscription[]>([]);
    const [allMessages, setAllMessages] = useState<Message[]>([]);
    const [adminTransactions, setAdminTransactions] = useState<SubscriptionTransaction[]>([]);
    // Public/Shared data (fetched for all users)
    const [adminSettings, setAdminSettings] = useState<AdminSettings | null>(null);

    // UI State
    const [selectedReceiptId, setSelectedReceiptId] = useState<number | null>(null);
    const [isFormVisible, setIsFormVisible] = useState(false);
    const [editingReceipt, setEditingReceipt] = useState<Receipt | null>(null);
    const [editingProduct, setEditingProduct] = useState<Product | null>(null);
    const [editingPerson, setEditingPerson] = useState<Person | null>(null);
    const [formDefaultType, setFormDefaultType] = useState<ReceiptType>(ReceiptType.sale);
    const [isMessagingVisible, setIsMessagingVisible] = useState(false);
    const [confirmation, setConfirmation] = useState<{ isVisible: boolean; message: string; onConfirm: () => void; } | null>(null);

    const isTrialExpired = useMemo(() => {
        if (!userSubscription) return false;
        if (userSubscription.plan === 'free' && userSubscription.expires_at) {
            return new Date(userSubscription.expires_at) < new Date();
        }
        return false;
    }, [userSubscription]);

    const showToast = useCallback((key: TranslationKeys, vars?: Record<string, string | number>) => { setToastMessage(t(key, vars)); }, [t]);
    useEffect(() => { if (toastMessage) { const timer = setTimeout(() => setToastMessage(''), 3000); return () => clearTimeout(timer); } }, [toastMessage]);

    const clearUserData = () => {
        setCurrentUser(null); setReceipts([]); setProducts([]); setPeople([]); setExpenses([]);
        setUserSubscription(null); setUserMessages([]); setAllProfiles([]); setAllSubscriptions([]);
        setAllMessages([]); setAdminSettings(null); setAdminTransactions([]);
    };

    const fetchUserData = useCallback(async (user: User) => {
        // Defensively fetch products to handle outdated database schemas.
        let { data: productsData, error: productsError } = await supabase
            .from('products')
            .select('id, created_at, user_id, name, purchase_price, sale_price, quantity_on_hand, unit')
            .eq('user_id', user.id);

        // If new columns don't exist (PostgREST error 42703), fall back to the old schema.
        if (productsError && productsError.code === '42703') {
            console.warn("Outdated schema detected. Falling back to legacy products structure. Please update your database schema by running the script in services/supabase.ts to enable all features.");
            const { data: oldProductsData, error: oldProductsError } = await supabase
                .from('products')
                .select('id, created_at, user_id, name, purchase_price, sale_price')
                .eq('user_id', user.id);
            
            if (oldProductsError) {
                productsError = oldProductsError; // Report the new error if fallback also fails
                productsData = null;
            } else {
                // Patch old data to match the new type structure, preventing crashes.
                productsData = oldProductsData?.map(p => ({ ...p, quantity_on_hand: 0, unit: null })) || null;
                productsError = null; // Clear the original "column does not exist" error
            }
        }
        
        const [
            { data: peopleData, error: peopleError },
            { data: receiptsData, error: receiptsError },
            { data: expensesData, error: expensesError },
            { data: subscriptionData, error: subscriptionError },
            { data: messagesData, error: messagesError },
        ] = await Promise.all([
            supabase.from('people').select('*').eq('user_id', user.id).then(res => res),
            supabase.from('receipts').select('*, receipt_items(*)').eq('user_id', user.id).then(res => res),
            supabase.from('expenses').select('*').eq('user_id', user.id).then(res => res),
            supabase.from('subscriptions').select('*').eq('user_id', user.id).maybeSingle(),
            supabase.from('messages').select('*').eq('thread_id', user.id).then(res => res),
        ]);

        if (productsError || peopleError || receiptsError || expensesError || subscriptionError || messagesError) {
            const error = productsError || peopleError || receiptsError || expensesError || subscriptionError || messagesError;
            console.error("Fetch User Data Error:", error?.message, error);
            showToast('errorFetchData');
        } else {
            setProducts(productsData || []);
            setPeople(peopleData || []);
            setReceipts((receiptsData || []).map(r => ({ ...r, items: r.receipt_items || [] })));
            setExpenses(expensesData || []);
            setUserSubscription(subscriptionData);
            setUserMessages(messagesData || []);
        }
    }, [showToast]);

    const fetchAdminData = useCallback(async () => {
        const [
            { data: profiles, error: profilesError }, { data: subscriptions, error: subscriptionsError },
            { data: messages, error: messagesError }, { data: transactions, error: transactionsError },
        ] = await Promise.all([
            supabase.from('profiles').select('*').then(res => res),
            supabase.from('subscriptions').select('*').then(res => res),
            supabase.from('messages').select('*').then(res => res),
            supabase.from('subscription_transactions').select('*').then(res => res),
        ]);
        if (profilesError || subscriptionsError || messagesError || transactionsError) {
            const error = profilesError || subscriptionsError || messagesError || transactionsError;
            console.error("Fetch Admin Data Error:", error?.message, error);
            showToast('errorFetchData');
        } else {
            setAllProfiles(profiles || []); setAllSubscriptions(subscriptions || []);
            setAllMessages(messages || []); setAdminTransactions(transactions || []);
        }
    }, [showToast]);

    useEffect(() => {
        const handleAuthChange = async (user: User | null) => {
            setAuthUser(user);
    
            if (!user) {
                clearUserData();
                setIsLoading(false);
                return;
            }
    
            // User exists, start loading their data
            setIsLoading(true);
    
            const [
                { data: profile, error: profileError },
                { data: settings, error: settingsError }
            ] = await Promise.all([
                supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
                supabase.from('admin_settings').select('*').eq('id', 1).maybeSingle()
            ]);
    
            const handleErrorAndSignOut = async (messageKey: TranslationKeys, logMessage: string, error?: any) => {
                console.error(logMessage, error ?? '');
                showToast(messageKey);
                // The resulting auth change will handle clearing state and setting loading to false.
                await supabase.auth.signOut();
            };
    
            if (profileError || settingsError) {
                await handleErrorAndSignOut('errorFetchData', "Auth Change Error:", profileError || settingsError);
                return; 
            }
            
            if (!profile) {
                await handleErrorAndSignOut('errorNoProfile', `Inconsistent State: User ${user.id} has no profile.`);
                return;
            }
    
            if (!settings) {
                await handleErrorAndSignOut('errorFetchData', "Fatal Error: Admin settings not found.");
                return;
            }
    
            // If we get here, everything is OK.
            setCurrentUser(profile);
            const mappedSettings: AdminSettings = {
                planDetails: settings.plan_details as AllPlanDetails,
                customMessages: settings.custom_messages as AdminSettings['customMessages']
            };
            setAdminSettings(mappedSettings);
            
            await fetchUserData(user);
            if (profile.role === 'admin') {
                await fetchAdminData();
            }
    
            setIsLoading(false);
        };
        
        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            handleAuthChange(session?.user ?? null);
        });
        
        return () => subscription.unsubscribe();
    }, [fetchUserData, fetchAdminData, showToast]);

    useEffect(() => { document.documentElement.classList.toggle('dark', theme === 'dark'); }, [theme]);
    useEffect(() => { document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'; document.documentElement.lang = lang; }, [lang]);

    const handleNavChange = useCallback((page: Page) => {
        setCurrentPage(page); setSelectedReceiptId(null); setIsFormVisible(false);
        setEditingReceipt(null); setEditingProduct(null); setEditingPerson(null);
    }, []);
    const handleBackToList = useCallback(() => setSelectedReceiptId(null), []);
    const handleShowForm = useCallback((type?: ReceiptType | 'product' | 'person' | 'expense', data?: any) => {
        if (isTrialExpired) {
            showToast('errorTrialExpired');
            return;
        }
        if (type === 'product') {
            setEditingProduct(data || null);
        } else if (type === 'person') {
            setEditingPerson(data || null);
        } else if (type === ReceiptType.sale || type === ReceiptType.purchase) {
            setFormDefaultType(type);
            setEditingReceipt(data || null);
            if (data) {
                setSelectedReceiptId(null);
            }
        }
        setIsFormVisible(true);
    }, [isTrialExpired, showToast]);
    const handleCancelForm = useCallback(() => { setIsFormVisible(false); setEditingReceipt(null); setEditingProduct(null); setEditingPerson(null); }, []);

    const selectedReceipt = useMemo(() => {
        if (!selectedReceiptId) return null;
        const receipt = receipts.find(r => r.id === selectedReceiptId);
        if (!receipt) return null;
        const person = people.find(p => p.id === receipt.person_id);
        return { ...receipt, person: person!, personName: person?.name || 'Unknown' };
    }, [selectedReceiptId, receipts, people]);
    
    const salesReceipts = useMemo(() => receipts.filter(r => r.type === 'sale').map(r => ({ ...r, entityName: people.find(p => p.id === r.person_id)?.name || '?'})), [receipts, people]);
    const purchaseReceipts = useMemo(() => receipts.filter(r => r.type === 'purchase').map(r => ({ ...r, entityName: people.find(p => p.id === r.person_id)?.name || '?'})), [receipts, people]);
    const customers = useMemo(() => people.filter(p => p.type === 'customer'), [people]);
    const suppliers = useMemo(() => people.filter(p => p.type === 'supplier'), [people]);
    const { totalSales, totalPurchases, totalExpenses, netProfit } = useMemo(() => {
        const totalSales = receipts.filter(r => r.type === 'sale').reduce((sum, r) => sum + r.total, 0);
        const totalPurchases = receipts.filter(r => r.type === 'purchase').reduce((sum, r) => sum + r.total, 0);
        const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
        return { totalSales, totalPurchases, totalExpenses, netProfit: totalSales - totalPurchases - totalExpenses };
    }, [receipts, expenses]);

    // CRUD Handlers
    const showConfirmation = (message: string, onConfirm: () => void) => {
        setConfirmation({ isVisible: true, message, onConfirm });
    };

    const hideConfirmation = () => {
        setConfirmation(null);
    };

    const handleSaveReceipt = useCallback(async (receiptData: Omit<Receipt, 'id' | 'created_at' | 'user_id' | 'items' | 'person' | 'receipt_number'>, itemsData: Omit<ReceiptItem, 'id' | 'receipt_id'>[]) => {
        if (isTrialExpired) { showToast('errorTrialExpired'); return; }
        if (!authUser || !currentUser) return;
        
        try {
            // --- INVENTORY VALIDATION ---
            if (currentUser.inventory_tracking_enabled && receiptData.type === 'sale') {
                for (const item of itemsData) {
                    const product = products.find(p => p.id === item.product_id);
                    if (!product) continue;
                    const originalQuantity = editingReceipt?.items.find(i => i.product_id === item.product_id)?.quantity || 0;
                    const availableStock = product.quantity_on_hand + originalQuantity;
                    if (item.quantity > availableStock) {
                        showToast('errorNotEnoughStock', { name: product.name });
                        return;
                    }
                }
            }

            // --- SAVE RECEIPT DATA ---
            if (editingReceipt) {
                const { error } = await supabase.from('receipts').update({ ...receiptData }).eq('id', editingReceipt.id);
                if (error) throw error;
                await supabase.from('receipt_items').delete().eq('receipt_id', editingReceipt.id);
                const { error: itemError } = await supabase.from('receipt_items').insert(itemsData.map(item => ({ ...item, receipt_id: editingReceipt.id })));
                if (itemError) throw itemError;
            } else {
                // Create new receipt
                const { data: newReceiptNumber, error: rpcError } = await supabase.rpc('generate_monthly_receipt_number', { receipt_date: receiptData.date });
                if (rpcError) throw rpcError;
    
                const { data: newReceipt, error: receiptError } = await supabase
                    .from('receipts')
                    .insert({ ...receiptData, user_id: authUser.id, receipt_number: newReceiptNumber })
                    .select('id')
                    .single();
    
                if (receiptError) throw receiptError;
                if (!newReceipt) throw new Error("Receipt creation failed: The record was not returned after insert.");
                
                const { error: itemError } = await supabase.from('receipt_items').insert(itemsData.map(item => ({ ...item, receipt_id: newReceipt.id })));
                
                if (itemError) {
                    // If items fail to insert, clean up the receipt header we just created.
                    await supabase.from('receipts').delete().eq('id', newReceipt.id);
                    throw itemError;
                }
            }

            // --- UPDATE INVENTORY ---
            if (currentUser.inventory_tracking_enabled) {
                const stockUpdatePromises: Promise<{error: any}>[] = [];
                // 1. Revert old stock if editing
                if (editingReceipt) {
                    for (const oldItem of editingReceipt.items) {
                        if (oldItem.product_id) {
                            const quantityChange = editingReceipt.type === 'sale' ? oldItem.quantity : -oldItem.quantity;
                            stockUpdatePromises.push(Promise.resolve(supabase.rpc('update_product_stock', { product_id_in: oldItem.product_id, quantity_change_in: quantityChange })));
                        }
                    }
                }
                // 2. Apply new stock changes
                for (const newItem of itemsData) {
                    if (newItem.product_id) {
                        const quantityChange = receiptData.type === 'sale' ? -newItem.quantity : newItem.quantity;
                        stockUpdatePromises.push(Promise.resolve(supabase.rpc('update_product_stock', { product_id_in: newItem.product_id, quantity_change_in: quantityChange })));
                    }
                }
                const results = await Promise.all(stockUpdatePromises);
                const firstErrorResult = results.find(res => res.error);
                if (firstErrorResult) {
                    throw firstErrorResult.error;
                }
            }

            showToast('saveInvoiceSuccess');
            fetchUserData(authUser);
        } catch (error) {
            const err = error as { message: string };
            console.error("Error saving receipt:", err.message, err);
            showToast('saveInvoiceError');
        } finally {
            handleCancelForm();
        }
    }, [editingReceipt, authUser, currentUser, products, handleCancelForm, fetchUserData, showToast, isTrialExpired]);

    const handleDeleteReceipt = useCallback(async (id: number) => {
        if (isTrialExpired) { showToast('errorTrialExpired'); return; }
        if (!authUser || !currentUser) return;
        
        showConfirmation(t('confirmDelete'), async () => {
            try {
                // Revert stock if tracking is enabled
                if (currentUser.inventory_tracking_enabled) {
                    const receiptToDelete = receipts.find(r => r.id === id);
                    if (receiptToDelete) {
                        const stockUpdatePromises = receiptToDelete.items.map(item => {
                            if (item.product_id) {
                                const quantityChange = receiptToDelete.type === 'sale' ? item.quantity : -item.quantity;
                                return supabase.rpc('update_product_stock', { product_id_in: item.product_id, quantity_change_in: quantityChange }).then(res => res);
                            }
                            return Promise.resolve();
                        });
                        await Promise.all(stockUpdatePromises);
                    }
                }

                // Delete the receipt
                await supabase.from('receipts').delete().eq('id', id);
                showToast('deleteSuccess');
                fetchUserData(authUser);
                handleBackToList();
            } catch (error) {
                const err = error as { message: string };
                console.error("Error deleting receipt:", err.message, err);
            } finally {
                hideConfirmation();
            }
        });
    }, [authUser, currentUser, receipts, t, handleBackToList, showToast, fetchUserData, isTrialExpired]);

    const handleSaveProduct = useCallback(async (productData: Omit<Product, 'id' | 'created_at' | 'user_id'>) => {
        if (isTrialExpired) { showToast('errorTrialExpired'); return; }
        if (!authUser) return;
        const selectColumns = 'id, created_at, user_id, name, purchase_price, sale_price, quantity_on_hand, unit';
        try {
            if (editingProduct) {
                // Do not update quantity_on_hand when editing, it's managed by transactions.
                const { quantity_on_hand, ...updateData } = productData;
                const { data: updatedProduct, error } = await supabase
                    .from('products')
                    .update(updateData)
                    .eq('id', editingProduct.id)
                    .select(selectColumns)
                    .single();
                if (error) throw error;
                if (updatedProduct) {
                    setProducts(prev => prev.map(p => p.id === editingProduct.id ? updatedProduct : p));
                }
            } else {
                const { data: newProduct, error } = await supabase
                    .from('products')
                    .insert({ ...productData, user_id: authUser.id })
                    .select(selectColumns)
                    .single();
                if (error) throw error;
                if (newProduct) {
                    setProducts(prev => [...prev, newProduct]);
                }
            }
            showToast('productAddedSuccess');
        } catch(error) {
            const err = error as { message: string };
            console.error("Error saving product:", err.message, err);
        } 
        finally { handleCancelForm(); }
    }, [editingProduct, authUser, handleCancelForm, showToast, isTrialExpired]);

    const handleDeleteProduct = useCallback(async (id: number) => {
        if (isTrialExpired) { showToast('errorTrialExpired'); return; }
        
        showConfirmation(t('confirmDeleteProduct'), async () => {
            try {
                await supabase.from('products').delete().eq('id', id);
                showToast('productDeletedSuccess'); setProducts(prev => prev.filter(p => p.id !== id));
            } catch (error) {
                const err = error as { message: string };
                console.error("Error deleting product:", err.message, err);
            } finally {
                hideConfirmation();
            }
        });
    }, [setProducts, t, showToast, isTrialExpired]);

    const handleSavePerson = useCallback(async (personData: Omit<Person, 'id' | 'created_at' | 'user_id'>) => {
        if (isTrialExpired) { showToast('errorTrialExpired'); return; }
        if (!authUser) return;
        try {
            if (editingPerson) await supabase.from('people').update(personData).eq('id', editingPerson.id);
            else await supabase.from('people').insert({ ...personData, user_id: authUser.id });
            showToast('personAddedSuccess'); fetchUserData(authUser);
        } catch(error) {
            const err = error as { message: string };
            console.error("Error saving person:", err.message, err);
        } 
        finally { handleCancelForm(); }
    }, [editingPerson, authUser, handleCancelForm, fetchUserData, showToast, isTrialExpired]);

    const handleDeletePerson = useCallback(async (id: number) => {
        if (isTrialExpired) { showToast('errorTrialExpired'); return; }
        if (receipts.some(r => r.person_id === id)) { alert(t('errorDeletePersonInUse')); return; }
        
        showConfirmation(t('confirmDeletePerson'), async () => {
            try {
                await supabase.from('people').delete().eq('id', id);
                showToast('personDeletedSuccess'); setPeople(prev => prev.filter(p => p.id !== id));
            } catch (error) {
                const err = error as { message: string };
                console.error("Error deleting person:", err.message, err);
            } finally {
                hideConfirmation();
            }
        });
    }, [receipts, setPeople, t, showToast, isTrialExpired]);

    const handleSaveExpense = useCallback(async (expenseData: Omit<Expense, 'id' | 'created_at' | 'user_id'>) => {
        if (isTrialExpired) { showToast('errorTrialExpired'); return; }
        if (!authUser) return;
        try {
            await supabase.from('expenses').insert({ ...expenseData, user_id: authUser.id });
            showToast('expenseAddedSuccess'); fetchUserData(authUser);
        } catch(error) {
            const err = error as { message: string };
            console.error("Error saving expense", err.message, err);
        }
        finally { handleCancelForm(); }
    }, [authUser, handleCancelForm, fetchUserData, showToast, isTrialExpired]);

    const handleDeleteExpense = useCallback(async (id: number) => {
        if (isTrialExpired) { showToast('errorTrialExpired'); return; }
        
        showConfirmation(t('confirmDeleteExpense'), async () => {
            try {
                await supabase.from('expenses').delete().eq('id', id);
                showToast('expenseDeletedSuccess'); setExpenses(prev => prev.filter(e => e.id !== id));
            } catch(error) {
                const err = error as { message: string };
                console.error("Error deleting expense", err.message, err);
            } finally {
                hideConfirmation();
            }
        });
    }, [setExpenses, t, showToast, isTrialExpired]);
    
    const handleSaveBusinessInfo = (newInfo: BusinessInfo) => { 
        if (isTrialExpired) { showToast('errorTrialExpired'); return; }
        setBusinessInfo(newInfo); 
        showToast('saveChangesSuccess'); 
    };

    const handleSaveUserSettings = useCallback(async (settings: { inventoryTrackingEnabled: boolean }) => {
        if (isTrialExpired) { showToast('errorTrialExpired'); return; }
        if (!currentUser) return;
        const { error } = await supabase.from('profiles')
            .update({ inventory_tracking_enabled: settings.inventoryTrackingEnabled })
            .eq('id', currentUser.id);

        if (error) {
            console.error("Error saving user settings:", error.message, error);
        } else {
            setCurrentUser(prev => prev ? { ...prev, inventory_tracking_enabled: settings.inventoryTrackingEnabled } : null);
            showToast('saveChangesSuccess');
        }
    }, [currentUser, showToast, isTrialExpired]);

    const handleLogin = async (email: string, password: string): Promise<boolean> => {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) { console.error('Login error:', error.message, error); return false; }
        setCurrentPage(Page.Sales); return true;
    };
  
    const handleSignUp = async (email: string, password: string): Promise<boolean> => {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) { console.error('Sign up error:', error.message, error); return false; }
        alert('Please check your email to confirm your account.');
        setAuthView('login'); return true;
    };
  
    const handleLogout = async () => { await supabase.auth.signOut(); setCurrentPage(Page.Sales); };

    // Admin Handlers
    const handleDeleteUser = useCallback(async (userId: string) => {
        if (!authUser || currentUser?.role !== 'admin') return;
        if (userId === authUser.id) {
            showToast('errorDeleteSelf'); return; 
        }
        
        showConfirmation(t('confirmDeleteUser'), async () => {
            try {
                const { error } = await supabase.from('profiles').delete().eq('id', userId);
                if (error) { 
                    console.error('Error deleting user:', error.message, error); 
                } else { 
                    showToast('userDeleted'); 
                    fetchAdminData(); 
                }
            } catch (error) {
                console.error("Error during user deletion:", error);
            } finally {
                hideConfirmation();
            }
        });
    }, [authUser, currentUser, fetchAdminData, showToast, t]);

    const handleSetExpiry = useCallback(async (subscriptionId: number, days: 30 | 365) => {
        if (currentUser?.role !== 'admin') return;
        const expires_at = new Date(); expires_at.setDate(expires_at.getDate() + days);
        const { error } = await supabase.from('subscriptions').update({ expires_at: expires_at.toISOString() }).eq('id', subscriptionId);
        if (error) { console.error('Error setting expiry:', error.message, error); } else { showToast('subscriptionUpdated'); fetchAdminData(); }
    }, [currentUser, fetchAdminData, showToast]);

    const handleApproveRequest = useCallback(async (subscription: Subscription) => {
        if (currentUser?.role !== 'admin' || !subscription.requested_plan || !subscription.requested_billing_cycle || !adminSettings) return;
        
        const planKey = subscription.requested_plan as SubscriptionPlan;
        const cycle = subscription.requested_billing_cycle as BillingCycle;
        const planInfo = adminSettings.planDetails[planKey];
        const amount = cycle === 'annually' ? planInfo.price : planInfo.priceMonthly;

        const days = cycle === 'annually' ? 365 : 30;
        const expires_at = new Date(); expires_at.setDate(expires_at.getDate() + days);
        
        const { error: updateError } = await supabase.from('subscriptions').update({
            plan: subscription.requested_plan, status: 'active', expires_at: expires_at.toISOString(),
            requested_plan: null, requested_billing_cycle: null, request_date: null
        }).eq('id', subscription.id);
        
        if (updateError) { 
            console.error('Error approving request:', updateError.message, updateError); 
            return;
        }

        const { error: transactionError } = await supabase.from('subscription_transactions').insert({
            user_id: subscription.user_id,
            subscription_id: subscription.id,
            amount: amount,
            plan: planKey,
            billing_cycle: cycle,
        });

        if (transactionError) {
            console.error('Error logging transaction:', transactionError.message, transactionError);
        }
        
        showToast('subscriptionRequestApproved'); 
        fetchAdminData();
    }, [currentUser, fetchAdminData, showToast, adminSettings]);
    
    const handleRejectRequest = useCallback(async (subscription: Subscription) => {
        if (currentUser?.role !== 'admin') return;
        const { error } = await supabase.from('subscriptions').update({
            requested_plan: null, requested_billing_cycle: null, request_date: null
        }).eq('id', subscription.id);
        if (error) { console.error('Error rejecting request:', error.message, error); } else { showToast('subscriptionRequestRejected'); fetchAdminData(); }
    }, [currentUser, fetchAdminData, showToast]);

    const handleSubscriptionRequest = useCallback(async (plan: SubscriptionPlan, cycle: BillingCycle) => {
        if (!authUser || !adminSettings) return;
    
        const requestData = {
            user_id: authUser.id,
            requested_plan: plan,
            requested_billing_cycle: cycle,
            request_date: new Date().toISOString(),
            plan: userSubscription?.plan || 'free',
            status: userSubscription?.status || 'active',
        };
    
        const { error } = await supabase
            .from('subscriptions')
            .upsert(requestData, { onConflict: 'user_id' });
    
        if (error) {
            console.error('Error sending request', error.message, error);
            return;
        }

        const instructionMessage = adminSettings.customMessages.subscriptionInstructions[lang];

        const { error: messageError } = await supabase.from('messages').insert({
            thread_id: authUser.id,
            sender_id: authUser.id, // Attributed to the user, but flagged as admin-read.
            text: instructionMessage,
            is_read_by_admin: true, 
        });

        if (messageError) {
            console.error('Error sending automatic message', messageError.message, messageError);
        }

        showToast('subscriptionRequestSent');
        fetchUserData(authUser);
    }, [authUser, userSubscription, showToast, fetchUserData, adminSettings, lang]);

    const handleSaveAdminSettings = useCallback(async (newSettings: AdminSettings) => {
        if (currentUser?.role !== 'admin') return;
        const { error } = await supabase.from('admin_settings').update({
            plan_details: newSettings.planDetails,
            custom_messages: newSettings.customMessages
        }).eq('id', 1);
        if (error) { console.error('Error saving settings', error.message, error); }
        else { showToast('saveChangesSuccess'); fetchAdminData(); }
    }, [currentUser, fetchAdminData, showToast]);
    
    const handleAdminReply = useCallback(async (text: string, threadId: string) => {
        if (!authUser || currentUser?.role !== 'admin') return;
        const { error } = await supabase.from('messages').insert({ thread_id: threadId, sender_id: authUser.id, text, is_read_by_admin: true });
        if (error) console.error('Error sending reply', error.message, error); else fetchAdminData();
    }, [authUser, currentUser, fetchAdminData]);

    const handleUserSendMessage = useCallback(async (text: string) => {
        if (!authUser) return;
        const { error } = await supabase.from('messages').insert({ thread_id: authUser.id, sender_id: authUser.id, text, is_read_by_user: true });
        if (error) console.error('Error sending message', error.message, error); else fetchUserData(authUser);
    }, [authUser, fetchUserData]);

    const handleMarkAdminMessagesAsRead = useCallback(async (threadId: string) => {
        if (currentUser?.role !== 'admin') return;
        const { error } = await supabase.from('messages').update({ is_read_by_admin: true }).eq('thread_id', threadId);
        if (error) console.error('Error marking as read', error.message, error); else fetchAdminData();
    }, [currentUser, fetchAdminData]);

    const handleOpenMessagingAndMarkAsRead = useCallback(async () => {
        if (!authUser) return;

        const unreadMessages = userMessages.filter(m => !m.is_read_by_user && m.sender_id !== authUser.id);
        
        if (unreadMessages.length > 0) {
            const { error } = await supabase
                .from('messages')
                .update({ is_read_by_user: true })
                .eq('thread_id', authUser.id)
                .eq('is_read_by_user', false);
            
            if (error) {
                console.error("Error marking messages as read:", error.message, error);
            } else {
                setUserMessages(prev => 
                    prev.map(m => 
                       (m.sender_id !== authUser.id && !m.is_read_by_user) ? { ...m, is_read_by_user: true } : m
                    )
                );
            }
        }
        
        setIsMessagingVisible(true);
    }, [authUser, userMessages]);

    const unreadAdminMessageCount = useMemo(() => {
        const threads = new Set<string>();
        allMessages.filter(m => !m.is_read_by_admin).forEach(m => threads.add(m.thread_id));
        return threads.size;
    }, [allMessages]);

    const unreadUserMessageCount = useMemo(() => {
        if (!authUser) return 0;
        return userMessages.filter(m => !m.is_read_by_user && m.sender_id !== authUser.id).length;
    }, [userMessages, authUser]);

    const subscriptionRequestCount = useMemo(() => allSubscriptions.filter(s => s.requested_plan).length, [allSubscriptions]);

    const handleNavigateToSettings = useCallback(() => {
        handleNavChange(Page.Settings);
    }, [handleNavChange]);

    const renderContent = () => {
        if (selectedReceipt) return <ReceiptDetail receipt={selectedReceipt} person={selectedReceipt.person} businessInfo={businessInfo} onBack={handleBackToList} onEdit={() => handleShowForm(selectedReceipt.type, selectedReceipt)} onDelete={() => handleDeleteReceipt(selectedReceipt.id)} isReadOnly={isTrialExpired} />;

        if (currentUser!.role === 'admin') {
            switch (currentPage) {
                case Page.AdminUsers: return <AdminUsersPage users={allProfiles} subscriptions={allSubscriptions} adminSettings={adminSettings!} onDeleteUser={handleDeleteUser} onSetExpiry={handleSetExpiry} />;
                case Page.AdminRequests: return <AdminRequestsPage users={allProfiles} subscriptions={allSubscriptions} adminSettings={adminSettings!} onApproveRequest={handleApproveRequest} onRejectRequest={handleRejectRequest} />;
                case Page.AdminMessages: return <AdminMessagesPage users={allProfiles} messages={allMessages} onAdminReply={handleAdminReply} onMarkAsRead={handleMarkAdminMessagesAsRead} />;
                case Page.AdminTreasury: return <AdminTreasury transactions={adminTransactions} users={allProfiles} adminSettings={adminSettings!} />;
                case Page.AdminSettings: return <AdminSettingsPage adminSettings={adminSettings!} onSave={handleSaveAdminSettings} />;
                // Fall through to user pages for admin's own use
            }
        }

        switch (currentPage) {
            case Page.Sales:
                if (isFormVisible) return <ReceiptForm onSave={handleSaveReceipt} onCancel={handleCancelForm} initialData={editingReceipt} defaultType={'sale'} people={people} products={products} inventoryTrackingEnabled={currentUser?.inventory_tracking_enabled || false} />;
                return (<div><div className="flex justify-between items-center mb-6"><h1 className="text-3xl font-bold text-slate-800 dark:text-slate-200">{t('salesPageTitle')}</h1><button onClick={() => handleShowForm('sale')} disabled={isTrialExpired} className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"><PlusIcon /><span>{t('newInvoice')}</span></button></div><ReceiptList receipts={salesReceipts} title={t('salesPageTitle')} type={'sale'} onSelectReceipt={setSelectedReceiptId} /></div>);
            case Page.Purchases:
                 if (isFormVisible) return <ReceiptForm onSave={handleSaveReceipt} onCancel={handleCancelForm} initialData={editingReceipt} defaultType={'purchase'} people={people} products={products} inventoryTrackingEnabled={currentUser?.inventory_tracking_enabled || false} />;
                return (<div><div className="flex justify-between items-center mb-6"><h1 className="text-3xl font-bold text-slate-800 dark:text-slate-200">{t('purchasesPageTitle')}</h1><button onClick={() => handleShowForm('purchase')} disabled={isTrialExpired} className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"><PlusIcon /><span>{t('newInvoice')}</span></button></div><ReceiptList receipts={purchaseReceipts} title={t('purchasesPageTitle')} type={'purchase'} onSelectReceipt={setSelectedReceiptId} /></div>);
            case Page.Products:
                if (isFormVisible) return <ProductForm onSave={handleSaveProduct} onCancel={handleCancelForm} initialData={editingProduct} />;
                return (<div className="bg-white dark:bg-slate-800 rounded-xl shadow-lg p-6"><div className="flex justify-between items-center mb-6"><h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200">{t('productsPageTitle')}</h2><button onClick={() => handleShowForm('product')} disabled={isTrialExpired} className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"><PlusIcon />{t('addNewProduct')}</button></div><ul className="space-y-3">{products.map(p => <li key={p.id} className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-lg flex justify-between items-center"><div><p className="font-bold text-slate-800 dark:text-slate-200">{p.name}</p><div className="flex gap-4 text-sm text-slate-500 dark:text-slate-400"><p>{t('salePrice')}: {(p.sale_price ?? 0).toLocaleString()}</p><p>{t('stock')}: <span className="font-semibold">{p.quantity_on_hand}</span></p></div></div><div className="flex gap-2">{<button onClick={() => handleShowForm('product', p)} disabled={isTrialExpired} className="p-2 text-blue-600 dark:text-blue-400 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-md disabled:opacity-50 disabled:cursor-not-allowed"><EditIcon /></button>}<button onClick={() => handleDeleteProduct(p.id)} disabled={isTrialExpired} className="p-2 text-red-600 dark:text-red-400 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-md disabled:opacity-50 disabled:cursor-not-allowed"><TrashIcon /></button></div></li>)}</ul></div>);
            case Page.People:
                if (isFormVisible) return <PersonForm onSave={handleSavePerson} onCancel={handleCancelForm} initialData={editingPerson} />;
                return (<PeoplePage customers={customers} suppliers={suppliers} onAdd={() => handleShowForm('person')} onEdit={(person) => handleShowForm('person', person)} onDelete={handleDeletePerson} isReadOnly={isTrialExpired} />);
            case Page.Treasury:
                if (isFormVisible) return <ExpenseForm onSave={handleSaveExpense} onCancel={handleCancelForm} />;
                return (<TreasuryPage receipts={receipts} expenses={expenses} totalSales={totalSales} totalPurchases={totalPurchases} totalExpenses={totalExpenses} netProfit={netProfit} onAddExpense={() => handleShowForm('expense')} onDeleteExpense={handleDeleteExpense} onSelectReceipt={setSelectedReceiptId} isReadOnly={isTrialExpired} />);
            case Page.Settings:
                return <SettingsPage businessInfo={businessInfo} onBusinessInfoChange={handleSaveBusinessInfo} theme={theme} onThemeChange={setTheme} currentUserSubscription={userSubscription} onSubscriptionRequest={handleSubscriptionRequest} planDetails={adminSettings!.planDetails} currentUserProfile={currentUser} onUserSettingsChange={handleSaveUserSettings} isReadOnly={isTrialExpired} />;
            default: return <div>Page not found</div>;
        }
    };

    if (!hasSeenOnboarding) return <SplashScreen onFinish={() => setHasSeenOnboarding(true)} />;
    
    if (isLoading) {
        return <div className="min-h-screen flex items-center justify-center bg-slate-100 dark:bg-slate-900"><div className="text-center p-10">{t('loading' as any)}</div></div>;
    }

    if (!authUser) return (<div className={`min-h-screen flex items-center justify-center bg-slate-100 dark:bg-slate-900 font-sans transition-colors ${lang === 'ar' ? 'font-cairo' : ''}`}>{authView === 'login' ? <LoginPage onLogin={handleLogin} onSwitchToSignUp={() => setAuthView('signup')} /> : <SignUpPage onSignUp={handleSignUp} onSwitchToLogin={() => setAuthView('login')} />}</div>);
    
    return (
        <div className={`min-h-screen bg-slate-100 dark:bg-slate-900 font-sans transition-colors ${lang === 'ar' ? 'font-cairo' : ''}`}>
            <SideBar
                currentPage={currentPage}
                onNavChange={handleNavChange}
                currentUserRole={currentUser?.role as 'user' | 'admin' ?? 'user'}
                adminRequestCount={subscriptionRequestCount}
                adminMessageCount={unreadAdminMessageCount}
                onLogout={handleLogout}
                onOpenMessaging={handleOpenMessagingAndMarkAsRead}
                unreadMessageCount={unreadUserMessageCount}
            />
            <div className="md:ps-64">
                <Header appName="Finéo" onLogout={handleLogout} onOpenMessaging={handleOpenMessagingAndMarkAsRead} unreadMessageCount={unreadUserMessageCount} />
                <main className="container mx-auto px-4 sm:px-6 pt-24 md:pt-8 pb-24 md:pb-8">
                    {isTrialExpired && currentPage !== Page.Settings && <TrialExpiredBanner onNavigate={handleNavigateToSettings} />}
                    {renderContent()}
                </main>
            </div>
            <BottomNavBar currentPage={currentPage} onNavChange={handleNavChange} currentUserRole={currentUser?.role as 'user' | 'admin' ?? 'user'} adminRequestCount={subscriptionRequestCount} adminMessageCount={unreadAdminMessageCount} />
            {toastMessage && <Toast message={toastMessage} onClose={() => setToastMessage('')} />}
            {authUser && <MessagingModal isVisible={isMessagingVisible} onClose={() => setIsMessagingVisible(false)} messages={userMessages} onSendMessage={handleUserSendMessage} currentUser={authUser} />}
            {confirmation?.isVisible && <ConfirmationModal isVisible={confirmation.isVisible} message={confirmation.message} onConfirm={confirmation.onConfirm} onCancel={hideConfirmation} />}
        </div>
    );
};

export default App;