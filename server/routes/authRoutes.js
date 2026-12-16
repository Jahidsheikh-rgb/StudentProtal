const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const router = express.Router();

router.post('/login', async (req, res) => {
  const { studentId, password } = req.body;
  try {
    const user = await User.findOne({ studentId: studentId?.trim() });
    if (!user) return res.status(404).json({ message: 'Invalid ID or Password' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: 'Invalid ID or Password' });

    const token = jwt.sign(
      { id: user._id, role: user.role, studentId: user.studentId, name: user.name },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        studentId: user.studentId,
        gradeClass: user.gradeClass,
        role: user.role,
        xp: user.xp,
        streak: user.streak
      }
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/me', protect, async (req, res) => {
  const user = await User.findById(req.user.id).select('-password');
  res.json(user);
});

module.exports = router;
