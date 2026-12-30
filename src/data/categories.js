export const CATEGORIES = [
  {
    id: 'cat-food',
    slug: 'dog-food',
    name: 'Dog Food',
    description: 'Wholesome kibble, puppy formulas & hearty wet meals.',
    accent: '#FFE8E8',
    badgeColor: 'coral',
  },
  {
    id: 'cat-toys',
    slug: 'dog-toys',
    name: 'Dog Toys',
    description: 'Plush squeakers, braided tug ropes & durable fetch toys.',
    accent: '#FFF4D2',
    badgeColor: 'sun',
  },
  {
    id: 'cat-treats',
    slug: 'dog-treats',
    name: 'Dog Treats',
    description: 'Oven-baked biscuits, dental chews & training bites.',
    accent: '#E1F7F4',
    badgeColor: 'mint',
  },
  {
    id: 'cat-accessories',
    slug: 'dog-accessories',
    name: 'Accessories',
    description: 'Waterproof collars, breathable harnesses & ceramic bowls.',
    accent: '#FFEFE2',
    badgeColor: 'coral',
  },
  {
    id: 'cat-grooming',
    slug: 'grooming-products',
    name: 'Grooming Products',
    description: 'Gentle oatmeal shampoos, slicker brushes & paw balms.',
    accent: '#E8F6EC',
    badgeColor: 'mint',
  },
  {
    id: 'cat-beds',
    slug: 'dog-beds',
    name: 'Dog Beds',
    description: 'Cloud-soft bolsters, memory foam loungers & cave beds.',
    accent: '#FFF3DC',
    badgeColor: 'sun',
  },
];

export const getCategoryBySlug = (slug) =>
  CATEGORIES.find((cat) => cat.slug === slug);
