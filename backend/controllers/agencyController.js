const { User } = require('../models/User');
const { Property } = require('../models/Property');
const { Lead } = require('../models/Lead');
const { SiteVisit } = require('../models/SiteVisit');
const { emitRealtimeEvent, buildUserAudiences } = require('../utils/realtimeHub');

const buildDefaultAgencyCode = (agencyUser) => {
  const source = (agencyUser.companyName || agencyUser.name || 'PV')
    .replace(/[^a-zA-Z]/g, '')
    .toUpperCase();
  const prefix = (source.slice(0, 3) || 'AGY').padEnd(3, 'X');
  const suffix = agencyUser._id.toString().slice(-4).toUpperCase();
  return `AG-${prefix}-${suffix}`;
};

const ensureAgencyCode = async (agencyUser) => {
  if (agencyUser.agencyCode) return agencyUser.agencyCode;
  const generated = buildDefaultAgencyCode(agencyUser);
  await User.findByIdAndUpdate(agencyUser._id, { agencyCode: generated });
  agencyUser.agencyCode = generated;
  return generated;
};

/**
 * @desc    List all sub-agents belonging to the authenticated Agency
 * @route   GET /api/agency/agents
 * @access  Private (Approved Agency)
 */
const getSubAgents = async (req, res, next) => {
  try {
    const baseAgencyCode = await ensureAgencyCode(req.user);

    const agents = await User.find({
      agencyId: req.user._id,
      role: 'Individual Agent',
    })
      .select('-password')
      .sort({ createdAt: -1 })
      .lean();

    const agentIds = agents.map((a) => a._id);
    const agentIdSet = new Set(agentIds.map((id) => id.toString()));
    const propCounts = new Map();
    const leadCounts = new Map();
    const bulkUpdates = [];

    if (agentIds.length > 0) {
      const [agentProps, leadAgg] = await Promise.all([
        Property.find({
          $or: [{ assignedAgentId: { $in: agentIds } }, { sellerId: { $in: agentIds } }],
        })
          .select('assignedAgentId sellerId')
          .lean(),
        Lead.aggregate([
          { $match: { assignedAgentId: { $in: agentIds } } },
          { $group: { _id: '$assignedAgentId', count: { $sum: 1 } } },
        ]),
      ]);

      agentProps.forEach((p) => {
        const matched = new Set();
        const aStr = p.assignedAgentId?.toString();
        const sStr = p.sellerId?.toString();
        if (aStr && agentIdSet.has(aStr)) matched.add(aStr);
        if (sStr && agentIdSet.has(sStr)) matched.add(sStr);
        matched.forEach((idStr) => propCounts.set(idStr, (propCounts.get(idStr) || 0) + 1));
      });

      leadAgg.forEach((row) => {
        if (row._id) leadCounts.set(row._id.toString(), row.count);
      });
    }

    const enrichedAgents = agents.map((agent) => {
      const updates = {};
      let code = agent.agencyCode;
      if (code !== baseAgencyCode) {
        code = baseAgencyCode;
        updates.agencyCode = code;
      }
      let agtId = agent.agentId;
      if (!agtId) {
        agtId = `AGT-${agent._id.toString().slice(-4).toUpperCase()}`;
        updates.agentId = agtId;
      }
      if (Object.keys(updates).length > 0) {
        bulkUpdates.push({
          updateOne: {
            filter: { _id: agent._id },
            update: { $set: updates },
          },
        });
      }

      const idStr = agent._id.toString();
      return {
        ...agent,
        category: 'Sub-Agent',
        agencyCode: code,
        agentId: agtId,
        assignedPropertiesCount: propCounts.get(idStr) || 0,
        assignedLeadsCount: leadCounts.get(idStr) || 0,
      };
    });

    if (bulkUpdates.length > 0) {
      await User.bulkWrite(bulkUpdates);
    }

    res.json({
      success: true,
      agencyCode: baseAgencyCode,
      count: enrichedAgents.length,
      agents: enrichedAgents,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a sub-agent linked to the authenticated Agency
 * @route   POST /api/agency/agents
 * @access  Private (Approved Agency)
 */
const createSubAgent = async (req, res, next) => {
  try {
    const { name, email, password, phone, agentId } = req.body;

    if (!name || !email || !password || !phone || !agentId) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, password, phone, and Agent ID are all required for adding a sub-agent',
      });
    }

    const cleanAgentId = String(agentId).trim().toUpperCase();
    if (cleanAgentId.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Agent ID must be at least 2 characters',
      });
    }

    const cleanPhone = String(phone).trim();
    if (!/^\d{10}$/.test(cleanPhone)) {
      return res.status(400).json({
        success: false,
        message: 'Sub-agent phone number must be exactly 10 digits',
      });
    }

    if (String(password).length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Sub-agent password must be at least 6 characters',
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const duplicate = await User.findDuplicateContact({
      email: normalizedEmail,
      phone: cleanPhone,
    });
    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: `An account with this ${duplicate.conflictField} already exists. Please use a unique email and phone number.`,
      });
    }

    const existingAgentId = await User.findOne({ agentId: cleanAgentId });
    if (existingAgentId) {
      return res.status(409).json({
        success: false,
        message: `Agent ID "${cleanAgentId}" is already assigned to another sub-agent`,
      });
    }

    const baseAgencyCode = await ensureAgencyCode(req.user);

    const agent = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      phone: cleanPhone,
      role: 'Individual Agent',
      approvalStatus: 'Approved', // Approved under the verified Agency
      agencyId: req.user._id,
      agencyCode: baseAgencyCode,
      agentId: cleanAgentId,
      companyName: req.user.companyName || req.user.name,
    });

    emitRealtimeEvent({
      type: 'agency:updated',
      payload: { action: 'subagent_created', agencyId: req.user._id, subAgentId: agent._id, actorId: req.user._id },
      audiences: ['admins', ...buildUserAudiences([req.user._id, agent._id])],
    });

    res.status(201).json({
      success: true,
      message: `Sub-agent ${agent.name} (${agent.agentId}) added under agency ${agent.agencyCode}`,
      agent: {
        _id: agent._id,
        name: agent.name,
        email: agent.email,
        phone: agent.phone,
        role: agent.role,
        category: 'Sub-Agent',
        approvalStatus: agent.approvalStatus,
        agencyId: agent.agencyId,
        agencyCode: agent.agencyCode,
        agentId: agent.agentId,
        companyName: agent.companyName,
        assignedPropertiesCount: 0,
        assignedLeadsCount: 0,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Block or unblock a sub-agent belonging to the authenticated Agency
 * @route   PATCH /api/agency/agents/:id/block
 * @access  Private (Approved Agency)
 */
const toggleBlockSubAgent = async (req, res, next) => {
  try {
    const agent = await User.findOne({
      _id: req.params.id,
      agencyId: req.user._id,
      role: 'Individual Agent',
    }).select('-password');

    if (!agent) {
      return res.status(404).json({
        success: false,
        message: 'Sub-agent not found in your agency',
      });
    }

    const nextBlocked =
      typeof req.body.isBlocked === 'boolean' ? req.body.isBlocked : !agent.isBlocked;

    agent.isBlocked = nextBlocked;
    agent.blockedAt = nextBlocked ? new Date() : null;
    await agent.save();

    emitRealtimeEvent({
      type: 'agency:updated',
      payload: { action: 'subagent_block', agencyId: req.user._id, subAgentId: agent._id, isBlocked: nextBlocked, actorId: req.user._id },
      audiences: ['admins', ...buildUserAudiences([req.user._id, agent._id])],
    });

    res.json({
      success: true,
      message: nextBlocked
        ? `Sub-agent ${agent.name} has been blocked and can no longer access their account.`
        : `Sub-agent ${agent.name} has been unblocked and restored.`,
      agent,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Permanently remove a sub-agent from the Agency (unassigning open properties/leads/visits)
 * @route   DELETE /api/agency/agents/:id
 * @access  Private (Approved Agency)
 */
const removeSubAgent = async (req, res, next) => {
  try {
    const agent = await User.findOne({
      _id: req.params.id,
      agencyId: req.user._id,
      role: 'Individual Agent',
    });

    if (!agent) {
      return res.status(404).json({
        success: false,
        message: 'Sub-agent not found in your agency',
      });
    }

    await Promise.all([
      Property.updateMany({ assignedAgentId: agent._id }, { assignedAgentId: null }),
      Lead.updateMany({ assignedAgentId: agent._id }, { assignedAgentId: null }),
      SiteVisit.updateMany(
        { assignedAgentId: agent._id, status: 'Requested' },
        { assignedAgentId: null }
      ),
    ]);

    const removedName = agent.name;
    const removedId = agent._id;
    await agent.deleteOne();

    emitRealtimeEvent({
      type: 'agency:updated',
      payload: { action: 'subagent_removed', agencyId: req.user._id, subAgentId: removedId, actorId: req.user._id },
      audiences: ['admins', ...buildUserAudiences([req.user._id, removedId])],
    });

    res.json({
      success: true,
      message: `Sub-agent ${removedName} has been removed from your agency.`,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Assign a property (and optionally its pending visits) to a sub-agent
 * @route   PATCH /api/agency/assign-property
 * @access  Private (Approved Agency)
 */
const assignPropertyToAgent = async (req, res, next) => {
  try {
    const { propertyId, agentId } = req.body;

    if (!propertyId) {
      return res.status(400).json({ success: false, message: 'propertyId is required' });
    }

    const property = await Property.findById(propertyId);
    if (!property) {
      return res.status(404).json({ success: false, message: 'Property not found' });
    }

    const isAgencyProperty =
      property.sellerId.toString() === req.user._id.toString() ||
      (property.agencyId && property.agencyId.toString() === req.user._id.toString());

    if (!isAgencyProperty) {
      return res.status(403).json({
        success: false,
        message: 'You can only assign properties owned by your agency',
      });
    }

    if (agentId) {
      const agent = await User.findOne({
        _id: agentId,
        agencyId: req.user._id,
        role: 'Individual Agent',
      });
      if (!agent) {
        return res.status(404).json({
          success: false,
          message: 'Sub-agent not found in your agency',
        });
      }
      if (agent.isBlocked) {
        return res.status(400).json({
          success: false,
          message: 'Cannot assign property to a blocked sub-agent. Unblock them first.',
        });
      }
      property.assignedAgentId = agent._id;
    } else {
      property.assignedAgentId = null;
    }

    property.agencyId = req.user._id;
    await property.save();

    // Sync assignedAgentId to open Requested site visits for this property
    await SiteVisit.updateMany(
      { propertyId: property._id, status: 'Requested' },
      { assignedAgentId: property.assignedAgentId }
    );

    const populated = await Property.findById(property._id).populate(
      'assignedAgentId',
      'name email phone'
    );

    emitRealtimeEvent({
      type: 'property:updated',
      payload: { propertyId: property._id, actorId: req.user._id },
      audiences: [
        'public',
        'admins',
        ...buildUserAudiences([req.user._id, property.sellerId, property.assignedAgentId, agentId]),
      ],
    });

    res.json({
      success: true,
      message: agentId
        ? `Property assigned to ${populated.assignedAgentId.name}`
        : 'Property unassigned from sub-agent',
      property: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Assign a lead to a sub-agent
 * @route   PATCH /api/agency/assign-lead
 * @access  Private (Approved Agency)
 */
const assignLeadToAgent = async (req, res, next) => {
  try {
    const { leadId, agentId } = req.body;

    if (!leadId) {
      return res.status(400).json({ success: false, message: 'leadId is required' });
    }

    const lead = await Lead.findById(leadId).populate('propertyId', 'sellerId agencyId title');
    if (!lead) {
      return res.status(404).json({ success: false, message: 'Lead not found' });
    }

    const propAgencyId = lead.propertyId?.agencyId?.toString();
    const isAgencyLead =
      lead.sellerId.toString() === req.user._id.toString() ||
      propAgencyId === req.user._id.toString();

    if (!isAgencyLead) {
      return res.status(403).json({
        success: false,
        message: 'You can only assign leads belonging to your agency',
      });
    }

    if (agentId) {
      const agent = await User.findOne({
        _id: agentId,
        agencyId: req.user._id,
        role: 'Individual Agent',
      });
      if (!agent) {
        return res.status(404).json({
          success: false,
          message: 'Sub-agent not found in your agency',
        });
      }
      if (agent.isBlocked) {
        return res.status(400).json({
          success: false,
          message: 'Cannot assign lead to a blocked sub-agent. Unblock them first.',
        });
      }
      lead.assignedAgentId = agent._id;
    } else {
      lead.assignedAgentId = null;
    }

    await lead.save();

    const populated = await Lead.findById(lead._id)
      .populate('assignedAgentId', 'name email phone')
      .populate('buyerId', 'name email phone')
      .populate('propertyId', 'title location price');

    emitRealtimeEvent({
      type: 'lead:updated',
      payload: { action: 'assigned', leadId: lead._id, actorId: req.user._id },
      audiences: [
        'admins',
        ...buildUserAudiences([req.user._id, lead.sellerId, lead.buyerId, lead.assignedAgentId, agentId]),
      ],
    });

    res.json({
      success: true,
      message: agentId
        ? `Lead assigned to ${populated.assignedAgentId.name}`
        : 'Lead unassigned from sub-agent',
      lead: populated,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSubAgents,
  createSubAgent,
  toggleBlockSubAgent,
  removeSubAgent,
  assignPropertyToAgent,
  assignLeadToAgent,
};
