export type AppLanguage = "en" | "or" | "sat"

export const LANGUAGE_OPTIONS: Array<{
  code: AppLanguage
  name: string
  nativeLabel: string
}> = [
  { code: "en", name: "English", nativeLabel: "English" },
  { code: "or", name: "Odia", nativeLabel: "ଓଡ଼ିଆ (Odia)" },
  { code: "sat", name: "Santali", nativeLabel: "ᱥᱟᱱᱛᱟᱲᱤ (Santali)" },
]

export type ProfileCopy = {
  guestSubtitle: string
  loginCta: string
  savedAddresses: string
  addAddress: string
  myWallet: string
  myServices: string
  myOrders: string
  trackOrder: string
  mySizes: string
  couponsOffers: string
  settings: string
  editAccount: string
  refundDetails: string
  appLanguage: string
  notifications: string
  others: string
  newArrivals: string
  whatsappSupport: string
  contactUs: string
  information: string
  returnPolicy: string
  privacyPolicy: string
  termsConditions: string
  clearGuestData: string
  signOut: string
  deleteAccount: string
}

export const PROFILE_COPY: Record<AppLanguage, ProfileCopy> = {
  en: {
    guestSubtitle: "Sign in to sync addresses, wishlist & orders",
    loginCta: "Login / Sign Up",
    savedAddresses: "Saved Addresses",
    addAddress: "Add Address",
    myWallet: "Kherwal Wallet",
    myServices: "My Services",
    myOrders: "My Orders",
    trackOrder: "Track Order",
    mySizes: "My Sizes & Fit",
    couponsOffers: "Coupons & Offers",
    settings: "Settings",
    editAccount: "Edit Account Name & Phone",
    refundDetails: "Refund UPI / Bank Details",
    appLanguage: "App Language",
    notifications: "Notification Preferences",
    others: "Others",
    newArrivals: "New Arrivals",
    whatsappSupport: "WhatsApp Support",
    contactUs: "Contact Us",
    information: "Information",
    returnPolicy: "Return, Refund & Cancellation Policy",
    privacyPolicy: "Privacy Policy",
    termsConditions: "Terms & Conditions",
    clearGuestData: "Clear Guest Data / Reset",
    signOut: "Sign Out",
    deleteAccount: "Delete Account",
  },
  or: {
    guestSubtitle: "ଠିକଣା, ୱିଶଲିଷ୍ଟ ଓ ଅର୍ଡର ସିଙ୍କ କରିବାକୁ ସାଇନ୍ ଇନ୍ କରନ୍ତୁ",
    loginCta: "ଲଗିନ୍ / ସାଇନ୍ ଅପ୍",
    savedAddresses: "ସଂରକ୍ଷିତ ଠିକଣା",
    addAddress: "ଠିକଣା ଯୋଗ କରନ୍ତୁ",
    myWallet: "ଖେରୱାଲ ୱାଲେଟ୍",
    myServices: "ମୋର ସେବାଗୁଡ଼ିକ",
    myOrders: "ମୋର ଅର୍ଡର",
    trackOrder: "ଅର୍ଡର ଟ୍ରାକ୍",
    mySizes: "ମୋର ସାଇଜ୍ ଓ ଫିଟ୍",
    couponsOffers: "କୁପନ୍ ଓ ଅଫର୍",
    settings: "ସେଟିଂସ୍",
    editAccount: "ନାମ ଓ ଫୋନ୍ ସମ୍ପାଦନା",
    refundDetails: "ରିଫଣ୍ଡ UPI / ବ୍ୟାଙ୍କ ବିବରଣୀ",
    appLanguage: "ଆପ୍ ଭାଷା",
    notifications: "ନୋଟିଫିକେସନ୍ ପସନ୍ଦ",
    others: "ଅନ୍ୟାନ୍ୟ",
    newArrivals: "ନୂଆ ସାମଗ୍ରୀ",
    whatsappSupport: "WhatsApp ସହାୟତା",
    contactUs: "ଆମ ସହ ଯୋଗାଯୋଗ",
    information: "ସୂଚନା",
    returnPolicy: "ରିଟର୍ଣ୍ଣ, ରିଫଣ୍ଡ ଓ କ୍ୟାନସେଲେସନ୍ ନୀତି",
    privacyPolicy: "ଗୋପନୀୟତା ନୀତି",
    termsConditions: "ନିୟମ ଓ ସର୍ତ୍ତାବଳୀ",
    clearGuestData: "ଗେଷ୍ଟ ଡାଟା ସଫା / ରିସେଟ୍",
    signOut: "ସାଇନ୍ ଆଉଟ୍",
    deleteAccount: "ଆକାଉଣ୍ଟ ଡିଲିଟ୍ କରନ୍ତୁ",
  },
  sat: {
    guestSubtitle: "ᱴᱷᱤᱠᱟᱹᱱᱟ, ᱣᱤᱥᱞᱤᱥᱴ ᱟᱨ ᱚᱨᱰᱟᱨ ᱥᱤᱸᱠ ᱞᱟᱹᱜᱤᱫ ᱥᱟᱭᱤᱱ ᱤᱱ ᱢᱮ",
    loginCta: "ᱞᱚᱜᱽᱤᱱ / ᱥᱟᱭᱤᱱ ᱟᱯ",
    savedAddresses: "ᱥᱟᱧᱪᱟᱣ ᱴᱷᱤᱠᱟᱹᱱᱟ",
    addAddress: "ᱴᱷᱤᱠᱟᱹᱱᱟ ᱥᱮᱞᱮᱫ",
    myWallet: "ᱠᱷᱮᱨᱣᱟᱞ ᱣᱟᱞᱮᱴ",
    myServices: "ᱤᱧᱟᱜ ᱥᱮᱵᱟᱠᱚ",
    myOrders: "ᱤᱧᱟᱜ ᱚᱨᱰᱟᱨ",
    trackOrder: "ᱚᱨᱰᱟᱨ ᱴᱨᱟᱠ",
    mySizes: "ᱤᱧᱟᱜ ᱥᱟᱭᱤᱡᱽ ᱟᱨ ᱯᱷᱤᱴ",
    couponsOffers: "ᱠᱩᱯᱟᱱ ᱟᱨ ᱚᱯᱷᱟᱨ",
    settings: "ᱥᱮᱴᱤᱝᱥ",
    editAccount: "ᱧᱩᱛᱩᱢ ᱟᱨ ᱯᱷᱚᱱ ᱥᱟᱯᱲᱟᱣ",
    refundDetails: "ᱨᱤᱯᱷᱟᱱᱰ UPI / ᱵᱮᱝᱠ ᱵᱤᱵᱽᱨᱟᱹᱱ",
    appLanguage: "ᱟᱯ ᱯᱟᱹᱨᱥᱤ",
    notifications: "ᱱᱚᱴᱤᱯᱷᱤᱠᱮᱥᱟᱱ ᱠᱩᱥᱤ",
    others: "ᱮᱴᱟᱜᱟᱜ",
    newArrivals: "ᱱᱟᱣᱟ ᱡᱤᱱᱤᱥ",
    whatsappSupport: "WhatsApp ᱜᱚᱲᱚ",
    contactUs: "ᱥᱟᱹᱜᱟᱹᱭ ᱛᱮ",
    information: "ᱠᱷᱚᱵᱚᱨ",
    returnPolicy: "ᱨᱤᱴᱟᱨᱱ, ᱨᱤᱯᱷᱟᱱᱰ ᱟᱨ ᱵᱟᱹᱛᱤᱞ ᱱᱤᱭᱚᱢ",
    privacyPolicy: "ᱩᱠᱩ ᱫᱚᱦᱚ ᱱᱤᱭᱚᱢ",
    termsConditions: "ᱱᱤᱭᱚᱢ ᱟᱨ ᱥᱚᱨᱛᱚᱠᱚ",
    clearGuestData: "ᱜᱮᱥᱴ ᱰᱟᱴᱟ ᱥᱟᱯᱷᱟ / ᱨᱤᱥᱮᱴ",
    signOut: "ᱥᱟᱭᱤᱱ ᱟᱣᱩᱴ",
    deleteAccount: "ᱮᱠᱟᱣᱩᱱᱴ ᱢᱮᱴᱟᱣ",
  },
}
