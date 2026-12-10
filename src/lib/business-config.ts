
export const businessConfig = {
  // Business Identity
  name: "Honda Dealer Jakarta",
  shortName: "HONDA",
  tagline: "Mitra Terpercaya untuk Perjalanan Anda",

  // Business Type
  type: "dealer",

  // Contact Information
  contact: {
    phone: "+62 21 12345678",
    email: "info@example.com",
    whatsapp: "6281234567890",
  },

  // Business Address
  address: {
    street: "Jl. Sudirman No. 100",
    city: "Jakarta",
    province: "DKI Jakarta",
    country: "Indonesia",
    fullAddress: "Jl. Sudirman No. 100, Jakarta, Indonesia",
  },

  // Operating Hours
  operatingHours: {
    weekdays: "Senin - Sabtu",
    hours: "08.00 - 17.00 WIB",
    display: "Senin - Sabtu, 08.00 - 17.00 WIB",
  },

  // Social Media
  socialLinks: {
    instagram: "https://instagram.com/",
    facebook: "https://facebook.com/",
    youtube: "https://youtube.com/",
  },

  // Location
  mapEmbedUrl:
    "https://www.google.com/maps?q=Jakarta%2C%20Indonesia&output=embed",
} as const;
