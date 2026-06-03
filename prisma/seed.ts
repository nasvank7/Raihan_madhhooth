import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  // Default settings
  const settings = [
    { key: "restaurant_name", value: "Raihan Restaurant" },
    { key: "address", value: "Main Road, Kerala - 680001" },
    { key: "phone", value: "+91 9876543210" },
    { key: "gst_number", value: "32AAAAA0000A1Z5" },
    { key: "upi_id", value: "raihan@upi" },
    { key: "currency", value: "INR" },
    { key: "default_gst", value: "5" },
    { key: "gst_type", value: "INCLUSIVE" },
    { key: "thermal_printer", value: "80mm" },
    { key: "thank_you_message", value: "Thank you for visiting Raihan Restaurant! Come again soon." },
    { key: "token_prefix", value: "T" },
    { key: "bill_prefix", value: "RR" },
    { key: "whatsapp_number", value: "+91 9876543210" },
  ];

  for (const s of settings) {
    await prisma.settings.upsert({
      where: { key: s.key },
      update: { value: s.value },
      create: { key: s.key, value: s.value },
    });
  }

  // Admin user
  const hashedPw = await bcrypt.hash("admin123", 10);
  await prisma.user.upsert({
    where: { email: "admin@raihan.com" },
    update: {},
    create: {
      name: "Admin",
      email: "admin@raihan.com",
      password: hashedPw,
      role: "SUPER_ADMIN",
      phone: "+91 9876543210",
    },
  });

  // Cashier user
  const cashierPw = await bcrypt.hash("cashier123", 10);
  await prisma.user.upsert({
    where: { email: "cashier@raihan.com" },
    update: {},
    create: {
      name: "Cashier",
      email: "cashier@raihan.com",
      password: cashierPw,
      role: "CASHIER",
    },
  });

  // Categories
  const categories = [
    { name: "Madhooth", description: "Traditional Kerala Madhooth preparations", sortOrder: 1 },
    { name: "Soft Drinks", description: "Cold beverages and soft drinks", sortOrder: 2 },
    { name: "Water", description: "Water bottles", sortOrder: 3 },
    { name: "Others", description: "Other items", sortOrder: 4 },
  ];

  const categoryMap: Record<string, string> = {};
  for (const cat of categories) {
    const c = await prisma.category.upsert({
      where: { name: cat.name },
      update: {},
      create: cat,
    });
    categoryMap[cat.name] = c.id;
  }

  // Products
  const products = [
    { name: "Madhooth Full", nameML: "മദ്ഹൂത്ത് ഫുൾ", price: 120, gstPercent: 5, categoryName: "Madhooth", sku: "MF001" },
    { name: "Madhooth Half", nameML: "മദ്ഹൂത്ത് ഹാഫ്", price: 70, gstPercent: 5, categoryName: "Madhooth", sku: "MH001" },
    { name: "Family Madhooth", nameML: "ഫാമിലി മദ്ഹൂത്ത്", price: 350, gstPercent: 5, categoryName: "Madhooth", sku: "FM001" },
    { name: "Pepsi 250ml", nameML: "പെപ്സി 250ml", price: 20, gstPercent: 12, categoryName: "Soft Drinks", sku: "PEP250" },
    { name: "Pepsi 600ml", nameML: "പെപ്സി 600ml", price: 40, gstPercent: 12, categoryName: "Soft Drinks", sku: "PEP600" },
    { name: "Coca Cola 250ml", nameML: "കൊക്ക കോള 250ml", price: 20, gstPercent: 12, categoryName: "Soft Drinks", sku: "CC250" },
    { name: "Coca Cola 600ml", nameML: "കൊക്ക കോള 600ml", price: 40, gstPercent: 12, categoryName: "Soft Drinks", sku: "CC600" },
    { name: "Sprite 250ml", nameML: "സ്പ്രൈറ്റ് 250ml", price: 20, gstPercent: 12, categoryName: "Soft Drinks", sku: "SP250" },
    { name: "Sprite 600ml", nameML: "സ്പ്രൈറ്റ് 600ml", price: 40, gstPercent: 12, categoryName: "Soft Drinks", sku: "SP600" },
    { name: "7UP 250ml", nameML: "7UP 250ml", price: 20, gstPercent: 12, categoryName: "Soft Drinks", sku: "7UP250" },
    { name: "Mountain Dew 250ml", nameML: "മൗണ്ടൻ ഡ്യൂ", price: 20, gstPercent: 12, categoryName: "Soft Drinks", sku: "MTD250" },
    { name: "Water Bottle 500ml", nameML: "വാട്ടർ ബോട്ടിൽ 500ml", price: 15, gstPercent: 0, categoryName: "Water", sku: "WB500" },
    { name: "Water Bottle 1L", nameML: "വാട്ടർ ബോട്ടിൽ 1L", price: 20, gstPercent: 0, categoryName: "Water", sku: "WB1L" },
  ];

  for (const p of products) {
    const existing = await prisma.product.findUnique({ where: { sku: p.sku } });
    if (!existing) {
      const product = await prisma.product.create({
        data: {
          name: p.name,
          nameML: p.nameML,
          price: p.price,
          gstPercent: p.gstPercent,
          gstInclusive: true,
          categoryId: categoryMap[p.categoryName],
          sku: p.sku,
          isActive: true,
        },
      });
      // Create inventory for each product
      await prisma.inventoryItem.create({
        data: {
          productId: product.id,
          currentStock: 100,
          unit: p.categoryName === "Water" || p.categoryName === "Soft Drinks" ? "bottle" : "plate",
          lowStockAlert: 10,
        },
      });
    }
  }

  console.log("Seeding complete!");
  console.log("Admin login: admin@raihan.com / admin123");
  console.log("Cashier login: cashier@raihan.com / cashier123");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
