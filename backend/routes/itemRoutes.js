const router = require("express").Router();
const { protect } = require("../middleware/auth");
const { getItems, getItem, createItem, updateItem, deleteItem, getStats } = require("../controllers/itemController");

router.use(protect);
router.get("/stats", getStats);
router.get("/", getItems);
router.get("/:id", getItem);
router.post("/", createItem);
router.put("/:id", updateItem);
router.delete("/:id", deleteItem);

module.exports = router;
