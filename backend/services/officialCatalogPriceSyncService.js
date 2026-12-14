// One-time non-destructive sync applying exact 0%-discount official prices for the 8 core roofing profiles

const prisma = require("../config/db");
const { GLOBAL_DISCOUNT_SETTING_KEY } = require("./discountService");

const OFFICIAL_PRICES_SYNC_FLAG_KEY = "official_real_prices_v1_synced";

const STANDARD_COIL_COLORS = [
  "Marshall Dark Gray",
  "Saipan Brown",
  "Tongan Red",
  "Maori Green",
  "Samoan Beige",
  "Seafoam Green",
  "Fijian White",
  "Hawaiian Blue",
  "Tahiti Grey",
  "Kauai Dark",
  "Aussie Red",
  "New Zealand Green",
  "Nauru Blue",
  "New Guinea Brown"
];

const OFFICIAL_ROOFING_PRICE_CATALOG = [
  {
    name: "Pico Rib 1220",
    aliases: ["Pico Rib 1220", "Pico Rib"],
    type: "Rib Type",
    effectiveWidth: 1.013,
    nominalWidth: 1.120,
    ribHeight: 28,
    unit: "per meter",
    description:
      "Premium architectural roofing profile engineered for superior water run-off and durability. Features 28mm rib height with an effective coverage of 1.013m.",
    prices: {
      "0.35mm": 340.0,
      "0.40mm": 368.0,
      "0.50mm": 469.0,
      "0.60mm": 557.0
    }
  },
  {
    name: "Agua Corr 1220",
    aliases: ["Agua Corr 1220", "Agua Corr"],
    type: "Corrugated",
    effectiveWidth: 0.912,
    nominalWidth: 1.080,
    ribHeight: 18,
    unit: "per meter",
    description:
      "Classic sinusoidal corrugated design with 18mm depth, engineered for structural versatility and timeless aesthetics. Effective width 0.912m.",
    prices: {
      "0.35mm": 340.0,
      "0.40mm": 368.0,
      "0.50mm": 469.0,
      "0.60mm": 557.0
    }
  },
  {
    name: "Mega HI-Rib",
    aliases: ["Mega HI-Rib", "Mega Hi-rib", "Mega Hi-Rib"],
    type: "Rib Type",
    effectiveWidth: 0.900,
    nominalWidth: 1.003,
    ribHeight: 51,
    unit: "per meter",
    description:
      "High-crest industrial rib roofing with an aggressive 51mm rib height designed for high rainfall volume and heavy industrial spans. Effective width 0.900m.",
    prices: {
      "0.35mm": 340.0,
      "0.40mm": 368.0,
      "0.50mm": 469.0,
      "0.60mm": 557.0
    }
  },
  {
    name: "Mega Twin Rib",
    aliases: ["Mega Twin Rib"],
    type: "Rib Type",
    effectiveWidth: 0.945,
    nominalWidth: 1.053,
    ribHeight: 28,
    unit: "per meter",
    description:
      "Dual-flute rib architecture offering reinforced longitudinal rigidity and seamless anti-siphon side laps. Effective width 0.945m.",
    prices: {
      "0.35mm": 340.0,
      "0.40mm": 368.0,
      "0.50mm": 469.0,
      "0.60mm": 557.0
    }
  },
  {
    name: "Mega S-Rib",
    aliases: ["Mega S-Rib"],
    type: "Rib Type",
    effectiveWidth: 0.490,
    nominalWidth: 0.500,
    ribHeight: 62,
    unit: "per meter",
    description:
      "Heavy-duty standing-seam style S-rib profile with a bold 62mm rib height for steep slopes and modern architectural accents. Effective width 0.490m.",
    prices: {
      "0.35mm": 187.0,
      "0.40mm": 203.0,
      "0.50mm": 256.0,
      "0.60mm": 307.0
    }
  },
  {
    name: "Hermosa Tile",
    aliases: ["Hermosa Tile"],
    type: "Tile Profile",
    effectiveWidth: 1.005,
    nominalWidth: 1.060,
    ribHeight: 25,
    unit: "per meter",
    description:
      "Mediterranean-inspired step tile profile with elegant curves and high wind resistance, providing residential luxury roofing aesthetics. Effective width 1.005m.",
    prices: {
      "0.35mm": 347.0,
      "0.40mm": 400.0,
      "0.50mm": 520.0,
      "0.60mm": 645.0
    }
  },
  {
    name: "Mega Curved Roof",
    aliases: ["Mega Curved Roof"],
    type: "Rib Type",
    effectiveWidth: 1.013,
    nominalWidth: 1.080,
    ribHeight: 28,
    unit: "per meter",
    description:
      "Crimped arch-curved metal roofing profile often used in gymnasiums, covered courts, domes, and curved canopies for its sleek aesthetics and clear-span strength.",
    prices: {
      "0.35mm": 440.0,
      "0.40mm": 500.0,
      "0.50mm": 620.0,
      "0.60mm": 745.0
    }
  },
  {
    name: "Mega Six Ribs",
    aliases: ["Mega Six Ribs", "Mega 6 Ribs", "Mega Six Rib"],
    type: "Rib Type",
    effectiveWidth: 1.045,
    nominalWidth: 1.100,
    ribHeight: 23,
    unit: "per meter",
    description:
      "Wide-coverage 6-ribbed roofing sheet featuring 23mm ribs across 1045mm effective width (1100mm nominal) for residential and commercial roofs.",
    prices: {
      "0.35mm": 360.0,
      "0.40mm": 440.0,
      "0.50mm": 540.0,
      "0.60mm": 670.0
    }
  }
];

