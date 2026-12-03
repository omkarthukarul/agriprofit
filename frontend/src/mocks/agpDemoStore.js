/**
 * Isolated AgriProfit Demo Store (Contract-Compatible Mock Data).
 * Purpose: provide realistic, clearly labelled demo data and stateful client
 * fallback ONLY when explicitly in Demo Sandbox mode or when a backend
 * T4/T6/T7 endpoint has not yet been deployed (HTTP 404 Resource not found).
 * Never stores real credentials; never claims simulated data is live.
 */

const AGP_DEMO_STORAGE_KEY = 'agp_demo_state_v1';

const AGP_INITIAL_USERS = {
  'usr-farmer-1': {
    id: 'usr-farmer-1',
    email: 'ravi.patil@example.com',
    phone: '+91-9800000001',
    role: 'farmer',
    displayName: 'Ravi Patil',
    avatarUrl: null,
    district: 'Nashik',
    state: 'Maharashtra',
    bio: 'Onion and tomato farmer supplying wholesale buyers across Maharashtra.',
    profile: {
      farmName: 'Patil Farms',
      crops: ['Red Onion', 'Roma Tomato', 'Toor Dal'],
      farmAreaHectares: 3.5,
    },
    ratingAverage: 4.8,
    ratingCount: 28,
    completedCount: 28,
    isActive: true,
    createdAt: '2026-11-15T06:00:00.000Z',
  },
  'usr-farmer-2': {
    id: 'usr-farmer-2',
    email: 'sunita.sawant@example.com',
    role: 'farmer',
    displayName: 'Sunita Sawant',
    avatarUrl: null,
    district: 'Ratnagiri',
    state: 'Maharashtra',
    bio: 'GI-tagged Konkan Alphonso mango orchard cooperative.',
    profile: {
      farmName: 'Sawant Orchards',
      crops: ['Alphonso Mango'],
      farmAreaHectares: 5.2,
    },
    ratingAverage: 4.9,
    ratingCount: 41,
    completedCount: 41,
    isActive: true,
    createdAt: '2026-11-10T06:00:00.000Z',
  },
  'usr-farmer-3': {
    id: 'usr-farmer-3',
    email: 'harpreet.singh@example.com',
    role: 'farmer',
    displayName: 'Harpreet Singh',
    avatarUrl: null,
    district: 'Karnal',
    state: 'Haryana',
    bio: 'Aged 1121 Basmati paddy producer for B2B bulk procurement.',
    profile: {
      farmName: 'Karnal Grain Collective',
      crops: ['Basmati Rice'],
      farmAreaHectares: 8.0,
    },
    ratingAverage: 4.7,
    ratingCount: 54,
    completedCount: 54,
    isActive: true,
    createdAt: '2026-11-05T06:00:00.000Z',
  },
  'usr-wholesaler-1': {
    id: 'usr-wholesaler-1',
    email: 'meera.shah@example.com',
    phone: '+91-9800000002',
    role: 'wholesaler',
    displayName: 'Meera Shah',
    avatarUrl: null,
    district: 'Pune',
    state: 'Maharashtra',
    bio: 'Bulk buyer for regional retail chains and mandi distribution.',
    profile: {
      organizationName: 'Shah Traders',
      businessType: 'Wholesaler',
      receivingAddress: 'Market Yard, Gultekdi, Pune',
    },
    ratingAverage: 4.8,
    ratingCount: 19,
    completedCount: 19,
    isActive: true,
    createdAt: '2026-11-12T06:00:00.000Z',
  },
  'usr-delivery-1': {
    id: 'usr-delivery-1',
    email: 'suresh.yadav@example.com',
    phone: '+91-9800000003',
    role: 'deliveryPartner',
    displayName: 'Suresh Yadav',
    avatarUrl: null,
    district: 'Nagpur',
    state: 'Maharashtra',
    bio: 'Independent transport partner covering the Nashik to Pune corridor.',
    profile: {
      vehicleType: 'Tempo (2.5T Eicher)',
      capacityKg: 2500,
      serviceArea: 'Nashik to Pune',
    },
    ratingAverage: 4.9,
    ratingCount: 64,
    completedCount: 64,
    isActive: true,
    createdAt: '2026-11-08T06:00:00.000Z',
  },
  'usr-hub-1': {
    id: 'usr-hub-1',
    email: 'anita.deshmukh@example.com',
    phone: '+91-9800000004',
    role: 'hubManager',
    displayName: 'Anita Deshmukh',
    avatarUrl: null,
    district: 'Pune',
    state: 'Maharashtra',
    bio: 'Operates the Pune APMC demonstration aggregation hub.',
    profile: {
      hubId: 'hub-pune-1',
    },
    ratingAverage: null,
    ratingCount: 0,
    completedCount: 18,
    isActive: true,
    createdAt: '2026-11-01T06:00:00.000Z',
  },
  'usr-gov-1': {
    id: 'usr-gov-1',
    email: 'procurement.nashik@example.com',
    phone: '+91-9800000005',
    role: 'government',
    displayName: 'Nashik District Procurement Cell',
    avatarUrl: null,
    district: 'Nashik',
    state: 'Maharashtra',
    bio: 'Illustrative district procurement account for the demonstration.',
    profile: {
      organizationName: 'District Agriculture Office',
      department: 'Procurement',
      receivingAddress: 'District Agriculture Office, Nashik',
    },
    ratingAverage: 4.7,
    ratingCount: 11,
    completedCount: 11,
    isActive: true,
    createdAt: '2026-11-01T06:00:00.000Z',
  },
};

const AGP_ROLE_DEFAULT_USER_ID = {
  farmer: 'usr-farmer-1',
  wholesaler: 'usr-wholesaler-1',
  deliveryPartner: 'usr-delivery-1',
  hubManager: 'usr-hub-1',
  government: 'usr-gov-1',
};

