const { ContactMessage } = require('../models/ContactMessage');
const { emitRealtimeEvent } = require('../utils/realtimeHub');

/**
 * @desc    Public Contact Us "Get In Touch" submission
 * @route   POST /api/contact
 * @access  Public
 */
const submitContactMessage = async (req, res, next) => {
  try {
    const { name, email, phone, subject, message } = req.body;

    if (!name || !email || !phone || !subject || !message) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, 10-digit phone number, subject, and message are all required',
      });
    }

    const cleanPhone = String(phone).trim();
    if (!/^\d{10}$/.test(cleanPhone)) {
      return res.status(400).json({
        success: false,
        message: 'Phone number must be exactly 10 digits',
      });
    }

    const contactMsg = await ContactMessage.create({
      name: String(name).trim(),
      email: String(email).toLowerCase().trim(),
      phone: cleanPhone,
      subject: String(subject).trim(),
      message: String(message).trim(),
      status: 'New',
    });

    emitRealtimeEvent({
      type: 'contact:updated',
      payload: { messageId: contactMsg._id, status: contactMsg.status },
      audiences: ['admins'],
    });

    res.status(201).json({
      success: true,
      message: 'Thank you for reaching out! Your message has been sent to our Admin team.',
      contactMessage: contactMsg,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all contact messages for Admin / Super Admin
 * @route   GET /api/contact
 * @access  Private (Admin, Super Admin)
 */
const getAllContactMessages = async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = {};
    if (status && ['New', 'In Progress', 'Resolved'].includes(status)) {
      filter.status = status;
    }

    const messages = await ContactMessage.find(filter).sort({ createdAt: -1 }).lean();

    res.json({
      success: true,
      count: messages.length,
      messages,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update contact message status / admin note
 * @route   PATCH /api/contact/:id
 * @access  Private (Admin, Super Admin)
 */
const updateContactMessageStatus = async (req, res, next) => {
  try {
    const { status, adminNote } = req.body;
    if (status && !['New', 'In Progress', 'Resolved'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be 'New', 'In Progress', or 'Resolved'",
      });
    }

    const msg = await ContactMessage.findById(req.params.id);
    if (!msg) {
      return res.status(404).json({ success: false, message: 'Contact message not found' });
    }

    if (status) msg.status = status;
    if (adminNote !== undefined) msg.adminNote = String(adminNote).trim();
    await msg.save();

    emitRealtimeEvent({
      type: 'contact:updated',
      payload: { messageId: msg._id, status: msg.status, actorId: req.user._id },
      audiences: ['admins'],
    });

    res.json({
      success: true,
      message: `Contact message marked as ${msg.status}`,
      contactMessage: msg,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  submitContactMessage,
  getAllContactMessages,
  updateContactMessageStatus,
};
