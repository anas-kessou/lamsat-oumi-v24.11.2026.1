import type { Language, OccasionTag, OrderStatus } from '../types';

export const TRANSLATIONS: Record<
  Language,
  {
    nav: {
      home: string;
      catalog: string;
      assortment: string;
      favorites: string;
      history: string;
      cart: string;
      admin: string;
      returnHome: string;
    };
    hero: {
      kicker: string;
      title: string;
      subtitle: string;
      primaryCta: string;
      secondaryCta: string;
      trust1: string;
      trust2: string;
      trust3: string;
    };
    home: {
      promoKicker: string;
      promoDetailsBtn: string;
      promoProductsTitle: string;
      promoValidUntil: string;
      promoNoProducts: string;
      offersTitle: string;
      offersSubtitle: string;
      sliderLabel: string;
      prevSlide: string;
      nextSlide: string;
      goToSlide: string;
      slideOf: string;
      composeAssortmentBtn: string;
      browseCatalogBtn: string;
      popularTitle: string;
      favoritesTitle: string;
      seeAll: string;
      categoriesTitle: string;
      categoriesSubtitle: string;
      featuredTitle: string;
      featuredSubtitle: string;
      viewAll: string;
      craftTitle: string;
      craftBody: string;
      craftCta: string;
      socialTitle: string;
      socialSubtitle: string;
    };
    catalog: {
      title: string;
      subtitle: string;
      searchPlaceholder: string;
      allCategories: string;
      onlyAvailable: string;
      noResults: string;
      addToCart: string;
      viewDetails: string;
      unavailable: string;
      byWeight: string;
      byUnit: string;
      ingredients: string;
      nutrition: string;
      caloriesPer100g: string;
      askWhatsapp: string;
      perKg: string;
      addToFavorites: string;
      removeFromFavorites: string;
    };
    builder: {
      title: string;
      subtitle: string;
      step1Title: string;
      step2Title: string;
      step3Title: string;
      step4Title: string;
      step5Title: string;
      autoDist: string;
      autoDistDesc: string;
      manualDist: string;
      manualDistDesc: string;
      remainingToAllocate: string;
      allocatedTotal: string;
      remainingInCategory: string;
      autoFillRemaining: string;
      customGrams: string;
      addProduct: string;
      remove: string;
      boxSummary: string;
      totalWeight: string;
      totalPrice: string;
      addBoxToCart: string;
      saveFavorite: string;
      completeMessage: string;
      incompleteMessage: string;
      selectAtLeastOneCategory: string;
      noProductsInCategory: string;
      boxNamePlaceholder: string;
    };
    cart: {
      title: string;
      emptyTitle: string;
      emptyDesc: string;
      continueShopping: string;
      buildAssortment: string;
      individualItems: string;
      customBoxes: string;
      notesLabel: string;
      notesPlaceholder: string;
      totalLabel: string;
      whatsappCta: string;
      whatsappNotice: string;
      copyMessage: string;
      copied: string;
      fallbackLink: string;
      saveAsFavorite: string;
      favoriteNamePlaceholder: string;
      save: string;
      cancel: string;
      clearCart: string;
      addedToast: string;
    };
    favorites: {
      title: string;
      subtitle: string;
      productsTitle: string;
      ordersTitle: string;
      allOccasions: string;
      empty: string;
      loadToCart: string;
      sendWhatsapp: string;
      delete: string;
      occasions: Record<OccasionTag, string>;
    };
    history: {
      title: string;
      subtitle: string;
      notice: string;
      empty: string;
      reorder: string;
      reopenWhatsapp: string;
      viewMessage: string;
      statuses: Record<OrderStatus, string>;
    };
    footer: {
      contactTitle: string;
      followUs: string;
      whatsappDirect: string;
      navigation: string;
      aboutLink: string;
      rights: string;
    };
    settingsMenu: {
      openLabel: string;
      closeLabel: string;
      title: string;
      subtitle: string;
      languageTitle: string;
      installTitle: string;
      installIosHint: string;
      socialTitle: string;
      contactEmailTitle: string;
      supportTitle: string;
      supportAction: string;
      aboutTitle: string;
      aboutSubtitle: string;
    };
    about: {
      pageTitle: string;
      pageSubtitle: string;
      storyTitle: string;
      storyBody: string;
      offeringsTitle: string;
      offering1Title: string;
      offering1Body: string;
      offering2Title: string;
      offering2Body: string;
      offering3Title: string;
      offering3Body: string;
      contactTitle: string;
      emailLabel: string;
      addressLabel: string;
      deliveryLabel: string;
      whatsappSupportBtn: string;
      browseCatalogCta: string;
      buildAssortmentCta: string;
    };
  }
