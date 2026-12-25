import type { Product } from "./types";
const rows: [string, string, string, Product["category"], number, string][] = [
  ["pembe-sabah", "Pembe Sabah", "Şakayık tonları, krem güller ve okaliptüsün yumuşak dokusuyla hazırlanan zarif aranjman.", "Doğum günü", 1450, "1563241527-3004b7be0ffd"],
  ["lale-mevsimi", "Lale Mevsimi", "Canlı pembe lalelerden hazırlanan ferah bir buket.", "Teşekkür", 980, "1561181286-d3fee7d55364"],
  ["sakura", "Sakura Dokunuşu", "Yumuşak pembe tonlarıyla tek çiçeğin zarafetini öne çıkaran özel sunum.", "Kutlama", 850, "1527061011665-3652c757a4d4"],
  ["mum", "Akşam Işığı", "Sıcak amber tonlarında, cam kapta sunulan kokulu mum.", "Hediyelik", 620, "1603006905003-be475563bc59"],
  ["bordo", "Bordo Bahçe", "Koyu kırmızı çiçekler ve mevsim yeşillikleriyle karakterli bir buket.", "Kutlama", 1250, "1457089328109-e5d9bd499191"],
  ["amber", "Amber Esintisi", "Sade cam şişede, sıcak ve odunsu notalar taşıyan hediye parfümü.", "Hediyelik", 1100, "1608571423902-eed4a5ad8108"],
  ["gul-kadife", "Gül Kadife", "Koyu yeşillikler arasında açan şeftali tonlu güller.", "Doğum günü", 1320, "p-19454029"],
  ["gul-buketi", "Pembe Gül Buketi", "Yoğun pembe güllerden dolgun bir kutlama buketi.", "Kutlama", 1680, "p-20230082"],
  ["pastel-bahce", "Pastel Bahçe", "Beyaz laleler ve pembe güllerle yumuşak renkli bir aranjman.", "Doğum günü", 1490, "p-20570561"],
  ["lale-sirri", "Lale Sırrı", "Mor pembe lalelerden sade ve canlı bir buket.", "Teşekkür", 920, "p-20743862"],
  ["gul-mektubu", "Gül Mektubu", "Açık pembe güllerin zarif bir kâğıtla sarıldığı buket.", "Teşekkür", 1180, "p-23731967"],
  ["pudra-gulleri", "Pudra Gülleri", "Pudra tonlu güllerden romantik bir aranjman.", "Doğum günü", 1350, "p-2654339"],
  ["seftali-buket", "Şeftali Buket", "Şeftali ve pembe tonlarında mevsim çiçekleriyle renkli bir buket.", "Kutlama", 1420, "p-29771918"],
  ["bahce-gulleri", "Bahçe Gülleri", "Pembe güller ve ince yeşilliklerle doğal bir buket.", "Teşekkür", 1260, "p-30666911"],
  ["bahar-buketi", "Bahar Buketi", "Sarı, beyaz ve pembe çiçeklerle neşeli bir bahar seçkisi.", "Kutlama", 1190, "p-37336631"],
  ["beyaz-ortanca", "Beyaz Ortanca", "Krem beyaz ortancalardan sade, heykelsi bir buket.", "Kutlama", 1540, "p-8015627"],
  ["seramik-mum", "Seramik Mum", "Seramik kapta sıcak kokulu mum ve doğal ahşap dokusu.", "Hediyelik", 690, "p-29780845"],
  ["krem-mum", "Krem Mum", "Kapaklı seramik kavanozda yumuşak kokulu mum.", "Hediyelik", 740, "p-40555666"],
  ["sabah-fincani", "Sabah Fincanı", "Sade beyaz seramik kahve fincanı.", "Hediyelik", 460, "1514228742587-6b1558fcca3d"],
  ["kurdele-kutu", "Kurdeleli Hediye Kutusu", "Pembe kurdeleyle tamamlanan özenli hediye paketi.", "Hediyelik", 580, "1513201099705-a9746e1e201f"]
];
export const seedProducts: Product[] = rows.map(([id, name, description, category, price, image]) => ({
  id, name, description, category, price, stock: 100, active: true, image: "/images/" + image + ".webp", featured: true
}));
