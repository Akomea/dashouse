export type Dictionary = {
  nav: {
    home: string;
    story: string;
    menu: string;
    reservations: string;
    giftShop: string;
    adopt: string;
    voucher: string;
    contact: string;
    langLabel: string;
  };
  hero: {
    line1Lead: string;
    line1Trail: string;
    line2Lead: string;
    line2Trail: string;
    lead: string;
    seeMenu: string;
    reserve: string;
  };
  story: {
    eyebrow: string;
    heading: string;
    body: string;
    adoptCta: string;
  };
  support: {
    navLabel: string;
    cta: string;
    monthlyCta: string;
    blurb: string;
    eyebrow: string;
    heading: string;
    body1: string;
    body2: string;
    panelTitle: string;
  };
  menu: {
    cafeEyebrow: string;
    heading: string;
    download: string;
    loading: string;
    ourMenu: string;
    vegetarian: string;
    vegan: string;
    glutenFree: string;
  };
  testimonials: {
    eyebrow: string;
    heading: string;
    basedOn: string;
    readMore: string;
    readAll: string;
    writeReview: string;
    poweredBy: string;
  };
  reservations: {
    eyebrow: string;
    heading: string;
    body: string;
  };
  contact: {
    address: string;
    phone: string;
    email: string;
    time: string;
    closed: string;
    fallbackAddressLine1: string;
    fallbackAddressLine2: string;
    mapTitle: string;
  };
  days: {
    monday: string;
    tuesday: string;
    wednesday: string;
    thursday: string;
    friday: string;
    saturday: string;
    sunday: string;
  };
  daysAbbr: {
    monday: string;
    tuesday: string;
    wednesday: string;
    thursday: string;
    friday: string;
    saturday: string;
    sunday: string;
  };
  giftShop: {
    title: string;
    subtitle: string;
    empty: string;
    noImage: string;
    aboutHeading: string;
    aboutBody: string;
    close: string;
    from: string;
    addToCart: string;
    color: string;
    size: string;
    variant: string;
    quantity: string;
    viewCart: string;
    cartTitle: string;
    cartEmpty: string;
    continueShopping: string;
    visitGiftShop: string;
    remove: string;
    country: string;
    euOnly: string;
    subtotal: string;
    shipping: string;
    calculating: string;
    deliveryDays: string;
    total: string;
    checkout: string;
    redirecting: string;
    errorGeneric: string;
    errorUnavailable: string;
    successTitle: string;
    successBody: string;
    inCafe: string;
    home: string;
    shopOnline: string;
    shopOnlineIntro: string;
    inCafeHeading: string;
    inCafeIntro: string;
    itemsCount: string;
    sortLabel: string;
    sortFeatured: string;
    sortPriceAsc: string;
    sortPriceDesc: string;
    moreColoursSizes: string;
    moreColours: string;
    moreSizes: string;
    taxNote: string;
    description: string;
    shippingHeading: string;
    shippingBody: string;
    trustPrinted: string;
    trustSecure: string;
    trustSupport: string;
    inCafeNotice: string;
    relatedHeading: string;
    cartDrawerTitle: string;
    backToShop: string;
    notFoundTitle: string;
    notFoundBody: string;
    decrease: string;
    increase: string;
    unavailableCombo: string;
    buyNow: string;
    chooseOption: string;
  };
  adopt: {
    title: string;
    subtitle: string;
    intro: string;
    download: string;
    submit: string;
    submitting: string;
    success: string;
    error: string;
    outageTitle: string;
    outageBody: string;
    outageEmail: string;
    requiredNote: string;
    validationFix: string;
    fieldRequired: string;
    fieldEmail: string;
    fieldConsent: string;
    smtpMissing: string;
    openMailApp: string;
    yes: string;
    no: string;
    notApplicable: string;
    notYet: string;
    sections: {
      personal: string;
      household: string;
      living: string;
      employment: string;
      experience: string;
      motivation: string;
      additional: string;
    };
    fields: {
      fullName: string;
      dateOfBirth: string;
      phone: string;
      email: string;
      address: string;
      cityPostal: string;
      householdSize: string;
      children: string;
      childrenAges: string;
      otherAnimals: string;
      otherAnimalsDetail: string;
      homeType: string;
      apartment: string;
      house: string;
      livingSpace: string;
      balcony: string;
      secured: string;
      renting: string;
      landlordPermission: string;
      employmentStatus: string;
      fullTime: string;
      partTime: string;
      selfEmployed: string;
      student: string;
      vocationalTraining: string;
      notEmployed: string;
      profession: string;
      hoursAway: string;
      lessThan4: string;
      hours4to6: string;
      hours6to8: string;
      moreThan8: string;
      hadCats: string;
      hadCatsDetail: string;
      specialNeeds: string;
      whyAdopt: string;
      whichCats: string;
      anythingElse: string;
      consent: string;
      placeDate: string;
      signature: string;
    };
  };
  footer: {
    copyright: string;
    imprint: string;
    privacy: string;
  };
  legal: {
    lastUpdated: string;
    bindingNote: string;
  };
  feedback: {
    button: string;
    title: string;
    intro: string;
    typeLabel: string;
    types: { suggestion: string; feedback: string; issue: string };
    message: string;
    messagePlaceholder: string;
    name: string;
    email: string;
    optional: string;
    submit: string;
    sending: string;
    success: string;
    sendAnother: string;
    error: string;
    invalid: string;
    close: string;
  };
  voucher: {
    title: string;
    subtitle: string;
    amountLabel: string;
    customAmount: string;
    customHint: string;
    recipientLabel: string;
    recipientPlaceholder: string;
    messageLabel: string;
    messagePlaceholder: string;
    newsletterOptIn: string;
    buy: string;
    redirecting: string;
    errorGeneric: string;
    errorAmount: string;
    howHeading: string;
    howSteps: string[];
    terms: string;
    taxNote: string;
    successTitle: string;
    successIntro: string;
    pendingBody: string;
    notFound: string;
    cardTitle: string;
    cardValue: string;
    cardCode: string;
    cardFor: string;
    cardRedeem: string;
    cardOneTime: string;
    print: string;
    emailNote: string;
    redeemedNote: string;
    cancelledNote: string;
    backHome: string;
    promoEyebrow: string;
    promoHeading: string;
    promoBody: string;
    promoCta: string;
  };
  newsletter: {
    eyebrow: string;
    heading: string;
    body: string;
    emailLabel: string;
    emailPlaceholder: string;
    consent: string;
    submit: string;
    sending: string;
    success: string;
    error: string;
    invalid: string;
    footerHeading: string;
  };
};

