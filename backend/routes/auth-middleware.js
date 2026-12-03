const jwt = require('jsonwebtoken');
const store = require('./auth-store');
const ISSUER = 'venti-sas';
const AUDIENCE = 'venti-reports';
function signingSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) throw new Error('JWT_SECRET must contain at least 32 characters');
  return secret;
}
function issueToken(user) {
  return jwt.sign({ userId: user.id }, signingSecret(), { algorithm: 'HS256', issuer: ISSUER, audience: AUDIENCE, expiresIn: '24h' });
}
async function authenticateToken(req, res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return res.status(401).json({ error: 'Token requerido' });
  let payload;
  try {
    payload = jwt.verify(header.slice(7), signingSecret(), { algorithms: ['HS256'], issuer: ISSUER, audience: AUDIENCE });
    if (!Number.isSafeInteger(payload.userId) || payload.userId < 1) throw new Error('Invalid user');
  } catch (error) {
    return res.status(403).json({ error: 'Token invalido o expirado' });
  }
  try {
    const user = await store.findById(payload.userId);
    if (!user) return res.status(403).json({ error: 'Acceso no autorizado' });
    req.user = user;
    next();
  } catch (error) {
    console.error('Authentication store unavailable');
    return res.status(503).json({ error: 'Servicio de autenticacion no disponible' });
  }
}
module.exports = { issueToken, authenticateToken };
