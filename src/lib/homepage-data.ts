import { motorcycles } from "./product-data";

export const featuredMotorcycles = motorcycles.slice(0, 3);

export const motorcycleCategories = [
  {
    name: "Motor Matic",
    description: "Pilihan praktis untuk mobilitas sehari-hari.",
    image: "https://placehold.co/800x600/e2e8f0/475569?text=Motor+Matic",
    href: "/motor/matic",
  },
  {
    name: "Motor Sport",
    description: "Performa dan desain sporty untuk perjalanan Anda.",
    image: "https://placehold.co/800x600/e2e8f0/475569?text=Motor+Sport",
    href: "/motor/sport",
  },
  {
    name: "Motor Bebek",
    description: "Pilihan nyaman untuk berbagai kebutuhan.",
    image: "https://placehold.co/800x600/e2e8f0/475569?text=Motor+Bebek",
    href: "/motor/bebek",
  },
];

export const dealerAdvantages = [
  {
    title: "Produk Original",
    description: "Pilihan sepeda motor Honda dengan jaminan keaslian produk.",
  },
  {
    title: "Pelayanan Profesional",
    description: "Tim kami siap membantu menemukan motor yang sesuai kebutuhan.",
  },
  {
    title: "Proses Mudah",
    description: "Dapatkan informasi pembelian dan konsultasi dengan mudah.",
  },
  {
    title: "Dukungan Pelanggan",
    description: "Kami siap membantu kebutuhan informasi dan layanan pelanggan.",
  },
];
