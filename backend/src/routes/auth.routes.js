const express = require("express");
const User = require("../models/user.model");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");

const router = express.Router();
const SECRET_KEY = process.env.JWT_SECRET;

const auth = require("../middleware/auth.midleware");

// Obtener usuarios (solo administradores)
router.get("/users", auth, async (req, res) => {
  try {
    if (req.userRol !== "administrador") {
      return res.status(403).json({
        error: "Acceso denegado"
      });
    }

    const users = await User.find(
      { rol: "user" },
      "name email _id"
    );

    res.json(users);

  } catch (error) {
    res.status(500).json({
      error: "Error al obtener usuarios"
    });
  }
});

// Registro de usuarios
router.post("/register", async (req, res) => {
  try {
    const { username, password, name, email } = req.body || {};

    // Validación de tipos para prevenir inyecciones NoSQL
    if (
      typeof username !== "string" ||
      typeof password !== "string" ||
      typeof name !== "string" ||
      typeof email !== "string"
    ) {
      return res.status(400).json({
        error: "Los datos introducidos no son válidos"
      });
    }

    // Comprobar que los campos no estén vacíos
    if (
      !username.trim() ||
      !password.trim() ||
      !name.trim() ||
      !email.trim()
    ) {
      return res.status(400).json({
        error: "Todos los campos son obligatorios"
      });
    }

    // Comprobar si el usuario ya existe
    const existingUser = await User.findOne({
      username: username.trim()
    });

    if (existingUser) {
      return res.status(409).json({
        error: "El usuario ya existe"
      });
    }

    // Asignación obligatoria del rol desde el servidor
    // Se ignora cualquier rol enviado por el cliente
    const user = new User({
      username: username.trim(),
      password,
      name: name.trim(),
      email: email.trim(),
      rol: "user"
    });

    await user.save();

    res.status(201).json({
      message: "Usuario creado"
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        error: "El usuario ya existe"
      });
    }

    res.status(400).json({
      error: "No se ha podido crear el usuario"
    });
  }
});

// Inicio de sesión
router.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body || {};

    // Protección frente a inyecciones NoSQL
    if (
      typeof username !== "string" ||
      typeof password !== "string"
    ) {
      return res.status(400).json({
        error: "Los datos introducidos no son válidos"
      });
    }

    if (!username.trim() || !password.trim()) {
      return res.status(400).json({
        error: "Todos los campos son obligatorios"
      });
    }

    const user = await User.findOne({
      username: username.trim()
    });

    if (
      !user ||
      !(await bcrypt.compare(password, user.password))
    ) {
      return res.status(401).json({
        error: "Credenciales incorrectas"
      });
    }

    const token = jwt.sign(
      {
        userId: user._id,
        rol: user.rol
      },
      SECRET_KEY,
      {
        expiresIn: "1h"
      }
    );

    res.json({ token });

  } catch (error) {
    res.status(500).json({
      error: "Error en el servidor"
    });
  }
});

module.exports = router;