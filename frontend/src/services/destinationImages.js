/**
 * Centralized Destination Real Images & Summary Service.
 * Provides high-resolution real photos and rich descriptions for any destination.
 */

const REAL_DESTINATION_DATA = {
  varanasi: {
    name: 'Varanasi',
    title: 'Varanasi, Uttar Pradesh',
    description: 'One of the world\'s oldest living cities. Experience spiritual boat rides along the sacred Ganges river, mesmerising evening Ganga Aarti ceremonies at Dashashwamedh Ghat, and ancient temple walks.',
    images: [
      'https://images.unsplash.com/photo-1561361513-2d000a50f0dc?w=1000&auto=format&fit=crop&q=80', // Varanasi Ghats
      'https://images.unsplash.com/photo-1571536802807-30451e3955d8?w=1000&auto=format&fit=crop&q=80', // Ganga Aarti Ceremony
      'https://images.unsplash.com/photo-1567157577867-05ccb1388e66?w=1000&auto=format&fit=crop&q=80', // Sunset Boat Ride
    ],
  },
  goa: {
    name: 'Goa',
    title: 'Goa Beaches & Heritage',
    description: 'Experience the perfect blend of sun-kissed golden beaches, UNESCO Portuguese heritage architecture in Fontainhas, vibrant spice plantations, and sustainable eco-cottages.',
    images: [
      'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=1000&auto=format&fit=crop&q=80', // Goa Palolem Beach
      'https://images.unsplash.com/photo-1548013146-72479768bada?w=1000&auto=format&fit=crop&q=80', // Fontainhas Panjim
      'https://images.unsplash.com/photo-1614082242765-7c98ca0f3df3?w=1000&auto=format&fit=crop&q=80', // Beach Shack Sunset
    ],
  },
  manali: {
    name: 'Manali',
    title: 'Manali, Himachal Pradesh',
    description: 'Nestled in the breathtaking Himalayas of Himachal Pradesh, Manali offers pine-forested valley treks, solar-powered eco-cottages, Jogini Waterfalls, and snow-capped Solang adventure trails.',
    images: [
      'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=1000&auto=format&fit=crop&q=80', // Manali Snow Mountains
      'https://images.unsplash.com/photo-1597074866923-dc0589150358?w=1000&auto=format&fit=crop&q=80', // Pine Valley
      'https://images.unsplash.com/photo-1605649487212-47bdab064df7?w=1000&auto=format&fit=crop&q=80', // Solang Valley Stream
    ],
  },
  jaipur: {
    name: 'Jaipur',
    title: 'Jaipur, Rajasthan',
    description: 'Discover the regal Pink City of Rajasthan. Home to iconic Hawa Mahal, majestic Amber Fort overlooking Maota Lake, traditional Rajasthani block printing workshops, and royal havelis.',
    images: [
      'https://images.unsplash.com/photo-1477587458883-47145ed94245?w=1000&auto=format&fit=crop&q=80', // Hawa Mahal Palace
      'https://images.unsplash.com/photo-1599661046289-e31897846e41?w=1000&auto=format&fit=crop&q=80', // Amber Fort
      'https://images.unsplash.com/photo-1603201667141-5a2d4c673378?w=1000&auto=format&fit=crop&q=80', // Nahargarh Sunset View
    ],
  },
  kerala: {
    name: 'Kerala',
    title: 'Kerala Backwaters & Munnar',
    description: 'Known as God\'s Own Country. Glide through serene backwaters on solar-powered houseboats in Alleppey, trek through lush tea estates in Munnar, and experience authentic Ayurveda.',
    images: [
      'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=1000&auto=format&fit=crop&q=80', // Alleppey Houseboat
      'https://images.unsplash.com/photo-1593693397690-362cb9666fc2?w=1000&auto=format&fit=crop&q=80', // Munnar Tea Gardens
      'https://images.unsplash.com/photo-1506461883276-594a12b11cf3?w=1000&auto=format&fit=crop&q=80', // Fort Kochi Palms
    ],
  },
  ladakh: {
    name: 'Ladakh',
    title: 'Ladakh, Jammu & Kashmir',
    description: 'A high-altitude mountain desert paradise featuring crystal-clear turquoise Pangong Tso Lake, dramatic Khardung La mountain pass, and ancient Buddhist monasteries.',
    images: [
      'https://images.unsplash.com/photo-1581793745862-99fde7fa73d2?w=1000&auto=format&fit=crop&q=80', // Pangong Lake
      'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=1000&auto=format&fit=crop&q=80', // Himalayan Pass
      'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=1000&auto=format&fit=crop&q=80', // Nubra Valley
    ],
  },
  agra: {
    name: 'Agra',
    title: 'Agra & Taj Mahal, UP',
    description: 'Home to the world-famous Taj Mahal, a UNESCO World Heritage site and monument of love, alongside historic Agra Fort and Mehtab Bagh gardens.',
    images: [
      'https://images.unsplash.com/photo-1564507592333-c60657eea523?w=1000&auto=format&fit=crop&q=80', // Taj Mahal Agra
      'https://images.unsplash.com/photo-1548013146-72479768bada?w=1000&auto=format&fit=crop&q=80', // Agra Fort
    ],
  },
  kashmir: {
    name: 'Kashmir',
    title: 'Srinagar & Gulmarg, Kashmir',
    description: 'Experience Paradise on Earth with traditional wooden Shikara rides on Dal Lake, houseboats, alpine meadows in Gulmarg, and snow-draped mountains.',
    images: [
      'https://images.unsplash.com/photo-1595815771614-ade9d652a65d?w=1000&auto=format&fit=crop&q=80', // Dal Lake Shikara
      'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=1000&auto=format&fit=crop&q=80', // Gulmarg Valley
    ],
  },
  mumbai: {
    name: 'Mumbai',
    title: 'Mumbai, Maharashtra',
    description: 'India\'s bustling coastal financial capital. Features historic Gateway of India, Colonial Victorian architecture, Marine Drive, and vibrant local markets.',
    images: [
      'https://images.unsplash.com/photo-1570168007204-dfb528c6958f?w=1000&auto=format&fit=crop&q=80', // Gateway of India
      'https://images.unsplash.com/photo-1562979314-bee7453e911c?w=1000&auto=format&fit=crop&q=80', // Marine Drive Skyline
    ],
  },
  delhi: {
    name: 'Delhi',
    title: 'Delhi Capital City',
    description: 'A rich tapestry of history and modernity. Explore iconic India Gate, ancient Qutub Minar, Red Fort, and historic street food walks in Chandni Chowk.',
    images: [
      'https://images.unsplash.com/photo-1587474260584-136574528ed5?w=1000&auto=format&fit=crop&q=80', // India Gate
      'https://images.unsplash.com/photo-1592639296346-560c37a0f711?w=1000&auto=format&fit=crop&q=80', // Qutub Minar
    ],
  },
  udaipur: {
    name: 'Udaipur',
    title: 'Udaipur, Rajasthan',
    description: 'The City of Lakes. Famed for romantic Lake Pichola boat cruises, marble City Palace complexes, Jag Mandir island, and heritage sunset viewpoints.',
    images: [
      'https://images.unsplash.com/photo-1615837136849-0951b07256c6?w=1000&auto=format&fit=crop&q=80', // Lake Pichola Palace
      'https://images.unsplash.com/photo-1599661046289-e31897846e41?w=1000&auto=format&fit=crop&q=80', // City Palace
    ],
  },
  rishikesh: {
    name: 'Rishikesh',
    title: 'Rishikesh & Haridwar, Uttarakhand',
    description: 'The Yoga Capital of the World along the holy Ganges river. Features Laxman Jhula suspension bridge, white-water river rafting, and evening Ganga Aarti.',
    images: [
      'https://images.unsplash.com/photo-1609137144813-7d9921338f24?w=1000&auto=format&fit=crop&q=80', // Laxman Jhula Rishikesh
      'https://images.unsplash.com/photo-1561361513-2d000a50f0dc?w=1000&auto=format&fit=crop&q=80', // Ganges River
    ],
  },
  darjeeling: {
    name: 'Darjeeling',
    title: 'Darjeeling & Sikkim',
    description: 'Famed for emerald-green tea gardens, UNESCO Himalayan Toy Train, stunning Tiger Hill sunrise views over Mount Kanchenjunga, and Buddhist monasteries.',
    images: [
      'https://images.unsplash.com/photo-1544735716-392fe2489ffa?w=1000&auto=format&fit=crop&q=80', // Darjeeling Tea Gardens
      'https://images.unsplash.com/photo-1597074866923-dc0589150358?w=1000&auto=format&fit=crop&q=80', // Himalayan Peak
    ],
  },
  paris: {
    name: 'Paris',
    title: 'Paris, France',
    description: 'The City of Light. Iconic Eiffel Tower views, Louvre museum art, Seine river cruises, and charming Parisian cafe culture.',
    images: [
      'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=1000&auto=format&fit=crop&q=80', // Eiffel Tower
    ],
  },
  tokyo: {
    name: 'Tokyo',
    title: 'Tokyo, Japan',
    description: 'A futuristic metropolis blending neon skyscrapers, historic Senso-ji temples, Shibuya Crossing, and world-class culinary experiences.',
    images: [
      'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=1000&auto=format&fit=crop&q=80', // Tokyo Tower
    ],
  },
  uttarakhand: {
    name: 'Uttarakhand',
    title: 'Uttarakhand Devbhumi',
    description: 'Devbhumi Uttarakhand. Home to towering snow peaks, scenic hill stations like Mussoorie and Nainital, holy Ganga sites in Rishikesh & Haridwar, and Jim Corbett wildlife trails.',
    images: [
      'https://images.unsplash.com/photo-1548013146-72479768bada?w=1000&auto=format&fit=crop&q=80', // Rishikesh Ganga
      'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=1000&auto=format&fit=crop&q=80', // Himalayas Uttarakhand
      'https://images.unsplash.com/photo-1597074866923-dc0589150358?w=1000&auto=format&fit=crop&q=80', // Valley Scenic
    ],
  },
};