export const en: Dictionary = {
  nav: {
    home: "Home",
    story: "Story",
    menu: "Menu",
    reservations: "Reservations",
    giftShop: "Gift Shop",
    adopt: "Adoption",
    voucher: "Gift voucher",
    contact: "Contact",
    langLabel: "Language",
  },
  hero: {
    line1Lead: "Your cozy",
    line1Trail: "spot",
    line2Lead: "in the",
    line2Trail: "Sixth.",
    lead: "Cat café & café in Vienna 1060 – coffee in soft-pawed company.",
    seeMenu: "See Menu",
    reserve: "Reserve a Table",
  },
  story: {
    eyebrow: "Our Story",
    heading: "Coffee, Cocktails, and Adorable Cats",
    body: "Where great coffee, handcrafted cocktails, and the company of furry friends await you! With over 500 cats and dogs rescued and adopted, every sip you take and every moment you spend here helps us continue this incredible journey.",
    adoptCta: "Adopt a cat",
  },
  support: {
    navLabel: "Support & Donate",
    cta: "Support & Donate",
    monthlyCta: "Or become a monthly cat sponsor",
    blurb: "Every contribution helps cover food, litter and vet bills for our rescues.",
    eyebrow: "Support Us",
    heading: "Help Us Care for Our Rescues",
    body1: "Das House is home to rescue cats waiting for their forever families. With your help we've already found loving homes for over 500 cats and dogs.",
    body2: "Every coffee you send through Ko-fi goes straight to food, litter, vaccinations and vet bills. No amount is too small, and even one coffee makes a difference.",
    panelTitle: "Support Das House on Ko-fi",
  },
  menu: {
    cafeEyebrow: "DASHOUSE Cafe Bar",
    heading: "Menu",
    download: "Download Full Menu",
    loading: "Loading our delicious menu...",
    ourMenu: "Our Menu",
    vegetarian: "Vegetarian",
    vegan: "Vegan",
    glutenFree: "Gluten Free",
  },
  testimonials: {
    eyebrow: "Testimonials",
    heading: "What Our Guests Say",
    basedOn: "based on {count} Google reviews",
    readMore: "View on Google",
    readAll: "Read all reviews on Google",
    writeReview: "Write a review",
    poweredBy: "Reviews from Google",
  },
  reservations: {
    eyebrow: "Book Your Visit",
    heading: "Reservations",
    body: "Reserve your table online in just a few clicks. Choose your date, time, and party size — we look forward to welcoming you to Das House.",
  },
  contact: {
    address: "Address:",
    phone: "Phone Number:",
    email: "Email:",
    time: "Time:",
    closed: "Closed",
    fallbackAddressLine1: "Austria, Vienna",
    fallbackAddressLine2: "Gumpendorfer strasse 51",
    mapTitle: "Das House Map",
  },
  days: {
    monday: "Monday",
    tuesday: "Tuesday",
    wednesday: "Wednesday",
    thursday: "Thursday",
    friday: "Friday",
    saturday: "Saturday",
    sunday: "Sunday",
  },
  daysAbbr: {
    monday: "Mon",
    tuesday: "Tue",
    wednesday: "Wed",
    thursday: "Thu",
    friday: "Fri",
    saturday: "Sat",
    sunday: "Sun",
  },
  giftShop: {
    title: "Das House Gift Shop",
    subtitle: "Take a piece of Das House home with you",
    empty: "No gift shop items available at the moment.",
    noImage: "No image",
    aboutHeading: "About Our Merchandise",
    aboutBody:
      "All our merchandise is carefully selected and designed to reflect the spirit of Das House. From cozy t-shirts to beautiful mugs and unique coasters, each item helps support our mission of caring for cats and creating a warm community space.",
    close: "Close",
    from: "from",
    addToCart: "Add to cart",
    color: "Colour",
    size: "Size",
    variant: "Option",
    quantity: "Quantity",
    viewCart: "View cart",
    cartTitle: "Your cart",
    cartEmpty: "Your cart is empty.",
    continueShopping: "Continue shopping",
    visitGiftShop: "Visit Gift Shop",
    remove: "Remove",
    country: "Shipping country",
    euOnly: "We currently ship within the EU only.",
    subtotal: "Subtotal",
    shipping: "Shipping",
    calculating: "Calculating…",
    deliveryDays: "{min}–{max} business days",
    total: "Total",
    checkout: "Checkout",
    redirecting: "Redirecting to payment…",
    errorGeneric: "Something went wrong. Please try again.",
    errorUnavailable: "Some items in your cart are no longer available. Please remove them and try again.",
    successTitle: "Thank you for your order!",
    successBody: "Your payment was received. Your items are printed just for you and will ship within the next few days. You'll receive a confirmation by email.",
    inCafe: "Available in the café",
    home: "Home",
    shopOnline: "Shop online",
    shopOnlineIntro: "Printed on demand and shipped to you anywhere in the EU.",
    inCafeHeading: "Only in the café",
    inCafeIntro: "These pieces are waiting for you at Das House — drop by and pick one up.",
    itemsCount: "{count} products",
    sortLabel: "Sort by",
    sortFeatured: "Featured",
    sortPriceAsc: "Price: low to high",
    sortPriceDesc: "Price: high to low",
    moreColoursSizes: "More colours & sizes available",
    moreColours: "More colours available",
    moreSizes: "More sizes available",
    taxNote: "Incl. VAT · shipping calculated at checkout",
    description: "Description",
    shippingHeading: "Shipping & delivery",
    shippingBody: "Every item is printed just for you after you order and shipped directly to your door. We currently ship within the EU only; shipping costs and the estimated delivery time are shown in your cart before you pay.",
    trustPrinted: "Printed on demand, just for you",
    trustSecure: "Secure checkout with Stripe",
    trustSupport: "Every purchase supports our cats",
    inCafeNotice: "This item isn't sold online. Visit us at",
    relatedHeading: "You may also like",
    cartDrawerTitle: "Cart",
    backToShop: "Back to the shop",
    notFoundTitle: "Product not found",
    notFoundBody: "This product is no longer available or the link is incorrect.",
    decrease: "Decrease quantity",
    increase: "Increase quantity",
    unavailableCombo: "Not available",
    buyNow: "Buy now",
    chooseOption: "Choose an option",
  },
  adopt: {
    title: "Cat Adoption Application",
    subtitle: "Give a cat a loving home",
    intro:
      "Thank you for your interest in giving a cat a loving home! Please fill out this application honestly and completely. This helps us make sure you and the cat are a good match.",
    download: "Download PDF form",
    submit: "Submit application",
    submitting: "Sending…",
    success: "Thank you! Your adoption application was received. We’ll be in touch soon.",
    error: "Something went wrong sending your application. Please try again or email us.",
    outageTitle: "We're fixing this right now",
    outageBody:
      "Online applications can't be saved at the moment. We already know, and we're on it. Your answers stay on this page if you try to send them. Until it's back, download the PDF and email it to us.",
    outageEmail: "Email info@dashouse.at",
    requiredNote: "Fields marked with * are required.",
    validationFix: "Please check the highlighted fields.",
    fieldRequired: "This field is required.",
    fieldEmail: "Please enter a valid email address.",
    fieldConsent: "Please confirm the consent checkbox.",
    smtpMissing:
      "Online sending isn’t set up yet. You can open your email app to send this application to Das House.",
    openMailApp: "Open email app",
    yes: "Yes",
    no: "No",
    notApplicable: "Not applicable",
    notYet: "Not yet, but I will get it",
    sections: {
      personal: "1. Personal information",
      household: "2. Household",
      living: "3. Living situation",
      employment: "4. Employment and daily life",
      experience: "5. Experience",
      motivation: "6. Motivation",
      additional: "7. Additional information",
    },
    fields: {
      fullName: "Full name",
      dateOfBirth: "Date of birth",
      phone: "Phone number",
      email: "Email address",
      address: "Current address",
      cityPostal: "City, postal code",
      householdSize: "How many people live in your household?",
      children: "Are there children in your household?",
      childrenAges: "If yes, how old?",
      otherAnimals: "Are there other animals in your household?",
      otherAnimalsDetail: "If yes, which and how many?",
      homeType: "Type of home",
      apartment: "Apartment",
      house: "House",
      livingSpace: "Size of living space (approx. m²)",
      balcony: "Do you have a balcony / terrace?",
      secured: "Is it secured (e.g. with a cat net)?",
      renting: "Are you renting your home?",
      landlordPermission: "If yes, do you have your landlord’s permission to keep cats?",
      employmentStatus: "What is your employment status?",
      fullTime: "Full-time",
      partTime: "Part-time",
      selfEmployed: "Self-employed",
      student: "Student",
      vocationalTraining: "In vocational training",
      notEmployed: "Not employed",
      profession: "What is your profession?",
      hoursAway: "How many hours are you usually away from home?",
      lessThan4: "Less than 4 hours",
      hours4to6: "4–6 hours",
      hours6to8: "6–8 hours",
      moreThan8: "More than 8 hours",
      hadCats: "Have you had cats before?",
      hadCatsDetail: "If yes, for how long and what happened to them?",
      specialNeeds: "Do you have experience with special needs? (e.g. sick, shy, or senior cats)",
      whyAdopt: "Why do you want to adopt a cat?",
      whichCats: "Which cat(s) are you interested in?",
      anythingElse: "Is there anything else you would like to tell us?",
      consent:
        "I hereby confirm that all information is true and correct and I agree that my data may be stored and used as part of the adoption process.",
      placeDate: "Place, date",
      signature: "Signature (full name)",
    },
  },
  footer: {
    copyright: "Copyrights © 2026 All Rights Reserved by Dashouse Inc.",
    imprint: "Legal notice",
    privacy: "Privacy policy",
  },
  legal: {
    lastUpdated: "Last updated",
    bindingNote: "This English version is provided for convenience. In case of any discrepancy, the German version is legally binding.",
  },
  feedback: {
    button: "Suggestions & feedback",
    title: "Share your thoughts",
    intro: "Have an idea, some feedback, or found a problem with the site? Let us know.",
    typeLabel: "What is it about?",
    types: { suggestion: "Suggestion", feedback: "Feedback", issue: "Issue" },
    message: "Message",
    messagePlaceholder: "Tell us more…",
    name: "Name",
    email: "Email (if you'd like a reply)",
    optional: "optional",
    submit: "Send",
    sending: "Sending…",
    success: "Thank you! We've received your message.",
    sendAnother: "Send another",
    error: "Something went wrong. Please try again later.",
    invalid: "Please enter a message (at least 3 characters) and a valid email.",
    close: "Close",
  },
  voucher: {
    title: "Gift vouchers",
    subtitle: "Give coffee, cocktails and cat cuddles, delivered instantly.",
    amountLabel: "Choose an amount",
    customAmount: "Other amount",
    customHint: "€{min}–€{max}",
    recipientLabel: "For (optional)",
    recipientPlaceholder: "Recipient's name",
    messageLabel: "Personal message (optional)",
    messagePlaceholder: "Merry Christmas! Enjoy a cosy afternoon with the cats…",
    newsletterOptIn: "Keep me updated about events and specials at Das House (unsubscribe anytime).",
    buy: "Buy voucher – {amount}",
    redirecting: "Redirecting to secure checkout…",
    errorGeneric: "Checkout is unavailable right now. Please try again later.",
    errorAmount: "Please choose an amount between €{min} and €{max}.",
    howHeading: "How it works",
    howSteps: [
      "Choose an amount and add a personal message.",
      "Pay securely by card, Apple Pay or Google Pay.",
      "Your voucher appears right away – print it or forward it.",
      "Show the code at Das House – valid for food, drinks and your cat café visit.",
    ],
    terms: "Valid for one-time use at Das House, Gumpendorfer Straße 51, 1060 Vienna. Cannot be exchanged for cash.",
    taxNote: "Payments are processed securely by Stripe.",
    successTitle: "Your gift voucher",
    successIntro: "Thank you for supporting Das House! Here is your voucher.",
    pendingBody: "We're confirming your payment… this only takes a moment.",
    notFound: "We couldn't find this voucher. If you were charged, please contact us.",
    cardTitle: "Gift Voucher",
    cardValue: "Value",
    cardCode: "Voucher code",
    cardFor: "For",
    cardRedeem: "Redeem at Das House · Gumpendorfer Straße 51 · 1060 Vienna",
    cardOneTime: "Valid for one-time use. Not exchangeable for cash.",
    print: "Print voucher",
    emailNote: "We've also emailed the voucher to you (please check your spam folder). Bookmark this page to open it again.",
    redeemedNote: "This voucher has already been redeemed.",
    cancelledNote: "This voucher has been cancelled.",
    backHome: "Back to Das House",
    promoEyebrow: "The perfect gift",
    promoHeading: "Gift a visit to Das House",
    promoBody: "Coffee, cocktails and velvet-pawed company. Our digital vouchers arrive instantly and every purchase helps our rescue cats.",
    promoCta: "Buy a gift voucher",
  },
  newsletter: {
    eyebrow: "Stay in touch",
    heading: "News from Das House",
    body: "Events, new menu items, cats looking for a home and the occasional special offer – straight to your inbox. No spam, promise.",
    emailLabel: "Email address",
    emailPlaceholder: "you@example.com",
    consent: "I agree to receive the Das House newsletter. I can unsubscribe at any time.",
    submit: "Subscribe",
    sending: "Subscribing…",
    success: "Thank you! You're on the list.",
    error: "Something went wrong. Please try again later.",
    invalid: "Please enter a valid email and tick the consent box.",
    footerHeading: "Newsletter",
  },
};
