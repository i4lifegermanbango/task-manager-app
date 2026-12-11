
const express = require("express");
const router = express.Router();
const Tag = require("../models/Tag");
const Task = require("../models/Task");
const auth = require("../middleware/auth.midleware");

// D-03: Validación de identificadores
const validId = (id) =>
  typeof id === "string" && /^[a-fA-F0-9]{24}$/.test(id);

// Obtener etiquetas
router.get("/tags", async (req, res) => {
  try {
    const tags = await Tag.find();

    res.json(tags);
  } catch (error) {
    res.status(500).json({
      error: "Error al obtener tags",
    });
  }
});

// Crear etiquetas
router.post("/tags", auth, async (req, res) => {
  try {
    if (req.userRol !== "administrador") {
      return res.status(403).json({
        error: "Acceso denegado",
      });
    }

    const { name } = req.body || {};

    // D-03: Validar los datos recibidos
    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        error: "Nombre de etiqueta no válido",
      });
    }

    const tag = new Tag({
      name: name.trim().toLowerCase(),
    });

    await tag.save();

    res.json(tag);
  } catch (error) {
    res.status(500).json({
      error: "Error al crear tag",
    });
  }
});

// Modificar etiquetas
router.put("/tags/:id", auth, async (req, res) => {
  try {
    if (req.userRol !== "administrador") {
      return res.status(403).json({
        error: "Acceso denegado",
      });
    }

    const { id } = req.params;
    const { name } = req.body || {};

    if (!validId(id)) {
      return res.status(400).json({
        error: "Identificador no válido",
      });
    }

    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        error: "Nombre de etiqueta no válido",
      });
    }

    const tag = await Tag.findById(id);

    if (!tag) {
      return res.status(404).json({
        error: "Tag no encontrado",
      });
    }

    tag.name = name.trim().toLowerCase();

    await tag.save();

    res.json(tag);
  } catch (error) {
    res.status(500).json({
      error: "Error al actualizar tag",
    });
  }
});

// Eliminar etiquetas
router.delete("/tags/:id", auth, async (req, res) => {
  try {
    if (req.userRol !== "administrador") {
      return res.status(403).json({
        error: "Acceso denegado",
      });
    }

    const { id } = req.params;

    if (!validId(id)) {
      return res.status(400).json({
        error: "Identificador no válido",
      });
    }

    const tag = await Tag.findByIdAndDelete(id);

    if (!tag) {
      return res.status(404).json({
        error: "Tag no encontrado",
      });
    }

    await Task.updateMany(
      { tags: id },
      { $pull: { tags: id } },
    );

    res.json({
      message: "Tag eliminado correctamente",
    });
  } catch (error) {
    res.status(500).json({
      error: "Error al eliminar tag",
    });
  }
});

module.exports = router;
