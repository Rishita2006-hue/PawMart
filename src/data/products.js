import foodChickenImg from '../assets/images/food-chicken-kibble.jpg';
import foodPuppyImg from '../assets/images/food-puppy-salmon.jpg';
import foodWetImg from '../assets/images/food-wet-stew.jpg';

import toyRopeImg from '../assets/images/treat-dental-chews.jpg';
import toyAvocadoImg from '../assets/images/toy-plush-avocado.jpg';
import toyFetchImg from '../assets/images/toy-rubber-fetch.jpg';

import treatBiscuitsImg from '../assets/images/treat-peanut-biscuits.jpg';
import treatRewardImg from '../assets/images/happy-dog-new.jpg';
import treatTeethingImg from '../assets/images/toy-rope-tug.jpg';

import accHarnessImg from '../assets/images/acc-collar-mint.jpg';
import accTrailImg from '../assets/images/acc-harness-coral.jpg';
import accBowlImg from '../assets/images/acc-ceramic-bowls.jpg';

import groomShampooImg from '../assets/images/extra-bath.jpg';
import groomSpaImg from '../assets/images/groom-oatmeal-shampoo.jpg';
import groomBrushImg from '../assets/images/groom-slicker-brush.jpg';

import bedCloudImg from '../assets/images/bed-cloud-new.jpg';
import bedLoungerImg from '../assets/images/bed-memory-mint.jpg';
import bedBlanketImg from '../assets/images/bed-puppy-new.jpg';

import heroBannerImg from '../assets/images/happy-corgi-new.jpg';
import offerBannerImg from '../assets/images/hero-dogs.jpg';
import aboutStoryImg from '../assets/images/about-story.jpg';
import starterBundleImg from '../assets/images/treat-training-bites.jpg';

export const BRAND_MEDIA = {
  heroBanner: heroBannerImg,
  offerBanner: offerBannerImg,
  aboutStory: aboutStoryImg,
  starterBundle: starterBundleImg,
};

export const CATEGORY_IMAGES = {
  'dog-food': foodChickenImg,
  'dog-toys': toyAvocadoImg,
  'dog-treats': treatBiscuitsImg,
  'dog-accessories': accBowlImg,
  'grooming-products': groomShampooImg,
  'dog-beds': bedCloudImg,
};

export const IMAGE_BY_PATH = {
  '/images/food-chicken-kibble.jpg': foodChickenImg,
  '/images/food-puppy-salmon.jpg': foodPuppyImg,
  '/images/food-wet-stew.jpg': foodWetImg,
  '/images/treat-dental-chews.jpg': toyRopeImg,
  '/images/toy-plush-avocado.jpg': toyAvocadoImg,
  '/images/toy-rubber-fetch.jpg': toyFetchImg,
  '/images/treat-peanut-biscuits.jpg': treatBiscuitsImg,
  '/images/happy-dog-new.jpg': treatRewardImg,
  '/images/toy-rope-tug.jpg': treatTeethingImg,
  '/images/acc-collar-mint.jpg': accHarnessImg,
  '/images/acc-harness-coral.jpg': accTrailImg,
  '/images/acc-ceramic-bowls.jpg': accBowlImg,
  '/images/extra-bath.jpg': groomShampooImg,
  '/images/groom-oatmeal-shampoo.jpg': groomSpaImg,
  '/images/groom-slicker-brush.jpg': groomBrushImg,
  '/images/bed-cloud-new.jpg': bedCloudImg,
  '/images/bed-memory-mint.jpg': bedLoungerImg,
  '/images/bed-puppy-new.jpg': bedBlanketImg,
};

export function resolveProductImage(imageUrl, categorySlug) {
  if (!imageUrl) return CATEGORY_IMAGES[categorySlug] || foodChickenImg;
  if (IMAGE_BY_PATH[imageUrl]) return IMAGE_BY_PATH[imageUrl];
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://') || imageUrl.startsWith('data:')) {
    return imageUrl;
  }
  return CATEGORY_IMAGES[categorySlug] || foodChickenImg;
}

