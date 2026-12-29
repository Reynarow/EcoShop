require("dotenv/config");
const { Client } = require("pg");

const img = (id) => `https://images.unsplash.com/photo-${id}?w=800&q=80`;

// قیمت‌ها به تومان، برآورد بازار دی ۱۴۰۵ (دلار آزاد حدود ۲۸۶ هزار تومان)
// image: null یعنی تصویر فعلی محصول دست نخورد
const PRODUCTS = [
  // موبایل و تبلت
  { name: "Samsung Galaxy S25", price: 265000000, stock: 10, image: img("1610945265064-0e34e5519bbf") },
  { name: "گوشی موبایل سامسونگ Galaxy S25 Ultra", price: 420000000, stock: 10, image: img("1678911820864-e2c567c655d7") },
  { name: "گوشی موبایل اپل iPhone 16 Pro Max", price: 500000000, stock: 10, image: "/products/phone.jpg" },
  { name: "گوشی آیفون ۱۵", price: 275000000, stock: 10, image: null },
  { name: "گوشی موبایل شیائومی Redmi Note 13 Pro", price: 98000000, stock: 20, image: img("1598327105666-5b89351aff97"), description: "گوشی میان‌رده شیائومی با دوربین ۲۰۰ مگاپیکسلی و نمایشگر AMOLED ۱۲۰ هرتز." },
  { name: "گوشی موبایل اپل iPhone 16", price: 330000000, stock: 12, image: img("1605236453806-6ff36851218e"), description: "آیفون ۱۶ با تراشه A18، دکمه Camera Control و دوربین ۴۸ مگاپیکسلی. ظرفیت ۱۲۸ گیگابایت." },
  { name: "گوشی موبایل سامسونگ Galaxy A55", price: 135000000, stock: 18, image: img("1601784551446-20c9e07cdbdb"), description: "گوشی میان‌رده سامسونگ با بدنه فلزی، نمایشگر Super AMOLED و مقاومت IP67." },
  { name: "گوشی موبایل اپل iPhone 15 Pro", price: 390000000, stock: 4, image: img("1574944985070-8f3ebc6b79d2"), description: "آیفون ۱۵ پرو با بدنه تیتانیومی، تراشه A17 Pro و درگاه USB-C. ظرفیت ۲۵۶ گیگابایت." },
  { name: "تبلت اپل iPad Pro 12.9 اینچ M2", price: 380000000, stock: 5, image: img("1544244015-0df4b3ffc6b0"), description: "تبلت حرفه‌ای اپل با تراشه M2، نمایشگر Liquid Retina XDR و پشتیبانی از Apple Pencil." },
  { name: "تبلت اپل iPad Air M2", price: 230000000, stock: 7, image: img("1585790050230-5dd28404ccb9"), description: "آیپد ایر ۱۱ اینچ با تراشه M2 و پشتیبانی از Apple Pencil Pro." },
  { name: "تبلت سامسونگ Galaxy Tab S9 FE", price: 150000000, stock: 9, image: img("1561154464-82e9adf32764"), description: "تبلت سامسونگ با قلم S Pen همراه، مقاومت IP68 و نمایشگر ۱۰.۹ اینچ." },

  // لپ‌تاپ و کامپیوتر
  { name: "لپ‌تاپ گیمینگ ایسوس ROG Zephyrus G16", price: 750000000, stock: 10, image: "/products/laptop.jpg" },
  { name: "مک‌بوک پرو ۱۶ اینچ M3 Max اپل", price: 1350000000, stock: 10, image: img("1517336714731-489689fd1ca8") },
  { name: "لپ‌تاپ اپل MacBook Air M3 13 اینچ", price: 420000000, stock: 8, image: img("1611186871348-b1ce696e52c9"), description: "مک‌بوک ایر ۱۳ اینچ با تراشه M3، رم ۸ گیگابایت و ۱۸ ساعت شارژدهی." },
  { name: "لپ‌تاپ دل Dell XPS 13", price: 480000000, stock: 5, image: img("1588872657578-7efd1f1555ed"), description: "لپ‌تاپ اولترابوک دل با پردازنده Intel Core Ultra و نمایشگر InfinityEdge." },
  { name: "کامپیوتر همه‌کاره اپل iMac 24 اینچ M3", price: 520000000, stock: 3, image: img("1527443224154-c4a3942d3acf"), description: "آی‌مک ۲۴ اینچ با نمایشگر 4.5K Retina و تراشه M3." },

  // هدفون و صوتی
  { name: "هدفون بی‌سیم سونی WH-1000XM5 با نویزکنسلینگ", price: 125000000, stock: 10, image: "/products/headphone.jpg" },
  { name: "ایرپاد پرو ۲ اپل با درگاه Type-C", price: 85000000, stock: 10, image: img("1572569511254-d8f925fe2cbb") },
  { name: "اسپیکر بلوتوثی JBL Flip 5 ضدآب", price: 32000000, stock: 15, image: img("1608043152269-423dbba4e7e1"), description: "اسپیکر قابل حمل با استاندارد ضدآب IPX7 و ۱۲ ساعت شارژدهی." },
  { name: "هندزفری بی‌سیم اپل AirPods 4", price: 48000000, stock: 14, image: img("1600294037681-c80b4cb5b434"), description: "ایرپاد نسل چهارم با طراحی جدید، صدای فضایی و کیس شارژ USB-C." },
  { name: "هندزفری بی‌سیم شیائومی Redmi Buds 5 Pro", price: 24000000, stock: 25, image: img("1606220588913-b3aacb4d2f46"), description: "هندزفری با نویزکنسلینگ فعال ۵۲ دسی‌بل و ۳۸ ساعت شارژدهی با کیس." },
  { name: "هدفون بی‌سیم سونی WH-CH720N", price: 45000000, stock: 11, image: img("1546435770-a3e426bf472b"), description: "هدفون سبک سونی با نویزکنسلینگ و ۳۵ ساعت شارژدهی." },
  { name: "اسپیکر هوشمند آمازون Echo", price: 36000000, stock: 6, image: img("1543512214-318c7553f230"), description: "اسپیکر هوشمند با دستیار صوتی Alexa و کنترل خانه هوشمند." },
  { name: "اسپیکر بلوتوثی JBL Pulse 5", price: 82000000, stock: 5, image: img("1589003077984-894e133dabab"), description: "اسپیکر قابل حمل با نورپردازی ۳۶۰ درجه و ضدآب IP67." },

  // ساعت و مچ‌بند
  { name: "ساعت هوشمند اپل Apple Watch Series 9", price: 110000000, stock: 6, image: img("1546868871-7041f2a55e12"), description: "ساعت هوشمند اپل با نمایشگر همیشه روشن، سنسور ضربان قلب و اکسیژن خون." },
  { name: "ساعت هوشمند اپل Apple Watch SE", price: 75000000, stock: 10, image: img("1579586337278-3befd40fd17a"), description: "نسخه اقتصادی ساعت اپل با امکانات سلامتی و ورزشی کامل." },
  { name: "ساعت هوشمند شیائومی Xiaomi Watch 2", price: 48000000, stock: 12, image: img("1523275335684-37898b6baf30"), description: "ساعت هوشمند با سیستم‌عامل Wear OS، جی‌پی‌اس داخلی و بدنه آلومینیومی." },
  { name: "ساعت هوشمند سامسونگ Galaxy Watch 6 Classic", price: 95000000, stock: 8, image: img("1557438159-51eec7a6c9e8"), description: "ساعت هوشمند سامسونگ با قاب چرخان، نمایشگر سافایر و سنسور ترکیب بدن." },
  { name: "مچ‌بند هوشمند شیائومی Smart Band 8", price: 15000000, stock: 30, image: img("1575311373937-040b8e1fd5b6"), description: "مچ‌بند هوشمند با نمایشگر AMOLED و ۱۶ روز شارژدهی." },

  // کنسول و گیمینگ
  { name: "کنسول بازی سونی PlayStation 5 Slim", price: 175000000, stock: 8, image: img("1607853202273-797f1c22a38e"), description: "کنسول نسل نهم سونی با درایو SSD فوق‌سریع، پشتیبانی از 4K و 120 فریم و دسته DualSense." },
  { name: "کنسول بازی سونی PlayStation 4 Slim سفید", price: 85000000, stock: 4, image: img("1486401899868-0e435ed85128"), description: "کنسول PS4 اسلیم با حافظه ۱ ترابایت به همراه یک دسته بازی." },
  { name: "باندل کنسول PlayStation 5 به همراه دسته بازی DualSense", price: 205000000, stock: 3, image: img("1606144042614-b2417e99c4e3"), description: "کنسول PS5 به همراه دسته بازی اضافه DualSense سفید." },
  { name: "کنسول بازی مایکروسافت Xbox Series X", price: 210000000, stock: 5, image: img("1621259182978-fbf93132d53d"), description: "قدرتمندترین کنسول ایکس‌باکس با ۱ ترابایت SSD و پشتیبانی از 4K در ۱۲۰ فریم." },
  { name: "کنسول بازی مایکروسافت Xbox Series S", price: 130000000, stock: 7, image: img("1605901309584-818e25960a8f"), description: "کنسول جمع‌وجور و تمام دیجیتال ایکس‌باکس با ۵۱۲ گیگابایت SSD." },
  { name: "کنسول بازی نینتندو Nintendo Switch OLED", price: 125000000, stock: 6, image: img("1578303512597-81e6cc155b3e"), description: "کنسول دستی و خانگی نینتندو با نمایشگر OLED هفت اینچی." },
  { name: "دسته بازی مایکروسافت Xbox Wireless Controller", price: 22000000, stock: 20, image: img("1600080972464-8e5f35f63d08"), description: "دسته بی‌سیم ایکس‌باکس، سازگار با کنسول، ویندوز و موبایل." },
  { name: "هدست واقعیت مجازی Meta Quest 3", price: 185000000, stock: 4, image: img("1622979135225-d2ba269cf1ac"), description: "هدست VR مستقل با واقعیت ترکیبی رنگی و تراشه Snapdragon XR2 Gen 2." },

  // ماوس و لوازم جانبی
  { name: "ماوس گیمینگ لاجیتک G502 X PLUS بی‌سیم", price: 52000000, stock: 10, image: "/products/mouse.jpg" },
  { name: "ماوس بی‌سیم ارگونومیک لاجیتک MX Master 3S", price: 38000000, stock: 10, image: img("1527864550417-7fd91fc51a46") },
  { name: "کیبورد بی‌سیم اپل Magic Keyboard", price: 34000000, stock: 9, image: img("1587829741301-dc798b83add3"), description: "کیبورد بی‌سیم و شارژی اپل، سازگار با مک، آیپد و آیفون." },
  { name: "کیبورد مکانیکی بی‌سیم کیکرون K2", price: 32000000, stock: 10, image: img("1618384887929-16ec33fab9ef"), description: "کیبورد مکانیکی ۷۵ درصد با نورپردازی و اتصال بلوتوث و USB-C." },
  { name: "ماوس گیمینگ بی‌سیم ریزر Viper V3 Pro", price: 55000000, stock: 6, image: img("1615663245857-ac93bb7c39e7"), description: "ماوس فوق‌سبک ۵۴ گرمی با سنسور ۳۵ هزار DPI." },
  { name: "پاوربانک شیائومی ۲۰۰۰۰ میلی‌آمپر", price: 9500000, stock: 40, image: img("1609091839311-d5365f9ff1c5"), description: "پاوربانک با شارژ سریع ۲۲.۵ وات و دو خروجی USB." },
  { name: "دوربین بدون آینه سونی Alpha a7 IV", price: 950000000, stock: 2, image: img("1516035069371-29a1b244cc32"), description: "دوربین فول‌فریم ۳۳ مگاپیکسلی با فیلمبرداری 4K در ۶۰ فریم." },
  { name: "کوادکوپتر DJI Phantom 4 Pro V2", price: 620000000, stock: 2, image: img("1473968512647-3e447244af8f"), description: "پهپاد حرفه‌ای با دوربین ۲۰ مگاپیکسلی و ۳۰ دقیقه پرواز." },
];

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error("❌ خطا: متغیر محیطی DATABASE_URL در فایل .env تعریف نشده است.");
  process.exit(1);
}