function agpCreateInitialDemoState() {
  return {
    users: structuredClone(AGP_INITIAL_USERS),
    hubs: [
      {
        id: 'hub-pune-1',
        name: 'Pune APMC Aggregation Hub',
        district: 'Pune',
        state: 'Maharashtra',
        location: { label: 'Gultekdi Market Yard Hub', district: 'Pune', state: 'Maharashtra' },
        capacityKg: 50000,
        handlingFeePaise: 70000,
        isActive: true,
      },
      {
        id: 'hub-nashik-1',
        name: 'Lasalgaon Cold Consolidation Hub',
        district: 'Nashik',
        state: 'Maharashtra',
        location: { label: 'Lasalgaon APMC Yard', district: 'Nashik', state: 'Maharashtra' },
        capacityKg: 35000,
        handlingFeePaise: 55000,
        isActive: true,
      },
    ],
    listings: [
      {
        id: 'lst-onion-402',
        farmerId: 'usr-farmer-1',
        cropName: 'Nashik Red Onion',
        category: 'vegetables',
        batchCode: 'LOT-402',
        qualityGrade: 'A',
        availableKg: 2500,
        pricePerKgPaise: 2800,
        district: 'Nashik',
        state: 'Maharashtra',
        status: 'active',
        imageUrl: '/images/crop-onion.svg',
        createdAt: '2026-12-01T07:30:00.000Z',
      },
      {
        id: 'lst-tomato-408',
        farmerId: 'usr-farmer-1',
        cropName: 'Hybrid Roma Tomato',
        category: 'vegetables',
        batchCode: 'LOT-408',
        qualityGrade: 'A',
        availableKg: 1200,
        pricePerKgPaise: 2400,
        district: 'Nashik',
        state: 'Maharashtra',
        status: 'active',
        imageUrl: '/images/crop-tomato.svg',
        createdAt: '2026-12-01T09:15:00.000Z',
      },
      {
        id: 'lst-dal-415',
        farmerId: 'usr-farmer-1',
        cropName: 'Unpolished Toor Dal',
        category: 'pulses',
        batchCode: 'LOT-415',
        qualityGrade: 'A',
        availableKg: 1000,
        pricePerKgPaise: 9800,
        district: 'Nashik',
        state: 'Maharashtra',
        status: 'active',
        imageUrl: '/images/crop-pulses.svg',
        createdAt: '2026-12-02T05:00:00.000Z',
      },
      {
        id: 'lst-mango-421',
        farmerId: 'usr-farmer-2',
        cropName: 'Ratnagiri Alphonso Mango',
        category: 'fruits',
        batchCode: 'LOT-421',
        qualityGrade: 'A',
        availableKg: 1400,
        pricePerKgPaise: 21000,
        district: 'Ratnagiri',
        state: 'Maharashtra',
        status: 'active',
        imageUrl: '/images/crop-mango.svg',
        createdAt: '2026-12-02T08:00:00.000Z',
      },
      {
        id: 'lst-rice-430',
        farmerId: 'usr-farmer-3',
        cropName: '1121 Basmati Rice (Bulk)',
        category: 'grains',
        batchCode: 'LOT-430',
        qualityGrade: 'A',
        availableKg: 5000,
        pricePerKgPaise: 8600,
        district: 'Karnal',
        state: 'Haryana',
        status: 'active',
        imageUrl: '/images/crop-grain.svg',
        createdAt: '2026-12-02T10:30:00.000Z',
      },
    ],
    mandiPrices: [
      {
        id: 'mp-1',
        cropName: 'Red Onion',
        marketName: 'Lasalgaon APMC',
        district: 'Nashik',
        state: 'Maharashtra',
        pricePerKgPaise: 2500,
        observedAt: '2026-12-02T08:30:00.000Z',
        source: 'e-NAM Ref (Demo)',
        isSimulated: true,
      },
      {
        id: 'mp-2',
        cropName: 'Roma Tomato',
        marketName: 'Pune APMC',
        district: 'Pune',
        state: 'Maharashtra',
        pricePerKgPaise: 2250,
        observedAt: '2026-12-02T09:00:00.000Z',
        source: 'e-NAM Ref (Demo)',
        isSimulated: true,
      },
      {
        id: 'mp-3',
        cropName: 'Toor Dal',
        marketName: 'Latur Mandi',
        district: 'Latur',
        state: 'Maharashtra',
        pricePerKgPaise: 9400,
        observedAt: '2026-12-02T09:15:00.000Z',
        source: 'e-NAM Ref (Demo)',
        isSimulated: true,
      },
      {
        id: 'mp-4',
        cropName: 'Alphonso Mango',
        marketName: 'Vashi APMC',
        district: 'Thane',
        state: 'Maharashtra',
        pricePerKgPaise: 19500,
        observedAt: '2026-12-02T10:00:00.000Z',
        source: 'e-NAM Ref (Demo)',
        isSimulated: true,
      },
      {
        id: 'mp-5',
        cropName: 'Basmati Rice',
        marketName: 'Karnal Mandi',
        district: 'Karnal',
        state: 'Haryana',
        pricePerKgPaise: 8100,
        observedAt: '2026-12-02T10:30:00.000Z',
        source: 'e-NAM Ref (Demo)',
        isSimulated: true,
      },
    ],
    orders: [
      {
        id: 'ord-8821',
        listingId: 'lst-onion-402',
        cropName: 'Nashik Red Onion',
        batchCode: 'LOT-402',
        farmerId: 'usr-farmer-1',
        buyerId: 'usr-wholesaler-1',
        buyerRole: 'wholesaler',
        quantityKg: 1000,
        pricePerKgPaise: 2800,
        totalPaise: 2800000,
        destination: {
          label: 'Market Yard, Gultekdi, Pune',
          district: 'Pune',
          state: 'Maharashtra',
        },
        status: 'inTransit',
        routeType: 'hub',
        hubId: 'hub-pune-1',
        routeQuote: {
          routeType: 'hub',
          hubId: 'hub-pune-1',
          distanceKm: 212,
          transportPaise: 180000,
          handlingPaise: 70000,
          otherPaise: 0,
          totalCostPaise: 250000,
          estimatedMinutes: 285,
          isSimulated: true,
        },
        settlementStatus: 'pending',
        createdAt: '2026-12-02T08:15:00.000Z',
        updatedAt: '2026-12-02T11:40:00.000Z',
      },
      {
        id: 'ord-8794',
        listingId: 'lst-tomato-408',
        cropName: 'Hybrid Roma Tomato',
        batchCode: 'LOT-408',
        farmerId: 'usr-farmer-1',
        buyerId: 'usr-gov-1',
        buyerRole: 'government',
        quantityKg: 800,
        pricePerKgPaise: 2400,
        totalPaise: 1920000,
        destination: {
          label: 'District Agriculture Office, Nashik',
          district: 'Nashik',
          state: 'Maharashtra',
        },
        status: 'completed',
        routeType: 'direct',
        hubId: null,
        routeQuote: {
          routeType: 'direct',
          hubId: null,
          distanceKm: 32,
          transportPaise: 120000,
          handlingPaise: 0,
          otherPaise: 0,
          totalCostPaise: 120000,
          estimatedMinutes: 65,
          isSimulated: true,
        },
        settlementStatus: 'simulated',
        createdAt: '2026-11-29T07:00:00.000Z',
        updatedAt: '2026-11-30T15:20:00.000Z',
      },
      {
        id: 'ord-8835',
        listingId: 'lst-dal-415',
        cropName: 'Unpolished Toor Dal',
        batchCode: 'LOT-415',
        farmerId: 'usr-farmer-1',
        buyerId: 'usr-wholesaler-1',
        buyerRole: 'wholesaler',
        quantityKg: 500,
        pricePerKgPaise: 9800,
        totalPaise: 4900000,
        destination: {
          label: 'Market Yard, Gultekdi, Pune',
          district: 'Pune',
          state: 'Maharashtra',
        },
        status: 'pending',
        routeType: null,
        hubId: null,
        routeQuote: null,
        settlementStatus: 'pending',
        createdAt: '2026-12-03T05:30:00.000Z',
        updatedAt: '2026-12-03T05:30:00.000Z',
      },
    ],
    deliveryJobs: [
      {
        id: 'job-912',
        orderId: 'ord-8821',
        cropName: 'Nashik Red Onion',
        legType: 'firstMile',
        pickup: { label: 'Patil Farms, Lasalgaon', district: 'Nashik', state: 'Maharashtra' },
        destination: { label: 'Pune APMC Aggregation Hub', district: 'Pune', state: 'Maharashtra' },
        quantityKg: 1000,
        distanceKm: 212,
        feePaise: 180000,
        partnerId: 'usr-delivery-1',
        status: 'pickedUp',
        createdAt: '2026-12-02T08:30:00.000Z',
      },
      {
        id: 'job-901',
        orderId: 'ord-8794',
        cropName: 'Hybrid Roma Tomato',
        legType: 'direct',
        pickup: { label: 'Patil Farms, Lasalgaon', district: 'Nashik', state: 'Maharashtra' },
        destination: { label: 'District Agriculture Office, Nashik', district: 'Nashik', state: 'Maharashtra' },
        quantityKg: 800,
        distanceKm: 32,
        feePaise: 120000,
        partnerId: 'usr-delivery-1',
        status: 'delivered',
        createdAt: '2026-11-29T07:30:00.000Z',
      },
      {
        id: 'job-925',
        orderId: 'ord-demo-open-1',
        cropName: 'Ratnagiri Alphonso Mango',
        legType: 'firstMile',
        pickup: { label: 'Sawant Orchards, Ratnagiri', district: 'Ratnagiri', state: 'Maharashtra' },
        destination: { label: 'Pune APMC Aggregation Hub', district: 'Pune', state: 'Maharashtra' },
        quantityKg: 1400,
        distanceKm: 308,
        feePaise: 420000,
        partnerId: null,
        status: 'available',
        createdAt: '2026-12-03T04:30:00.000Z',
      },
      {
        id: 'job-928',
        orderId: 'ord-demo-open-2',
        cropName: '1121 Basmati Rice (Bulk)',
        legType: 'direct',
        pickup: { label: 'Karnal Grain Collective', district: 'Karnal', state: 'Haryana' },
        destination: { label: 'Market Yard, Gultekdi, Pune', district: 'Pune', state: 'Maharashtra' },
        quantityKg: 1200,
        distanceKm: 148,
        feePaise: 240000,
        partnerId: null,
        status: 'available',
        createdAt: '2026-12-03T06:00:00.000Z',
      },
    ],
    inventory: [
      {
        id: 'inv-501',
        hubId: 'hub-pune-1',
        orderId: 'ord-demo-hub-ready',
        listingId: 'lst-tomato-408',
        cropName: 'Hybrid Roma Tomato',
        batchCode: 'LOT-408',
        quantityKg: 600,
        qualityStatus: 'accepted',
        status: 'received',
        buyerDestination: { label: 'Market Yard, Gultekdi, Pune', district: 'Pune', state: 'Maharashtra' },
        createdAt: '2026-12-02T14:00:00.000Z',
      },
    ],
    samples: [
      {
        id: 'smp-301',
        listingId: 'lst-onion-402',
        cropName: 'Nashik Red Onion',
        farmerId: 'usr-farmer-1',
        buyerId: 'usr-wholesaler-1',
        batchCode: 'LOT-402',
        status: 'approved',
        note: '5 kg curing check requested for Pune retail packaging.',
        createdAt: '2026-11-30T10:00:00.000Z',
      },
      {
        id: 'smp-309',
        listingId: 'lst-mango-421',
        cropName: 'Ratnagiri Alphonso Mango',
        farmerId: 'usr-farmer-2',
        buyerId: 'usr-wholesaler-1',
        batchCode: 'LOT-421',
        status: 'requested',
        note: '1 dozen sample crate for Brix sweetness inspection.',
        createdAt: '2026-12-03T04:45:00.000Z',
      },
    ],
    reviews: [
      {
        id: 'rev-101',
        orderId: 'ord-8794',
        reviewerId: 'usr-gov-1',
        reviewerName: 'Nashik District Procurement Cell',
        reviewerRole: 'government',
        recipientId: 'usr-farmer-1',
        contextKey: 'ord-8794',
        stars: 5,
        comment: 'Uniform Grade A Roma tomatoes packed cleanly in ventilated crates.',
        createdAt: '2026-11-30T16:10:00.000Z',
      },
      {
        id: 'rev-102',
        orderId: 'ord-8794',
        reviewerId: 'usr-farmer-1',
        reviewerName: 'Ravi Patil',
        reviewerRole: 'farmer',
        recipientId: 'usr-delivery-1',
        contextKey: 'job-901',
        stars: 5,
        comment: 'Arrived on time at farm gate with clean tarpaulin cover.',
        createdAt: '2026-11-30T16:30:00.000Z',
      },
    ],
    requirements: [
      {
        id: 'req-201',
        governmentId: 'usr-gov-1',
        cropName: 'Red Onion',
        quantityKg: 5000,
        district: 'Nashik',
        deadline: '2026-12-12',
        status: 'open',
        createdAt: '2026-12-01T08:00:00.000Z',
      },
      {
        id: 'req-202',
        governmentId: 'usr-gov-1',
        cropName: 'Unpolished Toor Dal',
        quantityKg: 2500,
        district: 'Pune',
        deadline: '2026-12-18',
        status: 'open',
        createdAt: '2026-12-02T09:00:00.000Z',
      },
    ],
  };
}

