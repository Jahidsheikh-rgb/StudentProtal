const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;

  if (!token || token === 'null' || token === 'undefined') {
    return res.status(401).json({ message: 'Session missing. Please log in again.' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const liveUser = await User.findById(decoded.id).select('-password');
    if (!liveUser) {
      return res.status(401).json({ message: 'User account no longer exists. Please log in again.' });
    }
    req.user = {
      id: liveUser._id.toString(),
      role: liveUser.role,
      studentId: liveUser.studentId,
      name: liveUser.name
    };
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Session expired or invalid token. Please log in again.' });
  }
};

const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    return next();
  }
  return res.status(403).json({
    message: `Forbidden: Admin privileges required (current role: ${req.user?.role || 'none'}). Please log in with an Admin ID.`
  });
};

module.exports = { protect, adminOnly };
