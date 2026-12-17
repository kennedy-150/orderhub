/**
 * Seeds a realistic OrderHub catalogue: 6 categories, 44 products in ₦, 1 admin,
 * 2 staff, 10 customers and 25 orders in mixed statuses over the last two weeks.
 * Safe to re-run: it clears the tables first.
 */
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient, type OrderStatus } from '@prisma/client';
import { computeTotals, DELIVERY_ZONES, slugify, toKobo } from '@orderhub/shared';

const prisma = new PrismaClient();
const DEMO_PASSWORD = 'Password123';

const catalogue: Record<string, Array<[name: string, naira: number, stock: number, description: string]>> = {
  'Rice, Grains & Flour': [
    ['Long Grain Parboiled Rice 5kg', 8500, 40, 'Stone-free, long grain parboiled rice. Cooks fluffy every time — perfect for jollof.'],
    ['Long Grain Parboiled Rice 25kg', 39500, 12, 'Family-size bag of stone-free parboiled rice for big households and parties.'],
    ['Ofada Rice 2kg', 4200, 25, 'Locally grown, unpolished Ofada rice with its signature aroma. Great with ayamase.'],
    ['Honey Beans (Oloyin) 2kg', 4800, 30, 'Sweet, soft-cooking honey beans, hand-picked and cleaned.'],
    ['Yellow Garri (Ijebu) 2kg', 2600, 50, 'Crisp, sour Ijebu garri for soaking or eba.'],
    ['White Garri 4kg', 4100, 35, 'Smooth white garri, fine-ground for silky eba.'],
    ['Semolina 2kg', 3300, 20, 'Fine semolina for swallow, porridge and baking.'],
    ['Plain Flour 2kg', 2900, 4, 'All-purpose flour for chin chin, puff-puff, cakes and bread.'],
  ],
  'Oils, Spices & Condiments': [
    ['Pure Vegetable Oil 3L', 7800, 30, 'Cholesterol-free vegetable oil for frying and cooking.'],
    ['Red Palm Oil 1L', 2400, 25, 'Rich, unadulterated red palm oil from Imo farms.'],
    ['Groundnut Oil 2L', 6200, 18, 'Cold-pressed groundnut oil with a nutty flavour.'],
    ['Seasoning Cubes (100 pack)', 1800, 60, 'Chicken-flavour seasoning cubes for soups and stews.'],
    ['Curry Powder 100g', 900, 45, 'Aromatic curry powder for rice, stews and sauces.'],
    ['Dried Thyme 50g', 700, 45, 'Dried thyme leaves to season meat, rice and stews.'],
    ['Ground Crayfish 250g', 3200, 3, 'Cleaned, finely ground crayfish for egusi, ogbono and more.'],
    ['Tomato Paste 400g Tin', 1300, 55, 'Double-concentrated tomato paste for rich stews.'],
  ],
  'Drinks & Beverages': [
    ['Bottled Water 75cl (12 pack)', 2400, 40, 'Table water, 12 bottles of 75cl.'],
    ['Zobo Drink 1L', 1500, 20, 'Chilled hibiscus drink with ginger, pineapple and cloves. No artificial colour.'],
    ['Kunu Aya (Tiger Nut) 1L', 1800, 15, 'Creamy tiger nut drink, lightly sweetened with dates.'],
    ['Malt Drink 33cl (6 pack)', 3300, 30, 'Non-alcoholic malt drink, six cans.'],
    ['Chocolate Beverage Refill 900g', 6800, 22, 'Chocolate malt drink powder for breakfast and bedtime.'],
    ['Instant Coffee 200g', 5200, 2, 'Rich instant coffee granules.'],
    ['Black Tea (50 bags)', 1600, 35, 'Strong black tea bags for a classic cuppa.'],
  ],
  'Snacks & Breakfast': [
    ['Plantain Chips 150g', 800, 60, 'Crunchy, lightly salted plantain chips.'],
    ['Chin Chin 500g', 2200, 30, 'Crunchy home-style chin chin with a hint of nutmeg.'],
    ['Roasted Groundnuts 500g', 1700, 40, 'Dry-roasted, salted groundnuts.'],
    ['Cornflakes 500g', 3600, 25, 'Crispy toasted cornflakes for a quick breakfast.'],
    ['Oats 1kg', 3900, 20, 'Wholegrain rolled oats for porridge and baking.'],
    ['Sliced Bread (Large)', 1500, 15, 'Soft sliced white bread, baked fresh daily.'],
    ['Digestive Biscuits 400g', 1900, 4, 'Wheat digestive biscuits, perfect with tea.'],
    ['Peanut Butter 340g', 2800, 18, 'Smooth peanut butter, no added palm oil.'],
  ],
  'Household & Cleaning': [
    ['Laundry Detergent 2kg', 4600, 30, 'Powder detergent that lifts tough stains in cold water.'],
    ['Dishwashing Liquid 1L', 1700, 40, 'Lemon dishwashing liquid that cuts grease fast.'],
    ['Bleach 1L', 1100, 25, 'Multi-surface bleach for whites and disinfection.'],
    ['Toilet Roll (12 pack)', 4300, 20, 'Soft 2-ply toilet tissue, 12 rolls.'],
    ['Insecticide Spray 600ml', 2700, 3, 'Kills mosquitoes, cockroaches and flies.'],
    ['Refuse Bags (Roll of 20)', 1200, 50, 'Strong black refuse bags with tie handles.'],
    ['Air Freshener 300ml', 1900, 22, 'Long-lasting lavender air freshener.'],
  ],
  'Personal Care': [
    ['Bathing Soap (3 pack)', 1500, 45, 'Moisturising bathing soap bars with shea butter.'],
    ['Toothpaste 140g', 1300, 50, 'Fluoride toothpaste for strong teeth and fresh breath.'],
    ['Toothbrush (2 pack)', 900, 40, 'Medium-bristle toothbrushes.'],
    ['Body Lotion 400ml', 3800, 20, 'Cocoa butter body lotion for 24-hour moisture.'],
    ['Shea Butter 250g', 2100, 25, 'Raw, unrefined shea butter from northern Nigeria.'],
    ['Roll-on Deodorant 50ml', 2300, 4, 'Antiperspirant roll-on, 48-hour protection.'],
  ],
};

