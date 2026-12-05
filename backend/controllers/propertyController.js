const jwt = require('jsonwebtoken');
const { Property } = require('../models/Property');
const { User } = require('../models/User');
const { uploadBufferToCloudinary } = require('../config/cloudinary');
const { canManageSellerResource } = require('../middleware/roleMiddleware');
const { emitRealtimeEvent, buildUserAudiences } = require('../utils/realtimeHub');

/**
 * Collect image URLs from uploaded Cloudinary files and optional explicit HTTP/HTTPS URLs.
 * Base64 data URIs are strictly rejected.
 */
const resolvePropertyImages = async (req) => {
  const uploadedUrls = [];

  if (req.files && req.files.length > 0) {
    const results = await Promise.all(
      req.files.map((file) => uploadBufferToCloudinary(file.buffer, file.originalname))
    );
    uploadedUrls.push(...results);
  }

  let bodyUrls = [];
  if (req.body.imageUrls) {
    if (Array.isArray(req.body.imageUrls)) {
      bodyUrls = req.body.imageUrls;
    } else if (typeof req.body.imageUrls === 'string') {
      try {
        const parsed = JSON.parse(req.body.imageUrls);
        bodyUrls = Array.isArray(parsed) ? parsed : [req.body.imageUrls];
      } catch {
        bodyUrls = req.body.imageUrls
          .split(',')
          .map((u) => u.trim())
          .filter(Boolean);
      }
    }
  }

  for (const url of bodyUrls) {
    if (typeof url === 'string' && url.startsWith('data:')) {
      const err = new Error('Base64 images are not permitted. Please upload image files via Cloudinary.');
      err.statusCode = 400;
      throw err;
    }
    if (typeof url === 'string' && /^https?:\/\/.+/.test(url.trim())) {
      uploadedUrls.push(url.trim());
    }
  }

  return [...new Set(uploadedUrls)];
};

const parseAmenities = (raw) => {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.map((a) => String(a).trim()).filter(Boolean);
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.map((a) => String(a).trim()).filter(Boolean);
    } catch {
      return raw
        .split(',')
        .map((a) => a.trim())
        .filter(Boolean);
    }
  }
  return [];
};

/**
 * @desc    Search and filter approved public properties
 * @route   GET /api/properties
 * @access  Public
 */
const getPublicProperties = async (req, res, next) => {
  try {
    const {
      location,
      minPrice,
      maxPrice,
      propertyType,
      category,
      sellerType,
      listingType,
      search,
      sort,
    } = req.query;

    const filter = { approvalStatus: 'Approved' };

    if (location && location.trim()) {
      const locRegex = new RegExp(location.trim(), 'i');
      filter.$or = [{ 'location.city': locRegex }, { 'location.area': locRegex }];
    }

    if (search && search.trim()) {
      const searchRegex = new RegExp(search.trim(), 'i');
      const searchConditions = [
        { title: searchRegex },
        { description: searchRegex },
        { 'location.city': searchRegex },
        { 'location.area': searchRegex },
      ];
      if (filter.$or) {
        filter.$and = [{ $or: filter.$or }, { $or: searchConditions }];
        delete filter.$or;
      } else {
        filter.$or = searchConditions;
      }
    }

    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice && !Number.isNaN(Number(minPrice))) filter.price.$gte = Number(minPrice);
      if (maxPrice && !Number.isNaN(Number(maxPrice))) filter.price.$lte = Number(maxPrice);
      if (Object.keys(filter.price).length === 0) delete filter.price;
    }

    if (propertyType && propertyType !== 'All') filter.propertyType = propertyType;
    if (category && category !== 'All') filter.category = category;
    if (sellerType && sellerType !== 'All') filter.sellerType = sellerType;
    if (listingType && listingType !== 'All') filter.listingType = listingType;

    let sortOption = { createdAt: -1 };
    if (sort === 'price_asc') sortOption = { price: 1 };
    else if (sort === 'price_desc') sortOption = { price: -1 };
    else if (sort === 'rating') sortOption = { averageRating: -1, createdAt: -1 };

    const properties = await Property.find(filter)
      .populate(
        'sellerId',
        'name email phone role approvalStatus companyName agencyId agencyCode partnerCode'
      )
      .populate('agencyId', 'name companyName agencyCode')
      .populate('assignedAgentId', 'name email phone agencyCode')
      .sort(sortOption)
      .lean();

    res.json({
      success: true,
      count: properties.length,
      properties,
    });
  } catch (error) {
    next(error);
  }
};

const SELLER_PROFILE_FIELDS =
  'name email phone role companyName agencyId agencyCode agentId partnerCode profilePicture designation bio experienceYears reraNumber city address website languages approvalStatus';

/**
 * @desc    Get single property by ID (Approved properties are public; Pending/Rejected visible to owner/admin)
 * @route   GET /api/properties/:id
 * @access  Public / Optional Auth
 */
