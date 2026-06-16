import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, onSnapshot, addDoc, serverTimestamp, query, orderBy } from 'firebase/firestore';
import { Product, Order, Settings, Category, CartItem, Side, Holiday, AnamneseForm, AnamneseQuestion, Professional, BlacklistRecord, WorkingHours, DaySchedule } from '../types';
import { Plus, Minus, ShoppingBag, X, ArrowLeft, ArrowRight, Scissors, Palette, Sparkles, Clock, CheckCircle2, MessageCircle, MessageSquare, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { DEFAULT_LOGO } from '../constants';
import { toast } from 'sonner';

const translations = {
  pt: {
    cartTitle: 'Seu Agendamento',
    emptyCart: 'Sua lista está vazia',
    total: 'Total',
    next: 'Próximo: Seus Dados',
    back: 'Voltar',
    finish: 'Finalizar Agendamento',
    fullName: 'Nome Completo',
    phone: 'WhatsApp',
    instagram: 'Instagram',
    email: 'E-mail',
    birthday: 'Aniversário (Dia/Mês)',
    birthdayPlaceholder: 'DD/MM',
    street: 'Rua/Avenida',
    number: 'Nº/Apto',
    zipCode: 'CEP',
    city: 'Cidade',
    observation: 'Observação',
    orderDetails: 'Detalhes do Agendamento',
    consultPrice: 'A consultar',
    startingAt: 'A partir de',
    consultMessage: 'Obs: Este pedido contém itens com valor "A consultar". O valor final será confirmado após a avaliação.',
    customCakeTitle: 'Personalizar Serviço',
    chooseSides: 'Escolha os Extras',
    excludeIngredients: 'Remover Itens',
    limitReached: 'Limite atingido',
    addToCart: 'Adicionar',
    whatsappOrder: 'Agendamento',
    whatsappData: 'Dados da Cliente',
    whatsappItems: 'Serviços Escolhidos',
    whatsappTotal: 'Total',
    whatsappDate: 'Data',
    whatsappAt: 'às',
    pickupDate: 'Data da Sessão',
    pickupDatePlaceholder: 'DD/MM/AAAA',
    appointmentTime: 'Horário',
    totalDuration: 'Duração Total',
    upsellTitle: 'Deseja adicionar outro serviço?',
    upsellText: 'Aproveite para agendar também outros procedimentos e completar sua experiência da beleza!',
    upsellSkip: 'Seguir apenas com os escolhidos',
    viewDetails: 'Ver detalhes'
  },
  en: {
    cartTitle: 'Your Appointment',
    emptyCart: 'Your list is empty',
    total: 'Total',
    next: 'Next: Your Details',
    back: 'Back',
    finish: 'Finish Appointment',
    fullName: 'Full Name',
    phone: 'PHONE NUMBER',
    instagram: 'Instagram',
    email: 'E-mail',
    birthday: 'Birthday (Month/Day)',
    birthdayPlaceholder: 'MM/DD',
    street: 'Street/Avenue',
    number: 'No./Apt',
    zipCode: 'Zip Code',
    city: 'City',
    observation: 'Observation',
    orderDetails: 'Appointment Details',
    consultPrice: 'On request',
    startingAt: 'Starting at',
    consultMessage: 'Note: This order contains items with "Price on request". The final value will be confirmed after evaluation.',
    customCakeTitle: 'Customize Service',
    chooseSides: 'Choose Extras',
    excludeIngredients: 'Remove Items',
    limitReached: 'Limit reached',
    addToCart: 'Add',
    whatsappOrder: 'Appointment',
    whatsappData: 'Customer Data',
    whatsappItems: 'Selected Services',
    whatsappTotal: 'Total',
    whatsappDate: 'Date',
    whatsappAt: 'at',
    pickupDate: 'Session Date',
    pickupDatePlaceholder: 'MM/DD/YYYY',
    appointmentTime: 'Time',
    totalDuration: 'Total Duration',
    upsellTitle: 'Want to add another service?',
    upsellText: 'Take the opportunity to also schedule other procedures and complete your beauty experience!',
    upsellSkip: 'Continue with selected only',
    viewDetails: 'View details'
  },
  es: {
    cartTitle: 'Tu Cita',
    emptyCart: 'Tu lista está vacía',
    total: 'Total',
    next: 'Siguiente: Tus Datos',
    back: 'Volver',
    finish: 'Finalizar Cita',
    fullName: 'Nombre Completo',
    phone: 'WhatsApp',
    instagram: 'Instagram',
    email: 'Correo electrónico',
    birthday: 'Cumpleaños (Día/Mes)',
    birthdayPlaceholder: 'DD/MM',
    street: 'Calle/Avenida',
    number: 'Nº/Apto',
    zipCode: 'Código Postal',
    city: 'Ciudad',
    observation: 'Observación',
    orderDetails: 'Detalles de la Cita',
    consultPrice: 'A consultar',
    startingAt: 'A partir de',
    customCakeTitle: 'Personalizar Servicio',
    chooseSides: 'Elegir Extras',
    excludeIngredients: 'Eliminar Artículos',
    limitReached: 'Límite alcanzado',
    addToCart: 'Añadir',
    whatsappOrder: 'Cita',
    whatsappData: 'Datos de la Cliente',
    whatsappItems: 'Servicios Seleccionados',
    whatsappTotal: 'Total',
    whatsappDate: 'Fecha',
    whatsappAt: 'a las',
    pickupDate: 'Fecha de la Sesión',
    pickupDatePlaceholder: 'DD/MM/AAAA',
    appointmentTime: 'Hora',
    totalDuration: 'Duración Total',
    consultMessage: 'Hay artículos con valores a consultar. Espere confirmación.',
    upsellTitle: '¿Deseas añadir otro servicio?',
    upsellText: '¡Aprovecha para agendar também outros procedimientos y completar tu experiencia de belleza!',
    upsellSkip: 'Seguir solo con los elegidos',
    viewDetails: 'Ver detalles'
  }
};

export default function Menu({ settings }: { settings: Settings }) {
  const currentLang: string = 'en';
  const t = translations[currentLang as 'en' | 'pt' | 'es'];
  const currencySymbol = settings.currency === 'USD' ? '$' : 'R$';
  const currencyLocale = settings.currency === 'USD' ? 'en-US' : 'pt-BR';
  
  const getContrastColor = (bgColor: string, preferredColor?: string) => {
    if (!bgColor || bgColor === 'transparent') return preferredColor || '#000000';
    
    const getBrightness = (hex: string) => {
      const h = hex.replace('#', '').replace(' ', '');
      if (h.length === 3) {
        const fullHex = h.split('').map(c => c + c).join('');
        const r = parseInt(fullHex.substring(0, 2), 16);
        const g = parseInt(fullHex.substring(2, 4), 16);
        const b = parseInt(fullHex.substring(4, 6), 16);
        return ((r * 299) + (g * 587) + (b * 114)) / 1000;
      }
      if (h.length !== 6) return 0;
      const r = parseInt(h.substring(0, 2), 16);
      const g = parseInt(h.substring(2, 4), 16);
      const b = parseInt(h.substring(4, 6), 16);
      return ((r * 299) + (g * 587) + (b * 114)) / 1000;
    };

    const bgBrightness = getBrightness(bgColor);
    if (!preferredColor) {
      return bgBrightness > 128 ? '#000000' : '#ffffff';
    }
    const textBrightness = getBrightness(preferredColor);
    if (bgBrightness <= 128 && textBrightness <= 128) return '#ffffff';
    return preferredColor;
  };

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [sides, setSides] = useState<Side[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCustomModalOpen, setIsCustomModalOpen] = useState(false);
  const [selectedProductForDetails, setSelectedProductForDetails] = useState<Product | null>(null);
  const [selectedProductForCustom, setSelectedProductForCustom] = useState<Product | null>(null);
  const [mealSelections, setMealSelections] = useState<{
    removals: string[];
    sides: Side[];
  }>({
    removals: [],
    sides: []
  });
  const [anamneseForms, setAnamneseForms] = useState<AnamneseForm[]>([]);
  const [activeAnamneseForm, setActiveAnamneseForm] = useState<AnamneseForm | null>(null);
  const [anamneseAnswers, setAnamneseAnswers] = useState<Record<string, any>>({});
  const [checkoutStep, setCheckoutStep] = useState<'summary' | 'schedule' | 'upsell' | 'anamnese' | 'form'>('summary');
  const [confirmationMethod, setConfirmationMethod] = useState<'whatsapp' | 'sms'>('whatsapp');
  const [allOrders, setAllOrders] = useState<Order[]>([]);
  const [professionals, setProfessionals] = useState<Professional[]>([]);
  const [blacklist, setBlacklist] = useState<BlacklistRecord[]>([]);
  const [selectedProfessionalForDept, setSelectedProfessionalForDept] = useState<Record<string, string>>({});
  const [selectedDepartment, setSelectedDepartment] = useState<'hair' | 'makeup' | 'nails' | 'spa' | 'clinic' | 'aesthetic' | null>(null);
  const [showWelcome, setShowWelcome] = useState(true);
  const [welcomeStep, setWelcomeStep] = useState<'opening' | 'professionals'>('opening');
  const [selectedProfessionalId, setSelectedProfessionalId] = useState<string | null>(null);
  const [orderFinalized, setOrderFinalized] = useState<{message: string, whatsappUrl: string, smsUrl: string} | null>(null);
  const [formData, setFormData] = useState(() => {
    const saved = localStorage.getItem('easyBeauty_customerData');
    const initial = {
      nome: '',
      telefone: '',
      instagram: '',
      endereco: '',
      street: '',
      number: '',
      zipCode: '',
      city: '',
      aniversario: '',
      observacao: '',
      email: '',
      appointmentDate: '',
      appointmentTime: ''
    };
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return { ...initial, ...parsed, appointmentDate: '', appointmentTime: '' };
      } catch (e) {
        return initial;
      }
    }
    return initial;
  });

  useEffect(() => {
    const { nome, telefone, instagram, email, aniversario } = formData;
    localStorage.setItem('easyBeauty_customerData', JSON.stringify({ nome, telefone, instagram, email, aniversario }));
  }, [formData.nome, formData.telefone, formData.instagram, formData.email, formData.aniversario]);

  const [existingCustomers, setExistingCustomers] = useState<any[]>([]);
  const [customerSearch, setCustomerSearch] = useState('');
  const [showCustomerResults, setShowCustomerResults] = useState(false);

  const [horariosExtras, setHorariosExtras] = useState<any[]>([]);

  // Self-Care Treats States
  const [showExperienceSelector, setShowExperienceSelector] = useState(false);
  const [selectedExperience, setSelectedExperience] = useState<any | null>(null);
  const [experienceAnswers, setExperienceAnswers] = useState<Record<string, string>>({});
  const [experienceCustomerName, setExperienceCustomerName] = useState('');
  const [experienceCustomerPhone, setExperienceCustomerPhone] = useState('');
  const [experienceCustomerEmail, setExperienceCustomerEmail] = useState('');
  const [experienceSubmitted, setExperienceSubmitted] = useState<boolean>(false);
  const [isSubmittingExperience, setIsSubmittingExperience] = useState<boolean>(false);

  const [isWaitlistModalOpen, setIsWaitlistModalOpen] = useState(false);
  const [isSavingWaitlist, setIsSavingWaitlist] = useState(false);
  const [waitlistForm, setWaitlistForm] = useState({
    name: '',
    phone: '',
    department: '',
    service: '',
    preferredDate: '',
    preferredPeriod: 'Anytime',
    notes: ''
  });

  useEffect(() => {
    setLoading(true);
    
    const unsubHorariosExtras = onSnapshot(collection(db, 'horarios_extras'), (snapshot) => {
      const fetched = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setHorariosExtras(fetched);
    }, (error) => {
      console.error('Menu: Erro ao carregar horários extras:', error);
    });
    const unsubProducts = onSnapshot(query(collection(db, 'produtos'), orderBy('title')), (snapshot) => {
      const fetchedProducts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
      setProducts(fetchedProducts);
      setLoading(false);
    }, (error) => {
      console.error('Menu: Erro ao carregar produtos:', error);
      setLoading(false);
    });

    const unsubCategories = onSnapshot(query(collection(db, 'categorias'), orderBy('order', 'asc')), (snapshot) => {
      const fetchedCategories = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Category));
      setCategories(fetchedCategories);
    }, (error) => {
      console.error('Menu: Erro ao carregar categorias:', error);
    });

    const unsubSides = onSnapshot(collection(db, 'acompanhamentos'), (snapshot) => {
      const fetchedSides = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Side));
      setSides(fetchedSides);
    }, (error) => {
      console.error('Menu: Erro ao carregar acompanhamentos:', error);
    });

    const unsubAnamnese = onSnapshot(collection(db, 'anamnese_forms'), (snapshot) => {
      const fetchedForms = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as AnamneseForm));
      setAnamneseForms(fetchedForms);
    }, (error) => {
      console.error('Menu: Erro ao carregar anamnese:', error);
    });

    const unsubOrders = onSnapshot(query(collection(db, 'pedidos'), orderBy('createdAt', 'desc')), (snapshot) => {
      const fetchedOrders = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Order));
      setAllOrders(fetchedOrders);
    }, (error) => {
      console.error('Menu: Erro ao carregar pedidos:', error);
    });

    const unsubProfessionals = onSnapshot(query(collection(db, 'profissionais'), orderBy('order', 'asc')), (snapshot) => {
      const fetched = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Professional));
      setProfessionals(fetched);
    }, (error) => {
      console.error('Menu: Erro ao carregar profissionais:', error);
    });

    const unsubBlacklist = onSnapshot(collection(db, 'blacklist'), (snapshot) => {
      const fetched = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as BlacklistRecord));
      setBlacklist(fetched);
    }, (error) => {
      console.error('Menu: Erro ao carregar blacklist:', error);
    });

    return () => {
      unsubProducts();
      unsubCategories();
      unsubSides();
      unsubAnamnese();
      unsubOrders();
      unsubProfessionals();
      unsubBlacklist();
      unsubHorariosExtras();
    };
  }, []);

  useEffect(() => {
    if (formData.appointmentDate && professionals.length > 0) {
      const schedDept = selectedDepartment || cart.find(i => i.department)?.department || '';
      if (!selectedProfessionalForDept[schedDept]) {
        const deptCartProducts = cart
          .filter(item => !schedDept || item.department === schedDept)
          .map(item => products.find(pr => pr.id === item.productId))
          .filter(Boolean);

        const filteredProfs = professionals
          .filter(p => {
            if (p.isActive === false) return false;
            
            if (deptCartProducts.length === 0) {
              return !schedDept || p.departments.includes(schedDept as any);
            }

            // Verify if professional can perform all selected services (if restricted)
            return deptCartProducts.every(prod => {
              if (!prod) return false;
              if (prod.allowedProfessionals && prod.allowedProfessionals.length > 0) {
                return prod.allowedProfessionals.includes(p.id);
              }
              return p.departments && (p.departments.includes('all' as any) || p.departments.includes(prod.department as any));
            });
          })
          .sort((a, b) => {
            const dept = schedDept || '';
            const orderA = a.deptOrder?.[dept] ?? a.order ?? 0;
            const orderB = b.deptOrder?.[dept] ?? b.order ?? 0;
            return orderA - orderB;
          });
        
        if (filteredProfs.length > 0) {
          const preferredProf = selectedProfessionalId && filteredProfs.some(p => p.id === selectedProfessionalId)
            ? selectedProfessionalId
            : filteredProfs[0].id;

          setSelectedProfessionalForDept(prev => ({
            ...prev,
            [schedDept]: preferredProf
          }));
        }
      }
    }
  }, [formData.appointmentDate, selectedDepartment, professionals, selectedProfessionalForDept, cart, products, selectedProfessionalId]);

  const addToCart = (product: Product) => {
    if (product.variations && product.variations.length > 0) {
      setSelectedProductForCustom(product);
      setVariationSelection(null);
      setIsCustomModalOpen(true);
      return;
    }
    if (product.isMeal) {
      setSelectedProductForCustom(product);
      setMealSelections({
        removals: [],
        sides: []
      });
      setIsCustomModalOpen(true);
      return;
    }

    setCart(prev => {
      const existing = prev.find(item => item.productId === product.id && !item.mealOptions && !item.variation);
      if (existing) {
        return prev.map(item => item === existing ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { id: Math.random().toString(36).substr(2, 9), productId: product.id, quantity: 1, department: product.department }];
    });

    if (formData.appointmentDate) {
      setCheckoutStep('schedule');
      setIsModalOpen(true);
    }
  };

  const [variationSelection, setVariationSelection] = useState<{name: string, price: number, duration: number} | null>(null);

  const addMealToCart = () => {
    if (!selectedProductForCustom) return;
    
    setCart(prev => [
      ...prev, 
      { 
        id: Math.random().toString(36).substr(2, 9), 
        productId: selectedProductForCustom.id, 
        quantity: 1,
        variation: variationSelection || undefined,
        mealOptions: selectedProductForCustom.isMeal ? { ...mealSelections } : undefined,
        department: selectedProductForCustom.department
      }
    ]);
    setIsCustomModalOpen(false);
    setSelectedProductForCustom(null);
    setVariationSelection(null);

    if (formData.appointmentDate) {
      setCheckoutStep('schedule');
      setIsModalOpen(true);
    }
  };

  const removeFromCart = (cartItemId: string) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === cartItemId);
      if (existing && existing.quantity > 1) {
        return prev.map(item => item.id === cartItemId ? { ...item, quantity: item.quantity - 1 } : item);
      }
      return prev.filter(item => item.id !== cartItemId);
    });
  };

  const cartItemsCount = cart.reduce((total, item) => total + item.quantity, 0);
    const cartTotal = cart.reduce((total, item) => {
      const product = products.find(p => p.id === item.productId);
      const basePrice = (product?.price && product.price > 0) ? product.price : (product?.oldPrice || 0);
      let itemPrice = basePrice + (item.variation?.price || 0);
      if (item.mealOptions?.sides) {
        itemPrice += item.mealOptions.sides.reduce((sum, s) => sum + s.price, 0);
      }
      return total + itemPrice * item.quantity;
    }, 0);
  
    const cartTotalDuration = cart.reduce((total, item) => {
      const product = products.find(p => p.id === item.productId);
      const baseDuration = product?.duration || 0;
      const variationDuration = item.variation?.duration || 0;
      return total + (baseDuration + variationDuration) * item.quantity;
    }, 0);

  const handleFinalizar = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const hasConsultItems = cart.some(item => products.find(p => p.id === item.productId)?.priceType === 'consult');
    
    const isBlacklisted = blacklist.some(b => 
      b.phone.replace(/\D/g, '') === formData.telefone.replace(/\D/g, '') ||
      (b.email && b.email === formData.email)
    );

    if (isBlacklisted) {
      toast.error(currentLang === 'pt' 
        ? 'Desculpe, não foi possível completar seu agendamento. Favor entrar em contato via WhatsApp.' 
        : 'Sorry, we could not complete your appointment. Please contact us via WhatsApp.'
      );
      return;
    }

    const orderItems = cart.map(item => {
      const product = products.find(p => p.id === item.productId)!;
      const basePrice = (product.price && product.price > 0) ? product.price : (product.oldPrice || 0);
      let itemPrice = basePrice + (item.variation?.price || 0);
      if (item.mealOptions?.sides) {
        itemPrice += item.mealOptions.sides.reduce((sum, s) => sum + s.price, 0);
      }
      const profId = selectedProfessionalForDept[product.department];
      const prof = professionals.find(p => p.id === profId);
      
      return {
        title: item.variation ? `${product.title} (${item.variation.name})` : product.title,
        quantity: item.quantity,
        price: itemPrice,
        priceType: product.priceType || 'fixed',
        duration: (product.duration || 0) + (item.variation?.duration || 0),
        variation: item.variation || null,
        mealOptions: item.mealOptions || null,
        department: product.department,
        appointmentDate: item.appointmentDate || formData.appointmentDate,
        appointmentTime: item.appointmentTime || formData.appointmentTime,
        professionalId: profId || null,
        professionalName: prof?.name || null
      };
    });

    const orderData: Omit<Order, 'id'> = {
      customerName: formData.nome,
      phone: formData.telefone,
      address: `${formData.street}, ${formData.number || 'S/N'} - ${formData.city} (${formData.zipCode})`,
      street: formData.street,
      number: formData.number || '',
      zipCode: formData.zipCode,
      city: formData.city,
      birthday: formData.aniversario || '',
      observation: formData.observacao || '',
      email: formData.email || '',
      appointmentDate: formData.appointmentDate,
      appointmentTime: formData.appointmentTime,
      instagram: formData.instagram,
      status: 'pending',
      items: orderItems,
      total: cartTotal,
      confirmationMethod: confirmationMethod,
      anamneseAnswers: Object.keys(anamneseAnswers).length > 0 ? anamneseAnswers : {},
      createdAt: serverTimestamp(),
      orderLanguage: currentLang
    };

    const loadingToast = toast.loading(currentLang === 'pt' ? 'Processando seu agendamento...' : 'Processing your appointment...');

    try {
      await addDoc(collection(db, 'pedidos'), orderData);
      
      toast.success(currentLang === 'pt' ? 'Dados salvos com sucesso!' : 'Appointment saved successfully!', { id: loadingToast });
      const now = new Date();
      const timeLocale = currentLang === 'en' ? 'en-US' : 'pt-BR';
      const timeStr = now.toLocaleTimeString(timeLocale, { hour: '2-digit', minute: '2-digit' });
      const dateStr = now.toLocaleDateString(timeLocale);

      let message = `*${t.whatsappOrder} - ${settings.brandName || settings.slug}*\n`;
      message += `*${t.whatsappDate}:* ${dateStr} ${t.whatsappAt} ${timeStr}\n\n`;
      
      message += `*--- ${t.whatsappData} ---*\n`;
      message += `*${t.fullName}:* ${formData.nome}\n`;
      message += `*${t.phone}:* ${formData.telefone}\n`;
      if (formData.instagram) message += `*Instagram:* ${formData.instagram.startsWith('@') ? formData.instagram : '@' + formData.instagram}\n`;
      message += `*${t.email}:* ${formData.email}\n`;
      message += `*${t.birthday}:* ${formData.aniversario}\n`;
      
      const uniqueSchedule = Array.from(new Set(orderItems.map(i => `${i.appointmentDate} ${i.appointmentTime}`)));
      if (uniqueSchedule.length === 1) {
        message += `*${t.pickupDate}:* ${formData.appointmentDate}\n`;
        message += `*${t.appointmentTime}:* ${formData.appointmentTime}\n`;
      } else {
        message += `*${t.pickupDate}:* ${currentLang === 'en' ? 'Multiple (see items below)' : 'Vários (ver itens abaixo)'}\n`;
      }
      
      message += `*${t.observation}:* ${formData.observacao || '-'}\n\n`;

      message += `*--- ${t.whatsappItems} ---*\n`;
      orderItems.forEach(item => {
        const durationStr = item.duration ? ` (${formatDuration(item.duration)})` : '';
        const timeInfo = uniqueSchedule.length > 1 ? ` [${item.appointmentTime}]` : '';
        if (item.priceType === 'consult') {
          message += `• ${item.quantity}x ${item.title}${durationStr}${timeInfo} - ${currentLang === 'en' ? '(Price on Request)' : '(Valor a Consultar)'}\n`;
        } else {
          const prefix = item.priceType === 'starting' ? (currentLang === 'en' ? 'Starting at ' : 'A partir de ') : '';
          message += `• ${item.quantity}x ${item.title}${durationStr}${timeInfo} - ${prefix}${currencySymbol} ${(item.price * item.quantity).toFixed(2)}\n`;
        }
        if (item.mealOptions) {
          if (item.mealOptions.removals.length > 0) {
            message += `  (${currentLang === 'en' ? 'Remove' : 'Remover'}: ${item.mealOptions.removals.join(', ')})\n`;
          }
          if (item.mealOptions.sides.length > 0) {
            message += `  (${currentLang === 'en' ? 'Extras' : 'Acompanhamentos'}: ${item.mealOptions.sides.map(s => s.name).join(', ')})\n`;
          }
        }
      });

      message += `\n*${t.whatsappTotal}:* ${currencySymbol} ${cartTotal.toFixed(2)}${hasConsultItems ? (currentLang === 'en' ? ' + (Price on Request)' : ' + (Valores a Consultar)') : ''}\n`;
      
      const formatTimeForOrderDate = (time: string, date: string) => {
        if (!time) return null;
        let [t, period] = time.split(' ');
        if (period) {
          let [h, m] = t.split(':').map(Number);
          if (period === 'PM' && h < 12) h += 12;
          if (period === 'AM' && h === 12) h = 0;
          t = `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
        }
        return new Date(`${date}T${t}:00`);
      };

      const sessionTimes = orderItems.map(item => {
        const start = formatTimeForOrderDate(item.appointmentTime, item.appointmentDate);
        if (!start || isNaN(start.getTime())) return null;
        const end = new Date(start.getTime() + (item.duration || 0) * 60000);
        return { start, end };
      }).filter(Boolean) as {start: Date, end: Date}[];
      
      if (sessionTimes.length > 0) {
        const earliestStart = new Date(Math.min(...sessionTimes.map(s => s.start.getTime())));
        const latestEnd = new Date(Math.max(...sessionTimes.map(s => s.end.getTime())));
        const startStr = earliestStart.toLocaleTimeString(timeLocale, { hour: '2-digit', minute: '2-digit' });
        const endStr = latestEnd.toLocaleTimeString(timeLocale, { hour: '2-digit', minute: '2-digit' });
        message += `*${currentLang === 'en' ? 'Session Time' : currentLang === 'es' ? 'Hora de la Sesión' : 'Horário da Sessão'}:* ${startStr} ${t.whatsappAt} ${endStr}\n`;
      }

      if (cartTotalDuration > 0) {
        message += `*${t.totalDuration}:* ${formatDuration(cartTotalDuration)}\n`;
      }
      
      if (hasConsultItems) {
        message += `\n⚠️ *${t.consultMessage}*\n`;
      }
      
      message += `\n${settings.whatsappClosingMessage || (currentLang === 'en' ? 'Thank you for your order, we will contact you shortly for confirmation!' : 'Obrigada pelo pedido, aguarde que entraremos em contato para confirmação!')}`;

      const encodedMessage = encodeURIComponent(message);
      const countryCodeRaw = settings.whatsappCountryCode?.replace(/\D/g, '') || '1';
      let whatsappNumber = settings.whatsappNumber?.replace(/\D/g, '') || '';
      
      if (whatsappNumber.startsWith(countryCodeRaw)) {
        whatsappNumber = whatsappNumber.slice(countryCodeRaw.length);
      }
      
      const whatsappUrl = `https://wa.me/${countryCodeRaw}${whatsappNumber}?text=${encodedMessage}`;
      const smsUrl = `sms:${countryCodeRaw}${whatsappNumber}${window.navigator.userAgent.match(/iPhone/i) ? '&' : '?'}body=${encodedMessage}`;
      
      setOrderFinalized({ message, whatsappUrl, smsUrl });
      setCart([]);
      setAnamneseAnswers({});
      setCheckoutStep('summary');
      setFormData({ 
        nome: '', 
        telefone: '', 
        endereco: '', 
        street: '',
        number: '',
        zipCode: '',
        city: '',
        aniversario: '', 
        observacao: '', 
        email: '',
        instagram: '',
        appointmentDate: '',
        appointmentTime: ''
      });

      toast.success(currentLang === 'pt' ? 'Dados salvos com sucesso!' : 'Appointment saved successfully!', { id: loadingToast });
    } catch (error) {
      console.error("Error saving order:", error);
      toast.error(currentLang === 'pt' ? 'Erro ao salvar agendamento. Verifique sua conexão.' : 'Error saving appointment. Check your connection.', { id: loadingToast });
    }
  };

  const formatDuration = (minutes: number) => {
    if (!minutes) return '';
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    if (h > 0 && m > 0) return `${h}h ${m}min`;
    if (h > 0) return `${h}h`;
    return `${m}min`;
  };

  if (loading) return null;

  return (
    <div className="flex-grow flex flex-col items-center p-4 w-full overflow-x-hidden">
      <AnimatePresence mode="wait">
        {showWelcome ? (
          experienceSubmitted ? (
            /* SUB-SCREEN: EXPERIENCE SUCCESS */
            <motion.div
              key="exp-success-screen"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="flex-grow flex flex-col items-center justify-center py-10 px-4 text-center w-full max-w-xl mx-auto min-h-[85vh]"
            >
              <div 
                className="w-full rounded-[40px] p-8 sm:p-12 flex flex-col items-center border border-white/10 bg-black/45 backdrop-blur-2xl"
                style={{ boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)' }}
              >
                <div className="w-20 h-20 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center mb-6 shadow-inner">
                  <CheckCircle2 size={40} />
                </div>
                
                <h2 className="text-2.5xl sm:text-3xl font-serif font-black tracking-wide text-white mb-4 uppercase">
                  EVENT REGISTERED!
                </h2>
                
                <p className="text-xs sm:text-sm font-sans text-white/70 max-w-sm mb-8 leading-relaxed">
                  Thank you! Your pre-booking registration for <strong>{selectedExperience?.label}</strong> has been saved. We will contact you soon on WhatsApp to discuss details!
                </p>

                <div className="flex flex-col gap-4 w-full">
                  <button
                    onClick={() => {
                      let text = `Olá! Registrei meu pré-agendamento de evento para *${selectedExperience?.label}*.\n\n`;
                      text += `*Nome:* ${experienceCustomerName}\n`;
                      text += `*Telefone:* ${experienceCustomerPhone}\n`;
                      if (experienceAnswers) {
                        Object.entries(experienceAnswers).forEach(([lbl, vl]) => {
                          let formattedVal = vl;
                          if (vl && /^\d{4}-\d{2}-\d{2}$/.test(vl)) {
                            const [y, m, d] = vl.split('-');
                            formattedVal = `${d}/${m}/${y}`;
                          } else if (vl && /^\d{2}:\d{2}$/.test(vl)) {
                            const [hourStr, minStr] = vl.split(':');
                            const h = parseInt(hourStr, 10);
                            const ampm = h >= 12 ? 'PM' : 'AM';
                            const h12 = h % 12 === 0 ? 12 : h % 12;
                            formattedVal = `${h12}:${minStr} ${ampm} (${vl})`;
                          }
                          text += `*${lbl}:* ${formattedVal}\n`;
                        });
                      }
                      const encoded = encodeURIComponent(text);
                      window.open(`https://wa.me/${settings.whatsappNumber || '55'}${settings.whatsappNumber ? '' : ''}?text=${encoded}`);
                    }}
                    className="w-full py-4.5 px-6 rounded-full font-sans font-black text-xs sm:text-sm uppercase tracking-widest transition-all hover:scale-103 active:scale-97 shadow-xl flex items-center justify-center gap-2 cursor-pointer bg-emerald-500 text-white"
                  >
                    <MessageCircle size={16} /> Contact via WhatsApp
                  </button>

                  <button
                    onClick={() => {
                      setSelectedExperience(null);
                      setExperienceAnswers({});
                      setExperienceSubmitted(false);
                      setShowExperienceSelector(false);
                    }}
                    className="w-full py-4 px-6 rounded-full font-sans font-black text-xs uppercase tracking-widest transition-all hover:bg-white/10 border border-white/20 text-white/90 cursor-pointer"
                  >
                    Return to Professionals
                  </button>
                </div>
              </div>
            </motion.div>
          ) : selectedExperience ? (
            /* SUB-SCREEN: DETAILS AND PRE-BOOKING QUESTIONS */
            <motion.div
              key="exp-details-screen"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="w-full max-w-3xl mx-auto py-8 px-4"
            >
              {/* Back button */}
              <div className="flex justify-start mb-6">
                <button
                  onClick={() => {
                    setSelectedExperience(null);
                    setExperienceAnswers({});
                  }}
                  className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-widest opacity-60 hover:opacity-100 transition-all cursor-pointer text-white animate-fade-in"
                >
                  <ArrowLeft size={12} /> Back to Treats
                </button>
              </div>

              {/* Parallax Header Image */}
              {selectedExperience.image && (
                <div className="w-full h-56 sm:h-80 md:h-[320px] rounded-[32px] overflow-hidden mb-8 shadow-2xl border border-white/10 relative shrink-0">
                  <img
                    src={selectedExperience.image}
                    alt={selectedExperience.label}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/80 to-transparent pointer-events-none" />
                </div>
              )}

              {/* Copy Titles */}
              <div className="text-center space-y-3 mb-10">
                <h1 className="text-2.5xl sm:text-3.5xl md:text-4.5xl font-serif font-black tracking-tight text-white uppercase pl-[0.1em]">
                  {selectedExperience.label}
                </h1>
                {selectedExperience.slogan && (
                  <p className="font-cursive text-[24px] sm:text-[32px] tracking-wide normal-case pl-[0.1em] leading-tight" style={{ color: '#e21d7b' }}>
                    {selectedExperience.slogan}
                  </p>
                )}
                {selectedExperience.description && (
                  <div className="h-[1px] bg-white/20 w-24 mx-auto my-4" />
                )}
                {selectedExperience.description && (
                  <p className="text-sm sm:text-base font-serif italic text-black leading-relaxed max-w-xl mx-auto whitespace-pre-wrap">
                    {selectedExperience.description}
                  </p>
                )}
              </div>

              {/* Questionnaire Form Grid */}
              <form 
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!experienceCustomerName.trim() || !experienceCustomerPhone.trim()) {
                    toast.error('Name & Phone are required');
                    return;
                  }

                  const questions = selectedExperience.questions || [];
                  for (const q of questions) {
                    if (q.required && !experienceAnswers[q.label]?.trim()) {
                      toast.error(`Please answer: ${q.label}`);
                      return;
                    }
                  }

                  setIsSubmittingExperience(true);
                  try {
                    await addDoc(collection(db, 'pedidos'), {
                      customerName: experienceCustomerName,
                      phone: experienceCustomerPhone,
                      email: experienceCustomerEmail,
                      isCustomExperience: true,
                      customExperienceId: selectedExperience.id,
                      customExperienceName: selectedExperience.label,
                      eventAnswers: experienceAnswers,
                      status: 'pending',
                      createdAt: serverTimestamp(),
                      total: 0
                    });

                    setExperienceSubmitted(true);
                    toast.success('Pre-booking submitted successfully!');
                  } catch (err) {
                    console.error(err);
                    toast.error('Failed to submit pre-booking. Please try again.');
                  } finally {
                    setIsSubmittingExperience(false);
                  }
                }} 
                className="space-y-8 bg-black/45 border border-white/10 p-6 sm:p-12 pr-6 pl-6 rounded-[32px] sm:rounded-[44px] backdrop-blur-xl relative shadow-2xl"
              >
                <h3 className="text-lg sm:text-xl font-serif font-bold text-white border-b border-white/10 pb-3 flex items-center gap-2 uppercase tracking-wide">
                  <Sparkles size={18} style={{ color: settings.primaryColor }} /> Pre-booking Registration
                </h3>

                <div className="space-y-6">
                  {/* Dynamic Fields */}
                  {(selectedExperience.questions || []).map((q: any) => {
                    const optionsList = q.options ? q.options.split(',').map((o: string) => o.trim()) : [];
                    return (
                      <div key={q.id} className="space-y-2 flex flex-col text-left">
                        <label className="text-[11px] font-sans font-black tracking-wider text-white/55 uppercase flex items-center gap-1.5 pl-1">
                          {q.label} {q.required && <span className="text-rose-500 text-sm">*</span>}
                        </label>

                        {q.type === 'textarea' ? (
                          <textarea
                            rows={3}
                            required={q.required}
                            value={experienceAnswers[q.label] || ''}
                            onChange={e => setExperienceAnswers({ ...experienceAnswers, [q.label]: e.target.value })}
                            className="w-full p-3.5 bg-white/5 border border-white/10 text-white rounded-xl focus:outline-none focus:border-white/40 text-sm transition-colors"
                          />
                        ) : q.type === 'date' ? (
                          <input
                            type="date"
                            required={q.required}
                            value={experienceAnswers[q.label] || ''}
                            onChange={e => setExperienceAnswers({ ...experienceAnswers, [q.label]: e.target.value })}
                            className="w-full p-3.5 bg-[#1c1917]/95 border border-white/10 text-white rounded-xl focus:outline-none focus:border-white/40 text-sm transition-colors"
                            style={{ colorScheme: 'dark' }}
                          />
                        ) : q.type === 'time' ? (
                          <input
                            type="time"
                            required={q.required}
                            value={experienceAnswers[q.label] || ''}
                            onChange={e => setExperienceAnswers({ ...experienceAnswers, [q.label]: e.target.value })}
                            className="w-full p-3.5 bg-[#1c1917]/95 border border-white/10 text-white rounded-xl focus:outline-none focus:border-white/40 text-sm transition-colors"
                            style={{ colorScheme: 'dark' }}
                          />
                        ) : q.type === 'select' ? (
                          <select
                            required={q.required}
                            value={experienceAnswers[q.label] || ''}
                            onChange={e => setExperienceAnswers({ ...experienceAnswers, [q.label]: e.target.value })}
                            className="w-full p-3.5 bg-black/75 border border-white/10 text-white rounded-xl focus:outline-none focus:border-white/40 text-sm transition-colors cursor-pointer"
                          >
                            <option value="">Select an option...</option>
                            {optionsList.map((opt: string) => (
                              <option key={opt} value={opt} className="bg-neutral-900 text-white">
                                {opt}
                              </option>
                            ))}
                          </select>
                        ) : q.type === 'choice' ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                            {optionsList.map((opt: string) => {
                              const isSelected = experienceAnswers[q.label] === opt;
                              return (
                                <button
                                  type="button"
                                  key={opt}
                                  onClick={() => setExperienceAnswers({ ...experienceAnswers, [q.label]: opt })}
                                  className={cn(
                                    "p-3.5 rounded-xl border text-xs sm:text-sm font-semibold transition-all text-left flex items-center justify-between cursor-pointer",
                                    isSelected 
                                      ? "text-white border-white bg-white/10" 
                                      : "border-white/10 hover:border-white/20 bg-white/5 text-white/80"
                                  )}
                                >
                                  <span>{opt}</span>
                                  <div className={cn("w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ml-2", isSelected ? "border-white" : "border-white/30")}>
                                    {isSelected && <div className="w-2 h-2 rounded-full bg-white animate-fade-in" />}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <input
                            type="text"
                            required={q.required}
                            value={experienceAnswers[q.label] || ''}
                            onChange={e => setExperienceAnswers({ ...experienceAnswers, [q.label]: e.target.value })}
                            className="w-full p-3.5 bg-white/5 border border-white/10 text-white rounded-xl focus:outline-none focus:border-white/40 text-sm transition-colors"
                          />
                        )}
                      </div>
                    );
                  })}

                  <div className="h-[1px] bg-white/10 my-8" />

                  {/* Contact Info */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-left">
                    <div className="space-y-2">
                      <label className="text-[11px] font-sans font-black tracking-wider text-white/55 uppercase pl-1">
                        YOUR FULL NAME <span className="text-rose-500 text-sm">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={experienceCustomerName}
                        onChange={e => setExperienceCustomerName(e.target.value)}
                        placeholder="John Doe"
                        className="w-full p-3.5 bg-white/5 border border-white/10 text-white rounded-xl focus:outline-none focus:border-white/40 text-sm border-gray-400"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-[11px] font-sans font-black tracking-wider text-white/55 uppercase pl-1">
                        YOUR SMARTPHONE NUMBER <span className="text-rose-500 text-sm">*</span>
                      </label>
                      <input
                        type="tel"
                        required
                        value={experienceCustomerPhone}
                        onChange={e => {
                          let val = e.target.value.replace(/\D/g, '');
                          if (val.length > 10) val = val.slice(0, 10);
                          let formatted = '';
                          if (val.length > 6) {
                            formatted = `(${val.slice(0, 3)}) ${val.slice(3, 6)}-${val.slice(6)}`;
                          } else if (val.length > 3) {
                            formatted = `(${val.slice(0, 3)}) ${val.slice(3)}`;
                          } else if (val.length > 0) {
                            formatted = `(${val}`;
                          }
                          setExperienceCustomerPhone(formatted);
                        }}
                        placeholder="(999) 999-9999"
                        className="w-full p-3.5 bg-white/5 border border-white/10 text-white rounded-xl focus:outline-none focus:border-white/40 text-sm"
                      />
                    </div>

                    <div className="space-y-2 sm:col-span-2">
                      <label className="text-[11px] font-sans font-black tracking-wider text-white/55 uppercase pl-1">
                        YOUR EMAIL ADDRESS (OPTIONAL)
                      </label>
                      <input
                        type="email"
                        value={experienceCustomerEmail}
                        onChange={e => setExperienceCustomerEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full p-3.5 bg-white/5 border border-white/10 text-white rounded-xl focus:outline-none focus:border-white/40 text-sm"
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-6">
                  <button
                    type="submit"
                    disabled={isSubmittingExperience}
                    className="w-full py-4.5 px-6 rounded-full font-sans font-black text-xs sm:text-sm uppercase tracking-widest transition-all hover:scale-103 active:scale-97 shadow-xl flex items-center justify-center gap-2 cursor-pointer text-white disabled:opacity-40"
                    style={{ backgroundColor: settings.primaryColor }}
                  >
                    {isSubmittingExperience ? (
                      <>
                        <Loader2 className="animate-spin" size={16} /> SUBMITTING...
                      </>
                    ) : (
                      <>
                        PRE-AGENDAR <ArrowRight size={16} />
                      </>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          ) : showExperienceSelector ? (
            /* SUB-SCREEN: EXPERIENCE HUB CHOICES */
            <motion.div
              key="exp-choice-screen"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-grow flex flex-col items-center justify-start pt-16 sm:pt-24 pb-8 p-4 text-center w-full max-w-6xl mx-auto min-h-[85vh]"
            >
              <div className="h-4 sm:h-8" />
              {/* Back button */}
              <div className="w-full max-w-md flex justify-start mb-6">
                <button
                  onClick={() => setShowExperienceSelector(false)}
                  className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-widest opacity-60 hover:opacity-100 transition-all cursor-pointer text-white"
                >
                  <ArrowLeft size={12} /> Return
                </button>
              </div>

              {/* Title and Slogan */}
              <h1 className="text-2.5xl sm:text-3.5xl md:text-4.5xl font-serif font-black tracking-tight text-white uppercase mb-3 pl-[0.1em]">
                {settings.selfCareTitle || 'Choose Your Nourishment Path'}
              </h1>
              <p className="font-cursive text-[24px] sm:text-[32px] tracking-wide mb-8 pl-[0.1em] normal-case leading-none" style={{ color: '#e21d7b' }}>
                {settings.selfCareSlogan || 'Tune into what your body needs right now'}
              </p>

              <div className="flex flex-col gap-3.5 sm:gap-4 w-full max-w-lg mx-auto">
                {(settings.selfCareExperiences || []).map((exp: any) => (
                  <button
                    key={exp.id}
                    onClick={() => {
                      setSelectedExperience(exp);
                      setExperienceAnswers({});
                    }}
                    className="w-full flex flex-row items-center justify-between p-4 sm:p-5 rounded-[22px] sm:rounded-[28px] border border-white/11 bg-black/70 hover:bg-black/80 backdrop-blur-2xl text-left shadow-2xl transition-all hover:scale-[1.02] active:scale-[0.98] group cursor-pointer"
                  >
                    {/* Left corner: Written part / Slogan & Title */}
                    <div className="flex flex-col items-start text-left flex-grow mr-4">
                      <h3 className="text-sm sm:text-base font-serif font-bold tracking-wide text-white uppercase leading-tight group-hover:underline">
                        {exp.label}
                      </h3>
                      {exp.slogan && (
                        <p
                          className="font-cursive text-[18px] sm:text-[23px] tracking-wide mt-1.5 leading-none font-normal italic"
                          style={{ color: "#e21d7b" }}
                        >
                          {exp.slogan}
                        </p>
                      )}
                    </div>

                    {/* Right corner: Image */}
                    <div className="w-18 h-18 sm:w-22 sm:h-22 rounded-[14px] sm:rounded-[18px] overflow-hidden shadow-inner border border-white/10 relative shrink-0">
                      {exp.image ? (
                        <img
                          src={exp.image}
                          alt={exp.label}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="w-full h-full bg-neutral-900 flex items-center justify-center">
                          <Sparkles
                            className="opacity-25 text-white/50"
                            size={20}
                          />
                        </div>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </motion.div>
          ) : welcomeStep === 'opening' ? (
            /* SCREEN 1: OPENING / SPLASH SCREEN */
            <motion.div
              key="opening-screen"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="flex-grow flex flex-col items-center justify-center py-8 px-4 text-center w-full max-w-lg mx-auto min-h-[90vh]"
            >
              <div 
                className="w-full rounded-[40px] sm:rounded-[52px] p-8 sm:p-14 flex flex-col items-center border border-white/15 bg-black/45 backdrop-blur-2xl"
                style={{
                  boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)'
                }}
              >
                {/* Top Spacing & Logo */}
                <div className="flex flex-col items-center w-full">
                  <div className="w-32 h-32 sm:w-38 sm:h-38 rounded-full bg-white p-1.5 shadow-2xl mb-8 overflow-hidden flex items-center justify-center border-4 border-white/90">
                    <img 
                      src={settings.openingImage || settings.logo || DEFAULT_LOGO} 
                      alt="Logo" 
                      className="w-full h-full object-cover rounded-full" 
                      referrerPolicy="no-referrer" 
                    />
                  </div>

                  {/* Brand Name row above the phrase */}
                  <h1 className="text-2xl sm:text-3xl font-serif font-black tracking-[0.05em] pl-[0.05em] leading-tight mb-4 uppercase text-white">
                    {settings.brandName || 'DN BEAUTY STUDIO'}
                  </h1>

                  {/* Smaller phrase / custom title - Shrunk & whitespace-nowrap to fit exactly on a single line */}
                  <p className="text-[10px] sm:text-xs font-sans font-bold tracking-[0.14em] leading-snug mb-5 uppercase text-white/90 whitespace-nowrap overflow-visible">
                    {settings.openingTitle || 'BEAUTY IS CARE, SCIENCE & SELF-LOVE'}
                  </p>
                  
                  {/* Divider Line like Image 2 */}
                  <div className="flex items-center justify-center gap-3 my-6 w-full">
                    <div className="h-[1px] bg-white/20 w-14" />
                    <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: settings.primaryColor || '#ffffff' }} />
                    <div className="h-[1px] bg-white/20 w-14" />
                  </div>

                  <p className="text-sm sm:text-base font-sans font-bold tracking-[0.15em] uppercase italic leading-relaxed text-white/80 mb-5">
                    {settings.openingLine1 || settings.slogan || 'Estética Avançada'}
                  </p>

                  <p className="text-sm sm:text-base font-serif italic max-w-[310px] leading-relaxed mt-2 text-white/70">
                    {settings.openingDesc || settings.welcomeSlogan || 'O cuidado que você merece, com as melhores profissionais.'}
                  </p>
                </div>

                {/* Call To Action Button & Footer */}
                <div className="w-full mt-10 space-y-8">
                  <button
                    onClick={() => setWelcomeStep('professionals')}
                    className="w-full py-4.5 px-6 rounded-full font-sans font-black text-xs sm:text-sm uppercase tracking-widest transition-all hover:scale-105 active:scale-95 shadow-xl flex items-center justify-center gap-2 cursor-pointer"
                    style={{ backgroundColor: settings.primaryColor, color: getContrastColor(settings.primaryColor) }}
                  >
                    {settings.openingButtonText || 'AGENDAR EXPERIÊNCIA'}
                    <ArrowRight size={16} />
                  </button>

                  <p className="text-[11px] sm:text-[13px] font-sans tracking-[0.14em] uppercase font-medium text-white/80 mt-4 leading-relaxed">
                    {settings.openingFooter || 'WE COMBINE BEAUTY, HEALTH AND CONFIDENCE IN ONE PLACE.'}
                  </p>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="professionals-screen"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-grow flex flex-col items-center justify-center pt-8 pb-8 px-1 sm:p-4 text-center w-full max-w-6xl mx-auto"
            >
              {/* Back to Opening button */}
              <div className="w-full max-w-md flex justify-start mb-6">
                <button 
                  onClick={() => setWelcomeStep('opening')}
                  className="flex items-center gap-1.5 text-[9px] font-mono font-bold uppercase tracking-widest opacity-40 hover:opacity-100 transition-all cursor-pointer"
                  style={{ color: settings.textColor || '#000000' }}
                >
                  <ArrowLeft size={12} /> {t.back}
                </button>
              </div>

              <div className="w-32 h-32 sm:w-36 sm:h-36 rounded-full bg-white p-1 shadow-lg mb-4 overflow-hidden flex items-center justify-center border-2 border-white">
                <img src={settings.logo || DEFAULT_LOGO} alt="Logo" className="w-full h-full object-cover rounded-full" referrerPolicy="no-referrer" />
              </div>

              {/* Brand Name below the circular logo - Larger font size & wider spacing */}
              <h1 className="text-xl sm:text-2xl font-serif font-black tracking-[0.05em] pl-[0.05em] mb-2 uppercase" style={{ color: settings.primaryColor }}>
                {settings.brandName || 'DN BEAUTY STUDIO'}
              </h1>

              {/* Slogan removed as requested: "aqui nao precisa dessa parte do slogan. mantem so o outro q ja estava aqui" */}
              <p className="text-[10px] sm:text-xs font-sans font-bold tracking-widest mb-10 uppercase opacity-55" style={{ color: settings.textColor || '#000000' }}>
                {settings.welcomeSlogan || 'Escolha sua experiência de beleza:'}
              </p>

              <div className={cn(
                "grid w-full px-0 sm:px-4 justify-center items-stretch mx-auto",
                professionals.filter(p => p.isActive !== false).length <= 1 
                  ? "grid-cols-1 max-w-[400px] gap-6" 
                  : professionals.filter(p => p.isActive !== false).length === 2 
                    ? "grid-cols-2 max-w-4xl gap-2.5 sm:gap-8" 
                    : "grid-cols-3 max-w-[1240px] gap-1.5 sm:gap-6"
              )}>
                {professionals.filter(p => p.isActive !== false).map((prof) => (
                  <button 
                    key={prof.id}
                    onClick={() => {
                      setSelectedProfessionalId(prof.id);
                      // Auto-fill selectedProfessionalForDept for all her departments
                      const updatedDepts = { ...selectedProfessionalForDept };
                      prof.departments.forEach(dept => {
                        updatedDepts[dept] = prof.id;
                      });
                      setSelectedProfessionalForDept(updatedDepts);
                      
                      setSelectedDepartment(undefined);
                      setShowWelcome(false);
                    }}
                    className="w-full flex flex-col items-center p-2.5 sm:p-7 pb-4 sm:pb-9 rounded-[18px] sm:rounded-[36px] border border-white/11 bg-black/45 hover:bg-black/55 backdrop-blur-2xl text-center shadow-2xl transition-all hover:scale-103 active:scale-97 group cursor-pointer"
                  >
                    {/* Professional card taller rectangle image layout */}
                    <div className="w-full aspect-[5.18/5.8] rounded-[10px] sm:rounded-[24px] overflow-hidden mb-2.5 sm:mb-5 shadow-inner border border-white/10 shrink-0">
                      <img 
                        src={prof.avatar || settings.logo || DEFAULT_LOGO} 
                        alt={prof.name} 
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" 
                        referrerPolicy="no-referrer" 
                      />
                    </div>
                    
                    {/* Name inside the card */}
                    <h3 className="text-[10px] sm:text-base font-serif font-black tracking-[0.1em] pl-[0.12em] text-white uppercase mb-1 sm:mb-2 leading-tight">
                      {prof.name}
                    </h3>
                    
                    {/* Optional short description / specialty phrase */}
                    {prof.description && (
                      <p className="text-[9px] sm:text-xs font-sans font-medium text-white/75 leading-relaxed max-w-[240px] mt-1 sm:mt-2 line-clamp-3 sm:line-clamp-4">
                        {prof.description}
                      </p>
                    )}
                  </button>
                ))}
              </div>

              {settings.selfCareEnabled && (
                <div className="w-full max-w-sm sm:max-w-md mx-auto mt-12 px-4 shrink-0 pb-4 z-10">
                  <button
                    onClick={() => {
                      setShowExperienceSelector(true);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="w-full py-3.5 px-6 rounded-full font-cursive text-[28px] sm:text-[34px] normal-case tracking-wide leading-none transition-all hover:scale-105 active:scale-95 shadow-2xl flex items-center justify-center cursor-pointer text-white"
                    style={{ backgroundColor: settings.primaryColor }}
                  >
                    {settings.selfCareButtonText || 'The Self-Care Treat'}
                  </button>
                </div>
              )}
            </motion.div>
          )
        ) : (
          <motion.div
            key="menu"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full flex flex-col items-center pb-32"
          >
            {/* Botão Back Discreto + Language Switcher (100% robust/responsive row) */}
            <div className="w-full max-w-2xl px-4 flex justify-between items-center -mb-8 z-20">
              <button 
                onClick={() => { 
                  setShowWelcome(true); 
                  setWelcomeStep('professionals');
                  setSelectedProfessionalId(null);
                  setSelectedDepartment(undefined);
                }}
                className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest opacity-55 hover:opacity-100 transition-all cursor-pointer"
                style={{ color: settings.textColor || '#000000' }}
              >
                <ArrowLeft size={14} /> {t.back}
              </button>

              <div />
            </div>

            {/* Active Professional Picture or Logo */}
            <div className="mt-8 mb-4 relative flex flex-col items-center">
              <div className="w-[150px] h-[150px] sm:w-[195px] sm:h-[195px] rounded-full bg-white p-1 shadow-2xl overflow-hidden flex items-center justify-center border-4 border-white">
                <img 
                  src={professionals.find(p => p.id === selectedProfessionalId)?.avatar || settings.logo || DEFAULT_LOGO} 
                  alt={professionals.find(p => p.id === selectedProfessionalId)?.name || 'Selected Professional'} 
                  className="w-full h-full object-cover rounded-full"
                  referrerPolicy="no-referrer"
                />
              </div>
            </div>

            <h1 className="text-2xl sm:text-3xl font-serif font-black mb-1.5 text-center tracking-[0.05em] pl-[0.05em] whitespace-pre-wrap" style={{ color: settings.primaryColor }}>
              {selectedProfessionalId ? (professionals.find(p => p.id === selectedProfessionalId)?.name || settings.brandName || 'DN BEAUTY STUDIO') : (settings.brandName || 'DN BEAUTY STUDIO')}
            </h1>
            <p className="text-xs sm:text-sm font-bold tracking-widest uppercase opacity-65 mb-6 text-center whitespace-pre-wrap" style={{ color: settings.textColor || '#000000' }}>
              {selectedDepartment === 'hair' ? (settings.hairSlogan || settings.slogan) : 
               selectedDepartment === 'makeup' ? (settings.makeupSlogan || settings.slogan) : 
               selectedDepartment === 'nails' ? (settings.nailsSlogan || settings.slogan) : 
               (settings.slogan || 'Estética Avançada')
              }
            </p>

            {/* Active Professional Specific Custom Notes (rendered as beautiful star-bullet points in a glass box) */}
            {selectedProfessionalId && (() => {
              const activeProf = professionals.find(p => p.id === selectedProfessionalId);
              if (!activeProf || !activeProf.customNotes) return null;
              
              // Split by new line, filter out empty lines
              const notesLines = activeProf.customNotes.split('\n').map(line => line.trim()).filter(line => line.length > 0);
              if (notesLines.length === 0) return null;

              return (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="w-full max-w-2xl glass p-6 sm:p-8 rounded-[32px] mb-8 border border-white/40 shadow-xl relative overflow-hidden"
                >
                  <div className="flex flex-col gap-4 text-left text-sm sm:text-base font-bold leading-relaxed" style={{ color: settings.textColor || '#000000' }}>
                    {notesLines.map((line, idx) => (
                      <div key={idx} className="flex items-start gap-3">
                        <span className="text-amber-500 shrink-0 text-base mt-0.5">✦</span>
                        <span className="opacity-90">{line}</span>
                      </div>
                    ))}
                  </div>
                </motion.div>
              );
            })()}

            {settings.customMessageCardTitle && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="w-full max-w-2xl glass p-8 rounded-[40px] mb-12 space-y-4 border border-white/40 shadow-2xl relative overflow-hidden group"
              >
                <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity">
                  <Sparkles size={120} />
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center backdrop-blur-md">
                    <MessageSquare size={24} style={{ color: settings.primaryColor }} />
                  </div>
                  <div>
                    <h3 className="text-xl font-serif font-black tracking-tight" style={{ color: settings.primaryColor }}>
                      {settings.customMessageCardTitle}
                    </h3>
                    <p className="text-[10px] font-bold uppercase tracking-widest opacity-40">Special Notice</p>
                  </div>
                </div>
                <div className="text-sm font-medium leading-relaxed opacity-70 whitespace-pre-wrap">
                  {settings.customMessageCardText}
                </div>
                {settings.customMessageCardUrl && (
                  <a 
                    href={settings.customMessageCardUrl.startsWith('http') ? settings.customMessageCardUrl : `https://${settings.customMessageCardUrl}`} 
                    target="_blank" 
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest transition-all hover:scale-105 active:scale-95 shadow-lg"
                    style={{ backgroundColor: settings.primaryColor, color: getContrastColor(settings.primaryColor) }}
                  >
                    LEARN MORE <ArrowRight size={14} />
                  </a>
                )}
              </motion.div>
            )}

      <div className="w-full max-w-2xl px-4 sm:px-6 space-y-12">
        {categories.length > 0 ? (
          categories.map((category) => {
            const categoryProducts = products.filter(p => {
              const matchesCategory = p.categoryId === category.id && p.isActive !== false;
              if (!matchesCategory) return false;
              
              if (selectedDepartment && p.department !== selectedDepartment) return false;
              
              if (selectedProfessionalId) {
                const prof = professionals.find(pr => pr.id === selectedProfessionalId);
                if (prof) {
                  const allowedByList = p.allowedProfessionals && p.allowedProfessionals.length > 0
                    ? p.allowedProfessionals.includes(selectedProfessionalId)
                    : prof.departments?.includes(p.department as any);
                  
                  if (!allowedByList) return false;
                }
              }
              return true;
            });
            if (categoryProducts.length === 0) return null;

            return (
              <div key={category.id} className="space-y-6">
                <div className="border-b border-white/20 pb-2">
                  <h2 className="text-2xl font-serif font-bold italic" style={{ color: settings.primaryColor }}>
                    {category.title}
                  </h2>
                </div>
                <div className="space-y-4">
                  {categoryProducts.map((product) => (
                    <motion.div 
                      key={product.id}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      className="glass rounded-2xl p-4 flex gap-4 items-center w-full"
                    >
                      <div className="w-24 h-24 rounded-xl overflow-hidden flex-shrink-0 bg-white/50 cursor-pointer" onClick={() => setSelectedProductForDetails(product)}>
                        <img src={product.image} alt={product.title} className="w-full h-full object-cover" />
                      </div>
                      <div className="flex-grow min-w-0" style={{ color: settings.textColor || '#000000' }}>
                        <div className="flex justify-between items-start cursor-pointer gap-2" onClick={() => setSelectedProductForDetails(product)}>
                          <h3 className="text-lg sm:text-xl font-serif font-bold mb-1 break-words pb-0.5 leading-tight" style={{ color: settings.textColor || '#000000' }}>{product.title}</h3>
                          {product.duration && <span className="text-[10px] opacity-40 font-bold shrink-0 mt-1">{formatDuration(product.duration)}</span>}
                        </div>
                        <p className="text-sm line-clamp-2 mb-2 cursor-pointer opacity-80" style={{ color: settings.textColor || '#000000' }} onClick={() => setSelectedProductForDetails(product)}>{product.description}</p>
                        <div className="flex justify-between items-end mt-3 gap-2">
                          <button onClick={() => setSelectedProductForDetails(product)} className="text-[10px] font-bold uppercase tracking-wider underline text-black hover:opacity-75 self-center pb-1">{t.viewDetails}</button>
                          
                          <div className="flex items-center gap-3">
                            <div className="flex flex-col items-end">
                              {product.priceType !== 'consult' && Number(product.price) > 0 && Number(product.oldPrice) > 0 && (
                                <span className="text-xs line-through opacity-40">
                                  {currencySymbol} {Number(product.oldPrice).toFixed(2)}
                                </span>
                              )}
                              <p className="text-base sm:text-lg font-bold leading-none mb-1" style={{ color: settings.primaryColor }}>
                                {product.priceType === 'consult' ? t.consultPrice : 
                                 `${product.priceType === 'starting' ? t.startingAt + ' ' : ''}${currencySymbol} ${(Number(product.price) > 0 ? Number(product.price) : (Number(product.oldPrice) || 0)).toFixed(2)}`}
                              </p>
                            </div>

                            <div className="flex items-center gap-1.5 bg-black/[0.03] rounded-full p-1 border border-black/[0.05] shrink-0">
                              {cart.filter(item => item.productId === product.id).length > 0 ? (
                                <>
                                  <button 
                                    onClick={() => {
                                      const item = cart.find(i => i.productId === product.id);
                                      if (item) removeFromCart(item.id);
                                    }}
                                    className="p-1 rounded-full bg-white shadow-sm hover:scale-105 active:scale-95 transition-transform"
                                    style={{ color: '#000000' }}
                                  >
                                    <Minus size={14} style={{ color: '#000000' }} />
                                  </button>
                                  <span className="font-sans font-extrabold text-xs px-1.5 text-black">
                                    {cart.filter(item => item.productId === product.id).reduce((sum, item) => sum + item.quantity, 0)}
                                  </span>
                                  <button 
                                    onClick={() => addToCart(product)}
                                    className="p-1 rounded-full shadow-sm hover:scale-105 active:scale-95 transition-transform"
                                    style={{ backgroundColor: settings.primaryColor, color: getContrastColor(settings.primaryColor) }}
                                  >
                                    <Plus size={14} />
                                  </button>
                                </>
                              ) : (
                                <button 
                                  onClick={() => addToCart(product)}
                                  className="px-3 py-1.5 text-[9px] font-black uppercase tracking-wider rounded-full hover:scale-105 active:scale-95 transition-all cursor-pointer flex items-center gap-1"
                                  style={{ backgroundColor: settings.primaryColor, color: getContrastColor(settings.primaryColor) }}
                                >
                                  <Plus size={10} /> {t.addToCart}
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            );
          })
        ) : (
          <div className="text-center p-12 opacity-60 glass rounded-2xl">
            {currentLang === 'en' ? 'No products found.' : 'Nenhum produto encontrado.'}
          </div>
        )}
      </div>

      <AnimatePresence>
        {cartItemsCount > 0 && (
          <motion.div 
            initial={{ y: 100 }}
            animate={{ y: 0 }}
            exit={{ y: 100 }}
            className="fixed bottom-6 left-4 right-4 max-w-2xl mx-auto z-40"
          >
            <button 
              onClick={() => setIsModalOpen(true)}
              className="w-full h-16 rounded-2xl shadow-2xl flex items-center justify-between px-6 font-bold text-lg transition-transform active:scale-95"
              style={{ backgroundColor: settings.primaryColor, color: getContrastColor(settings.primaryColor) }}
            >
              <div className="flex items-center gap-3">
                <ShoppingBag size={24} />
                <span>{t.cartTitle}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="bg-white/20 px-2 py-1 rounded-lg text-sm">{cartItemsCount} {currentLang === 'pt' ? 'itens' : 'items'}</span>
                <span>{currencySymbol} {cartTotal.toFixed(2)}</span>
              </div>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                if (!orderFinalized) {
                  setIsModalOpen(false);
                  setCheckoutStep('summary');
                }
              }}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-lg glass rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] border border-white/40 shadow-black/20"
            >
              {orderFinalized ? (
                <div className="p-8 text-center space-y-6 overflow-y-auto">
                  <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
                    <CheckCircle2 size={40} />
                  </div>
                  <h2 className="text-3xl font-serif font-bold text-black leading-tight">
                    {currentLang === 'pt' ? 'Agendamento Realizado!' : 'Appointment Confirmed!'}
                  </h2>
                  <p className="text-gray-600 max-w-sm mx-auto text-sm leading-relaxed">
                    {currentLang === 'pt' 
                      ? 'Seu agendamento foi salvo. Para garantir sua vaga, envie agora a confirmação pelo WhatsApp ou por SMS.' 
                      : 'Your appointment is saved. To secure your spot, please send details via WhatsApp or SMS now.'}
                  </p>

                  <div className="grid grid-cols-1 gap-4 pt-4">
                    <a 
                      href={orderFinalized.whatsappUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-center gap-3 bg-[#25D366] text-white py-4 rounded-2xl font-black hover:scale-[1.02] transition-all shadow-lg text-sm uppercase tracking-widest"
                    >
                      <MessageCircle size={20} fill="currentColor" /> {currentLang === 'pt' ? 'Enviar WhatsApp' : 'Send WhatsApp'}
                    </a>
                    <a 
                      href={orderFinalized.smsUrl}
                      className="flex items-center justify-center gap-3 bg-[#007AFF] text-white py-4 rounded-2xl font-black hover:scale-[1.02] transition-all shadow-lg text-sm uppercase tracking-widest"
                    >
                      <MessageSquare size={20} /> {currentLang === 'pt' ? 'Enviar por SMS' : 'Send via SMS'}
                    </a>
                  </div>

                  <button 
                    onClick={() => {
                      setIsModalOpen(false);
                      setOrderFinalized(null);
                    }}
                    className="text-black/40 text-[10px] font-black uppercase tracking-widest hover:text-black transition-colors pt-4 block w-full"
                  >
                    {currentLang === 'pt' ? 'Fechar e Voltar' : 'Close and Back'}
                  </button>
                </div>
              ) : (
                <div className="flex-1 flex flex-col h-full overflow-hidden">
                  <div className="p-6 border-b border-gray-200 flex items-center justify-between">
                    <h2 className="text-2xl font-serif font-bold" style={{ color: '#000000' }}>
                      {checkoutStep === 'summary' ? t.cartTitle : t.finish}
                    </h2>
                    <button 
                      onClick={() => {
                        setIsModalOpen(false);
                        setCheckoutStep('summary');
                      }} 
                      className="p-2 hover:bg-gray-100 rounded-full"
                      style={{ color: '#000000' }}
                    >
                      <X size={24} />
                    </button>
                  </div>
              
              <div className="p-6 overflow-y-auto">
                {checkoutStep === 'summary' ? (
                  <div className="space-y-6">
                    <div className="space-y-4">
                      {(() => {
                        const hasScheduledItems = cart.some(i => i.appointmentTime);
                        return cart.map((item) => {
                          const product = products.find(p => p.id === item.productId);
                          if (!product) return null;
                          return (
                            <div key={item.id} className="flex flex-col gap-2 bg-white/40 p-3 rounded-2xl border border-white/20">
                              <div className="flex items-center gap-4">
                                <img src={product.image} alt={product.title} className="w-12 h-12 rounded-lg object-cover" />
                                <div className="flex-grow">
                                  <div className="flex justify-between items-start">
                                    <h4 className="font-bold text-sm" style={{ color: '#000000' }}>{product.title}</h4>
                                    {product.duration && <span className="text-[10px] opacity-40">{formatDuration(product.duration)}</span>}
                                  </div>
                                  {item.mealOptions && (
                                    <div className="text-[10px] leading-tight" style={{ color: 'rgba(0, 0, 0, 0.6)' }}>
                                      {item.mealOptions.removals.length > 0 && `${t.excludeIngredients}: ${item.mealOptions.removals.join(', ')}`}
                                      {item.mealOptions.removals.length > 0 && item.mealOptions.sides.length > 0 && ' • '}
                                      {item.mealOptions.sides.length > 0 && `${t.chooseSides}: ${item.mealOptions.sides.map(s => s.name).join(', ')}`}
                                    </div>
                                  )}
                                  <div className="flex justify-between items-end mt-1">
                                    {hasScheduledItems ? (
                                      <span className="text-[10px] font-bold text-pink-600 uppercase tracking-wider">{item.appointmentTime || (currentLang === 'en' ? 'Pending Time' : 'Horário Pendente')}</span>
                                    ) : (
                                      <div />
                                    )}
                                    <div className="flex flex-col items-end">
                                      {product.priceType !== 'consult' && product.price > 0 && product.oldPrice && product.oldPrice > 0 && (
                                        <span className="text-[10px] line-through opacity-20">
                                          {currencySymbol} {product.oldPrice.toFixed(2)}
                                        </span>
                                      )}
                                      <p className="text-sm font-bold" style={{ color: settings.primaryColor }}>
                                        {product.priceType === 'consult' ? t.consultPrice : 
                                         `${product.priceType === 'starting' ? t.startingAt + ' ' : ''}${currencySymbol} ${(((product.price > 0 ? product.price : (product.oldPrice || 0)) + (item.mealOptions?.sides.reduce((sum, s) => sum + s.price, 0) || 0)) * item.quantity).toFixed(2)}`}
                                      </p>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            <div className="flex items-center justify-end gap-3 mt-1">
                              <button 
                                onClick={() => removeFromCart(item.id)}
                                className="w-8 h-8 rounded-full bg-white flex items-center justify-center opacity-80 shadow-sm border border-gray-100"
                                style={{ color: '#000000' }}
                              >
                                <Minus size={16} style={{ color: '#000000' }} />
                              </button>
                              <span className="font-bold text-sm" style={{ color: '#000000' }}>{item.quantity}</span>
                              <button 
                                onClick={() => {
                                  setCart(prev => prev.map(i => i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i));
                                }}
                                className="w-8 h-8 rounded-full text-white flex items-center justify-center shadow-sm"
                                style={{ backgroundColor: settings.primaryColor }}
                              >
                                <Plus size={16} />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    })()}
                    </div>
                    
                    <div className="pt-4 border-t border-gray-200 flex flex-col gap-2">
                      <div className="flex items-center justify-between">
                        <div className="flex flex-col">
                          <span className="text-lg font-bold" style={{ color: '#000000' }}>{t.total}</span>
                          {cartTotalDuration > 0 && (
                            <span className="text-xs opacity-60" style={{ color: '#000000' }}>
                              {t.totalDuration}: {formatDuration(cartTotalDuration)}
                            </span>
                          )}
                        </div>
                        <span className="text-2xl font-bold" style={{ color: settings.primaryColor }}>
                          {currencySymbol} {cartTotal.toFixed(2)}
                        </span>
                      </div>
                      {cart.some(item => products.find(p => p.id === item.productId)?.priceType === 'consult') && (
                        <div className="p-3 rounded-xl bg-yellow-50 border border-yellow-100 text-[10px] text-yellow-800 font-medium">
                          {t.consultMessage}
                        </div>
                      )}
                    </div>

                    <button 
                      onClick={() => setCheckoutStep('schedule')}
                      className="w-full py-4 rounded-xl font-bold text-lg shadow-xl"
                      style={{ backgroundColor: settings.primaryColor, color: getContrastColor(settings.primaryColor) }}
                    >
                      {t.pickupDate}
                    </button>
                  </div>
                ) : checkoutStep === 'schedule' ? (
                  <div className="space-y-6">
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <label className="text-sm font-bold block">{t.pickupDate}</label>
                        <input 
                          type="date" 
                          placeholder={t.pickupDatePlaceholder}
                          className="w-full p-4 rounded-xl border border-gray-200 outline-none focus:ring-2 text-black"
                          style={{ '--tw-ring-color': settings.primaryColor } as any}
                          min={new Date().toISOString().split('T')[0]}
                          value={formData.appointmentDate}
                          onChange={e => setFormData({ ...formData, appointmentDate: e.target.value, appointmentTime: '' })}
                        />
                      </div>

                      {formData.appointmentDate && (
                        <div className="space-y-4">
                          <label className="text-sm font-bold block">
                            {currentLang === 'pt' ? 'Escolha o Profissional' : 'Choose Professional'}
                          </label>
                          <div className="flex flex-col gap-4">
                            {(() => {
                              // Fallback to cart department if selectedDepartment is not specified
                              const schedDept = selectedDepartment || cart.find(i => i.department)?.department || '';

                              const filteredProfs = professionals
                                .filter(p => {
                                  if (p.isActive === false) return false;
                                  
                                  // Find products currently in the cart that match schedDept
                                  const deptCartProducts = cart
                                    .filter(item => {
                                      const prod = products.find(pr => pr.id === item.productId);
                                      return prod && (!schedDept || prod.department === schedDept);
                                    })
                                    .map(item => products.find(pr => pr.id === item.productId))
                                    .filter(Boolean);
                                    
                                  if (deptCartProducts.length === 0) {
                                    return !schedDept || p.departments.includes(schedDept as any);
                                  }

                                  // Verify if professional can perform all selected services (if restricted)
                                  const isAllowed = deptCartProducts.every(prod => {
                                    if (!prod) return false;
                                    if (prod.allowedProfessionals && prod.allowedProfessionals.length > 0) {
                                      return prod.allowedProfessionals.includes(p.id);
                                    }
                                    return p.departments && (p.departments.includes('all' as any) || p.departments.includes(prod.department as any));
                                  });
                                  
                                  return isAllowed;
                                })
                                .sort((a, b) => {
                                  const dept = schedDept || '';
                                  const orderA = a.deptOrder?.[dept] ?? a.order ?? 0;
                                  const orderB = b.deptOrder?.[dept] ?? b.order ?? 0;
                                  return orderA - orderB;
                                });

                              if (filteredProfs.length === 0) return null;

                              const firstProf = filteredProfs[0];
                              const otherProfs = filteredProfs.slice(1);
                              const selectedId = selectedProfessionalForDept[schedDept];
                              const activeSelectedId = selectedId || (selectedProfessionalId && filteredProfs.some(p => p.id === selectedProfessionalId) ? selectedProfessionalId : firstProf.id);

                              return (
                                <div className="flex items-center gap-4">
                                  {/* Featured First Professional */}
                                  <button 
                                    onClick={() => setSelectedProfessionalForDept({ ...selectedProfessionalForDept, [schedDept]: firstProf.id })}
                                    className={cn(
                                      "flex flex-col items-center gap-3 p-4 rounded-3xl border-2 transition-all flex-1",
                                      activeSelectedId === firstProf.id
                                      ? "bg-black text-white border-black shadow-lg scale-105"
                                      : "bg-white/40 border-white/20 hover:border-black/20"
                                    )}
                                  >
                                    <div className={cn(
                                      "w-20 h-20 rounded-full overflow-hidden border-4 shadow-md transition-all",
                                      activeSelectedId === firstProf.id ? "border-white" : "border-white/50"
                                    )}>
                                      <img src={firstProf.avatar || DEFAULT_LOGO} alt={firstProf.name} className="w-full h-full object-cover" />
                                    </div>
                                    <div className="text-center">
                                      <span className="text-xs font-bold block">{firstProf.name}</span>
                                    </div>
                                  </button>

                                  {/* Other Professionals Section */}
                                  {otherProfs.length > 0 && (
                                    <div className="flex flex-col gap-2 shrink-0">
                                      {otherProfs.map(prof => (
                                        <button 
                                          key={prof.id}
                                          onClick={() => setSelectedProfessionalForDept({ ...selectedProfessionalForDept, [schedDept]: prof.id })}
                                          className={cn(
                                            "flex items-center gap-3 p-2 pr-4 rounded-2xl border-2 transition-all w-32",
                                            activeSelectedId === prof.id
                                            ? ""
                                            : "bg-white/40 border-white/20"
                                          )}
                                          style={activeSelectedId === prof.id ? { backgroundColor: settings.primaryColor, color: getContrastColor(settings.primaryColor), borderColor: settings.primaryColor } : {}}
                                        >
                                          <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-white shrink-0">
                                            <img src={prof.avatar || DEFAULT_LOGO} alt={prof.name} className="w-full h-full object-cover" />
                                          </div>
                                          <span className="text-[10px] font-bold truncate leading-tight">{prof.name.split(' ')[0]}</span>
                                        </button>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              );
                            })()}
                          </div>

                          <label className="text-sm font-bold block">{t.appointmentTime}</label>
                          <div className="grid grid-cols-3 gap-2">
                            {(() => {
                              const dateStr = formData.appointmentDate;
                              if (!dateStr) return null;

                              // Fallback to cart department if selectedDepartment is not specified
                              const schedDept = selectedDepartment || cart.find(i => i.department)?.department || '';

                              const date = new Date(dateStr + 'T00:00:00');
                              const firstProfInFiltered = professionals
                                .filter(p => {
                                  if (p.isActive === false) return false;
                                  const deptCartProducts = cart
                                    .filter(item => {
                                      const prod = products.find(pr => pr.id === item.productId);
                                      return prod && (!schedDept || prod.department === schedDept);
                                    })
                                    .map(item => products.find(pr => pr.id === item.productId))
                                    .filter(Boolean);
                                    
                                  if (deptCartProducts.length === 0) {
                                    return !schedDept || p.departments.includes(schedDept as any);
                                  }

                                  const isAllowed = deptCartProducts.every(prod => {
                                    if (!prod) return false;
                                    if (prod.allowedProfessionals && prod.allowedProfessionals.length > 0) {
                                      return prod.allowedProfessionals.includes(p.id);
                                    }
                                    return p.departments && (p.departments.includes('all' as any) || p.departments.includes(prod.department as any));
                                  });
                                  
                                  return isAllowed;
                                })
                                .sort((a, b) => {
                                  const dept = schedDept || '';
                                  const orderA = a.deptOrder?.[dept] ?? a.order ?? 0;
                                  const orderB = b.deptOrder?.[dept] ?? b.order ?? 0;
                                  return orderA - orderB;
                                })[0];

                              const selectedProfId = selectedProfessionalForDept[schedDept] || (selectedProfessionalId && professionals.some(p => p.id === selectedProfessionalId) ? selectedProfessionalId : (firstProfInFiltered?.id || ''));

                              const formatTimeForDate = (time: string, d: string) => {
                                if (!time) return null;
                                let [t, period] = time.split(' ');
                                if (period) {
                                  let [h, m] = t.split(':').map(Number);
                                  if (period === 'PM' && h < 12) h += 12;
                                  if (period === 'AM' && h === 12) h = 0;
                                  t = `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
                                }
                                return new Date(`${d}T${t}:00`);
                              };
                              
                              if (!selectedProfId && professionals.filter(p => !schedDept || p.departments.includes(schedDept as any)).length > 0) {
                                return <div className="col-span-3 text-center p-4 opacity-40 italic text-xs">{currentLang === 'pt' ? 'Selecione um profissional acima.' : 'Select a professional above.'}</div>;
                              }

                              // Itens que ainda não têm horário
                              const unscheduledItems = cart.filter(i => !i.appointmentTime);
                              // Itens já agendados para HOJE
                              const scheduledToday = cart.filter(i => i.appointmentTime && i.appointmentDate === dateStr);
                              
                              const unscheduledDuration = unscheduledItems.reduce((total, item) => {
                                const product = products.find(p => p.id === item.productId);
                                return total + ((product?.duration || 0) + (item.variation?.duration || 0)) * item.quantity;
                              }, 0);

                              const sessionBusyIntervals = scheduledToday.map(item => {
                                const product = products.find(p => p.id === item.productId);
                                const start = formatTimeForDate(item.appointmentTime!, dateStr);
                                if (!start || isNaN(start.getTime())) return null;
                                const dur = ((product?.duration || 0) + (item.variation?.duration || 0)) * item.quantity;
                                return { start, end: new Date(start.getTime() + dur * 60000) };
                              }).filter(Boolean) as {start: Date, end: Date}[];

                              const isHoliday = (settings.holidays || []).some((h: string | Holiday) => {
                                if (typeof h === 'string') return h === dateStr;
                                const isDateMatch = h.date === dateStr;
                                if (!isDateMatch) return false;

                                // General or department closure
                                if (!h.professionalId) {
                                  const isDeptMatch = h.departments.includes('all') || (schedDept && h.departments.includes(schedDept as any));
                                  return isDeptMatch && !h.startTime && !h.endTime;
                                }

                                // Specific professional closure
                                return h.professionalId === selectedProfId && !h.startTime && !h.endTime;
                              });

                              if (isHoliday) {
                                return <div className="col-span-3 text-center p-4 bg-red-50 text-red-600 rounded-xl text-xs font-bold">{currentLang === 'en' ? 'RESERVED / CLOSED ON THIS DAY' : 'FECHADO NESTE DIA'}</div>;
                              }

                              const dayOfWeek = date.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
                              const prof = professionals.find(p => p.id === selectedProfId);
                              let daySchedule = prof?.workingHours?.[dayOfWeek as keyof WorkingHours];

                              if (!daySchedule) {
                                const scheduleKey = schedDept === 'hair' ? 'hairWorkingHours' : schedDept === 'makeup' ? 'makeupWorkingHours' : schedDept === 'nails' ? 'nailsWorkingHours' : 'workingHours';
                                daySchedule = (settings as any)[scheduleKey]?.[dayOfWeek];
                              }
                              
                              // Fallback para horário geral se o setor não tiver horário configurado
                              if (!daySchedule && schedDept) {
                                daySchedule = (settings as any).workingHours?.[dayOfWeek];
                              }

                              // Se ainda assim não houver horário (salão novo), assume padrão aberto 09:00-18:00
                              if (!daySchedule) {
                                daySchedule = { isOpen: true, start: '09:00', end: '18:00' };
                              }

                              const dP2 = dateStr.split('-');
                              const formattedDateForLoop = `${dP2[2]}/${dP2[1]}/${dP2[0]}`;
                              const relevantExtras = horariosExtras.filter(h => 
                                h.profId === selectedProfId && 
                                h.date === formattedDateForLoop
                              );

                              if (!daySchedule.isOpen && relevantExtras.length === 0) {
                                return <div className="col-span-3 text-center p-4 bg-red-50 text-red-600 rounded-xl text-xs font-bold">{currentLang === 'en' ? 'CLOSED ON THIS DAY' : 'FECHADO NESTE DIA'}</div>;
                              }

                              const slots: string[] = [];
                              let loopStart = daySchedule.isOpen ? daySchedule.start : '23:59';
                              let loopEnd = daySchedule.isOpen ? daySchedule.end : '00:00';

                              relevantExtras.forEach(h => {
                                if (h.start < loopStart) loopStart = h.start;
                                if (h.end > loopEnd) loopEnd = h.end;
                              });

                              if (loopStart === '23:59' && relevantExtras.length === 0) {
                                return <div className="col-span-3 text-center p-4 bg-red-50 text-red-600 rounded-xl text-xs font-bold">{currentLang === 'en' ? 'CLOSED ON THIS DAY' : 'FECHADO NESTE DIA'}</div>;
                              }

                              let current = new Date(`${dateStr}T${loopStart}:00`);
                              const end = new Date(`${dateStr}T${loopEnd}:00`);

                              while (current < end) {
                                const timeStr = current.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
                                
                                const isOccupied = allOrders.some(order => {
                                  if (order.appointmentDate !== dateStr || order.status === 'cancelled') return false;
                                  
                                  const isProfBusy = order.items.some(item => 
                                    item.professionalId === selectedProfId || (!item.professionalId && selectedProfId)
                                  );
                                  
                                  if (!isProfBusy) return false;

                                  const orderStart = formatTimeForDate(order.appointmentTime, dateStr);
                                  if (!orderStart || isNaN(orderStart.getTime())) return false;

                                  const orderDur = order.items.reduce((sum, item) => sum + (item.duration || 0) * item.quantity, 0);
                                  const orderEnd = new Date(orderStart.getTime() + orderDur * 60000);
                                  const isInRange = current >= orderStart && current < orderEnd;
                                  if (isInRange && order.gapStart && order.gapEnd) {
                                    const gapS = formatTimeForDate(order.gapStart, dateStr);
                                    const gapE = formatTimeForDate(order.gapEnd, dateStr);
                                    if (gapS && gapE && current >= gapS && current < gapE) return false;
                                  }
                                  return isInRange;
                                });

                                if (!isOccupied) {
                                  // Usamos apenas a duração do que está sendo agendado agora
                                  const effectiveDuration = unscheduledDuration || cartTotalDuration;
                                  const slotEnd = new Date(current.getTime() + effectiveDuration * 60000);
                                  
                                  // Bloqueio contra horários que a PRÓPRIA cliente já reservou nesta sessão
                                  const conflictWithSession = sessionBusyIntervals.some(interval => {
                                    return (current < interval.end && slotEnd > interval.start);
                                  });

                                  if (slotEnd <= end && !conflictWithSession) {
                                    const overlaps = allOrders.some(order => {
                                      if (order.appointmentDate !== dateStr || order.status === 'cancelled') return false;
                                      
                                      const isProfBusy = order.items.some(item => 
                                        item.professionalId === selectedProfId || (!item.professionalId && selectedProfId)
                                      );
                                      if (!isProfBusy) return false;

                                      const oS = formatTimeForDate(order.appointmentTime, dateStr);
                                      if (!oS || isNaN(oS.getTime())) return false;

                                      const oD = order.items.reduce((sum, i) => sum + (i.duration || 0) * i.quantity, 0);
                                      const oE = new Date(oS.getTime() + oD * 60000);
                                      const overlap = (current < oE && slotEnd > oS);
                                      if (overlap && order.gapStart && order.gapEnd) {
                                        const gS = formatTimeForDate(order.gapStart, dateStr);
                                        const gE = formatTimeForDate(order.gapEnd, dateStr);
                                        if (gS && gE && current >= gS && slotEnd <= gE) return false;
                                      }
                                      return overlap;
                                    });

                                    // Check for Extra Slots (Manually opened by Admin)
                                    const dP = dateStr.split('-');
                                    const formattedDateLocal = `${dP[2]}/${dP[1]}/${dP[0]}`;
                                    
                                    const extraSlot = horariosExtras.find(h => 
                                      h.profId === selectedProfId && 
                                      h.date === formattedDateLocal &&
                                      current >= new Date(`${dateStr}T${h.start}:00`) &&
                                      slotEnd <= new Date(`${dateStr}T${h.end}:00`)
                                    );
                                    
                                     const isBlockedPeriod = (settings.holidays || []).some((h: any) => {
                                       if (typeof h === 'string') return false;
                                       if (h.date !== dateStr) return false;
                                       if (!h.startTime || !h.endTime) return false;
                                       if (h.professionalId && h.professionalId !== selectedProfId) return false;
                                       if (!h.professionalId) {
                                         const isDeptMatch = h.departments.includes('all') || (selectedDepartment && h.departments.includes(selectedDepartment));
                                         if (!isDeptMatch) return false;
                                       }
                                       const bStart = new Date(`${dateStr}T${h.startTime}:00`);
                                       const bEnd = new Date(`${dateStr}T${h.endTime}:00`);
                                       return current < bEnd && slotEnd > bStart;
                                     });

                                     if (!isBlockedPeriod && extraSlot) {
                                      // If it's an extra slot, we ignore regular business hours (it overrides them)
                                      if (!overlaps) slots.push(timeStr);
                                    } else if (!isBlockedPeriod && !overlaps && daySchedule.isOpen) {
                                      // If not an extra slot, check if it's within regular business hours
                                      const slotTime = new Date(`${dateStr}T${timeStr}:00`);
                                      const busStart = new Date(`${dateStr}T${daySchedule.start}:00`);
                                      const busEnd = new Date(`${dateStr}T${daySchedule.end}:00`);
                                      
                                      if (slotTime >= busStart && slotEnd <= busEnd) {
                                        slots.push(timeStr);
                                      }
                                    }
                                  }
                                }
                                current = new Date(current.getTime() + 30 * 60000);
                              }

                              if (slots.length === 0) return <div className="col-span-3 text-center p-4 bg-gray-50 opacity-60 rounded-xl text-xs">{currentLang === 'en' ? 'No available slots' : 'Sem horários disponíveis'}</div>;

                              return slots.map(slot => (
                                <button 
                                  key={slot}
                                  onClick={() => setFormData({ ...formData, appointmentTime: slot })}
                                  className={cn(
                                    "p-3 rounded-xl border text-sm font-bold transition-all text-black",
                                    formData.appointmentTime === slot 
                                    ? "shadow-lg scale-105" 
                                    : "hover:bg-gray-50 bg-white"
                                  )}
                                  style={formData.appointmentTime === slot ? { backgroundColor: settings.primaryColor, color: getContrastColor(settings.primaryColor), borderColor: settings.primaryColor } : {}}
                                >
                                  {slot}
                                </button>
                              ));
                            })()}
                          </div>

                          {formData.appointmentDate && (
                            <div className="mt-6 p-6 rounded-[2rem] border border-black/10 text-center space-y-4 bg-white/40 shadow-sm">
                              <h4 className="text-sm font-bold uppercase tracking-wider text-black">
                                Can't find your ideal time?
                              </h4>
                              <p className="text-xs opacity-60 px-4 leading-relaxed text-black">
                                Join our waitlist! We'll notify you as soon as a slot opens up.
                              </p>
                              <button
                                type="button"
                                onClick={() => setIsWaitlistModalOpen(true)}
                                className="w-full py-3 text-white rounded-xl font-bold uppercase text-xs tracking-widest hover:opacity-90 active:scale-95 transition-all shadow-md"
                                style={{ backgroundColor: settings.primaryColor, color: getContrastColor(settings.primaryColor) }}
                              >
                                Join the Waitlist
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex gap-4">
                      <button onClick={() => setCheckoutStep('summary')} className="flex-1 py-4 border rounded-xl font-bold opacity-60 text-black">{t.back}</button>
                      <button 
                        disabled={!formData.appointmentDate || !formData.appointmentTime}
                        onClick={() => {
                          const newCart = cart.map(item => {
                            if (!item.appointmentTime) {
                              return { ...item, appointmentDate: formData.appointmentDate, appointmentTime: formData.appointmentTime };
                            }
                            return item;
                          });
                          setCart(newCart);
                          
                          const remainingDepts = [
                            { id: 'hair', show: settings.showHair !== false },
                            { id: 'makeup', show: settings.showMakeup !== false },
                            { id: 'nails', show: settings.showNails !== false },
                            { id: 'spa', show: settings.showSpa !== false },
                            { id: 'clinic', show: settings.showClinic !== false },
                            { id: 'aesthetic', show: settings.showAesthetic !== false }
                          ].filter(d => d.show && !newCart.some(item => item.department === d.id));

                          if (remainingDepts.length > 0) {
                            setCheckoutStep('upsell');
                          } else {
                            // Check if anamnese is needed
                            const needsAnamnese = newCart.some(item => {
                              const product = products.find(p => p.id === item.productId);
                              return product?.anamneseFormId;
                            });

                            if (needsAnamnese) {
                              const anamneseItem = newCart.find(item => {
                                const product = products.find(p => p.id === item.productId);
                                return product?.anamneseFormId;
                              });
                              const product = products.find(p => p.id === anamneseItem?.productId);
                              const form = anamneseForms.find(f => f.id === product?.anamneseFormId);
                              if (form) {
                                setActiveAnamneseForm(form);
                                setCheckoutStep('anamnese');
                                return;
                              }
                            }
                            setCheckoutStep('form');
                          }
                        }}
                        className="flex-[2] py-4 rounded-xl font-bold disabled:opacity-30 transition-all shadow-xl"
                        style={{ backgroundColor: settings.primaryColor, color: getContrastColor(settings.primaryColor) }}
                      >
                        {t.next}
                      </button>
                    </div>
                  </div>
                ) : checkoutStep === 'upsell' ? (
                  <div className="space-y-8 py-4">
                    <div className="text-center space-y-4">
                      <div 
                        className="w-20 h-20 rounded-full flex items-center justify-center mx-auto shadow-inner"
                        style={{ backgroundColor: `${settings.primaryColor}15`, color: settings.primaryColor }}
                      >
                        <Sparkles size={40} />
                      </div>
                      <h3 className="text-2xl font-serif font-bold text-black px-4 leading-tight">{t.upsellTitle}</h3>
                      <p className="text-sm opacity-60 px-6 italic font-medium">{t.upsellText}</p>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      {[
                        { id: 'hair', label: settings.hairLabel || 'CABELO', icon: Scissors, show: settings.showHair !== false },
                        { id: 'makeup', label: settings.makeupLabel || 'MAQUIAGEM', icon: Palette, show: settings.showMakeup !== false },
                        { id: 'nails', label: settings.nailsLabel || 'UNHAS', icon: Sparkles, show: settings.showNails !== false },
                        { id: 'spa', label: settings.spaLabel || 'SPA', icon: Sparkles, show: settings.showSpa !== false },
                        { id: 'clinic', label: settings.clinicLabel || 'CLINIC', icon: Sparkles, show: settings.showClinic !== false },
                        { id: 'aesthetic', label: settings.aestheticLabel || 'ESTÉTICA', icon: Sparkles, show: settings.showAesthetic !== false }
                      ].filter(d => d.show && !cart.some(item => item.department === d.id)).map(dept => (
                        <button 
                          key={dept.id}
                          onClick={() => {
                            setIsModalOpen(false);
                            setSelectedDepartment(dept.id as any);
                            toast.info(currentLang === 'pt' ? `Agora você pode adicionar serviços de ${dept.label}!` : `Now you can add ${dept.label} services!`);
                          }}
                          className="flex flex-col items-center justify-center gap-2 py-3 px-1.5 sm:p-4 glass rounded-2xl hover:scale-105 transition-all text-black border border-white/20 min-h-[96px]"
                        >
                          <dept.icon size={24} style={{ color: settings.primaryColor }} />
                          <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-normal leading-tight text-center break-words w-full px-0.5">{dept.label}</span>
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-col gap-3 pt-4">
                      <button 
                        onClick={() => {
                          const needsAnamnese = cart.some(item => {
                            const product = products.find(p => p.id === item.productId);
                            return product?.anamneseFormId;
                          });

                          if (needsAnamnese) {
                            const anamneseItem = cart.find(item => {
                              const product = products.find(p => p.id === item.productId);
                              return product?.anamneseFormId;
                            });
                            const product = products.find(p => p.id === anamneseItem?.productId);
                            const form = anamneseForms.find(f => f.id === product?.anamneseFormId);
                            if (form && form.questions && form.questions.length > 0) {
                              setActiveAnamneseForm(form);
                              setCheckoutStep('anamnese');
                              return;
                            }
                          }
                          setCheckoutStep('form');
                        }}
                        className="w-full py-4 rounded-xl font-bold text-lg shadow-xl"
                        style={{ backgroundColor: settings.primaryColor, color: getContrastColor(settings.primaryColor) }}
                      >
                        {t.upsellSkip}
                      </button>
                      <button 
                        onClick={() => setCheckoutStep('schedule')}
                        className="w-full py-2 text-xs font-bold opacity-40 uppercase tracking-widest text-black"
                      >
                        {t.back}
                      </button>
                    </div>
                  </div>
                ) : checkoutStep === 'anamnese' ? (
                  <div className="space-y-6">
                    <div className="text-center space-y-2">
                       <h3 className="text-xl font-serif font-bold" style={{ color: '#000000' }}>{activeAnamneseForm?.title}</h3>
                       <p className="text-xs opacity-60">{currentLang === 'pt' ? 'Por favor, preencha as informações abaixo para sua segurança.' : 'Please fill in the information below for your safety.'}</p>
                    </div>

                    <div className="space-y-4">
                      {activeAnamneseForm?.questions.map((q) => (
                        <div key={q.id} className="space-y-1">
                          <label className="text-xs font-bold uppercase text-black">
                            {q.label} {q.required && '*'}
                          </label>
                          {q.type === 'text' ? (
                            <textarea 
                              required={q.required}
                              rows={2}
                              className="w-full p-3 rounded-xl border border-gray-300 outline-none text-black bg-white/50"
                              value={anamneseAnswers[q.id] || ''}
                              onChange={(e) => setAnamneseAnswers({ ...anamneseAnswers, [q.id]: e.target.value })}
                            />
                          ) : (
                            <div className="flex flex-wrap gap-2">
                              {q.options?.map((opt) => (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() => setAnamneseAnswers({ ...anamneseAnswers, [q.id]: opt })}
                                  className={cn(
                                    "px-4 py-2 rounded-full border-2 font-bold text-xs transition-all",
                                    anamneseAnswers[q.id] === opt 
                                      ? "bg-black text-white border-black" 
                                      : "bg-white/50 border-transparent text-black"
                                  )}
                                >
                                  {opt}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="flex gap-3 pt-4">
                      <button 
                        onClick={() => setCheckoutStep('summary')}
                        className="px-6 py-4 rounded-xl bg-white border border-gray-200 font-bold"
                        style={{ color: '#000000' }}
                      >
                        {t.back}
                      </button>
                      <button 
                        onClick={() => {
                          const missing = activeAnamneseForm?.questions.filter(q => q.required && !anamneseAnswers[q.id]);
                          if (missing && missing.length > 0) {
                            return;
                          }
                          setCheckoutStep('form');
                        }}
                        disabled={activeAnamneseForm?.questions.some(q => q.required && !anamneseAnswers[q.id])}
                        className="flex-grow py-4 rounded-xl font-bold text-lg shadow-xl disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                        style={{ backgroundColor: settings.primaryColor, color: getContrastColor(settings.primaryColor) }}
                      >
                        {currentLang === 'pt' ? 'Continuar' : t.next}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-6">
                    <div className="text-center space-y-1">
                      <h3 className="text-xl font-serif font-bold" style={{ color: '#000000' }}>{t.orderDetails}</h3>
                      {(() => {
                        const formatTimeForDisplay = (time: string, d: string) => {
                          if (!time) return null;
                          let [t, period] = time.split(' ');
                          if (period) {
                            let [h, m] = t.split(':').map(Number);
                            if (period === 'PM' && h < 12) h += 12;
                            if (period === 'AM' && h === 12) h = 0;
                            t = `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
                          }
                          return new Date(`${d}T${t}:00`);
                        };

                        // Group by date to show clearly
                        const groups: Record<string, { time: string, duration: number, items: string[] }[]> = {};
                        cart.forEach(item => {
                          const product = products.find(p => p.id === item.productId);
                          if (!product) return;
                          const date = item.appointmentDate || formData.appointmentDate;
                          const time = item.appointmentTime || formData.appointmentTime;
                          const duration = ((product.duration || 0) + (item.variation?.duration || 0)) * item.quantity;
                          if (!date || !time) return;
                          
                          if (!groups[date]) groups[date] = [];
                          const existingSlot = groups[date].find(g => g.time === time);
                          if (existingSlot) {
                            existingSlot.duration += duration;
                            existingSlot.items.push(product.title);
                          } else {
                            groups[date].push({ time, duration, items: [product.title] });
                          }
                        });

                        const dateKeys = Object.keys(groups).sort();

                        if (dateKeys.length > 0) {
                          return (
                            <div className="flex flex-col gap-2.5 items-center mt-3 max-w-md mx-auto w-full">
                              {dateKeys.map(date => {
                                const dateObj = new Date(date + 'T00:00:00');
                                const dateStrFormatted = dateObj.toLocaleDateString(currentLang === 'en' ? 'en-US' : 'pt-BR', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
                                
                                const daySlots = groups[date];
                                return (
                                  <div key={date} className="w-full bg-pink-50/60 border border-pink-100 rounded-2xl p-3 text-center shadow-sm">
                                    <span className="block text-xs font-black text-pink-800 uppercase tracking-widest mb-1.5">{dateStrFormatted}</span>
                                    <div className="space-y-1">
                                      {daySlots.map((slot, sIdx) => {
                                        const start = formatTimeForDisplay(slot.time, date)!;
                                        const end = new Date(start.getTime() + slot.duration * 60000);
                                        const startStr = start.toLocaleTimeString(currentLang === 'en' ? 'en-US' : 'pt-BR', { hour: '2-digit', minute: '2-digit' });
                                        const endStr = end.toLocaleTimeString(currentLang === 'en' ? 'en-US' : 'pt-BR', { hour: '2-digit', minute: '2-digit' });
                                        return (
                                          <div key={sIdx} className="text-[11px] text-pink-700 font-extrabold uppercase tracking-wide">
                                            {startStr} - {endStr} ({formatDuration(slot.duration)} {currentLang === 'en' ? 'Total' : 'Total'})
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          );
                        }
                        return null;
                      })()}
                      {settings.checkoutTitle && (
                        <p className="text-sm font-medium italic leading-relaxed px-4" style={{ color: '#000000' }}>
                          {settings.checkoutTitle}
                        </p>
                      )}
                    </div>

                    {(settings.infoBlock1Title || settings.infoBlock1Text || settings.infoBlock2Title || settings.infoBlock2Text) && (
                      <div className="grid grid-cols-1 gap-3">
                        {settings.infoBlock1Title && (
                          <div className="bg-white/50 p-4 rounded-2xl border border-white/20 shadow-sm">
                            <h4 className="text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: '#000000' }}>{settings.infoBlock1Title}</h4>
                            <p className="text-[10px] leading-relaxed" style={{ color: '#000000' }}>{settings.infoBlock1Text}</p>
                          </div>
                        )}
                        {settings.infoBlock2Title && (
                          <div className="bg-white/50 p-4 rounded-2xl border border-white/20 shadow-sm">
                            <h4 className="text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: '#000000' }}>{settings.infoBlock2Title}</h4>
                            <p className="text-[10px] leading-relaxed" style={{ color: '#000000' }}>{settings.infoBlock2Text}</p>
                          </div>
                        )}
                      </div>
                    )}

                    <form onSubmit={handleFinalizar} className="space-y-4">
                      <div className="space-y-1">
                        <label className="text-xs font-bold uppercase text-black">{t.fullName} *</label>
                        <input 
                          required
                          type="text" 
                          className="w-full p-3 rounded-xl border border-gray-300 focus:ring-2 outline-none text-black"
                          style={{ '--tw-ring-color': settings.primaryColor } as any}
                          value={formData.nome}
                          onChange={e => setFormData({...formData, nome: e.target.value})}
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold uppercase text-black">PHONE NUMBER *</label>
                        <input 
                          required
                          type="tel" 
                          className="w-full p-3 rounded-xl border border-gray-300 focus:ring-2 outline-none text-black"
                          style={{ '--tw-ring-color': settings.primaryColor } as any}
                          value={formData.telefone}
                          onChange={e => {
                            let val = e.target.value.replace(/\D/g, '');
                            if (val.length > 10) val = val.slice(0, 10);
                            let formatted = val;
                            if (val.length > 6) {
                              formatted = val.replace(/^(\d{3})(\d{3})(\d{0,4})/, '($1) $2-$3');
                            } else if (val.length > 3) {
                              formatted = val.replace(/^(\d{3})(\d{0,3})/, '($1) $2');
                            } else if (val.length > 0) {
                              formatted = `(${val}`;
                            }
                            setFormData({...formData, telefone: formatted});
                          }}
                          placeholder="(999) 999-9999"
                        />
                      </div>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="text-xs font-bold uppercase text-black">
                            {t.birthday} *
                          </label>
                          <input 
                            required
                            type="text" 
                            placeholder={t.birthdayPlaceholder}
                            className="w-full p-3 rounded-xl border border-gray-300 focus:ring-2 outline-none text-black"
                            style={{ '--tw-ring-color': settings.primaryColor } as any}
                            value={formData.aniversario}
                            onChange={e => {
                              let val = e.target.value.replace(/\D/g, '');
                              if (val.length > 4) val = val.slice(0, 4);
                              if (val.length > 2) val = val.slice(0, 2) + '/' + val.slice(2);
                              setFormData({...formData, aniversario: val});
                            }}
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs font-bold uppercase text-black">{t.email} *</label>
                          <input 
                            required
                            type="email" 
                            className="w-full p-3 rounded-xl border border-gray-300 focus:ring-2 outline-none text-black"
                            style={{ '--tw-ring-color': settings.primaryColor } as any}
                            value={formData.email}
                            onChange={e => setFormData({...formData, email: e.target.value})}
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold uppercase text-black">{t.observation}</label>
                        <textarea 
                          rows={2}
                          className="w-full p-3 rounded-xl border border-gray-300 focus:ring-2 outline-none text-black"
                          style={{ '--tw-ring-color': settings.primaryColor } as any}
                          value={formData.observacao}
                          onChange={e => setFormData({...formData, observacao: e.target.value})}
                        />
                      </div>

                      <div className="flex gap-3 pt-4">
                        <button 
                          type="button"
                          onClick={() => setCheckoutStep('summary')}
                          className="px-6 py-4 rounded-xl bg-white border border-gray-200 font-bold"
                          style={{ color: '#000000' }}
                        >
                          {t.back}
                        </button>
                        <button 
                          type="submit"
                          className="flex-grow py-4 rounded-xl text-white font-bold text-lg shadow-xl transition-transform active:scale-95"
                          style={{ backgroundColor: settings.primaryColor }}
                        >
                          {t.finish}
                        </button>
                      </div>
                    </form>
                  </div>
                )}
              </div>
            </div>
          )}
        </motion.div>
      </div>
    )}
  </AnimatePresence>

      <AnimatePresence>
        {isCustomModalOpen && selectedProductForCustom && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsCustomModalOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-md"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-lg bg-[#ece6db] rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="p-6 border-b border-gray-200 flex items-center justify-between bg-white/30">
                <h2 className="text-2xl font-serif font-bold" style={{ color: '#000000' }}>{t.customCakeTitle}</h2>
                <button 
                  onClick={() => setIsCustomModalOpen(false)} 
                  className="p-2 hover:bg-white/50 rounded-full transition-colors"
                  style={{ color: '#000000' }}
                >
                  <X size={24} />
                </button>
              </div>
              
              <div className="p-6 overflow-y-auto space-y-8 custom-scrollbar">
                {selectedProductForCustom.variations && selectedProductForCustom.variations.length > 0 && (
                  <div className="space-y-4">
                    <h3 className="text-sm font-bold uppercase tracking-wider" style={{ color: '#000000' }}>{currentLang === 'en' ? 'Choose Type / Length' : 'Choose Type / Length'}</h3>
                    <div className="grid grid-cols-1 gap-2">
                      {selectedProductForCustom.variations.map((v, i) => (
                        <button 
                          key={i}
                          onClick={() => setVariationSelection(v)}
                          className={cn(
                            "flex items-center justify-between p-4 rounded-2xl border-2 transition-all",
                            variationSelection?.name === v.name 
                            ? "bg-black text-white border-black shadow-lg" 
                            : "bg-white/40 border-white/20 hover:border-black/20"
                          )}
                        >
                          <div className="text-left font-bold">
                            <div className="text-sm">{v.name}</div>
                            {v.duration > 0 && <div className="text-[10px] opacity-60">+{v.duration} min</div>}
                          </div>
                          <div className="text-sm font-bold">
                            {v.price > 0 ? `+ ${currencySymbol} ${v.price.toFixed(2)}` : (currentLang === 'en' ? 'Included' : 'Included')}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {selectedProductForCustom.ingredients && (
                  <div className="space-y-4">
                    <h3 className="text-sm font-bold uppercase tracking-wider" style={{ color: '#000000' }}>{t.excludeIngredients}</h3>
                    <div className="flex flex-wrap gap-2">
                      {selectedProductForCustom.ingredients.split(',').map((ingredient, idx) => {
                        const name = ingredient.trim();
                        const isSelected = mealSelections.removals.includes(name);
                        return (
                          <button 
                            key={idx}
                            onClick={() => {
                              if (isSelected) {
                                setMealSelections({
                                  ...mealSelections,
                                  removals: mealSelections.removals.filter(r => r !== name)
                                });
                              } else {
                                setMealSelections({
                                  ...mealSelections,
                                  removals: [...mealSelections.removals, name]
                                });
                              }
                            }}
                            className={cn(
                              "px-4 py-2 rounded-full border-2 font-bold transition-all text-sm",
                              isSelected 
                                ? "bg-red-500 border-red-500 text-white shadow-md" 
                                : "bg-white/50 border-transparent text-black"
                            )}
                          >
                            {name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {selectedProductForCustom.allowedSides && selectedProductForCustom.allowedSides.length > 0 && (
                  <div className="space-y-4">
                    <h3 className="text-sm font-bold uppercase tracking-wider" style={{ color: '#000000' }}>{t.chooseSides}</h3>
                    <div className="grid grid-cols-1 gap-2">
                      {selectedProductForCustom.allowedSides.map(sideId => {
                        const side = sides.find(s => s.id === sideId);
                        if (!side) return null;
                        const isSelected = mealSelections.sides.some(s => s.id === side.id);
                        return (
                          <button 
                            key={side.id}
                            onClick={() => {
                              if (isSelected) {
                                setMealSelections({
                                  ...mealSelections,
                                  sides: mealSelections.sides.filter(s => s.id !== side.id)
                                });
                              } else {
                                setMealSelections({
                                  ...mealSelections,
                                  sides: [...mealSelections.sides, side]
                                });
                              }
                            }}
                            className={cn(
                              "p-4 rounded-xl border-2 font-bold transition-all flex justify-between items-center",
                              isSelected 
                                ? "bg-white border-blue-500 text-blue-600 shadow-md" 
                                : "bg-white/50 border-transparent text-black"
                            )}
                          >
                            <span>{side.name}</span>
                            <span className="text-xs opacity-60">
                              {side.price > 0 ? `+ ${currencySymbol} ${side.price.toFixed(2)}` : (currentLang === 'en' ? 'Free' : 'Free')}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="p-6 bg-white/30 border-t border-gray-200">
                <button 
                  onClick={addMealToCart}
                  disabled={selectedProductForCustom.variations && selectedProductForCustom.variations.length > 0 && !variationSelection}
                  className="w-full py-4 rounded-2xl text-white font-bold text-lg shadow-xl transition-transform active:scale-95 disabled:opacity-30 disabled:scale-100"
                  style={{ backgroundColor: settings.primaryColor }}
                >
                  {t.addToCart}
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {selectedProductForDetails && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-white rounded-[2.5rem] w-full max-w-2xl overflow-hidden flex flex-col max-h-[92vh] shadow-2xl border border-white/20"
            >
              <div className="relative h-72 sm:h-[340px] flex-shrink-0">
                <img src={selectedProductForDetails.image} className="w-full h-full object-cover" />
                <button 
                  onClick={() => setSelectedProductForDetails(null)}
                  className="absolute top-4 right-4 p-2 bg-black/40 text-white rounded-full backdrop-blur-md hover:bg-black/60 transition-all cursor-pointer"
                >
                  <X size={24} />
                </button>
                <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-8 bg-gradient-to-t from-black/90 via-black/50 to-transparent text-white">
                  <h2 className="text-3xl sm:text-4xl font-serif font-black tracking-tight leading-tight uppercase pl-[0.12em]">{selectedProductForDetails.title}</h2>
                  {selectedProductForDetails.duration && (
                    <div className="flex items-center gap-1.5 text-xs font-black opacity-90 uppercase tracking-[0.16em] mt-2">
                      <Clock size={12} /> {formatDuration(selectedProductForDetails.duration)}
                    </div>
                  )}
                </div>
              </div>

              <div className="p-6 sm:p-10 space-y-8 overflow-y-auto custom-scrollbar flex-grow bg-[#fafafa]">
                <div className="space-y-4">
                  <h3 className="text-[11px] font-sans font-black uppercase tracking-[0.22em]" style={{ color: settings.primaryColor }}>{currentLang === 'en' ? 'About this procedure' : 'Sobre este procedimento'}</h3>
                  <p className="text-lg sm:text-xl leading-loose sm:leading-[1.95em] whitespace-pre-wrap italic font-serif text-neutral-800" style={{ textShadow: '0 1px 0px rgba(0,0,0,0.02)' }}>
                    {selectedProductForDetails.description || (currentLang === 'en' ? 'No detailed description available.' : 'Nenhuma descrição detalhada disponível.')}
                  </p>
                </div>

                <div className="pt-6 sm:pt-8 flex flex-col items-center gap-5" style={{ borderTop: `1px solid ${settings.primaryColor}25` }}>
                  <div className="text-center">
                    <span className="text-[11px] font-sans font-black uppercase tracking-[0.18em] block mb-2 text-neutral-500">{currentLang === 'en' ? 'Starting at' : 'Partir de'}</span>
                    <span className="text-4xl sm:text-5xl font-black font-serif" style={{ color: settings.primaryColor }}>
                      {currencySymbol} {(Number(selectedProductForDetails.price) > 0 ? Number(selectedProductForDetails.price) : (Number(selectedProductForDetails.oldPrice) || 0)).toFixed(2)}
                    </span>
                  </div>

                  <button 
                    onClick={() => {
                      addToCart(selectedProductForDetails);
                      setSelectedProductForDetails(null);
                    }}
                    className="w-full py-4.5 rounded-full text-white font-black text-xs sm:text-sm uppercase tracking-widest hover:scale-103 active:scale-97 transition-all shadow-xl cursor-pointer"
                    style={{ backgroundColor: settings.primaryColor }}
                  >
                    {currentLang === 'en' ? 'SCHEDULE THIS SERVICE' : 'AGENDAR ESTE SERVIÇO'}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}

        {isWaitlistModalOpen && (
          <div className="fixed inset-0 z-[75] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-[2rem] w-full max-w-md p-8 shadow-2xl relative my-8"
            >
              <button 
                type="button"
                onClick={() => setIsWaitlistModalOpen(false)}
                className="absolute top-6 right-6 p-2 bg-black/5 hover:bg-black/10 text-black/60 rounded-full transition-all"
              >
                <X size={18} />
              </button>

              <div className="space-y-6 text-black text-left">
                <div className="space-y-1">
                  <h3 className="text-2xl font-serif font-bold tracking-tight" style={{ color: '#111827' }}>Join the Waitlist</h3>
                  <p className="text-xs opacity-60">We'll let you know as soon as an opening is available!</p>
                </div>

                <form 
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!waitlistForm.name || !waitlistForm.phone || !waitlistForm.department || !waitlistForm.preferredDate) {
                      toast.error('Please fill in all required fields.');
                      return;
                    }
                    setIsSavingWaitlist(true);
                    try {
                      await addDoc(collection(db, 'waitlist'), {
                        name: waitlistForm.name,
                        phone: waitlistForm.phone,
                        department: waitlistForm.department,
                        service: waitlistForm.service || '',
                        preferredDate: waitlistForm.preferredDate,
                        preferredPeriod: waitlistForm.preferredPeriod,
                        notes: waitlistForm.notes || '',
                        createdAt: serverTimestamp()
                      });
                      toast.success('Successfully added to the waitlist!');
                      setIsWaitlistModalOpen(false);
                      setWaitlistForm({
                        name: '',
                        phone: '',
                        department: '',
                        service: '',
                        preferredDate: '',
                        preferredPeriod: 'Anytime',
                        notes: ''
                      });
                    } catch (error) {
                      console.error('Error saving waitlist item: ', error);
                      toast.error('An error occurred. Please try again.');
                    } finally {
                      setIsSavingWaitlist(false);
                    }
                  }}
                  className="space-y-4"
                >
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase tracking-wider opacity-60 block">Full Name *</label>
                    <input 
                      required
                      type="text"
                      className="w-full p-3 rounded-xl border border-gray-200 outline-none focus:ring-2 focus:ring-black/10 transition-all font-medium text-sm text-black"
                      value={waitlistForm.name}
                      onChange={e => setWaitlistForm({...waitlistForm, name: e.target.value})}
                      placeholder="e.g., Janet Doe"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase tracking-wider opacity-60 block">Phone Number *</label>
                    <input 
                      required
                      type="tel"
                      className="w-full p-3 rounded-xl border border-gray-200 outline-none focus:ring-2 focus:ring-black/10 transition-all font-medium text-sm text-black"
                      value={waitlistForm.phone}
                      onChange={e => {
                        let val = e.target.value.replace(/\D/g, '');
                        if (val.length > 10) val = val.slice(0, 10);
                        let formatted = val;
                        if (val.length > 6) {
                          formatted = val.replace(/^(\d{3})(\d{3})(\d{0,4})/, '($1) $2-$3');
                        } else if (val.length > 3) {
                          formatted = val.replace(/^(\d{3})(\d{0,3})/, '($1) $2');
                        } else if (val.length > 0) {
                          formatted = `(${val}`;
                        }
                        setWaitlistForm({...waitlistForm, phone: formatted});
                      }}
                      placeholder="(999) 999-9999"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase tracking-wider opacity-60 block">Desired Area *</label>
                    <select
                      required
                      className="w-full p-3 rounded-xl border border-gray-200 outline-none focus:ring-2 focus:ring-black/10 transition-all font-medium text-sm text-black bg-white"
                      value={waitlistForm.department}
                      onChange={e => setWaitlistForm({...waitlistForm, department: e.target.value, service: ''})}
                    >
                      <option value="">Select an option...</option>
                      {(() => {
                        const list = [];
                        if (settings.showHair !== false) list.push({ value: 'hair', label: 'Hair' });
                        if (settings.showMakeup !== false) list.push({ value: 'makeup', label: 'Makeup' });
                        if (settings.showNails !== false) list.push({ value: 'nails', label: 'Nails' });
                        if (settings.showSpa !== false) list.push({ value: 'spa', label: 'Spa' });
                        if (settings.showClinic !== false) list.push({ value: 'clinic', label: 'Clinic' });
                        if (settings.showAesthetic !== false) list.push({ value: 'aesthetic', label: 'Aesthetic' });
                        return list.map(dept => (
                          <option key={dept.value} value={dept.value}>{dept.label}</option>
                        ));
                      })()}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase tracking-wider opacity-60 block">Desired Service</label>
                    <select
                      className="w-full p-3 rounded-xl border border-gray-200 outline-none focus:ring-2 focus:ring-black/10 transition-all font-medium text-sm text-black bg-white"
                      value={waitlistForm.service}
                      onChange={e => setWaitlistForm({...waitlistForm, service: e.target.value})}
                    >
                      <option value="">Select a service (optional)...</option>
                      {products
                        .filter(p => !waitlistForm.department || p.department === waitlistForm.department)
                        .map(p => (
                          <option key={p.id} value={p.title}>{p.title}</option>
                        ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase tracking-wider opacity-60 block">Preferred Date *</label>
                    <input 
                      required
                      type="date"
                      className="w-full p-3 rounded-xl border border-gray-200 outline-none focus:ring-2 focus:ring-black/10 transition-all font-medium text-sm text-black bg-white"
                      value={waitlistForm.preferredDate}
                      onChange={e => setWaitlistForm({...waitlistForm, preferredDate: e.target.value})}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase tracking-wider opacity-60 block">Preferred Period</label>
                    <select
                      className="w-full p-3 rounded-xl border border-gray-200 outline-none focus:ring-2 focus:ring-black/10 transition-all font-medium text-sm text-black bg-white"
                      value={waitlistForm.preferredPeriod}
                      onChange={e => setWaitlistForm({...waitlistForm, preferredPeriod: e.target.value})}
                    >
                      <option value="Morning">Morning</option>
                      <option value="Afternoon">Afternoon</option>
                      <option value="Night">Night</option>
                      <option value="Anytime">Anytime</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase tracking-wider opacity-60 block">Notes</label>
                    <textarea 
                      className="w-full p-3 rounded-xl border border-gray-200 outline-none focus:ring-2 focus:ring-black/10 transition-all font-medium text-sm text-black min-h-[80px]"
                      value={waitlistForm.notes}
                      onChange={e => setWaitlistForm({...waitlistForm, notes: e.target.value})}
                      placeholder="e.g., Any additional details..."
                    />
                  </div>

                  <button
                    disabled={isSavingWaitlist}
                    className="w-full py-4 rounded-xl text-white font-bold uppercase text-xs tracking-wider transition-all shadow-md mt-2 flex items-center justify-center gap-2"
                    style={{ backgroundColor: settings.primaryColor }}
                  >
                    {isSavingWaitlist ? <Loader2 className="animate-spin" size={16} /> : 'Send Request'}
                  </button>
                </form>
              </div>
            </motion.div>
          </div>
        )}

      </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