function agpReadDemoState() {
  try {
    const raw = sessionStorage.getItem(AGP_DEMO_STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch {
    // ignore storage errors in restricted environments
  }
  const initial = agpCreateInitialDemoState();
  agpSaveDemoState(initial);
  return initial;
}

function agpSaveDemoState(state) {
  try {
    sessionStorage.setItem(AGP_DEMO_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

function agpPublicProfileFromUser(user) {
  if (!user) return null;
  const { id, role, displayName, avatarUrl, district, state, bio, profile, ratingAverage, ratingCount, completedCount, createdAt } = user;
  const safeProfile = {};
  if (role === 'farmer') {
    if (profile?.farmName) safeProfile.farmName = profile.farmName;
    if (profile?.crops) safeProfile.crops = profile.crops;
    if (profile?.farmAreaHectares !== undefined) safeProfile.farmAreaHectares = profile.farmAreaHectares;
  } else if (role === 'wholesaler') {
    if (profile?.organizationName) safeProfile.organizationName = profile.organizationName;
    if (profile?.businessType) safeProfile.businessType = profile.businessType;
  } else if (role === 'deliveryPartner') {
    if (profile?.vehicleType) safeProfile.vehicleType = profile.vehicleType;
    if (profile?.capacityKg !== undefined) safeProfile.capacityKg = profile.capacityKg;
    if (profile?.serviceArea) safeProfile.serviceArea = profile.serviceArea;
  } else if (role === 'government') {
    if (profile?.organizationName) safeProfile.organizationName = profile.organizationName;
    if (profile?.department) safeProfile.department = profile.department;
  }
  return {
    id,
    role,
    displayName,
    avatarUrl: avatarUrl || null,
    district,
    state,
    bio: bio || null,
    profile: safeProfile,
    ratingAverage: ratingAverage ?? null,
    ratingCount: ratingCount || 0,
    completedCount: completedCount || 0,
    createdAt,
  };
}

function agpComputeOptimizationOptions(listing, quantityKg, destinationDistrict = 'Pune', marketComparison = true) {
  const qty = Math.max(1, Math.round(Number(quantityKg) || 1000));
  const pricePerKgPaise = Number(listing?.pricePerKgPaise) || 2800;

  // Deterministic example matching docs/OPTIMIZATION_ENGINE.md for 1000kg Onion @ ₹28/kg
  const isOnionBenchmark =
    marketComparison && qty === 1000 &&
    String(listing?.cropName || '').toLowerCase().includes('onion') &&
    pricePerKgPaise === 2800;

  let options;
  if (isOnionBenchmark) {
    options = [
      {
        id: 'opt-hub-pune',
        label: 'Pune APMC via AgriProfit Hub (Sahyadri / Shah Traders)',
        routeType: 'hub',
        hubId: 'hub-pune-1',
        buyerName: 'Shah Traders (Pune APMC)',
        distanceKm: 212,
        pricePerKgPaise: 2800,
        grossPaise: 2800000,
        transportPaise: 180000,
        handlingPaise: 70000,
        totalCostPaise: 250000,
        netPaise: 2550000,
        estimatedMinutes: 285,
        feasible: true,
        reason: 'Consolidation at Pune APMC Hub reduces long-haul tariff by 50% vs Mumbai direct.',
        isSimulated: true,
      },
      {
        id: 'opt-direct-local',
        label: 'Lasalgaon Local APMC Mandi (Direct)',
        routeType: 'direct',
        hubId: null,
        buyerName: 'Lasalgaon APMC Ref Benchmark',
        distanceKm: 14,
        pricePerKgPaise: 2500,
        grossPaise: 2500000,
        transportPaise: 150000,
        handlingPaise: 0,
        totalCostPaise: 150000,
        netPaise: 2350000,
        estimatedMinutes: 45,
        feasible: true,
        reason: 'Low local haulage cost but lower mandi benchmark rate (₹25/kg).',
        isSimulated: true,
      },
      {
        id: 'opt-direct-mumbai',
        label: `${destinationDistrict || 'Mumbai Vashi'} Long-Haul Wholesale (Direct)`,
        routeType: 'direct',
        hubId: null,
        buyerName: 'Direct Inter-District Buyer',
        distanceKm: 196,
        pricePerKgPaise: 2800,
        grossPaise: 2800000,
        transportPaise: 500000,
        handlingPaise: 0,
        totalCostPaise: 500000,
        netPaise: 2300000,
        estimatedMinutes: 240,
        feasible: true,
        reason: 'Higher direct freight cost without hub load consolidation.',
        isSimulated: true,
      },
    ];
  } else {
    const grossListing = qty * pricePerKgPaise;
    const localMandiRate = Math.max(100, Math.round(pricePerKgPaise * 0.89));
    const localGross = qty * localMandiRate;
    const hubTransport = 80000 + Math.round(qty * 100);
    const hubHandling = 40000 + Math.round(qty * 30);
    const hubTotalCost = hubTransport + hubHandling;
    const localDirectCost = 90000 + Math.round(qty * 60);
    const longDirectCost = 220000 + Math.round(qty * 280);
    const feasibleHub = qty <= 50000;

    options = [
      {
        id: 'opt-hub-pune',
        label: 'Pune APMC via Aggregation Hub',
        routeType: 'hub',
        hubId: 'hub-pune-1',
        buyerName: 'Hub-Consolidated Buyer',
        distanceKm: 212,
        pricePerKgPaise,
        grossPaise: grossListing,
        transportPaise: hubTransport,
        handlingPaise: hubHandling,
        totalCostPaise: hubTotalCost,
        netPaise: grossListing - hubTotalCost,
        estimatedMinutes: 285,
        feasible: feasibleHub,
        reason: feasibleHub
          ? 'Estimated hub consolidation lowers per-kg freight tariff.'
          : 'Exceeds single hub slot limit of 50,000 kg.',
        isSimulated: true,
      },
      {
        id: 'opt-direct-local',
        label: `${listing?.district || 'Local'} APMC Direct`,
        routeType: 'direct',
        hubId: null,
        buyerName: 'Local Mandi Reference',
        distanceKm: 18,
        pricePerKgPaise: localMandiRate,
        grossPaise: localGross,
        transportPaise: localDirectCost,
        handlingPaise: 0,
        totalCostPaise: localDirectCost,
        netPaise: localGross - localDirectCost,
        estimatedMinutes: 55,
        feasible: true,
        reason: 'Short local haul; benchmark mandi price estimate.',
        isSimulated: true,
      },
      {
        id: 'opt-direct-dest',
        label: `${destinationDistrict || 'Regional'} Direct Delivery`,
        routeType: 'direct',
        hubId: null,
        buyerName: 'Direct Buyer Drop',
        distanceKm: 196,
        pricePerKgPaise,
        grossPaise: grossListing,
        transportPaise: longDirectCost,
        handlingPaise: 0,
        totalCostPaise: longDirectCost,
        netPaise: grossListing - longDirectCost,
        estimatedMinutes: 240,
        feasible: true,
        reason: 'Single-leg direct transport; higher per-km freight tariff.',
        isSimulated: true,
      },
    ];
  }

  if (!marketComparison) options = options.filter(option => option.id !== 'opt-direct-local');
  options.sort((a, b) => {
    if (a.feasible !== b.feasible) return a.feasible ? -1 : 1;
    if (b.netPaise !== a.netPaise) return b.netPaise - a.netPaise;
    if (a.estimatedMinutes !== b.estimatedMinutes) return a.estimatedMinutes - b.estimatedMinutes;
    return a.id.localeCompare(b.id);
  });

  const best = options.find((opt) => opt.feasible) || null;
  return {
    options,
    recommendedOptionId: best ? best.id : null,
    isSimulated: true,
  };
}

function agpEnrichListing(state, listing) {
  const farmer = state.users[listing.farmerId];
  return {
    ...listing,
    farmer: agpPublicProfileFromUser(farmer),
  };
}

function agpEnrichOrder(state, order) {
  const jobs = state.deliveryJobs.filter((j) => j.orderId === order.id);
  return {
    ...order,
    farmer: agpPublicProfileFromUser(state.users[order.farmerId]),
    buyer: agpPublicProfileFromUser(state.users[order.buyerId]),
    jobs,
  };
}

export const agpDemoStore = {
  getRoleUser(role) {
    const state = agpReadDemoState();
    const id = AGP_ROLE_DEFAULT_USER_ID[role] || 'usr-farmer-1';
    return structuredClone(state.users[id]);
  },

  updateOwnProfile(userId, patch) {
    const state = agpReadDemoState();
    const existing = state.users[userId];
    if (!existing) {
      throw new Error('Demo user not found');
    }
    const updated = {
      ...existing,
      ...(patch.displayName !== undefined ? { displayName: patch.displayName } : {}),
      ...(patch.phone !== undefined ? { phone: patch.phone } : {}),
      ...(patch.avatarUrl !== undefined ? { avatarUrl: patch.avatarUrl } : {}),
      ...(patch.bio !== undefined ? { bio: patch.bio } : {}),
      ...(patch.district !== undefined ? { district: patch.district } : {}),
      ...(patch.state !== undefined ? { state: patch.state } : {}),
      profile: {
        ...(existing.profile || {}),
        ...(patch.profile || {}),
      },
      updatedAt: new Date().toISOString(),
    };
    state.users[userId] = updated;
    agpSaveDemoState(state);
    return structuredClone(updated);
  },

  getPublicProfile(userId) {
    const state = agpReadDemoState();
    const user = state.users[userId];
    return agpPublicProfileFromUser(user);
  },

  getProfileReviews(userId) {
    const state = agpReadDemoState();
    const list = state.reviews.filter((r) => r.recipientId === userId);
    return {
      data: structuredClone(list),
      meta: { page: 1, limit: 20, total: list.length },
    };
  },

  getListings(query = {}) {
    const state = agpReadDemoState();
    let list = state.listings.map((l) => agpEnrichListing(state, l));
    if (query.cropName) {
      const needle = String(query.cropName).toLowerCase();
      list = list.filter((l) => l.cropName.toLowerCase().includes(needle));
    }
    if (query.category && query.category !== 'All') {
      list = list.filter((l) => l.category.toLowerCase() === String(query.category).toLowerCase());
    }
    if (query.district && query.district !== 'All') {
      list = list.filter((l) => l.district.toLowerCase() === String(query.district).toLowerCase());
    }
    if (query.mine === 'true' || query.mine === true) {
      list = list.filter((l) => l.farmerId === 'usr-farmer-1');
    } else if (query.farmerId) {
      const hasExact = list.some((l) => l.farmerId === query.farmerId);
      if (hasExact) {
        list = list.filter((l) => l.farmerId === query.farmerId);
      } else {
        list = list.filter((l) => l.farmerId === 'usr-farmer-1');
      }
    }
    return {
      data: list,
      meta: { page: 1, limit: 50, total: list.length },
    };
  },

  getListingById(id) {
    const state = agpReadDemoState();
    const found = state.listings.find((l) => l.id === id);
    return found ? agpEnrichListing(state, found) : null;
  },

  createListing(actorUser, payload) {
    const state = agpReadDemoState();
    if (!state.users[actorUser.id]) {
      state.users[actorUser.id] = actorUser;
    }
    const created = {
      id: `lst-${Date.now()}`,
      farmerId: actorUser.id,
      cropName: payload.cropName,
      category: payload.category,
      batchCode: payload.batchCode,
      qualityGrade: payload.qualityGrade,
      availableKg: Math.round(Number(payload.availableKg)),
      pricePerKgPaise: Math.round(Number(payload.pricePerKgPaise)),
      district: payload.district || actorUser.district,
      state: payload.state || actorUser.state,
      status: 'active',
      imageUrl: payload.imageUrl || null,
      createdAt: new Date().toISOString(),
    };
    state.listings.unshift(created);
    agpSaveDemoState(state);
    return agpEnrichListing(state, created);
  },

  updateListing(id, patch) {
    const state = agpReadDemoState();
    const idx = state.listings.findIndex((l) => l.id === id);
    if (idx === -1) return null;
    state.listings[idx] = {
      ...state.listings[idx],
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    agpSaveDemoState(state);
    return agpEnrichListing(state, state.listings[idx]);
  },

  getMandiPrices(query = {}) {
    const state = agpReadDemoState();
    let list = [...state.mandiPrices];
    if (query.cropName) {
      const needle = String(query.cropName).toLowerCase();
      list = list.filter((m) => m.cropName.toLowerCase().includes(needle));
    }
    if (query.state) {
      const needle = String(query.state).toLowerCase();
      list = list.filter((m) => m.state.toLowerCase() === needle);
    }
    return list;
  },

  optimizeProfit({ listingId, quantityKg }) {
    const state = agpReadDemoState();
    const listing = state.listings.find((l) => l.id === listingId) || state.listings[0];
    return agpComputeOptimizationOptions(listing, quantityKg, 'Pune');
  },

  optimizeRoutes({ listingId, quantityKg, destination }) {
    const state = agpReadDemoState();
    const listing = state.listings.find((l) => l.id === listingId) || state.listings[0];
    return agpComputeOptimizationOptions(listing, quantityKg, destination?.district || 'Pune');
  },

  createOrder(buyerUser, payload) {
    const state = agpReadDemoState();
    if (!state.users[buyerUser.id]) {
      state.users[buyerUser.id] = buyerUser;
    }
    const listingIdx = state.listings.findIndex((l) => l.id === payload.listingId);
    if (listingIdx === -1) {
      throw new Error('Listing not found');
    }
    const listing = state.listings[listingIdx];
    const qty = Math.round(Number(payload.quantityKg));
    if (qty <= 0 || qty > listing.availableKg) {
      throw new Error(`Requested ${qty} kg exceeds available stock (${listing.availableKg} kg)`);
    }

    listing.availableKg -= qty;
    if (listing.availableKg === 0) {
      listing.status = 'closed';
    }

    const order = {
      id: `ord-${Math.floor(1000 + Math.random() * 9000)}`,
      listingId: listing.id,
      cropName: listing.cropName,
      batchCode: listing.batchCode,
      farmerId: listing.farmerId,
      buyerId: buyerUser.id,
      buyerRole: buyerUser.role,
      quantityKg: qty,
      pricePerKgPaise: listing.pricePerKgPaise,
      totalPaise: qty * listing.pricePerKgPaise,
      destination: payload.destination,
      status: 'pending',
      routeType: null,
      hubId: null,
      routeQuote: null,
      settlementStatus: 'pending',
      sampleId: payload.sampleId || null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    state.orders.unshift(order);
    agpSaveDemoState(state);
    return agpEnrichOrder(state, order);
  },

  getOrders(actorUser, query = {}) {
    const state = agpReadDemoState();
    let list = state.orders.filter(
      (o) =>
        !actorUser ||
        o.farmerId === actorUser.id ||
        o.buyerId === actorUser.id ||
        (actorUser.role === 'farmer' && o.farmerId === 'usr-farmer-1') ||
        (actorUser.role === 'wholesaler' && o.buyerId === 'usr-wholesaler-1') ||
        (actorUser.role === 'government' && o.buyerId === 'usr-gov-1'),
    );
    if (query.status && query.status !== 'all') {
      list = list.filter((o) => o.status === query.status);
    }
    return {
      data: list.map((o) => agpEnrichOrder(state, o)),
      meta: { page: 1, limit: 50, total: list.length },
    };
  },

  getOrderById(orderId) {
    const state = agpReadDemoState();
    const order = state.orders.find((o) => o.id === orderId);
    return order ? agpEnrichOrder(state, order) : null;
  },

  getOrderRouteOptions(orderId) {
    const state = agpReadDemoState();
    const order = state.orders.find((item) => item.id === orderId);
    if (!order || order.status !== 'pending') throw new Error('Only pending orders can be confirmed');
    const listing = state.listings.find((item) => item.id === order.listingId);
    if (!listing) throw new Error('Listing not found');
    return agpComputeOptimizationOptions({
      ...listing, availableKg: order.quantityKg, pricePerKgPaise: order.pricePerKgPaise,
    }, order.quantityKg, order.destination?.district, false);
  },

  transitionOrder(orderId, action, options = {}) {
    const state = agpReadDemoState();
    const order = state.orders.find((o) => o.id === orderId);
    if (!order) throw new Error('Order not found');
    const listing = state.listings.find((l) => l.id === order.listingId);

    if (action === 'confirm') {
      if (order.status !== 'pending') throw new Error('Only pending orders can be confirmed');
      const optResult = this.getOrderRouteOptions(orderId);
      const chosen =
        optResult.options.find((o) => o.id === (options.optionId || optResult.recommendedOptionId) && o.feasible);
      if (!chosen) throw new Error('No feasible route matches this order.');
      order.status = 'confirmed';
      order.routeType = chosen.routeType;
      order.hubId = chosen.hubId;
      order.routeQuote = {
        routeType: chosen.routeType,
        hubId: chosen.hubId,
        distanceKm: chosen.distanceKm,
        transportPaise: chosen.transportPaise,
        handlingPaise: chosen.handlingPaise,
        otherPaise: 0,
        totalCostPaise: chosen.totalCostPaise,
        estimatedMinutes: chosen.estimatedMinutes,
        isSimulated: true,
      };
      const legType = chosen.routeType === 'hub' ? 'firstMile' : 'direct';
      const hub = state.hubs.find((h) => h.id === chosen.hubId);
      const pickupLabel = `${listing?.district || 'Origin'} Farm`;
      const destObj =
        legType === 'firstMile' && hub
          ? hub.location
          : order.destination;
      state.deliveryJobs.unshift({
        id: `job-${Math.floor(100 + Math.random() * 900)}`,
        orderId: order.id,
        cropName: order.cropName,
        legType,
        pickup: { label: pickupLabel, district: listing?.district || 'Nashik', state: listing?.state || 'Maharashtra' },
        destination: destObj,
        quantityKg: order.quantityKg,
        distanceKm: chosen.distanceKm,
        feePaise: chosen.transportPaise,
        partnerId: null,
        status: 'available',
        createdAt: new Date().toISOString(),
      });
    } else if (action === 'reject' || action === 'cancel') {
      if (action === 'reject' ? order.status !== 'pending' : !['pending', 'confirmed'].includes(order.status)) {
        throw new Error('Order cannot be cancelled at this stage');
      }
      const jobs = state.deliveryJobs.filter(job => job.orderId === orderId);
      if (jobs.some(job => !['available', 'accepted'].includes(job.status))) {
        throw new Error('This order has already been picked up.');
      }
      for (const job of jobs) job.status = 'cancelled';
      order.status = action === 'reject' ? 'rejected' : 'cancelled';
      if (listing) {
        listing.availableKg += order.quantityKg;
        listing.status = 'active';
      }
    } else if (action === 'complete') {
      if (order.status !== 'delivered') {
        throw new Error('Buyer can confirm receipt only after final delivery');
      }
      order.status = 'completed';
      order.settlementStatus = 'simulated';
      if (state.users[order.farmerId]) {
        state.users[order.farmerId].completedCount = (state.users[order.farmerId].completedCount || 0) + 1;
      }
      if (state.users[order.buyerId]) {
        state.users[order.buyerId].completedCount = (state.users[order.buyerId].completedCount || 0) + 1;
      }
    }
    order.updatedAt = new Date().toISOString();
    agpSaveDemoState(state);
    return agpEnrichOrder(state, order);
  },

  getDeliveryJobs(actorUser, query = {}) {
    const state = agpReadDemoState();
    let list = [...state.deliveryJobs];
    if (query.mine === 'true' || query.mine === true) {
      list = list.filter(
        (j) =>
          j.partnerId === actorUser?.id ||
          (actorUser?.role === 'deliveryPartner' && j.partnerId === 'usr-delivery-1'),
      );
    } else if (query.status === 'available') {
      list = list.filter((j) => j.status === 'available');
    }
    return {
      data: list,
      meta: { page: 1, limit: 50, total: list.length },
    };
  },

  acceptDeliveryJob(actorUser, jobId) {
    const state = agpReadDemoState();
    const job = state.deliveryJobs.find((j) => j.id === jobId);
    if (!job) throw new Error('Job not found');
    if (job.status !== 'available') {
      throw new Error('Job has already been accepted');
    }
    const capacityKg = Number(actorUser?.profile?.capacityKg || 0);
    if (capacityKg < job.quantityKg) {
      throw new Error(
        `Vehicle capacity (${capacityKg} kg) is below job load (${job.quantityKg} kg). Update vehicle capacity in Profile.`,
      );
    }
    job.status = 'accepted';
    job.partnerId = actorUser.id;
    agpSaveDemoState(state);
    return structuredClone(job);
  },

  updateJobStatus(jobId, nextStatus) {
    const state = agpReadDemoState();
    const job = state.deliveryJobs.find((j) => j.id === jobId);
    if (!job) throw new Error('Job not found');
    if (nextStatus === 'pickedUp' && job.status === 'accepted') {
      job.status = 'pickedUp';
      const order = state.orders.find((o) => o.id === job.orderId);
      if (order && order.status === 'confirmed') {
        order.status = 'inTransit';
        order.updatedAt = new Date().toISOString();
      }
    } else if (nextStatus === 'delivered' && job.status === 'pickedUp') {
      job.status = 'delivered';
      const order = state.orders.find((o) => o.id === job.orderId);
      if (order && (job.legType === 'direct' || job.legType === 'lastMile')) {
        order.status = 'delivered';
        order.updatedAt = new Date().toISOString();
      }
    } else {
      throw new Error(`Invalid job transition from ${job.status} to ${nextStatus}`);
    }
    agpSaveDemoState(state);
    return structuredClone(job);
  },

  getHubs() {
    const state = agpReadDemoState();
    return structuredClone(state.hubs);
  },

  getHubIncoming() {
    const state = agpReadDemoState();
    const list = state.deliveryJobs.filter(
      (j) =>
        j.legType === 'firstMile' &&
        ['accepted', 'pickedUp', 'delivered'].includes(j.status) &&
        !state.inventory.some((inv) => inv.orderId === j.orderId),
    );
    return structuredClone(list);
  },

  getHubInventory() {
    const state = agpReadDemoState();
    return structuredClone(state.inventory);
  },

  hubReceive({ orderId, quantityKg, qualityStatus }) {
    const state = agpReadDemoState();
    const order = state.orders.find((o) => o.id === orderId);
    const inv = {
      id: `inv-${Math.floor(100 + Math.random() * 900)}`,
      hubId: 'hub-pune-1',
      orderId,
      listingId: order?.listingId || 'lst-onion-402',
      cropName: order?.cropName || 'Agricultural Lot',
      batchCode: order?.batchCode || 'LOT-HUB',
      quantityKg: Math.round(Number(quantityKg)),
      qualityStatus,
      status: qualityStatus === 'accepted' ? 'received' : 'blocked',
      buyerDestination: order?.destination || { label: 'Regional Buyer', district: 'Pune', state: 'Maharashtra' },
      createdAt: new Date().toISOString(),
    };
    state.inventory.unshift(inv);
    agpSaveDemoState(state);
    return structuredClone(inv);
  },

  hubDispatch({ orderId }) {
    const state = agpReadDemoState();
    const inv = state.inventory.find((i) => i.orderId === orderId);
    if (!inv) throw new Error('Inventory record not found for order');
    if (inv.qualityStatus !== 'accepted' || inv.status !== 'received') {
      throw new Error('Cannot dispatch unverified or blocked inventory');
    }
    inv.status = 'dispatched';
    const job = {
      id: `job-${Math.floor(100 + Math.random() * 900)}`,
      orderId,
      cropName: inv.cropName,
      legType: 'lastMile',
      pickup: { label: 'Pune APMC Aggregation Hub', district: 'Pune', state: 'Maharashtra' },
      destination: inv.buyerDestination,
      quantityKg: inv.quantityKg,
      distanceKm: 28,
      feePaise: 95000,
      partnerId: null,
      status: 'available',
      createdAt: new Date().toISOString(),
    };
    state.deliveryJobs.unshift(job);
    agpSaveDemoState(state);
    return { inventory: structuredClone(inv), job: structuredClone(job) };
  },

  getSamples(actorUser) {
    const state = agpReadDemoState();
    const list = state.samples.filter(
      (s) =>
        !actorUser ||
        s.farmerId === actorUser.id ||
        s.buyerId === actorUser.id ||
        (actorUser.role === 'farmer' && s.farmerId === 'usr-farmer-1') ||
        (actorUser.role === 'wholesaler' && s.buyerId === 'usr-wholesaler-1') ||
        (actorUser.role === 'government' && s.buyerId === 'usr-gov-1'),
    );
    return { data: structuredClone(list), meta: { page: 1, limit: 50, total: list.length } };
  },

  createSample(buyerUser, { listingId, note }) {
    const state = agpReadDemoState();
    const listing = state.listings.find((l) => l.id === listingId);
    if (!listing) throw new Error('Listing not found');
    const sample = {
      id: `smp-${Math.floor(100 + Math.random() * 900)}`,
      listingId: listing.id,
      cropName: listing.cropName,
      farmerId: listing.farmerId,
      buyerId: buyerUser.id,
      batchCode: listing.batchCode,
      status: 'requested',
      note: note || '',
      createdAt: new Date().toISOString(),
    };
    state.samples.unshift(sample);
    agpSaveDemoState(state);
    return structuredClone(sample);
  },

  updateSampleStatus(sampleId, status) {
    const state = agpReadDemoState();
    const sample = state.samples.find((s) => s.id === sampleId);
    if (!sample) throw new Error('Sample request not found');
    sample.status = status;
    agpSaveDemoState(state);
    return structuredClone(sample);
  },

  createReview(reviewerUser, { orderId, recipientId, contextKey, stars, comment }) {
    const state = agpReadDemoState();
    if (reviewerUser.id === recipientId) {
      throw new Error('Cannot review yourself');
    }
    const duplicate = state.reviews.find(
      (r) =>
        r.orderId === orderId &&
        r.reviewerId === reviewerUser.id &&
        r.recipientId === recipientId &&
        r.contextKey === contextKey,
    );
    if (duplicate) {
      throw new Error('Review already submitted for this participant and order leg');
    }
    const review = {
      id: `rev-${Date.now()}`,
      orderId,
      reviewerId: reviewerUser.id,
      reviewerName: reviewerUser.displayName,
      reviewerRole: reviewerUser.role,
      recipientId,
      contextKey,
      stars: Number(stars),
      comment: comment || '',
      createdAt: new Date().toISOString(),
    };
    state.reviews.unshift(review);

    const recipient = state.users[recipientId];
    if (recipient) {
      const recipientReviews = state.reviews.filter((r) => r.recipientId === recipientId);
      const avg =
        recipientReviews.reduce((acc, r) => acc + r.stars, 0) / recipientReviews.length;
      recipient.ratingAverage = Math.round(avg * 10) / 10;
      recipient.ratingCount = recipientReviews.length;
    }

    agpSaveDemoState(state);
    return structuredClone(review);
  },

  getRequirements() {
    const state = agpReadDemoState();
    return {
      data: structuredClone(state.reviews ? state.requirements : []),
      meta: { page: 1, limit: 50, total: state.requirements.length },
    };
  },

  createRequirement(govUser, payload) {
    const state = agpReadDemoState();
    const req = {
      id: `req-${Math.floor(100 + Math.random() * 900)}`,
      governmentId: govUser.id,
      cropName: payload.cropName,
      quantityKg: Math.round(Number(payload.quantityKg)),
      district: payload.district,
      deadline: payload.deadline,
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    state.requirements.unshift(req);
    agpSaveDemoState(state);
    return structuredClone(req);
  },

  getGovernmentAnalytics() {
    const state = agpReadDemoState();
    const completed = state.orders.filter((o) => o.status === 'completed');
    const totalVolumeKg = completed.reduce((acc, o) => acc + o.quantityKg, 0);
    const totalTradePaise = completed.reduce((acc, o) => acc + o.totalPaise, 0);
    const procurementPaise = completed
      .filter((o) => o.buyerRole === 'government')
      .reduce((acc, o) => acc + o.totalPaise, 0);

    const byCropMap = new Map();
    const byDistrictMap = new Map();
    for (const order of completed) {
      const crop = order.cropName || 'Produce';
      const cropEntry = byCropMap.get(crop) || { label: crop, volumeKg: 0, tradePaise: 0 };
      cropEntry.volumeKg += order.quantityKg;
      cropEntry.tradePaise += order.totalPaise;
      byCropMap.set(crop, cropEntry);

      const dist = order.destination?.district || 'Regional';
      const distEntry = byDistrictMap.get(dist) || { label: dist, volumeKg: 0, tradePaise: 0 };
      distEntry.volumeKg += order.quantityKg;
      distEntry.tradePaise += order.totalPaise;
      byDistrictMap.set(dist, distEntry);
    }

    return {
      completedOrders: completed.length,
      totalVolumeKg,
      totalTradePaise,
      procurementPaise,
      byCrop: Array.from(byCropMap.values()),
      byDistrict: Array.from(byDistrictMap.values()),
      isSimulated: true,
    };
  },
};
