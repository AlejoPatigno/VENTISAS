const express = require('express');
const bcrypt = require('bcryptjs');
const store = require('./auth-store');
const { issueToken, authenticateToken } = require('./auth-middleware');
const router = express.Router();

router.post('/login', async (req, res) => {
  const { username, password } = req.body || {};
  if (typeof username !== 'string' || typeof password !== 'string' || username.length > 255 || password.length > 1024) {
    return res.status(400).json({ error: 'Credenciales invalidas' });
  }
  try {
    const user = await store.findByUsername(username);
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ error: 'Usuario o contraseña incorrectos' });
    }
    const token = issueToken(user);
    return res.json({ success: true, token, user: { username: user.username, role: user.role } });
  } catch (error) {
    console.error('Authentication unavailable');
    return res.status(503).json({ error: 'Servicio de autenticacion no disponible' });
  }
});
router.get('/session', authenticateToken, (req, res) => res.json({ user: { username: req.user.username, role: req.user.role } }));
module.exports = router;
