const jwt = require('jsonwebtoken');
module.exports = (roles) => (req, res, next) => {
  const authHeader = req.headers['authorization'];
  if (!authHeader) return res.status(401).json({ error: "Token missing" });
  const token = authHeader.split(' ')[1];
  jwt.verify(token, 'SECRET_KEY', (err, decoded) => {
    if (err) return res.status(401).json({ error: "Invalid token" });
    if (!roles.includes(decoded.role)) return res.status(403).json({ error: "Access denied" });
    req.user = decoded;
    next();
  });
};