/**
 * Seed product catalog structured to mirror a PostgreSQL `products` table:
 *   id, sku, name, category (slug), categoryLabel, price (INR), discountPrice,
 *   rating, reviewCount, stock, isBestSeller, isNewArrival, description,
 *   highlights[], image, createdAt
 */
export const INITIAL_PRODUCTS = [
  // ---- DOG FOOD ----
  {
    id: 'pm-001',
    sku: 'PM-FD-001',
    name: 'Chicken & Brown Rice Adult Kibble (3 kg)',
    category: 'dog-food',
    categoryLabel: 'Dog Food',
    price: 1499,
    discountPrice: 1199,
    rating: 4.9,
    reviewCount: 248,
    stock: 34,
    isBestSeller: true,
    isNewArrival: false,
    image: foodChickenImg,
    description:
      'Slow-roasted free-range chicken paired with wholesome brown rice, flaxseed omega-3s, and prebiotic fibre for happy tummies, glossy coats, and tail-wagging energy every day.',
    highlights: [
      '26% real chicken protein',
      'Zero artificial colours or fillers',
      'Prebiotics & pumpkin for easy digestion',
      'Vet-formulated for adult dogs (1–7 yrs)',
    ],
    createdAt: '2026-09-10',
  },
  {
    id: 'pm-002',
    sku: 'PM-FD-002',
    name: 'Salmon & Sweet Potato Puppy Formula (2 kg)',
    category: 'dog-food',
    categoryLabel: 'Dog Food',
    price: 1599,
    discountPrice: 1299,
    rating: 4.8,
    reviewCount: 164,
    stock: 22,
    isBestSeller: true,
    isNewArrival: true,
    image: foodPuppyImg,
    description:
      'Gentle grain-free small-bite kibble packed with wild salmon DHA to support bright eyes, healthy brain development, and strong growing bones during puppyhood.',
    highlights: [
      'Rich in DHA & EPA omega fatty acids',
      'Tiny bite-size crunch for puppy jaws',
      'Sweet potato & peas for steady energy',
      'Calcium-balanced for healthy bone growth',
    ],
    createdAt: '2026-11-28',
  },
  {
    id: 'pm-003',
    sku: 'PM-FD-003',
    name: 'Hearty Chicken & Pumpkin Wet Stew (2 × 400g)',
    category: 'dog-food',
    categoryLabel: 'Dog Food',
    price: 699,
    discountPrice: 549,
    rating: 4.7,
    reviewCount: 112,
    stock: 46,
    isBestSeller: false,
    isNewArrival: true,
    image: foodWetImg,
    description:
      'Tender shredded chicken simmered slowly with diced carrots, golden pumpkin, and savoury bone broth. Serve as a complete meal or spoon over dry kibble for picky eaters.',
    highlights: [
      'High moisture for daily hydration',
      'Visible real chicken & veggie chunks',
      'Ideal topper for fussy eaters',
      'Easy pull-tab recyclable tins',
    ],
    createdAt: '2026-12-04',
  },

  // ---- DOG TOYS ----
  {
    id: 'pm-004',
    sku: 'PM-TY-004',
    name: 'Pastel Braided Cotton Tug Rope',
    category: 'dog-toys',
    categoryLabel: 'Dog Toys',
    price: 549,
    discountPrice: 449,
    rating: 4.8,
    reviewCount: 193,
    stock: 41,
    isBestSeller: true,
    isNewArrival: false,
    image: toyRopeImg,
    description:
      'Tightly woven natural cotton tug rope designed for spirited games of tug-of-war. Gently flosses between teeth and massages gums while keeping jaws happily busy.',
    highlights: [
      '100% washable natural cotton fibres',
      'Helps gently clean teeth during play',
      'Reinforced double-knot grip ends',
      'Suitable for small to medium breeds',
    ],
    createdAt: '2026-08-19',
  },
  {
    id: 'pm-005',
    sku: 'PM-TY-005',
    name: 'Squeaky Plush Avocado Buddy',
    category: 'dog-toys',
    categoryLabel: 'Dog Toys',
    price: 799,
    discountPrice: 649,
    rating: 4.9,
    reviewCount: 311,
    stock: 19,
    isBestSeller: true,
    isNewArrival: true,
    image: toyAvocadoImg,
    description:
      'Irresistibly snuggly embroidered plush avocado with a hidden crinkle layer and playful squeaker inside. Made with double-stitched seams for extra cuddle and fetch sessions.',
    highlights: [
      'Hidden squeaker & crinkle belly',
      'Embroidered face — no plastic eyes',
      'Ultra-soft plush perfect for nap time',
      'Reinforced double-stitched edges',
    ],
    createdAt: '2026-12-10',
  },
  {
    id: 'pm-006',
    sku: 'PM-TY-006',
    name: 'Honeycomb Fetch Ball & Bone Duo',
    category: 'dog-toys',
    categoryLabel: 'Dog Toys',
    price: 899,
    discountPrice: 749,
    rating: 4.7,
    reviewCount: 138,
    stock: 28,
    isBestSeller: false,
    isNewArrival: true,
    image: toyFetchImg,
    description:
      'A cheerful two-piece outdoor playtime set crafted from BPA-free natural rubber. The textured coral honeycomb ball bounces unpredictably, while the sunny bone soothes eager chewers.',
    highlights: [
      'Non-toxic natural bouncy rubber',
      'Textured grip easy to spot in grass',
      'Dishwasher-safe top rack cleaning',
      'Floats for fun splash & pool play',
    ],
    createdAt: '2026-12-14',
  },

  // ---- DOG TREATS ----
  {
    id: 'pm-007',
    sku: 'PM-TR-007',
    name: 'Crunchy Peanut Butter Bone Biscuits (350g)',
    category: 'dog-treats',
    categoryLabel: 'Dog Treats',
    price: 499,
    discountPrice: 399,
    rating: 4.9,
    reviewCount: 405,
    stock: 60,
    isBestSeller: true,
    isNewArrival: false,
    image: treatBiscuitsImg,
    description:
      'Small-batch oven-baked dog biscuits swirled with unsalted roasted peanut butter, whole oats, and a hint of honey. Xylitol-free and irresistibly crunchy.',
    highlights: [
      '100% xylitol-free & salt-free peanut butter',
      'Baked in small batches with whole oats',
      'Satisfying crunch helps reduce plaque',
      'Zero refined sugar or palm oil',
    ],
    createdAt: '2026-07-22',
  },
  {
    id: 'pm-008',
    sku: 'PM-TR-008',
    name: 'Happy Pup Soft Training Reward Bites (200g)',
    category: 'dog-treats',
    categoryLabel: 'Dog Treats',
    price: 449,
    discountPrice: null,
    rating: 4.8,
    reviewCount: 152,
    stock: 52,
    isBestSeller: false,
    isNewArrival: false,
    image: treatRewardImg,
    description:
      'Low-calorie bite-sized chicken and apple rewards created for positive reinforcement sessions. Soft, non-greasy, and easy to tuck right inside your walk pouch.',
    highlights: [
      'Only 3 calories per training bite',
      'Soft texture for quick chew & focus',
      'Resealable freshness pouch',
      'No wheat, corn, or soy',
    ],
    createdAt: '2026-10-03',
  },
  {
    id: 'pm-009',
    sku: 'PM-TR-009',
    name: 'Puppy Teething & Dental Chew Sticks (14 Pack)',
    category: 'dog-treats',
    categoryLabel: 'Dog Treats',
    price: 529,
    discountPrice: 429,
    rating: 4.6,
    reviewCount: 98,
    stock: 37,
    isBestSeller: false,
    isNewArrival: true,
    image: treatTeethingImg,
    description:
      'Gentle soothing chew sticks infused with chamomile and mint parsley to freshen puppy breath and ease teething discomfort naturally.',
    highlights: [
      'Freshens breath with mint & parsley',
      'Flexible ridges massage sore gums',
      'Fully digestible plant-based recipe',
      'Great for puppies 12 weeks & older',
    ],
    createdAt: '2026-12-01',
  },

  // ---- DOG ACCESSORIES ----
  {
    id: 'pm-010',
    sku: 'PM-AC-010',
    name: 'Comfort-Fit Padded Walk Harness',
    category: 'dog-accessories',
    categoryLabel: 'Accessories',
    price: 1299,
    discountPrice: 999,
    rating: 4.8,
    reviewCount: 214,
    stock: 27,
    isBestSeller: true,
    isNewArrival: false,
    image: accHarnessImg,
    description:
      'No-pull ergonomic chest harness lined with breathable air-mesh padding and reflective stitching so evening neighbourhood strolls stay cool, comfy, and safe.',
    highlights: [
      'Front & back leash D-ring clips',
      'Four-point adjustable snug fit',
      'Breathable quick-dry padded mesh',
      '360° reflective night-walk trim',
    ],
    createdAt: '2026-08-30',
  },
  {
    id: 'pm-011',
    sku: 'PM-AC-011',
    name: 'All-Terrain Adventure Step-In Harness',
    category: 'dog-accessories',
    categoryLabel: 'Accessories',
    price: 1499,
    discountPrice: 1249,
    rating: 4.7,
    reviewCount: 121,
    stock: 16,
    isBestSeller: false,
    isNewArrival: true,
    image: accTrailImg,
    description:
      'Built for weekend park sprints and nature trails! Features water-resistant webbing, reinforced safety buckles, and a padded handle for instant control.',
    highlights: [
      'Weather-resistant heavy-duty nylon',
      'Easy step-in clip design',
      'Rust-proof matte alloy hardware',
      'Lightweight for all-day adventures',
    ],
    createdAt: '2026-12-06',
  },
  {
    id: 'pm-012',
    sku: 'PM-AC-012',
    name: 'Love · Play · Eat Anti-Slip Dog Bowl',
    category: 'dog-accessories',
    categoryLabel: 'Accessories',
    price: 699,
    discountPrice: 549,
    rating: 4.6,
    reviewCount: 87,
    stock: 44,
    isBestSeller: false,
    isNewArrival: false,
    image: accBowlImg,
    description:
      'Sturdy food-grade stainless steel bowl wrapped in a weighted non-slip silicone base so enthusiastic eaters keep mealtime neat and mess-free.',
    highlights: [
      'Rust-free 304 stainless steel interior',
      'Silent anti-skid rubberized base',
      '900 ml ideal for water or kibble',
      'Effortless wipe-clean finish',
    ],
    createdAt: '2026-09-14',
  },

  // ---- GROOMING PRODUCTS ----
  {
    id: 'pm-013',
    sku: 'PM-GR-013',
    name: 'Soothing Oatmeal & Aloe Dog Shampoo (300 ml)',
    category: 'grooming-products',
    categoryLabel: 'Grooming Products',
    price: 799,
    discountPrice: 699,
    rating: 4.9,
    reviewCount: 276,
    stock: 38,
    isBestSeller: true,
    isNewArrival: false,
    image: groomShampooImg,
    description:
      'pH-balanced botanical bath cleanser formulated with colloidal oatmeal, organic aloe vera, and chamomile to calm itchy, sensitive skin and leave fur cloud-soft.',
    highlights: [
      'Soap-free, paraben-free & sulphate-free',
      'Calms dryness & monsoon itching',
      'Light natural chamomile scent',
      'Safe for dogs & puppies over 12 wks',
    ],
    createdAt: '2026-09-02',
  },
  {
    id: 'pm-014',
    sku: 'PM-GR-014',
    name: 'Gentle Tearless Puppy Spa Wash (250 ml)',
    category: 'grooming-products',
    categoryLabel: 'Grooming Products',
    price: 649,
    discountPrice: null,
    rating: 4.7,
    reviewCount: 94,
    stock: 31,
    isBestSeller: false,
    isNewArrival: true,
    image: groomSpaImg,
    description:
      'Ultra-mild no-tears formula designed for sensitive puppy coats and wiggly bath times. Rinses away swiftly with zero sticky residue.',
    highlights: [
      'Tearless formula gentle around eyes',
      'Easy one-hand pump dispenser',
      'Leaves coats fluffy & tangle-free',
      'Dermatologically tested pH 7.0',
    ],
    createdAt: '2026-11-19',
  },
  {
    id: 'pm-015',
    sku: 'PM-GR-015',
    name: 'Pro Deshedding Slicker Brush & Trim Kit',
    category: 'grooming-products',
    categoryLabel: 'Grooming Products',
    price: 949,
    discountPrice: 799,
    rating: 4.6,
    reviewCount: 109,
    stock: 12,
    isBestSeller: false,
    isNewArrival: false,
    image: groomBrushImg,
    description:
      'Salon-inspired grooming brush set featuring rounded gentle-tip pins and an ergonomic grip to lift loose undercoat hair effortlessly while pampering your pup.',
    highlights: [
      'Reduces everyday shedding up to 80%',
      'Comfort-rounded skin-safe bristle tips',
      'One-click self-cleaning release button',
      'Works on wavy, double & fluffy coats',
    ],
    createdAt: '2026-10-11',
  },

  // ---- DOG BEDS ----
  {
    id: 'pm-016',
    sku: 'PM-BD-016',
    name: 'Cloud Shag Orthopedic Dog Bed (Large)',
    category: 'dog-beds',
    categoryLabel: 'Dog Beds',
    price: 3499,
    discountPrice: 2799,
    rating: 4.9,
    reviewCount: 184,
    stock: 11,
    isBestSeller: true,
    isNewArrival: false,
    image: bedCloudImg,
    description:
      'Plush deep-pile faux-fur calming bed engineered with supportive egg-crate foam underneath to cradle tired joints and help anxious sleepers drift right off.',
    highlights: [
      'High-density orthopedic joint support',
      'Removable machine-washable cover',
      'Ultra-plush soothing shag exterior',
      'Anti-slip waterproof bottom layer',
    ],
    createdAt: '2026-08-05',
  },
  {
    id: 'pm-017',
    sku: 'PM-BD-017',
    name: 'Low-Profile Memory Foam Lounger Bed',
    category: 'dog-beds',
    categoryLabel: 'Dog Beds',
    price: 2999,
    discountPrice: 2499,
    rating: 4.8,
    reviewCount: 141,
    stock: 9,
    isBestSeller: false,
    isNewArrival: true,
    image: bedLoungerImg,
    description:
      'Minimalist step-on lounger bed crafted with breathable woven linen and responsive memory foam — ideal for large breeds and senior dogs who love to stretch out.',
    highlights: [
      'Easy low-entry edge for senior dogs',
      'Breathable all-season woven fabric',
      'Retains shape even after heavy lounging',
      'Generous 100 × 75 cm sleeping surface',
    ],
    createdAt: '2026-12-08',
  },
  {
    id: 'pm-018',
    sku: 'PM-BD-018',
    name: 'Cozy Fleece Puppy Nap Blanket & Nest',
    category: 'dog-beds',
    categoryLabel: 'Dog Beds',
    price: 1299,
    discountPrice: 999,
    rating: 4.8,
    reviewCount: 168,
    stock: 25,
    isBestSeller: false,
    isNewArrival: true,
    image: bedBlanketImg,
    description:
      'Feather-light brushed coral fleece blanket that doubles as a sofa protector, car-ride cuddle mat, or cozy crate liner for tiny snoozers.',
    highlights: [
      'Velvety soft anti-pill brushed fleece',
      'Machine washable & quick tumble dry',
      'Protects couches & car seats from fur',
      'Generous fold-and-nest size for pups',
    ],
    createdAt: '2026-12-17',
  },
];
