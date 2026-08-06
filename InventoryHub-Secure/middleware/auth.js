const jwt = require("jsonwebtoken");

/**
 * Auth middleware - reads JWT from:
 *   1. HttpOnly cookie (preferred, secure)
 *   2. Authorization header (fallback for mobile/API clients)
 */
module.exports = function auth(req, res, next) {
  let token = null;

  // 1. Try to get token from HttpOnly cookie (most secure for web apps)
  if (req.cookies && req.cookies.accessToken) {
    token = req.cookies.accessToken;
  }

  // 2. Fallback: Authorization header (for mobile/API clients)
  if (!token && req.headers.authorization) {
    const [scheme, headerToken] = req.headers.authorization.split(" ");
    if (scheme === "Bearer" && headerToken) {
      token = headerToken;
    }
  }

  if (!token) {
    return res.status(401).json({ message: "Authentication required" });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    req.user = payload;
    next();
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      return res.status(401).json({ message: "Token expired", code: "TOKEN_EXPIRED" });
    }
    return res.status(401).json({ message: "Invalid token" });
  }
};