const client = new Client({ connectionString, ssl: { rejectUnauthorized: false } });

async function main() {
  await client.connect();
  let added = 0;
  let updated = 0;

  for (const p of PRODUCTS) {
    // محصول موجود: فقط قیمت و تصویر به‌روز می‌شود (موجودی و توضیحات ادمین حفظ می‌شود)
    const upd = await client.query(
      `UPDATE "Product" SET price = $2, image = COALESCE($3, image), "updatedAt" = NOW() WHERE name = $1`,
      [p.name, p.price, p.image]
    );
    if (upd.rowCount) {
      updated++;
      continue;
    }

    await client.query(
      `INSERT INTO "Product" (name, description, price, stock, image, "updatedAt") VALUES ($1, $2, $3, $4, $5, NOW())`,
      [p.name, p.description ?? null, p.price, p.stock, p.image]
    );
    added++;
    console.log(`✅ ${p.name}`);
  }

  const { rows } = await client.query(`SELECT COUNT(*)::int AS n FROM "Product"`);
  console.log(`\n${added} محصول اضافه و ${updated} محصول به‌روز شد. مجموع محصولات: ${rows[0].n}`);
}

main()
  .catch((err) => {
    console.error("❌ خطا در افزودن محصولات:", err.message);
    process.exitCode = 1;
  })
  .finally(() => client.end());
