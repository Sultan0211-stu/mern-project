const db = require("../config/db");

// GET /api/items?search=&status=
exports.getItems = async (req, res, next) => {
  try {
    const { search = "", status = "" } = req.query;
    let query = "SELECT * FROM items WHERE user_id = ?";
    const params = [req.user.id];

    if (status && ["active", "pending", "completed"].includes(status)) {
      query += " AND status = ?";
      params.push(status);
    }
    if (search.trim()) {
      query += " AND (title LIKE ? OR description LIKE ?)";
      params.push(`%${search.trim()}%`, `%${search.trim()}%`);
    }
    query += " ORDER BY created_at DESC";

    const [rows] = await db.query(query, params);
    res.status(200).json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
};

// GET /api/items/stats
exports.getStats = async (req, res, next) => {
  try {
    const [rows] = await db.query(
      `SELECT
        COUNT(*) AS total,
        SUM(status = 'active') AS active,
        SUM(status = 'pending') AS pending,
        SUM(status = 'completed') AS completed
       FROM items WHERE user_id = ?`,
      [req.user.id]
    );
    const { total, active, pending, completed } = rows[0];
    res.status(200).json({
      success: true,
      data: {
        total: Number(total),
        active: Number(active),
        pending: Number(pending),
        completed: Number(completed),
      },
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/items/:id
exports.getItem = async (req, res, next) => {
  try {
    const [rows] = await db.query(
      "SELECT * FROM items WHERE id = ? AND user_id = ?",
      [req.params.id, req.user.id]
    );
    if (!rows.length)
      return res.status(404).json({ success: false, message: "Item not found." });
    res.status(200).json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
};

// POST /api/items
exports.createItem = async (req, res, next) => {
  try {
    const { title, description, status } = req.body;

    if (!title?.trim())
      return res.status(400).json({ success: false, message: "Title is required." });
    if (title.trim().length > 255)
      return res.status(400).json({ success: false, message: "Title must be 255 characters or less." });

    const safeStatus = ["active", "pending", "completed"].includes(status) ? status : "active";

    const [result] = await db.query(
      "INSERT INTO items (user_id, title, description, status) VALUES (?, ?, ?, ?)",
      [req.user.id, title.trim(), description?.trim() || null, safeStatus]
    );

    const [newItem] = await db.query("SELECT * FROM items WHERE id = ?", [result.insertId]);
    res.status(201).json({ success: true, data: newItem[0] });
  } catch (err) {
    next(err);
  }
};

// PUT /api/items/:id
exports.updateItem = async (req, res, next) => {
  try {
    const { title, description, status } = req.body;

    if (!title?.trim())
      return res.status(400).json({ success: false, message: "Title is required." });
    if (title.trim().length > 255)
      return res.status(400).json({ success: false, message: "Title must be 255 characters or less." });

    const safeStatus = ["active", "pending", "completed"].includes(status) ? status : "active";

    const [result] = await db.query(
      "UPDATE items SET title = ?, description = ?, status = ? WHERE id = ? AND user_id = ?",
      [title.trim(), description?.trim() || null, safeStatus, req.params.id, req.user.id]
    );
    if (!result.affectedRows)
      return res.status(404).json({ success: false, message: "Item not found." });

    const [updated] = await db.query("SELECT * FROM items WHERE id = ?", [req.params.id]);
    res.status(200).json({ success: true, data: updated[0] });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/items/:id
exports.deleteItem = async (req, res, next) => {
  try {
    const [result] = await db.query(
      "DELETE FROM items WHERE id = ? AND user_id = ?",
      [req.params.id, req.user.id]
    );
    if (!result.affectedRows)
      return res.status(404).json({ success: false, message: "Item not found." });
    res.status(200).json({ success: true, message: "Item deleted successfully." });
  } catch (err) {
    next(err);
  }
};
