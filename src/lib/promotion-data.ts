
export type PromotionStatus = "active" | "upcoming" | "ended";

export interface Promotion {
  slug: string;
  title: string;
  description: string;
  period: string;
  status: PromotionStatus;
  badge?: string;
  image: string;
  imageAlt: string;
  href: string;
  buttonText?: string;
}

export const promotions: Promotion[] = [
  {
    slug: "promo-spesial-akhir-tahun",
    title: "Promo Spesial Akhir Tahun",
    description:
      "Nikmati penawaran spesial untuk pembelian motor Honda pilihan. Hubungi dealer untuk informasi lebih lanjut.",
    period: "1–31 Desember 2026",
    status: "active",
    badge: "Promo Aktif",
    image: "https://placehold.co/800x600?text=Promo+Akhir+Tahun",
    imageAlt: "Banner promo spesial akhir tahun",
    href: "/kontak",
    buttonText: "Lihat Penawaran",
  },
  {
    slug: "penawaran-motor-honda-pilihan",
    title: "Penawaran Motor Honda Pilihan",
    description:
      "Temukan penawaran menarik untuk berbagai kategori motor Honda sesuai kebutuhan berkendara Anda.",
    period: "1–31 Januari 2027",
    status: "upcoming",
    badge: "Segera Hadir",
    image: "https://placehold.co/800x600?text=Promo+Honda",
    imageAlt: "Banner penawaran motor Honda",
    href: "/kontak",
    buttonText: "Informasi Selengkapnya",
  },
  {
    slug: "promo-spesial-pengguna-baru",
    title: "Promo Spesial Pengguna Baru",
    description:
      "Program promosi contoh yang telah berakhir. Informasi ini hanya digunakan untuk menguji tampilan status promosi.",
    period: "1–30 November 2026",
    status: "ended",
    badge: "Berakhir",
    image: "https://placehold.co/800x600?text=Promo+Berakhir",
    imageAlt: "Banner promo yang telah berakhir",
    href: "/kontak",
    buttonText: "Hubungi Dealer",
  },
];
