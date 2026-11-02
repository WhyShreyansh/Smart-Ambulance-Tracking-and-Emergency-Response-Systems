export interface IndianCityPreset {
  id: string;
  name: string;
  state: string;
  tag: string;
  center: [number, number]; // [lat, lon]
  zoom: number;
  origin: {
    name: string;
    latitude: number;
    longitude: number;
  };
  destinationHospital: {
    name: string;
    address: string;
    latitude: number;
    longitude: number;
    emergencyPhone: string;
    availableBeds: number;
  };
  testUserAhead: {
    name: string;
    latitude: number;
    longitude: number;
  };
}

export const INDIAN_CITY_PRESETS: IndianCityPreset[] = [
  {
    id: 'delhi',
    name: 'Delhi NCR',
    state: 'Delhi',
    tag: 'National Capital',
    center: [28.5870, 77.2120],
    zoom: 14,
    origin: {
      name: 'Safdarjung / Jor Bagh, Sri Aurobindo Marg, New Delhi',
      latitude: 28.5870,
      longitude: 77.2120
    },
    destinationHospital: {
      name: 'AIIMS Apex Trauma Centre',
      address: 'Ansari Nagar East, Ring Road, New Delhi, Delhi 110029',
      latitude: 28.5672,
      longitude: 77.2096,
      emergencyPhone: '+91 11 2658 8500',
      availableBeds: 45
    },
    testUserAhead: {
      name: 'Sarah (Aurobindo Marg, ~250m ahead)',
      latitude: 28.5840,
      longitude: 77.2118
    }
  },
  {
    id: 'bengaluru',
    name: 'Bengaluru',
    state: 'Karnataka',
    tag: 'Silicon Valley',
    center: [12.9660, 77.6470],
    zoom: 14,
    origin: {
      name: '100 Feet Road, Indiranagar, Bengaluru',
      latitude: 12.9733,
      longitude: 77.6405
    },
    destinationHospital: {
      name: 'Manipal Hospital Comprehensive Trauma Wing',
      address: '98 HAL Old Airport Road, Kodihalli, Bengaluru, Karnataka 560017',
      latitude: 12.9592,
      longitude: 77.6534,
      emergencyPhone: '+91 80 2502 4444',
      availableBeds: 28
    },
    testUserAhead: {
      name: 'User (HAL Old Airport Rd, ~280m ahead)',
      latitude: 12.9675,
      longitude: 77.6450
    }
  },
  {
    id: 'mumbai',
    name: 'Mumbai',
    state: 'Maharashtra',
    tag: 'Financial Capital',
    center: [19.0580, 72.8450],
    zoom: 14,
    origin: {
      name: 'Bandra Kurla Complex (BKC), Mumbai',
      latitude: 19.0657,
      longitude: 72.8687
    },
    destinationHospital: {
      name: 'Lilavati Hospital & Research Centre',
      address: 'A-791 Bandra Reclamation, Bandra West, Mumbai, Maharashtra 400050',
      latitude: 19.0515,
      longitude: 72.8295,
      emergencyPhone: '+91 22 2675 1000',
      availableBeds: 20
    },
    testUserAhead: {
      name: 'User (Bandra Reclamation, ~300m ahead)',
      latitude: 19.0560,
      longitude: 72.8420
    }
  },
  {
    id: 'hyderabad',
    name: 'Hyderabad',
    state: 'Telangana',
    tag: 'Cyberabad',
    center: [17.4380, 78.3970],
    zoom: 14,
    origin: {
      name: 'Hitec City Cyber Towers, Madhapur, Hyderabad',
      latitude: 17.4504,
      longitude: 78.3808
    },
    destinationHospital: {
      name: 'Apollo Health City Emergency Wing',
      address: 'Road No. 72, Film Nagar, Jubilee Hills, Hyderabad, Telangana 500033',
      latitude: 17.4265,
      longitude: 78.4138,
      emergencyPhone: '+91 40 2360 7777',
      availableBeds: 32
    },
    testUserAhead: {
      name: 'User (Jubilee Hills Check Post, ~250m ahead)',
      latitude: 17.4350,
      longitude: 78.4020
    }
  },
  {
    id: 'chennai',
    name: 'Chennai',
    state: 'Tamil Nadu',
    tag: 'South Metro',
    center: [13.0500, 80.2450],
    zoom: 14,
    origin: {
      name: 'Panagal Park, T. Nagar, Chennai',
      latitude: 13.0402,
      longitude: 80.2337
    },
    destinationHospital: {
      name: 'Apollo Hospital Greams Road',
      address: '21 Greams Lane, Thousand Lights, Chennai, Tamil Nadu 600006',
      latitude: 13.0583,
      longitude: 80.2525,
      emergencyPhone: '+91 44 2829 0200',
      availableBeds: 35
    },
    testUserAhead: {
      name: 'User (Mount Road / Anna Salai, ~260m ahead)',
      latitude: 13.0510,
      longitude: 80.2470
    }
  },
  {
    id: 'kolkata',
    name: 'Kolkata',
    state: 'West Bengal',
    tag: 'East Metro',
    center: [22.5450, 88.3470],
    zoom: 14,
    origin: {
      name: 'Park Street Crossing, Kolkata',
      latitude: 22.5516,
      longitude: 88.3524
    },
    destinationHospital: {
      name: 'SSKM Hospital Apex Trauma Care',
      address: '244 AJC Bose Road, Bhowanipore, Kolkata, West Bengal 700020',
      latitude: 22.5392,
      longitude: 88.3427,
      emergencyPhone: '+91 33 2223 1589',
      availableBeds: 30
    },
    testUserAhead: {
      name: 'User (AJC Bose Road Flyover, ~240m ahead)',
      latitude: 22.5440,
      longitude: 88.3460
    }
  }
];

export const DEFAULT_INDIA_CENTER: [number, number] = [28.5870, 77.2120]; // New Delhi Safdarjung / AIIMS Corridor