const customers = [
  ['Adaeze Okafor', '08031234501'],
  ['Tunde Bakare', '08051234502'],
  ['Ngozi Eze', '07061234503'],
  ['Ibrahim Musa', '08121234504'],
  ['Funke Adeyemi', '09031234505'],
  ['Chinedu Obi', '08091234506'],
  ['Halima Bello', '07031234507'],
  ['Segun Ogunleye', '08161234508'],
  ['Amaka Nwosu', '09021234509'],
  ['Emeka Uzor', '08141234510'],
] as const;

const addresses = [
  '12 Allen Avenue, Ikeja',
  '4 Adeola Odeku Street, Victoria Island',
  '27 Admiralty Way, Lekki Phase 1',
  '9 Ebute Road, Ikorodu',
  '15 Herbert Macaulay Way, Yaba',
  '3 Ajose Adeogun Street, Victoria Island',
];

// Deterministic pseudo-random numbers so the seed is reproducible.
let seed = 42;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const pick = <T>(items: readonly T[]) => items[Math.floor(rand() * items.length)];

const statusPlan: OrderStatus[] = [
  ...Array<OrderStatus>(5).fill('PENDING'),
  ...Array<OrderStatus>(5).fill('PAID'),
  ...Array<OrderStatus>(4).fill('PREPARING'),
  ...Array<OrderStatus>(4).fill('OUT_FOR_DELIVERY'),
  ...Array<OrderStatus>(5).fill('DELIVERED'),
  ...Array<OrderStatus>(2).fill('CANCELLED'),
];

