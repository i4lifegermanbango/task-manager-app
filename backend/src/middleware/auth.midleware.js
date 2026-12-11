const jwt = require("jsonwebtoken");
const User = require("../models/user.model");

const SECRET_KEY = process.env.JWT_SECRET;

module.exports = async (req, res, next) => {
  const authorization = req.headers.authorization;

  if (!authorization || !authorization.startsWith("Bearer ")) {
    return res.status(401).json({
      error: "Acceso denegado",
    });
  }

  const token = authorization.split(" ")[1];

  try {
    const decoded = jwt.verify(token, SECRET_KEY, {
      algorithms: ["HS256"],
    });

    if (
      typeof decoded.userId !== "string" ||
      !/^[a-fA-F0-9]{24}$/.test(decoded.userId)
    ) {
      return res.status(401).json({
        error: "Token no válido",
      });
    }

    // Comprobar que el usuario sigue existiendo
    const user = await User.findById(decoded.userId)
      .select("_id rol");

    if (!user) {
      return res.status(401).json({
        error: "Usuario no autorizado",
      });
    }

    // Obtener los permisos reales desde MongoDB
    req.userId = user._id.toString();
    req.userRol = user.rol;

    next();

  } catch (error) {
    return res.status(401).json({
      error: "Token no válido o caducado",
    });
  }
};