const DEFAULT_REAL_IMAGES = [
  'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=1000&auto=format&fit=crop&q=80', // Natural Mountain Landscape
  'https://images.unsplash.com/photo-1477587458883-47145ed94245?w=1000&auto=format&fit=crop&q=80', // Heritage Monument
  'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=1000&auto=format&fit=crop&q=80', // Scenic Beach
];

/**
 * Get real high-res images for any destination.
 * @param {string} destination - Name of the destination.
 * @returns {string[]} Array of real image URLs.
 */
export function getDestinationImages(destination = '') {
  if (!destination) return DEFAULT_REAL_IMAGES;
  const lower = destination.toLowerCase();

  for (const key in REAL_DESTINATION_DATA) {
    if (lower.includes(key) || key.includes(lower)) {
      return REAL_DESTINATION_DATA[key].images;
    }
  }

  return DEFAULT_REAL_IMAGES;
}

/**
 * Get real description for any destination.
 * @param {string} destination - Name of destination.
 * @returns {string} Real description string.
 */
export function getDestinationDescription(destination = '') {
  if (!destination) return 'Experience an unforgettable sustainable travel journey featuring local culture, eco-friendly homestays, curated dining, and scenic trails.';
  const lower = destination.toLowerCase();

  for (const key in REAL_DESTINATION_DATA) {
    if (lower.includes(key) || key.includes(lower)) {
      return REAL_DESTINATION_DATA[key].description;
    }
  }

  return `Explore ${destination} with an eco-friendly travel plan! Discover authentic local homestays, sustainable transport, off-beat heritage sights, and regional culinary delicacies.`;
}
