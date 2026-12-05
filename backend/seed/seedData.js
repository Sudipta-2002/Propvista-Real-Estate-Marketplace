require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const { User } = require('../models/User');
const { Property } = require('../models/Property');
const { SiteVisit } = require('../models/SiteVisit');
const { Lead } = require('../models/Lead');
const { Review } = require('../models/Review');

const COMMON_PASSWORD = 'Password@123';

const getFutureDate = (daysAhead) => {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString().split('T')[0];
};

const getPastDate = (daysAgo) => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().split('T')[0];
};

const seedDatabase = async () => {
  try {
    await connectDB();

    console.log('Clearing existing marketplace collections...');
    await Promise.all([
      Review.deleteMany({}),
      SiteVisit.deleteMany({}),
      Lead.deleteMany({}),
      Property.deleteMany({}),
      User.deleteMany({}),
    ]);

    console.log('Creating users for all 8 roles...');

    const superAdmin = await User.create({
      name: 'Vikramaditya Sen',
      email: 'superadmin@marketplace.com',
      password: COMMON_PASSWORD,
      phone: '+91 98300 10001',
      role: 'Super Admin',
      approvalStatus: 'Approved',
      companyName: 'PropVista HQ',
    });

    const admin = await User.create({
      name: 'Ananya Chatterjee',
      email: 'admin@marketplace.com',
      password: COMMON_PASSWORD,
      phone: '+91 98300 10002',
      role: 'Admin',
      approvalStatus: 'Approved',
      companyName: 'PropVista Moderation',
    });

    const individualOwner = await User.create({
      name: 'Rajesh Sharma',
      email: 'owner@marketplace.com',
      password: COMMON_PASSWORD,
      phone: '+91 98300 10003',
      role: 'Individual Owner',
      approvalStatus: 'Approved',
    });

    const individualAgent = await User.create({
      name: 'Priya Nair',
      email: 'agent@marketplace.com',
      password: COMMON_PASSWORD,
      phone: '+91 98300 10004',
      role: 'Individual Agent',
      approvalStatus: 'Approved',
      companyName: 'Nair Prime Advisory',
    });

    const agency = await User.create({
      name: 'Arjun Malhotra',
      email: 'agency@marketplace.com',
      password: COMMON_PASSWORD,
      phone: '+91 98300 10005',
      role: 'Agency',
      approvalStatus: 'Approved',
      companyName: 'Skyline Realty Group',
    });

    const subAgent1 = await User.create({
      name: 'Rohan Das',
      email: 'subagent1@marketplace.com',
      password: COMMON_PASSWORD,
      phone: '+91 98300 10009',
      role: 'Individual Agent',
      approvalStatus: 'Approved',
      agencyId: agency._id,
      companyName: 'Skyline Realty Group',
    });

    const subAgent2 = await User.create({
      name: 'Meera Kapoor',
      email: 'subagent2@marketplace.com',
      password: COMMON_PASSWORD,
      phone: '+91 98300 10010',
      role: 'Individual Agent',
      approvalStatus: 'Approved',
      agencyId: agency._id,
      companyName: 'Skyline Realty Group',
    });

    const channelPartner = await User.create({
      name: 'Karan Mehta',
      email: 'partner@marketplace.com',
      password: COMMON_PASSWORD,
      phone: '+91 98300 10006',
      role: 'Channel Partner',
      approvalStatus: 'Approved',
      partnerCode: 'CP-PV-3092',
      companyName: 'Apex Channel Ventures',
    });

    const builder = await User.create({
      name: 'Suresh Reddy',
      email: 'builder@marketplace.com',
      password: COMMON_PASSWORD,
      phone: '+91 98300 10007',
      role: 'Builder',
      approvalStatus: 'Approved',
      companyName: 'Horizon Urban Developers',
    });

    const buyer = await User.create({
      name: 'Sneha Roy',
      email: 'buyer@marketplace.com',
      password: COMMON_PASSWORD,
      phone: '+91 98300 10008',
      role: 'Buyer',
      approvalStatus: 'Approved',
    });

    const buyer2 = await User.create({
      name: 'Amitabh Verma',
      email: 'buyer2@marketplace.com',
      password: COMMON_PASSWORD,
      phone: '+91 98300 10011',
      role: 'Buyer',
      approvalStatus: 'Approved',
    });

    // Pending sellers for Admin Approval Queue
    await User.create([
      {
        name: 'Siddharth Bose',
        email: 'pending.builder@marketplace.com',
        password: COMMON_PASSWORD,
        phone: '+91 98300 10012',
        role: 'Builder',
        approvalStatus: 'Pending',
        companyName: 'Crestline Constructions',
      },
      {
        name: 'Neha Joshi',
        email: 'pending.owner@marketplace.com',
        password: COMMON_PASSWORD,
        phone: '+91 98300 10013',
        role: 'Individual Owner',
        approvalStatus: 'Pending',
      },
    ]);

    console.log('Creating sample approved & pending properties...');

    const properties = await Property.create([
      {
        title: 'Horizon Crest 3BHK Sky Residence',
        description:
          'Sun-drenched corner 3BHK apartment featuring wrap-around balconies, Italian marble flooring, modular kitchen, and resort-style clubhouse access.',
        price: 12500000,
        listingType: 'Sale',
        category: 'Residential',
        propertyType: 'Flat',
        location: {
          city: 'Bengaluru',
          area: 'Whitefield',
          address: 'Tower B, Horizon Crest, ITPL Main Road',
        },
        bedrooms: 3,
        bathrooms: 3,
        areaSqFt: 1850,
        amenities: ['Swimming Pool', 'Clubhouse', '24x7 Security', 'EV Charging', 'Gym'],
        images: [
          'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=80',
          'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80',
        ],
        sellerId: builder._id,
        sellerType: 'Builder',
        approvalStatus: 'Approved',
        averageRating: 5,
        reviewCount: 1,
      },
      {
        title: 'Emerald Courtyard 4BHK Luxury Villa',
        description:
          'Independent gated villa with private landscaped lawn, double-height living room, home office suite, and 2 covered car parks.',
        price: 28500000,
        listingType: 'Sale',
        category: 'Residential',
        propertyType: 'Villa',
        location: {
          city: 'Kolkata',
          area: 'New Town Action Area II',
          address: 'Villa 14, Emerald Enclave',
        },
        bedrooms: 4,
        bathrooms: 4,
        areaSqFt: 3400,
        amenities: ['Private Garden', 'Solar Backup', 'Gated Community', 'Smart Lock'],
        images: [
          'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1200&q=80',
          'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80',
        ],
        sellerId: agency._id,
        sellerType: 'Agency',
        agencyId: agency._id,
        assignedAgentId: subAgent1._id,
        approvalStatus: 'Approved',
      },
      {
        title: 'Bandra West Grade-A Glass Office Floor',
        description:
          'Fully furnished commercial office floor with 32 workstations, 2 glass conference rooms, pantry, and dedicated reception lobby.',
        price: 185000,
        listingType: 'Rent',
        category: 'Commercial',
        propertyType: 'Office',
        location: {
          city: 'Mumbai',
          area: 'Bandra West',
          address: '6th Floor, Pinnacle Square, Linking Road',
        },
        bedrooms: 0,
        bathrooms: 2,
        areaSqFt: 2400,
        amenities: ['Central AC', 'High-Speed Elevators', '100% Power Backup', 'Cafeteria'],
        images: [
          'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=80',
          'https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=1200&q=80',
        ],
        sellerId: agency._id,
        sellerType: 'Agency',
        agencyId: agency._id,
        assignedAgentId: subAgent2._id,
        approvalStatus: 'Approved',
      },
      {
        title: 'Salt Lake Sector V Corner Flat (Owner Direct)',
        description:
          'Well-maintained 2BHK east-facing apartment close to metro station, IT parks, and lakeside jogging track. Zero brokerage.',
        price: 6800000,
        listingType: 'Sale',
        category: 'Residential',
        propertyType: 'Flat',
        location: {
          city: 'Kolkata',
          area: 'Salt Lake',
          address: 'Block AE, Sector I, Salt Lake',
        },
        bedrooms: 2,
        bathrooms: 2,
        areaSqFt: 1180,
        amenities: ['Covered Parking', 'Lift', 'Near Metro', 'Intercom'],
        images: [
          'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=80',
          'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=80',
        ],
        sellerId: individualOwner._id,
        sellerType: 'Individual Owner',
        approvalStatus: 'Approved',
      },
      {
        title: 'Koregaon Park Boutique Retail Showroom',
        description:
          'High-footfall ground-floor retail shop with 28 ft glass frontage, ideal for cafes, designer studios, or flagship stores.',
        price: 95000,
        listingType: 'Rent',
        category: 'Commercial',
        propertyType: 'Shop',
        location: {
          city: 'Pune',
          area: 'Koregaon Park',
          address: 'Lane 7, Koregaon Park',
        },
        bedrooms: 0,
        bathrooms: 1,
        areaSqFt: 980,
        amenities: ['Main Road Facing', 'Visitor Parking', '24x7 Water'],
        images: [
          'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=80',
        ],
        sellerId: individualAgent._id,
        sellerType: 'Individual Agent',
        approvalStatus: 'Approved',
      },
      {
        title: 'Jubilee Hills RERA Approved Villa Plot',
        description:
          'Clear-title 400 sq. yd residential corner plot in a tranquil avenue with underground cabling and avenue plantation.',
        price: 34000000,
        listingType: 'Sale',
        category: 'Plot',
        propertyType: 'Land',
        location: {
          city: 'Hyderabad',
          area: 'Jubilee Hills',
          address: 'Road No. 45 Extension',
        },
        bedrooms: 0,
        bathrooms: 0,
        areaSqFt: 3600,
        amenities: ['Clear Title', 'Corner Plot', '40ft Blacktop Road', 'Gated Entry'],
        images: [
          'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=80',
        ],
        sellerId: channelPartner._id,
        sellerType: 'Channel Partner',
        approvalStatus: 'Approved',
      },
      {
        title: 'Indiranagar Furnished 2BHK Garden Suite',
        description:
          'Bright, newly renovated 2BHK apartment available for immediate rent with designer furniture and terrace lounge.',
        price: 52000,
        listingType: 'Rent',
        category: 'Residential',
        propertyType: 'Flat',
        location: {
          city: 'Bengaluru',
          area: 'Indiranagar',
          address: '100 Feet Road, HAL 2nd Stage',
        },
        bedrooms: 2,
        bathrooms: 2,
        areaSqFt: 1320,
        amenities: ['Fully Furnished', 'Power Backup', 'Balcony', 'Pet Friendly'],
        images: [
          'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80',
        ],
        sellerId: agency._id,
        sellerType: 'Agency',
        agencyId: agency._id,
        assignedAgentId: subAgent1._id,
        approvalStatus: 'Approved',
      },
      // Pending properties for Admin Approval Queue
      {
        title: 'Skyline Azure 3BHK Waterfront Flat (Pending)',
        description:
          'Newly launched waterfront tower apartment awaiting final marketplace verification.',
        price: 14800000,
        listingType: 'Sale',
        category: 'Residential',
        propertyType: 'Flat',
        location: {
          city: 'Mumbai',
          area: 'Powai',
          address: 'Hiranandani Gardens, Powai',
        },
        bedrooms: 3,
        bathrooms: 3,
        areaSqFt: 1720,
        amenities: ['Lake View', 'Infinity Pool', 'Concierge'],
        images: [
          'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=80',
        ],
        sellerId: builder._id,
        sellerType: 'Builder',
        approvalStatus: 'Pending',
      },
      {
        title: 'Gachibowli Tech Park Co-Working Hub (Pending)',
        description:
          'Ready-to-move commercial floor with 60 seats in the heart of Hyderabad Financial District.',
        price: 220000,
        listingType: 'Rent',
        category: 'Commercial',
        propertyType: 'Office',
        location: {
          city: 'Hyderabad',
          area: 'Gachibowli',
          address: 'Financial District Phase 2',
        },
        bedrooms: 0,
        bathrooms: 4,
        areaSqFt: 4200,
        amenities: ['24x7 Access', 'Server Room', 'Parking'],
        images: [
          'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80',
        ],
        sellerId: channelPartner._id,
        sellerType: 'Channel Partner',
        approvalStatus: 'Pending',
      },
    ]);

    const [
      horizonFlat,
      emeraldVilla,
      bandraOffice,
      saltLakeFlat,
      koregaonShop,
      jubileePlot,
    ] = properties;

    console.log('Creating sample leads across all pipeline stages...');

    await Lead.create([
      {
        propertyId: emeraldVilla._id,
        buyerId: buyer._id,
        sellerId: agency._id,
        assignedAgentId: subAgent1._id,
        message: 'Interested in visiting this weekend. Is the price negotiable for full down payment?',
        budget: 27000000,
        status: 'Negotiation',
        notes: 'Buyer pre-approved for home loan; follow up on Friday.',
        replies: [
          {
            senderId: subAgent1._id,
            senderName: subAgent1.name,
            senderRole: subAgent1.role,
            text: 'Hi Sneha, yes! For an all-cash or 30-day closing we can discuss up to a 4% builder-club discount during your visit.',
          },
        ],
      },
      {
        propertyId: bandraOffice._id,
        buyerId: buyer2._id,
        sellerId: agency._id,
        assignedAgentId: subAgent2._id,
        message: 'Looking for a 3-year commercial lease for our fintech team of 25.',
        budget: 180000,
        status: 'Contacted',
        notes: 'Shared floor plan PDF.',
      },
      {
        propertyId: saltLakeFlat._id,
        buyerId: buyer._id,
        sellerId: individualOwner._id,
        message: 'Would like to inspect the flat and verify society maintenance charges.',
        budget: 6500000,
        status: 'Visit Scheduled',
        replies: [
          {
            senderId: individualOwner._id,
            senderName: individualOwner.name,
            senderRole: individualOwner.role,
            text: 'Monthly society maintenance is ₹2,800 including water and lift upkeep. Happy to show you the receipts in person!',
          },
        ],
      },
      {
        propertyId: koregaonShop._id,
        buyerId: buyer2._id,
        sellerId: individualAgent._id,
        message: 'Is restaurant / specialty coffee exhaust permissible in this retail space?',
        budget: 95000,
        status: 'New',
      },
      {
        propertyId: horizonFlat._id,
        buyerId: buyer._id,
        sellerId: builder._id,
        message: 'Booked 3BHK unit on 11th floor after site visit.',
        budget: 12500000,
        status: 'Closed',
      },
    ]);

    console.log('Creating sample site visits (including double-booking test pair)...');

    const tomorrow = getFutureDate(1);
    const dayAfter = getFutureDate(2);
    const lastWeek = getPastDate(5);
    const threeDaysAgo = getPastDate(3);

    const completedBuilderVisit = await SiteVisit.create({
      propertyId: horizonFlat._id,
      buyerId: buyer._id,
      sellerId: builder._id,
      visitDate: lastWeek,
      timeSlot: '10:00 AM - 11:00 AM',
      status: 'Completed',
      buyerNotes: 'Want to check sunlight and balcony view.',
      sellerNotes: 'Tour completed; buyer loved the clubhouse.',
    });

    // Completed visit WITHOUT a review yet so buyer@marketplace.com can immediately test submitting a review!
    await SiteVisit.create({
      propertyId: saltLakeFlat._id,
      buyerId: buyer._id,
      sellerId: individualOwner._id,
      visitDate: threeDaysAgo,
      timeSlot: '04:00 PM - 05:00 PM',
      status: 'Completed',
      buyerNotes: 'Checking proximity to metro.',
      sellerNotes: 'Shown apartment and parking slot.',
    });

    // Confirmed visit
    await SiteVisit.create({
      propertyId: bandraOffice._id,
      buyerId: buyer2._id,
      sellerId: agency._id,
      assignedAgentId: subAgent2._id,
      visitDate: dayAfter,
      timeSlot: '02:00 PM - 03:00 PM',
      status: 'Confirmed',
      buyerNotes: 'Bringing our architect for layout check.',
    });

    // Two Requested visits for the SAME property, SAME date & SAME timeSlot to test 409 Double-Booking guard!
    await SiteVisit.create([
      {
        propertyId: emeraldVilla._id,
        buyerId: buyer._id,
        sellerId: agency._id,
        assignedAgentId: subAgent1._id,
        visitDate: tomorrow,
        timeSlot: '10:00 AM - 11:00 AM',
        status: 'Requested',
        buyerNotes: 'Morning family tour.',
      },
      {
        propertyId: emeraldVilla._id,
        buyerId: buyer2._id,
        sellerId: agency._id,
        assignedAgentId: subAgent1._id,
        visitDate: tomorrow,
        timeSlot: '10:00 AM - 11:00 AM',
        status: 'Requested',
        buyerNotes: 'Requesting morning inspection slot.',
      },
      {
        propertyId: jubileePlot._id,
        buyerId: buyer._id,
        sellerId: channelPartner._id,
        visitDate: dayAfter,
        timeSlot: '11:30 AM - 12:30 PM',
        status: 'Requested',
        buyerNotes: 'Need to review boundary markings and documents.',
      },
    ]);

    console.log('Creating sample verified review...');

    await Review.create({
      propertyId: horizonFlat._id,
      sellerId: builder._id,
      buyerId: buyer._id,
      visitId: completedBuilderVisit._id,
      rating: 5,
      comment:
        'Exceptional build quality and super transparent walkthrough by the Horizon team. The clubhouse and balcony views exceeded expectations!',
    });

    console.log('\nSeed completed successfully!');
    console.log('Common password for all demo accounts: Password@123');
    console.log('Admin accounts:', superAdmin.email, admin.email);
    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('Seed failed:', error);
    process.exit(1);
  }
};

seedDatabase();
