const getAllowedOrigins = () => {
  return (
    process.env.FRONTEND_URLS ||
    process.env.FRONTEND_URL ||
    "http://localhost:5173"
  )
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);
};

const requireTrustedOrigin = (req, res, next) => {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    return next();
  }

  const origin = req.get("Origin")?.replace(/\/+$/, "");

  if (!origin || !getAllowedOrigins().includes(origin)) {
    return res.status(403).json({
      success: false,
      message: "Request origin is not authorised.",
    });
  }

  next();
};

export default requireTrustedOrigin;