// Extract canonical thickness label (ex. "0.35mm") from thickness or variant name
const normalizeThicknessToken = (value) => {
  const match = String(value || "").match(/0\.\d+/);
  return match ? `${match[0]}mm` : String(value || "").trim().toLowerCase();
};

// Apply exact official 0%-discount pricing once without touching existing orders, images, or coils
const syncOfficialRealPricesOnce = async () => {
  const existingFlag = await prisma.systemSetting.findUnique({
    where: { key: OFFICIAL_PRICES_SYNC_FLAG_KEY }
  });

  if (existingFlag && String(existingFlag.value).trim().toLowerCase() === "true") {
    return { skipped: true };
  }

  await prisma.$transaction(async (tx) => {
    await tx.systemSetting.upsert({
      where: { key: GLOBAL_DISCOUNT_SETTING_KEY },
      update: {
        value: "0",
        description: "Default storewide product discount percentage managed by Sales Staff"
      },
      create: {
        key: GLOBAL_DISCOUNT_SETTING_KEY,
        value: "0",
        description: "Default storewide product discount percentage managed by Sales Staff"
      }
    });

    const allProducts = await tx.product.findMany({
      include: { variants: true }
    });

    for (const profile of OFFICIAL_ROOFING_PRICE_CATALOG) {
      const normalizedAliases = profile.aliases.map((alias) => alias.toLowerCase());
      const matchedProduct = allProducts.find((prod) =>
        normalizedAliases.includes(String(prod.name || "").trim().toLowerCase())
      );

      const basePrice = profile.prices["0.35mm"];

      if (matchedProduct) {
        await tx.product.update({
          where: { id: matchedProduct.id },
          data: {
            thickness: "0.35mm",
            originalPrice: basePrice,
            price: basePrice,
            discountPercent: 0
          }
        });

        const existingVariants = matchedProduct.variants || [];

        // Update any existing 0.35mm variant row if present so it matches the base price
        const existing035 = existingVariants.find(
          (v) => normalizeThicknessToken(v.thickness || v.name) === "0.35mm"
        );
        if (existing035) {
          await tx.productVariant.update({
            where: { id: existing035.id },
            data: {
              thickness: "0.35mm",
              originalPrice: basePrice,
              price: basePrice,
              discountPercent: 0,
              status: "available"
            }
          });
        }

        // Ensure 0.40mm, 0.50mm, and 0.60mm thickness variants reflect exact official prices
        for (const thickness of ["0.40mm", "0.50mm", "0.60mm"]) {
          const targetPrice = profile.prices[thickness];
          const existingVar = existingVariants.find(
            (v) => normalizeThicknessToken(v.thickness || v.name) === thickness
          );

          if (existingVar) {
            await tx.productVariant.update({
              where: { id: existingVar.id },
              data: {
                name: thickness,
                thickness,
                originalPrice: targetPrice,
                price: targetPrice,
                discountPercent: 0,
                status: "available"
              }
            });
          } else {
            await tx.productVariant.create({
              data: {
                productId: matchedProduct.id,
                name: thickness,
                thickness,
                originalPrice: targetPrice,
                price: targetPrice,
                discountPercent: 0,
                status: "available"
              }
            });
          }
        }
      } else {
        await tx.product.create({
          data: {
            name: profile.name,
            type: profile.type,
            description: profile.description,
            price: basePrice,
            originalPrice: basePrice,
            discountPercent: 0,
            unit: profile.unit,
            isPreOrder: true,
            effectiveWidth: profile.effectiveWidth,
            nominalWidth: profile.nominalWidth,
            ribHeight: profile.ribHeight,
            thickness: "0.35mm",
            colors: STANDARD_COIL_COLORS,
            maxMeters: 21.0,
            variants: {
              create: ["0.40mm", "0.50mm", "0.60mm"].map((thickness) => ({
                name: thickness,
                thickness,
                originalPrice: profile.prices[thickness],
                price: profile.prices[thickness],
                discountPercent: 0,
                status: "available"
              }))
            }
          }
        });
      }
    }

    await tx.systemSetting.upsert({
      where: { key: OFFICIAL_PRICES_SYNC_FLAG_KEY },
      update: {
        value: "true",
        description: "Marks that the 8 official 0%-discount roofing profile prices were synchronized"
      },
      create: {
        key: OFFICIAL_PRICES_SYNC_FLAG_KEY,
        value: "true",
        description: "Marks that the 8 official 0%-discount roofing profile prices were synchronized"
      }
    });
  });

  console.log("Official 0%-discount roofing prices synchronized cleanly.");
  return { skipped: false };
};

module.exports = {
  OFFICIAL_PRICES_SYNC_FLAG_KEY,
  OFFICIAL_ROOFING_PRICE_CATALOG,
  syncOfficialRealPricesOnce
};