> = {
  fr: {
    nav: {
      home: 'Accueil',
      catalog: 'Catalogue',
      assortment: 'Assortiment',
      favorites: 'Favoris',
      history: 'Historique',
      cart: 'Panier',
      admin: 'Administration',
      returnHome: "Retour à l'accueil",
    },
    hero: {
      kicker: 'Pâtisserie Marocaine Artisanale & Traiteur Salé',
      title: 'La saveur authentique du fait-maison, préparée sur mesure.',
      subtitle:
        'Composez votre coffret au poids exact (de 1 kg à 6 kg) ou commandez nos créations à la carte, puis finalisez directement avec nous sur WhatsApp.',
      primaryCta: 'Composer mon assortiment',
      secondaryCta: 'Parcourir le catalogue',
      trust1: 'Façonné à la main à la commande',
      trust2: 'Amandes du terroir & miel pur',
      trust3: 'Échange direct sur WhatsApp',
    },
    home: {
      promoKicker: 'Offre du moment',
      promoDetailsBtn: 'Voir les détails de l’offre',
      promoProductsTitle: 'Créations incluses dans cette offre',
      promoValidUntil: 'Offre valable jusqu’au',
      promoNoProducts: 'Offre applicable sur notre sélection artisanale.',
      offersTitle: 'Offres & Promotions de la Maison',
      offersSubtitle: 'Faites glisser pour découvrir nos offres spéciales en cours.',
      sliderLabel: 'Promotions en cours',
      prevSlide: 'Promotion précédente',
      nextSlide: 'Promotion suivante',
      goToSlide: 'Aller à la promotion',
      slideOf: 'sur',
      composeAssortmentBtn: 'Composer votre assortiment',
      browseCatalogBtn: 'Parcourir le catalogue',
      popularTitle: 'Populaires',
      favoritesTitle: 'Favoris',
      seeAll: 'Voir tout',
      categoriesTitle: 'Nos univers gourmands',
      categoriesSubtitle: 'Explorez nos gammes sucrées et salées préparées selon les recettes familiales.',
      featuredTitle: 'Créations phares de la maison',
      featuredSubtitle: 'Les pâtisseries et mignardises salées les plus demandées par nos clients.',
      viewAll: 'Voir tout le catalogue',
      craftTitle: 'Une commande humaine, simple et directe',
      craftBody:
        'Chez Lamsat Oumi, pas de formulaire interminable ni de paiement rigide en ligne : préparez votre panier ou votre boîte personnalisée au gramme près, puis discutez directement avec nous sur WhatsApp pour convenir de la livraison et des détails.',
      craftCta: 'Discuter sur WhatsApp',
      socialTitle: 'Suivez nos préparations du jour',
      socialSubtitle: 'Retrouvez nos fournées, coffrets de fêtes et coulisses sur nos réseaux.',
    },
    catalog: {
      title: 'Catalogue des créations',
      subtitle: 'Commandez à l’unité ou au poids selon vos envies.',
      searchPlaceholder: 'Rechercher un gâteau, un salé ou un ingrédient...',
      allCategories: 'Toutes les catégories',
      onlyAvailable: 'Disponibles uniquement',
      noResults: 'Aucune création ne correspond à votre recherche.',
      addToCart: 'Ajouter au panier',
      viewDetails: 'Détails',
      unavailable: 'Indisponible actuellement',
      byWeight: 'Au poids',
      byUnit: 'À la boîte',
      ingredients: 'Ingrédients',
      nutrition: 'Valeurs & notes nutritionnelles',
      caloriesPer100g: 'kcal / 100g',
      askWhatsapp: 'Poser une question sur WhatsApp',
      perKg: '/ kg',
      addToFavorites: 'Ajouter aux favoris',
      removeFromFavorites: 'Retirer des favoris',
    },
    builder: {
      title: 'Atelier d’Assortiment Sur Mesure',
      subtitle: 'Composez votre coffret marocain au poids exact, catégorie par catégorie.',
      step1Title: '1. Choisir le poids total du coffret',
      step2Title: '2. Sélectionner vos catégories',
      step3Title: '3. Répartir le poids entre les catégories',
      step4Title: '4. Choisir vos pâtisseries et salés',
      step5Title: 'Récapitulatif de votre assortiment',
      autoDist: 'Répartition automatique',
      autoDistDesc: 'Divise le poids total équitablement entre vos catégories.',
      manualDist: 'Répartition manuelle',
      manualDistDesc: 'Ajustez librement chaque catégorie au gramme près.',
      remainingToAllocate: 'Reste à répartir',
      allocatedTotal: 'Total réparti',
      remainingInCategory: 'Poids restant dans cette catégorie',
      autoFillRemaining: 'Remplir le reste',
      customGrams: 'Grammes',
      addProduct: 'Ajouter',
      remove: 'Retirer',
      boxSummary: 'Composition du coffret',
      totalWeight: 'Poids total',
      totalPrice: 'Total estimé',
      addBoxToCart: 'Ajouter l’assortiment au panier',
      saveFavorite: 'Sauvegarder en favori',
      completeMessage: 'Votre assortiment est complet et prêt pour le panier.',
      incompleteMessage: 'Complétez le poids de chaque catégorie sélectionnée pour valider le coffret.',
      selectAtLeastOneCategory: 'Sélectionnez au moins une catégorie ci-dessus pour répartir le poids.',
      noProductsInCategory: 'Aucun produit disponible dans cette catégorie pour le moment.',
      boxNamePlaceholder: 'Mon assortiment personnalisé',
    },
    cart: {
      title: 'Votre Panier',
      emptyTitle: 'Votre panier est encore vide',
      emptyDesc: 'Ajoutez nos pâtisseries à la carte ou composez un assortiment au poids.',
      continueShopping: 'Voir le catalogue',
      buildAssortment: 'Créer un assortiment',
      individualItems: 'Produits individuels',
      customBoxes: 'Assortiments personnalisés',
      notesLabel: 'Précisions pour la commande (optionnel)',
      notesPlaceholder: 'Ex : date souhaitée, moins de sucre, occasion spéciale...',
      totalLabel: 'Total de la commande',
      whatsappCta: 'Commander via WhatsApp',
      whatsappNotice:
        'WhatsApp va s’ouvrir avec votre récapitulatif complet. Envoyez simplement le message dans WhatsApp pour nous transmettre votre demande et convenir de la livraison.',
      copyMessage: 'Copier le message',
      copied: 'Message copié !',
      fallbackLink: 'Ouvrir WhatsApp manuellement',
      saveAsFavorite: 'Enregistrer ce panier en favori',
      favoriteNamePlaceholder: 'Nom du favori (ex : Plateau Ramadan)',
      save: 'Enregistrer',
      cancel: 'Annuler',
      clearCart: 'Vider le panier',
      addedToast: 'Ajouté au panier',
    },
    favorites: {
      title: 'Commandes Favorites',
      subtitle: 'Retrouvez vos assortiments et paniers enregistrés par occasion.',
      productsTitle: 'Produits favoris',
      ordersTitle: 'Assortiments et paniers enregistrés',
      allOccasions: 'Toutes les occasions',
      empty: 'Aucun favori enregistré pour cette occasion.',
      loadToCart: 'Ajouter au panier',
      sendWhatsapp: 'Commander sur WhatsApp',
      delete: 'Supprimer',
      occasions: {
        Family: 'Famille',
        Ramadan: 'Ramadan',
        Office: 'Bureau',
        Wedding: 'Mariage',
        Party: 'Réception / Fête',
        Personal: 'Personnel',
      },
    },
    history: {
      title: 'Historique de mes Préparations',
      subtitle: 'Vos récapitulatifs préparés localement sur cet appareil.',
      notice:
        'L’ouverture de WhatsApp initie la discussion mais ne confirme pas automatiquement une commande. La confirmation finale se fait directement avec notre équipe sur WhatsApp.',
      empty: 'Vous n’avez pas encore initié de commande WhatsApp depuis cet appareil.',
      reorder: 'Recharger dans le panier',
      reopenWhatsapp: 'Rouvrir sur WhatsApp',
      viewMessage: 'Voir le message',
      statuses: {
        draft: 'Brouillon',
        whatsapp_handoff: 'Envoyé vers WhatsApp',
        confirmed: 'Confirmée par la maison',
        preparing: 'En préparation',
        ready: 'Prête',
        delivered: 'Livrée',
        cancelled: 'Annulée',
      },
    },
    footer: {
      contactTitle: 'Contact & Atelier',
      followUs: 'Réseaux sociaux',
      whatsappDirect: 'Écrire sur WhatsApp',
      navigation: 'Navigation',
      aboutLink: 'À propos de Lamsat Oumi',
      rights: 'Tous droits réservés.',
    },
    settingsMenu: {
      openLabel: 'Paramètres',
      closeLabel: 'Fermer les paramètres',
      title: 'Paramètres',
      subtitle: 'Préférences, assistance & informations',
      languageTitle: 'Langue de l’application',
      installTitle: 'Application mobile',
      installIosHint: 'Astuce Safari : appuyez sur Partager puis « Sur l’écran d’accueil ».',
      socialTitle: 'Nous suivre',
      contactEmailTitle: 'E-mail de contact',
      supportTitle: 'Assistance client',
      supportAction: 'Contacter le support sur WhatsApp',
      aboutTitle: 'À propos de Lamsat Oumi',
      aboutSubtitle: 'Notre savoir-faire et nos coordonnées',
    },
    about: {
      pageTitle: 'À propos de Lamsat Oumi',
      pageSubtitle: 'Pâtisserie marocaine faite maison & traiteur salé préparés à la commande.',
      storyTitle: 'L’esprit Lamsat Oumi',
      storyBody:
        'Lamsat Oumi est une maison dédiée aux saveurs authentiques du fait-maison marocain. Chaque gâteau aux amandes, biscuit traditionnel ou assortiment salé est pensé pour accompagner vos moments en famille, fêtes et réceptions avec simplicité et soin.',
      offeringsTitle: 'Ce que nous proposons',
      offering1Title: 'Pâtisseries & salés faits maison',
      offering1Body:
        'Découvrez une sélection de pâtisseries marocaines sucrées et de mignardises salées disponibles au poids ou à la boîte.',
      offering2Title: 'Assortiments sur mesure (1 kg à 6 kg)',
      offering2Body:
        'Composez facilement votre propre coffret multi-catégories selon le poids souhaité avec calcul transparent en temps réel.',
      offering3Title: 'Commande humaine via WhatsApp',
      offering3Body:
        'Préparez votre panier ou votre boîte personnalisée sur l’application, puis échangez directement avec nous sur WhatsApp.',
      contactTitle: 'Coordonnées & Support',
      emailLabel: 'E-mail',
      addressLabel: 'Localisation',
      deliveryLabel: 'Livraison',
      whatsappSupportBtn: 'Contacter le support WhatsApp',
      browseCatalogCta: 'Parcourir les produits',
      buildAssortmentCta: 'Composer un assortiment',
    },
  },
  ar: {
    nav: {
      home: 'الرئيسية',
      catalog: 'المنتجات',
      assortment: 'تشكيلة مخصصة',
      favorites: 'المفضلة',
      history: 'السجل',
      cart: 'السلة',
      admin: 'الإدارة',
      returnHome: 'العودة إلى الرئيسية',
    },
    hero: {
      kicker: 'حلويات ومملحات مغربية منزلية أصيلة',
      title: 'نكهة البيت المغربي الأصيل، محضّرة خصيصاً لطلبكم.',
      subtitle:
        'كوّنوا تشكيلتكم بالوزن الدقيق (من 1 كلغ إلى 6 كلغ) أو اطلبوا حلوياتكم المفضلة بالقطعة، ثم تواصلوا معنا مباشرة عبر واتساب لتأكيد الطلب.',
      primaryCta: 'تكوين تشكيلة مخصصة',
      secondaryCta: 'تصفح جميع المنتجات',
      trust1: 'تحضير منزلي يدوي عند الطلب',
      trust2: 'لوز بلدي وعسل حر طبيعي',
      trust3: 'تواصل مباشر عبر واتساب',
    },
    home: {
      promoKicker: 'عرض خاص',
      promoDetailsBtn: 'عرض تفاصيل العرض',
      promoProductsTitle: 'المنتجات المشمولة في هذا العرض',
      promoValidUntil: 'العرض ساري إلى غاية',
      promoNoProducts: 'يسري هذا العرض على مختاراتنا المنزلية.',
      offersTitle: 'عروض وتخفيضات الدار',
      offersSubtitle: 'اسحبوا يميناً أو يساراً لاكتشاف جميع العروض الحالية.',
      sliderLabel: 'العروض الحالية',
      prevSlide: 'العرض السابق',
      nextSlide: 'العرض التالي',
      goToSlide: 'الانتقال إلى العرض',
      slideOf: 'من',
      composeAssortmentBtn: 'كوّن طلبيتك الخاصة',
      browseCatalogBtn: 'تصفح المنتجات',
      popularTitle: 'الأكثر طلباً',
      favoritesTitle: 'المفضلة',
      seeAll: 'عرض الكل',
      categoriesTitle: 'أقسام الحلويات والمملحات',
      categoriesSubtitle: 'اكتشفوا تشكيلتنا المتنوعة المحضّرة بوصفات عائلية أصيلة.',
      featuredTitle: 'إبداعات الدار المختارة',
      featuredSubtitle: 'أكثر الحلويات والمملحات طلباً لدى زبائننا الكرام.',
      viewAll: 'عرض كل المنتجات',
      craftTitle: 'طلب بسيط ومباشر بدون تعقيد',
      craftBody:
        'في لمسة أمي لا حاجة لاستمارات طويلة أو دفع إلكتروني معقد: جهّزوا سلتكم أو علبتكم المخصصة بالغرام، ثم أرسلوا الملخص مباشرة إلينا عبر واتساب للاتفاق على التوصيل وكل التفاصيل.',
      craftCta: 'التواصل عبر واتساب',
      socialTitle: 'تابعوا جديد مطبخنا',
      socialSubtitle: 'شاهدوا تحضيراتنا اليومية وعلب المناسبات على صفحاتنا.',
    },
    catalog: {
      title: 'قائمة الحلويات والمملحات',
      subtitle: 'اطلبوا بالوزن أو بالعلبة حسب رغبتكم.',
      searchPlaceholder: 'ابحث عن حلوى، مملحة أو مكون...',
      allCategories: 'جميع الفئات',
      onlyAvailable: 'المتوفرة فقط',
      noResults: 'لا توجد منتجات مطابقة لبحثكم.',
      addToCart: 'أضف إلى السلة',
      viewDetails: 'التفاصيل',
      unavailable: 'غير متوفر حالياً',
      byWeight: 'بالوزن',
      byUnit: 'بالعلبة',
      ingredients: 'المكونات',
      nutrition: 'القيمة الغذائية وملاحظات',
      caloriesPer100g: 'سعرة / 100غ',
      askWhatsapp: 'استفسار عبر واتساب',
      perKg: '/ كلغ',
      addToFavorites: 'إضافة إلى المفضلة',
      removeFromFavorites: 'إزالة من المفضلة',
    },
    builder: {
      title: 'ورشة التشكيلة المخصصة بالوزن',
      subtitle: 'صمّموا علبة الحلويات المغربية بالوزن الدقيق فئةً بفئة.',
      step1Title: '1. اختيار الوزن الإجمالي للعلبة',
      step2Title: '2. اختيار الفئات المرغوبة',
      step3Title: '3. توزيع الوزن على الفئات',
      step4Title: '4. اختيار المنتجات بالغرام',
      step5Title: 'ملخص التشكيلة المخصصة',
      autoDist: 'توزيع تلقائي متساوٍ',
      autoDistDesc: 'يقسم الوزن الإجمالي بالتساوي بين الفئات المختارة.',
      manualDist: 'توزيع يدوي دقيق',
      manualDistDesc: 'اضبطوا وزن كل فئة بالغرام حسب ذوقكم.',
      remainingToAllocate: 'المتبقي للتوزيع',
      allocatedTotal: 'الوزن الموزع',
      remainingInCategory: 'الوزن المتبقي في هذه الفئة',
      autoFillRemaining: 'ملء الوزن المتبقي',
      customGrams: 'غرام',
      addProduct: 'إضافة',
      remove: 'إزالة',
      boxSummary: 'مكونات العلبة',
      totalWeight: 'الوزن الإجمالي',
      totalPrice: 'المجموع التقديري',
      addBoxToCart: 'إضافة التشكيلة إلى السلة',
      saveFavorite: 'حفظ في المفضلة',
      completeMessage: 'تشكيلتكم مكتملة وجاهزة للإضافة إلى السلة.',
      incompleteMessage: 'يرجى استكمال وزن كل فئة مختارة قبل إضافة العلبة.',
      selectAtLeastOneCategory: 'اختر فئة واحدة على الأقل أعلاه لتوزيع الوزن.',
      noProductsInCategory: 'لا توجد منتجات متوفرة في هذه الفئة حالياً.',
      boxNamePlaceholder: 'تشكيلتي المخصصة',
    },
    cart: {
      title: 'سلة المشتريات',
      emptyTitle: 'سلتكم فارغة حالياً',
      emptyDesc: 'أضيفوا منتجات فردية أو صمّموا علبة مخصصة بالوزن.',
      continueShopping: 'تصفح المنتجات',
      buildAssortment: 'تكوين تشكيلة',
      individualItems: 'المنتجات الفردية',
      customBoxes: 'التشكيلات المخصصة',
      notesLabel: 'ملاحظات إضافية للطلب (اختياري)',
      notesPlaceholder: 'مثال: التاريخ المطلوب، مناسبة خاصة، طلب تعديل...',
      totalLabel: 'المجموع الإجمالي',
      whatsappCta: 'الطلب عبر واتساب',
      whatsappNotice:
        'سيتم فتح تطبيق واتساب مع ملخص طلبكم الكامل. يُرجى إرسال الرسالة داخل واتساب لإتمام التواصل وتأكيد التوفر والتوصيل.',
      copyMessage: 'نسخ نص الطلب',
      copied: 'تم النسخ!',
      fallbackLink: 'فتح واتساب يدوياً',
      saveAsFavorite: 'حفظ هذه السلة في المفضلة',
      favoriteNamePlaceholder: 'اسم التشكيلة (مثال: علبة رمضان)',
      save: 'حفظ',
      cancel: 'إلغاء',
      clearCart: 'إفراغ السلة',
      addedToast: 'تمت الإضافة إلى السلة',
    },
    favorites: {
      title: 'الطلبات المفضلة',
      subtitle: 'استرجعوا سلاتكم وتشكيلاتكم المحفوظة حسب المناسبة.',
      productsTitle: 'المنتجات المفضلة',
      ordersTitle: 'التشكيلات والسلات المحفوظة',
      allOccasions: 'كل المناسبات',
      empty: 'لا توجد طلبات محفوظة لهذه المناسبة.',
      loadToCart: 'إعادة للسلة',
      sendWhatsapp: 'طلب عبر واتساب',
      delete: 'حذف',
      occasions: {
        Family: 'العائلة',
        Ramadan: 'رمضان',
        Office: 'العمل / المكتب',
        Wedding: 'زفاف',
        Party: 'حفل / ضيافة',
        Personal: 'شخصي',
      },
    },
    history: {
      title: 'سجل التحضيرات السابقة',
      subtitle: 'ملخصات الطلبات المحفوظة محلياً على هذا الجهاز.',
      notice:
        'فتح رابط واتساب يبدأ المحادثة ولا يعني تأكيد الطلب تلقائياً. يتم التأكيد النهائي مباشرة عبر المحادثة معنا في واتساب.',
      empty: 'لم يتم بدء أي طلب عبر واتساب من هذا الجهاز بعد.',
      reorder: 'إعادة الطلب للسلة',
      reopenWhatsapp: 'إعادة فتح واتساب',
      viewMessage: 'عرض الرسالة',
      statuses: {
        draft: 'مسودة',
        whatsapp_handoff: 'تم التحويل إلى واتساب',
        confirmed: 'مؤكد من الدار',
        preparing: 'قيد التحضير',
        ready: 'جاهز',
        delivered: 'تم التوصيل',
        cancelled: 'ملغى',
      },
    },
    footer: {
      contactTitle: 'التواصل والورشة',
      followUs: 'حساباتنا الاجتماعية',
      whatsappDirect: 'مراسلة واتساب',
      navigation: 'روابط سريعة',
      aboutLink: 'حول لمسة أمي',
      rights: 'جميع الحقوق محفوظة.',
    },
    settingsMenu: {
      openLabel: 'الإعدادات',
      closeLabel: 'إغلاق الإعدادات',
      title: 'الإعدادات',
      subtitle: 'التفضيلات والدعم ومعلومات التطبيق',
      languageTitle: 'لغة التطبيق',
      installTitle: 'تطبيق الهاتف',
      installIosHint: 'على الآيفون: اضغط على مشاركة ثم «إضافة إلى الشاشة الرئيسية».',
      socialTitle: 'حساباتنا الاجتماعية',
      contactEmailTitle: 'البريد الإلكتروني للتواصل',
      supportTitle: 'دعم الزبائن',
      supportAction: 'التواصل مع الدعم عبر واتساب',
      aboutTitle: 'حول لمسة أمي',
      aboutSubtitle: 'تعرف على تطبيقنا ومعلومات التواصل',
    },
    about: {
      pageTitle: 'حول لمسة أمي',
      pageSubtitle: 'حلويات ومملحات مغربية منزلية محضّرة خصيصاً لطلبكم.',
      storyTitle: 'ما هي لمسة أمي؟',
      storyBody:
        'لمسة أمي مساحة مخصصة لتقديم الحلويات المغربية الأصيلة والمملحات المنزلية المحضّرة بعناية، لتناسب جمعاتكم العائلية وأعيادكم ومناسباتكم بتجربة طلب سهلة ومباشرة.',
      offeringsTitle: 'تجربتنا وما نقدمه',
      offering1Title: 'حلويات ومملحات منزلية',
      offering1Body:
        'تشكيلة متنوعة من الحلويات المغربية التقليدية والمملحات المتوفرة حسب الوزن أو بالعلبة.',
      offering2Title: 'تشكيلة مخصصة (من 1 كلغ إلى 6 كلغ)',
      offering2Body:
        'صمّموا علبتكم الخاصة ووزّعوا الأوزان بين الفئات والمنتجات بسهولة مع احتساب تلقائي للسعر.',
      offering3Title: 'طلب مباشر عبر واتساب',
      offering3Body:
        'جهّزوا طلبكم داخل التطبيق ثم تواصلوا معنا مباشرة عبر واتساب لتأكيد التفاصيل والتوصيل.',
      contactTitle: 'معلومات التواصل والدعم',
      emailLabel: 'البريد الإلكتروني',
      addressLabel: 'العنوان',
      deliveryLabel: 'التوصيل',
      whatsappSupportBtn: 'مراسلة الدعم عبر واتساب',
      browseCatalogCta: 'تصفح المنتجات',
      buildAssortmentCta: 'تكوين تشكيلة مخصصة',
    },
  },
  en: {
    nav: {
      home: 'Home',
      catalog: 'Catalog',
      assortment: 'Assortment',
      favorites: 'Favorites',
      history: 'History',
      cart: 'Cart',
      admin: 'Admin',
      returnHome: 'Return home',
    },
    hero: {
      kicker: 'Artisanal Moroccan Pastries & Savory Catering',
      title: 'Authentic homemade Moroccan pastries, tailored to your table.',
      subtitle:
        'Build your custom box by exact weight (1 kg to 6 kg) or shop individual creations, then send your order directly to us on WhatsApp.',
      primaryCta: 'Build custom assortment',
      secondaryCta: 'Browse catalog',
      trust1: 'Handcrafted fresh to order',
      trust2: 'Local almonds & pure honey',
      trust3: 'Direct WhatsApp ordering',
    },
    home: {
      promoKicker: 'Featured offer',
      promoDetailsBtn: 'View offer details',
      promoProductsTitle: 'Included creations & details',
      promoValidUntil: 'Offer valid until',
      promoNoProducts: 'Offer applies to our handcrafted house selection.',
      offersTitle: 'House Offers & Promotions',
      offersSubtitle: 'Slide side to side to explore all active seasonal offers.',
      sliderLabel: 'Current promotions',
      prevSlide: 'Previous promotion',
      nextSlide: 'Next promotion',
      goToSlide: 'Go to promotion',
      slideOf: 'of',
      composeAssortmentBtn: 'Compose Your Assortment',
      browseCatalogBtn: 'Browse Catalog',
      popularTitle: 'Popular',
      favoritesTitle: 'Favourites',
      seeAll: 'See all',
      categoriesTitle: 'Explore our collections',
      categoriesSubtitle: 'Sweet pastries and savory catering bites crafted from heritage family recipes.',
      featuredTitle: 'Signature house creations',
      featuredSubtitle: 'Our most requested Moroccan sweets and savory delicacies.',
      viewAll: 'View full catalog',
      craftTitle: 'Simple, human-to-human ordering',
      craftBody:
        'At Lamsat Oumi, there are no mandatory checkout forms or rigid online payments. Prepare your cart or weight-based box, then chat directly with us on WhatsApp to confirm delivery and customize any detail.',
      craftCta: 'Chat on WhatsApp',
      socialTitle: 'Fresh from our kitchen',
      socialSubtitle: 'Follow daily batches, festive boxes, and kitchen moments.',
    },
    catalog: {
      title: 'Pastry & Savory Catalog',
      subtitle: 'Order individual boxes or choose your exact weight.',
      searchPlaceholder: 'Search pastries, savory bites, or ingredients...',
      allCategories: 'All categories',
      onlyAvailable: 'Available only',
      noResults: 'No creations match your search.',
      addToCart: 'Add to cart',
      viewDetails: 'Details',
      unavailable: 'Currently unavailable',
      byWeight: 'By weight',
      byUnit: 'By box',
      ingredients: 'Ingredients',
      nutrition: 'Nutritional info',
      caloriesPer100g: 'kcal / 100g',
      askWhatsapp: 'Ask on WhatsApp',
      perKg: '/ kg',
      addToFavorites: 'Add to favourites',
      removeFromFavorites: 'Remove from favourites',
    },
    builder: {
      title: 'Custom Weight Assortment Builder',
      subtitle: 'Design your bespoke Moroccan pastry box down to the exact gram.',
      step1Title: '1. Choose total box weight',
      step2Title: '2. Select categories',
      step3Title: '3. Distribute weight across categories',
      step4Title: '4. Select pastries and savory items',
      step5Title: 'Assortment summary',
      autoDist: 'Automatic split',
      autoDistDesc: 'Divides the total weight evenly across your selected categories.',
      manualDist: 'Manual distribution',
      manualDistDesc: 'Adjust each category allocation with gram-level precision.',
      remainingToAllocate: 'Remaining to allocate',
      allocatedTotal: 'Allocated total',
      remainingInCategory: 'Remaining weight in category',
      autoFillRemaining: 'Fill remaining weight',
      customGrams: 'Grams',
      addProduct: 'Add',
      remove: 'Remove',
      boxSummary: 'Box breakdown',
      totalWeight: 'Total weight',
      totalPrice: 'Estimated total',
      addBoxToCart: 'Add assortment to cart',
      saveFavorite: 'Save as favorite',
      completeMessage: 'Your custom box is complete and ready for the cart.',
      incompleteMessage: 'Finish filling every selected category to match the total box weight.',
      selectAtLeastOneCategory: 'Select at least one category above to distribute weight.',
      noProductsInCategory: 'No available products in this category yet.',
      boxNamePlaceholder: 'My custom assortment',
    },
    cart: {
      title: 'Shopping Cart',
      emptyTitle: 'Your cart is currently empty',
      emptyDesc: 'Browse individual pastries or create a weight-based custom box.',
      continueShopping: 'Browse catalog',
      buildAssortment: 'Build assortment',
      individualItems: 'Individual products',
      customBoxes: 'Custom assortment boxes',
      notesLabel: 'Order notes (optional)',
      notesPlaceholder: 'E.g. preferred date, occasion, dietary notes...',
      totalLabel: 'Order total',
      whatsappCta: 'Order via WhatsApp',
      whatsappNotice:
        'WhatsApp will open with your complete prefilled order summary. Please send the message in WhatsApp so we can confirm availability and delivery with you.',
      copyMessage: 'Copy message',
      copied: 'Copied!',
      fallbackLink: 'Open WhatsApp manually',
      saveAsFavorite: 'Save cart as favorite',
      favoriteNamePlaceholder: 'Favorite name (e.g. Ramadan Tray)',
      save: 'Save',
      cancel: 'Cancel',
      clearCart: 'Clear cart',
      addedToast: 'Added to cart',
    },
    favorites: {
      title: 'Favorite Orders',
      subtitle: 'Reopen saved carts and custom assortments by occasion.',
      productsTitle: 'Favourite products',
      ordersTitle: 'Saved boxes & carts',
      allOccasions: 'All occasions',
      empty: 'No favorite orders saved for this occasion.',
      loadToCart: 'Add to cart',
      sendWhatsapp: 'Order via WhatsApp',
      delete: 'Delete',
      occasions: {
        Family: 'Family',
        Ramadan: 'Ramadan',
        Office: 'Office',
        Wedding: 'Wedding',
        Party: 'Party',
        Personal: 'Personal',
      },
    },
    history: {
      title: 'Order Preparations History',
      subtitle: 'Recently prepared order summaries stored locally on this device.',
      notice:
        'Opening WhatsApp initiates a direct chat and does not automatically confirm an order. Final confirmation happens directly with our team on WhatsApp.',
      empty: 'No WhatsApp order handoffs recorded on this device yet.',
      reorder: 'Load into cart',
      reopenWhatsapp: 'Reopen in WhatsApp',
      viewMessage: 'View message',
      statuses: {
        draft: 'Draft',
        whatsapp_handoff: 'WhatsApp Handoff Initiated',
        confirmed: 'Confirmed by Store',
        preparing: 'Preparing',
        ready: 'Ready',
        delivered: 'Delivered',
        cancelled: 'Cancelled',
      },
    },
    footer: {
      contactTitle: 'Contact & Kitchen',
      followUs: 'Social Media',
      whatsappDirect: 'Message on WhatsApp',
      navigation: 'Navigation',
      aboutLink: 'About Lamsat Oumi',
      rights: 'All rights reserved.',
    },
    settingsMenu: {
      openLabel: 'Settings',
      closeLabel: 'Close settings',
      title: 'Settings',
      subtitle: 'Preferences, support & store details',
      languageTitle: 'Language',
      installTitle: 'Mobile App',
      installIosHint: 'Safari tip: tap Share, then "Add to Home Screen".',
      socialTitle: 'Follow us',
      contactEmailTitle: 'Contact email',
      supportTitle: 'Customer support',
      supportAction: 'Message support on WhatsApp',
      aboutTitle: 'About Lamsat Oumi',
      aboutSubtitle: 'Learn more about our home kitchen & ordering',
    },
    about: {
      pageTitle: 'About Lamsat Oumi',
      pageSubtitle: 'Homemade Moroccan pastries & savory catering crafted to order.',
      storyTitle: 'What is Lamsat Oumi?',
      storyBody:
        'Lamsat Oumi brings homemade Moroccan pastries and artisanal savory catering into a simple mobile ordering experience for family gatherings, celebrations, and everyday hospitality.',
      offeringsTitle: 'What We Offer',
      offering1Title: 'Homemade Moroccan Pastries & Savory Catering',
      offering1Body:
        'Browse almond pastries, traditional cakes, biscuits, and savory bites sold by weight or convenient boxes.',
      offering2Title: 'Custom Assortments (1 kg to 6 kg)',
      offering2Body:
        'Compose your own multi-category box by exact weight with automatic or manual distribution and instant pricing.',
      offering3Title: 'Direct WhatsApp Ordering',
      offering3Body:
        'Prepare your cart or custom box in the app, then connect directly with us on WhatsApp to finalize your order.',
      contactTitle: 'Contact & Support',
      emailLabel: 'Email',
      addressLabel: 'Location',
      deliveryLabel: 'Delivery',
      whatsappSupportBtn: 'Contact WhatsApp Support',
      browseCatalogCta: 'Browse products',
      buildAssortmentCta: 'Build custom assortment',
    },
  },
};