const getPropertyById = async (req, res, next) => {
  try {
    const property = await Property.findById(req.params.id)
      .populate('sellerId', SELLER_PROFILE_FIELDS)
      .populate('agencyId', SELLER_PROFILE_FIELDS)
      .populate('assignedAgentId', SELLER_PROFILE_FIELDS)
      .lean();

    if (!property) {
      return res.status(404).json({
        success: false,
        message: 'Property not found',
      });
    }

    if (property.approvalStatus !== 'Approved') {
      let currentUser = null;
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        try {
          const decoded = jwt.verify(authHeader.split(' ')[1], process.env.JWT_SECRET);
          currentUser = await User.findById(decoded.id).select('-password');
        } catch {
          currentUser = null;
        }
      }

      if (!currentUser || !canManageSellerResource(currentUser, property)) {
        return res.status(403).json({
          success: false,
          message: 'This property listing is not yet approved for public viewing',
        });
      }
    }

    res.json({
      success: true,
      property,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get properties belonging to the logged-in seller / agency / sub-agent
 * @route   GET /api/properties/my/listings
 * @access  Private (Sellers)
 */
const getMyProperties = async (req, res, next) => {
  try {
    let query = {};

    if (req.user.role === 'Individual Agent' && req.user.agencyId) {
      query = { $or: [{ assignedAgentId: req.user._id }, { sellerId: req.user._id }] };
    } else if (req.user.role === 'Agency') {
      query = { $or: [{ sellerId: req.user._id }, { agencyId: req.user._id }] };
    } else {
      query = { $or: [{ sellerId: req.user._id }, { assignedAgentId: req.user._id }] };
    }

    const properties = await Property.find(query)
      .populate('assignedAgentId', 'name email phone')
      .populate('agencyId', 'name companyName')
      .sort({ createdAt: -1 })
      .lean();

    res.json({
      success: true,
      count: properties.length,
      properties,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new property listing (uploads images to Cloudinary, defaults to Pending)
 * @route   POST /api/properties
 * @access  Private (Approved Sellers only)
 */
const createProperty = async (req, res, next) => {
  try {
    const {
      title,
      description,
      price,
      listingType,
      category,
      propertyType,
      city,
      area,
      address,
      bedrooms,
      bathrooms,
      areaSqFt,
      amenities,
      keyHighlights,
      assignedAgentId,
    } = req.body;

    const parsedLocation =
      typeof req.body.location === 'string'
        ? JSON.parse(req.body.location)
        : req.body.location || { city, area, address };

    if (!title || !description || !price || !listingType || !category || !propertyType) {
      return res.status(400).json({
        success: false,
        message: 'Title, description, price, listingType, category, and propertyType are required',
      });
    }

    if (!parsedLocation?.city || !parsedLocation?.area) {
      return res.status(400).json({
        success: false,
        message: 'Both city and area are required for property location',
      });
    }

    const images = await resolvePropertyImages(req);
    if (images.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please upload at least one property image',
      });
    }

    let finalAgencyId = null;
    let finalAssignedAgentId = null;

    if (req.user.role === 'Agency') {
      finalAgencyId = req.user._id;
      if (assignedAgentId) {
        const subAgent = await User.findOne({
          _id: assignedAgentId,
          agencyId: req.user._id,
          role: 'Individual Agent',
        });
        if (!subAgent) {
          return res.status(400).json({
            success: false,
            message: 'Selected sub-agent does not belong to your agency',
          });
        }
        finalAssignedAgentId = subAgent._id;
      }
    } else if (req.user.role === 'Individual Agent' && req.user.agencyId) {
      finalAgencyId = req.user.agencyId;
      finalAssignedAgentId = req.user._id;
    }

    const property = await Property.create({
      title: title.trim(),
      description: description.trim(),
      price: Number(price),
      listingType,
      category,
      propertyType,
      location: {
        city: parsedLocation.city.trim(),
        area: parsedLocation.area.trim(),
        address: parsedLocation.address ? parsedLocation.address.trim() : '',
      },
      bedrooms: Number(bedrooms) || 0,
      bathrooms: Number(bathrooms) || 0,
      areaSqFt: Number(areaSqFt) || 0,
      amenities: parseAmenities(amenities),
      keyHighlights: parseAmenities(keyHighlights),
      images,
      sellerId: req.user._id,
      sellerType: req.user.role,
      agencyId: finalAgencyId,
      assignedAgentId: finalAssignedAgentId,
      approvalStatus: 'Pending',
    });

    emitRealtimeEvent({
      type: 'property:created',
      payload: {
        propertyId: property._id,
        title: property.title,
        approvalStatus: property.approvalStatus,
        sellerId: req.user._id,
        actorId: req.user._id,
      },
      audiences: [
        'admins',
        ...buildUserAudiences([req.user._id, finalAgencyId, finalAssignedAgentId]),
      ],
    });

    res.status(201).json({
      success: true,
      message: 'Property submitted successfully and is awaiting Admin approval.',
      property,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update a property listing
 * @route   PUT /api/properties/:id
 * @access  Private (Owner/Agency/Assigned Agent/Admin)
 */
const updateProperty = async (req, res, next) => {
  try {
    const property = await Property.findById(req.params.id);
    if (!property) {
      return res.status(404).json({ success: false, message: 'Property not found' });
    }

    if (!canManageSellerResource(req.user, property)) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to modify this property',
      });
    }

    const newImages = await resolvePropertyImages(req);
    const updatedImages = newImages.length > 0 ? newImages : property.images;

    const {
      title,
      description,
      price,
      listingType,
      category,
      propertyType,
      city,
      area,
      address,
      bedrooms,
      bathrooms,
      areaSqFt,
      amenities,
      keyHighlights,
    } = req.body;

    if (title) property.title = title.trim();
    if (description) property.description = description.trim();
    if (price) property.price = Number(price);
    if (listingType) property.listingType = listingType;
    if (category) property.category = category;
    if (propertyType) property.propertyType = propertyType;

    if (city || area || address !== undefined) {
      property.location = {
        city: city ? city.trim() : property.location.city,
        area: area ? area.trim() : property.location.area,
        address: address !== undefined ? address.trim() : property.location.address,
      };
    }

    if (bedrooms !== undefined) property.bedrooms = Number(bedrooms) || 0;
    if (bathrooms !== undefined) property.bathrooms = Number(bathrooms) || 0;
    if (areaSqFt !== undefined) property.areaSqFt = Number(areaSqFt) || 0;
    if (amenities !== undefined) property.amenities = parseAmenities(amenities);
    if (keyHighlights !== undefined) property.keyHighlights = parseAmenities(keyHighlights);
    property.images = updatedImages;

    // If a rejected property is edited by a seller, send it back to Pending for re-approval
    if (!['Admin', 'Super Admin'].includes(req.user.role) && property.approvalStatus === 'Rejected') {
      property.approvalStatus = 'Pending';
      property.rejectionReason = '';
    }

    await property.save();

    emitRealtimeEvent({
      type: 'property:updated',
      payload: {
        propertyId: property._id,
        approvalStatus: property.approvalStatus,
        actorId: req.user._id,
      },
      audiences: [
        'public',
        'admins',
        ...buildUserAudiences([
          property.sellerId,
          property.agencyId,
          property.assignedAgentId,
        ]),
      ],
    });

    res.json({
      success: true,
      message: 'Property updated successfully',
      property,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a property listing
 * @route   DELETE /api/properties/:id
 * @access  Private (Owner/Agency/Admin)
 */
const deleteProperty = async (req, res, next) => {
  try {
    const property = await Property.findById(req.params.id);
    if (!property) {
      return res.status(404).json({ success: false, message: 'Property not found' });
    }

    if (!canManageSellerResource(req.user, property)) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to delete this property',
      });
    }

    await property.deleteOne();

    emitRealtimeEvent({
      type: 'property:deleted',
      payload: {
        propertyId: req.params.id,
        actorId: req.user._id,
      },
      audiences: [
        'public',
        'admins',
        ...buildUserAudiences([
          property.sellerId,
          property.agencyId,
          property.assignedAgentId,
        ]),
      ],
    });

    res.json({
      success: true,
      message: 'Property deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get randomized related/recommended approved properties (never blank if others exist)
 * @route   GET /api/properties/:id/related
 * @access  Public
 */
const getRelatedProperties = async (req, res, next) => {
  try {
    const [current, candidates] = await Promise.all([
      Property.findById(req.params.id)
        .select('category propertyType listingType location')
        .lean(),
      Property.find({
        _id: { $ne: req.params.id },
        approvalStatus: 'Approved',
      })
        .populate(
          'sellerId',
          'name email phone role approvalStatus companyName agencyId agencyCode partnerCode'
        )
        .populate('agencyId', 'name companyName agencyCode')
        .populate('assignedAgentId', 'name email phone agencyCode')
        .lean(),
    ]);

    const shuffle = (arr) => {
      const copy = [...arr];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    };

    if (!current) {
      const randomFallback = shuffle(candidates).slice(0, 3);
      return res.json({
        success: true,
        count: randomFallback.length,
        properties: randomFallback,
      });
    }

    const currentCity = (current.location?.city || '').toLowerCase();

    // Separate matching/similar vs other approved properties, shuffle both for random variety
    const scored = shuffle(candidates).sort((a, b) => {
      const score = (p) => {
        let s = 0;
        if (p.category === current.category) s += 3;
        if (p.propertyType === current.propertyType) s += 2;
        if ((p.location?.city || '').toLowerCase() === currentCity && currentCity) s += 2;
        if (p.listingType === current.listingType) s += 1;
        return s;
      };
      return score(b) - score(a);
    });

    // Pick randomly among top pool so repeated visits show fresh suggestions while prioritizing relevance
    const topPool = scored.slice(0, Math.min(scored.length, 6));
    const selected = shuffle(topPool).slice(0, 3);

    res.json({
      success: true,
      count: selected.length,
      properties: selected,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPublicProperties,
  getPropertyById,
  getRelatedProperties,
  getMyProperties,
  createProperty,
  updateProperty,
  deleteProperty,
};