async function main() {
  console.log('Clearing existing data…');
  await prisma.payment.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  console.log('Creating users…');
  await prisma.user.create({ data: { name: 'Ada Admin', email: 'admin@orderhub.ng', phone: '+2348030000001', role: 'ADMIN', passwordHash } });
  await prisma.user.createMany({
    data: [
      { name: 'Sola Staff', email: 'staff1@orderhub.ng', phone: '+2348030000002', role: 'STAFF', passwordHash },
      { name: 'Bayo Staff', email: 'staff2@orderhub.ng', phone: '+2348030000003', role: 'STAFF', passwordHash },
    ],
  });
  const customerUsers = [];
  for (const [i, [name, phone]] of customers.entries()) {
    customerUsers.push(
      await prisma.user.create({
        data: { name, email: `customer${i + 1}@orderhub.ng`, phone: `+234${phone.slice(1)}`, role: 'CUSTOMER', passwordHash },
      }),
    );
  }

  console.log('Creating catalogue…');
  const products = [];
  for (const [categoryName, items] of Object.entries(catalogue)) {
    const category = await prisma.category.create({ data: { name: categoryName, slug: slugify(categoryName) } });
    for (const [name, naira, stock, description] of items) {
      products.push(
        await prisma.product.create({
          data: { name, slug: slugify(name), description, priceKobo: toKobo(naira), stock, categoryId: category.id },
        }),
      );
    }
  }

  console.log('Creating orders…');
  const now = Date.now();
  for (const [i, status] of statusPlan.entries()) {
    const customer = customerUsers[i % customerUsers.length];
    const lineCount = 1 + Math.floor(rand() * 4);
    const chosen = new Map<string, (typeof products)[number]>();
    while (chosen.size < lineCount) {
      const p = pick(products);
      chosen.set(p.id, p);
    }
    const items = [...chosen.values()].map((p) => {
      const qty = 1 + Math.floor(rand() * 3);
      return { productId: p.id, name: p.name, unitPriceKobo: p.priceKobo, qty, lineTotalKobo: p.priceKobo * qty };
    });
    const isDelivery = rand() > 0.2;
    const zone = isDelivery ? pick(DELIVERY_ZONES) : null;
    const totals = computeTotals(
      items.reduce((s, it) => s + it.lineTotalKobo, 0),
      isDelivery ? 'DELIVERY' : 'PICKUP',
      zone,
    );
    // Newer orders are still in progress; older ones are delivered.
    const daysAgo = status === 'DELIVERED' ? 4 + Math.floor(rand() * 9) : Math.floor(rand() * 4);
    const createdAt = new Date(now - daysAgo * 86_400_000 - Math.floor(rand() * 8) * 3_600_000);
    const reference = `OH-SEED${String(i + 1).padStart(4, '0')}`;

    await prisma.order.create({
      data: {
        reference,
        userId: customer.id,
        status,
        customerName: customer.name,
        phone: customer.phone ?? '+2348030000000',
        email: customer.email,
        address: isDelivery ? pick(addresses) : null,
        deliveryMethod: isDelivery ? 'DELIVERY' : 'PICKUP',
        deliveryZone: zone,
        ...totals,
        createdAt,
        items: { create: items },
        ...(status !== 'PENDING' && status !== 'CANCELLED'
          ? {
              payments: {
                create: {
                  reference: `${reference}-SEED`,
                  amountKobo: totals.totalKobo,
                  status: 'SUCCESS',
                  provider: 'mock',
                  paidAt: createdAt,
                },
              },
            }
          : {}),
      },
    });
  }

  console.log(`Seeded ${products.length} products, ${customerUsers.length + 3} users and ${statusPlan.length} orders.`);
  console.log(`Demo accounts (password "${DEMO_PASSWORD}"): admin@orderhub.ng, staff1@orderhub.ng, customer1@orderhub.ng`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
