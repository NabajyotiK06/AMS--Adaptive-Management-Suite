const jwt = require('jsonwebtoken');
const HmsUser = require('../hms/models/HmsUser');

const hmsAuth = async (req, res, next) => {
  try {
    const token = req.cookies.hms_token || (req.headers.authorization && req.headers.authorization.startsWith('Bearer ') ? req.headers.authorization.split(' ')[1] : null);

    if (!token) {
      return res.status(401).json({ success: false, message: 'Not authorized. No HMS token.' });
    }

    const decoded = jwt.verify(token, process.env.HMS_JWT_SECRET);
    const user = await HmsUser.findById(decoded.id);

    if (!user) {
      return res.status(401).json({ success: false, message: 'HMS user not found.' });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Invalid or expired HMS token.' });
  }
};

const hmsRequireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ success: false, message: `Access denied. Required role: ${roles.join(' or ')}` });
  }
  next();
};

module.exports = { hmsAuth, hmsRequireRole };
