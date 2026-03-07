const jwt = require('jsonwebtoken');
const EmsUser = require('../models/EmsUser');
const EmsEvent = require('../models/EmsEvent');
const EmsParticipant = require('../models/EmsParticipant');
const EmsTicket = require('../models/EmsTicket');

const generateToken = (id) =>
  jwt.sign({ id }, process.env.EMS_JWT_SECRET, { expiresIn: process.env.EMS_JWT_EXPIRES_IN });

const setCookie = (res, token) => {
  res.cookie('ems_token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });
};

// POST /api/ems/auth/register
exports.register = async (req, res) => {
  try {
    const { name, email, password, organizationName } = req.body;
    if (!name || !email || !password || !organizationName) {
      return res.status(400).json({ success: false, message: 'All fields are required.' });
    }
    const existing = await EmsUser.findOne({ email });
    if (existing) return res.status(400).json({ success: false, message: 'Email already registered in EMS.' });

    const userData = { name, email, password, organizationName };
    if (req.file) {
      userData.logo = `/uploads/${req.file.filename}`;
    }

    const user = await EmsUser.create(userData);
    const token = generateToken(user._id);
    setCookie(res, token);
    res.status(201).json({ success: true, token, user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/ems/auth/login
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ success: false, message: 'Email and password required.' });

    const user = await EmsUser.findOne({ email }).select('+password');
    if (!user) return res.status(401).json({ success: false, message: 'Invalid credentials.' });

    const isMatch = await user.comparePassword(password);
    if (!isMatch) return res.status(401).json({ success: false, message: 'Invalid credentials.' });

    const token = generateToken(user._id);
    setCookie(res, token);
    res.json({ success: true, token, user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/ems/auth/logout
exports.logout = (req, res) => {
  res.cookie('ems_token', '', { httpOnly: true, expires: new Date(0) });
  res.json({ success: true, message: 'Logged out from EMS.' });
};

// GET /api/ems/auth/me
exports.getMe = async (req, res) => {
  res.json({ success: true, user: req.user });
};

// PUT /api/ems/auth/profile
exports.updateProfile = async (req, res) => {
  try {
    const { name, organizationName } = req.body;
    const isOwner = req.user.role === 'owner';
    
    // Only owner can change organization name
    if (organizationName && organizationName !== req.user.organizationName && !isOwner) {
      return res.status(403).json({ success: false, message: 'Only organization owners can change the company name.' });
    }

    const updateData = { name };
    if (isOwner && organizationName) {
      updateData.organizationName = organizationName;
    }

    if (req.file) {
      updateData.logo = `/uploads/${req.file.filename}`;
    }

    const user = await EmsUser.findByIdAndUpdate(req.user._id, updateData, { new: true, runValidators: true });

    // If owner changed organization name or logo, propagate to all team members
    if (isOwner && (organizationName || req.file)) {
      const propagateData = {};
      if (organizationName) propagateData.organizationName = organizationName;
      if (req.file) propagateData.logo = updateData.logo;
      
      await EmsUser.updateMany({ ownerId: req.user.ownerId }, propagateData);
    }

    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// DELETE /api/ems/auth/organization
exports.deleteOrganization = async (req, res) => {
  try {
    const ownerId = req.user.ownerId;
    
    // Safety check: Only the owner can delete the organization
    if (req.user.role !== 'owner') {
      return res.status(403).json({ success: false, message: 'Only the organization owner can perform this action.' });
    }

    // 1. Delete all participants
    await EmsParticipant.deleteMany({ ownerId });
    
    // 2. Delete all tickets
    await EmsTicket.deleteMany({ ownerId });
    
    // 3. Delete all events
    await EmsEvent.deleteMany({ ownerId });
    
    // 4. Delete all users belonging to this organization
    await EmsUser.deleteMany({ ownerId });

    // Clear session-like state on client side will be handled by client
    res.json({ success: true, message: 'Organization and all associated data deleted permanently.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/ems/auth/team
exports.getTeam = async (req, res) => {
  try {
    const team = await EmsUser.find({ ownerId: req.user.ownerId, _id: { $ne: req.user._id } });
    res.json({ success: true, team });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/ems/auth/team
exports.addTeamMember = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password || !role) {
      return res.status(400).json({ success: false, message: 'All fields are required.' });
    }

    const existing = await EmsUser.findOne({ email });
    if (existing) return res.status(400).json({ success: false, message: 'Email already registered.' });

    const member = await EmsUser.create({
      name,
      email,
      password,
      role,
      organizationName: req.user.organizationName,
      ownerId: req.user.ownerId, // Link to the same owner
      logo: req.user.logo // Share the same logo
    });

    res.status(201).json({ success: true, member });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// DELETE /api/ems/auth/team/:id
exports.removeTeamMember = async (req, res) => {
  try {
    const member = await EmsUser.findOneAndDelete({ _id: req.params.id, ownerId: req.user.ownerId });
    if (!member) return res.status(404).json({ success: false, message: 'Member not found.' });
    res.json({ success: true, message: 'Team member removed.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

