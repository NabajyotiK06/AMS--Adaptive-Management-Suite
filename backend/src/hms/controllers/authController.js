const jwt = require('jsonwebtoken');
const HmsUser = require('../models/HmsUser');

const generateToken = (id) =>
  jwt.sign({ id }, process.env.HMS_JWT_SECRET, { expiresIn: process.env.HMS_JWT_EXPIRES_IN });

const setCookie = (res, token) => {
  res.cookie('hms_token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
};

// POST /api/hms/auth/register
exports.register = async (req, res) => {
  try {
    const { name, email, password, hotelName } = req.body;
    if (!name || !email || !password || !hotelName) {
      return res.status(400).json({ success: false, message: 'All fields are required.' });
    }
    const existing = await HmsUser.findOne({ email });
    if (existing) return res.status(400).json({ success: false, message: 'Email already registered in HMS.' });

    const userData = { name, email, password, hotelName };
    if (req.file) {
      userData.logo = `/uploads/${req.file.filename}`;
    }

    const user = await HmsUser.create(userData);
    const token = generateToken(user._id);
    setCookie(res, token);
    res.status(201).json({ success: true, token, user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/hms/auth/login
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ success: false, message: 'Email and password required.' });

    const user = await HmsUser.findOne({ email }).select('+password');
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

// POST /api/hms/auth/logout
exports.logout = (req, res) => {
  res.cookie('hms_token', '', { httpOnly: true, expires: new Date(0) });
  res.json({ success: true, message: 'Logged out from HMS.' });
};

// GET /api/hms/auth/me
exports.getMe = async (req, res) => {
  res.json({ success: true, user: req.user });
};

// PUT /api/hms/auth/profile
exports.updateProfile = async (req, res) => {
  try {
    const updateData = { name };
    
    // Only allow owner to update hotel name and logo
    if (req.user.role === 'owner') {
      if (hotelName) updateData.hotelName = hotelName;
      if (req.file) {
        updateData.logo = `/uploads/${req.file.filename}`;
      }
    }
    const user = await HmsUser.findByIdAndUpdate(req.user._id, updateData, { new: true, runValidators: true });
    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// --- Team Management ---

// POST /api/hms/auth/team
// Accessible only by owner
exports.addTeamMember = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password || !role) {
      return res.status(400).json({ success: false, message: 'All fields are required.' });
    }

    if (!['staff', 'receptionist'].includes(role)) {
       return res.status(400).json({ success: false, message: 'Invalid role assigned.' });
    }

    const existingUser = await HmsUser.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'Email already exists.' });
    }

    const newMember = await HmsUser.create({
      name,
      email,
      password,
      role,
      hotelName: req.user.hotelName, // Inherit hotel name
      ownerId: req.user._id,        // Set ownerId to the current logged-in owner
    });

    res.status(201).json({ success: true, user: newMember });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET /api/hms/auth/team
// Accessible only by owner
exports.getTeam = async (req, res) => {
  try {
    // Return all users that belong to this owner, excluding the owner themselves (though ownerId typically handles this ifownerId for owner is themselves, but let's be safe)
    const team = await HmsUser.find({ ownerId: req.user._id, _id: { $ne: req.user._id } }).select('-password');
    res.json({ success: true, team });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// DELETE /api/hms/auth/team/:id
// Accessible only by owner
exports.removeTeamMember = async (req, res) => {
  try {
    const member = await HmsUser.findOne({ _id: req.params.id, ownerId: req.user._id });
    if (!member) {
      return res.status(404).json({ success: false, message: 'Team member not found or access denied.' });
    }

    if (member._id.toString() === req.user._id.toString()) {
       return res.status(400).json({ success: false, message: 'Cannot remove yourself.' });
    }

    await member.deleteOne();
    res.json({ success: true, message: 'Team member removed.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// DELETE /api/hms/auth/hotel
// Accessible only by owner
exports.deleteHotel = async (req, res) => {
  try {
    const ownerId = req.user._id;

    // Delete all related data
    const HmsRoom = require('../models/HmsRoom');
    const HmsGuest = require('../models/HmsGuest');
    const HmsReservation = require('../models/HmsReservation');
    const HmsBilling = require('../models/HmsBilling');
    const HmsHousekeeping = require('../models/HmsHousekeeping');
    
    await Promise.all([
      HmsRoom.deleteMany({ createdBy: ownerId }),
      HmsGuest.deleteMany({ createdBy: ownerId }),
      HmsReservation.deleteMany({ createdBy: ownerId }),
      HmsBilling.deleteMany({ createdBy: ownerId }),
      HmsHousekeeping.deleteMany({ createdBy: ownerId }),
      HmsUser.deleteMany({ ownerId: ownerId }), // delete staff team members
      HmsUser.findByIdAndDelete(ownerId) // delete the owner themselves
    ]);

    // Clear the auth cookie since the user is deleted
    res.cookie('hms_token', '', { httpOnly: true, expires: new Date(0) });
    res.json({ success: true, message: 'Hotel and all associated data deleted permanently.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
