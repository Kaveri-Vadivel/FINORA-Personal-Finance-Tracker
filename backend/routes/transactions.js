const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const Transaction = require("../models/Transaction");
const protect = require("../middleware/auth");


// All routes require authentication
router.use(protect);

// ADD TRANSACTION
router.post("/", async (req, res) => {
  try {
    const { amount, type, category, description, date } = req.body;

    if (
      !Number.isFinite(Number(amount)) ||
      Number(amount) <= 0 ||
      !["income", "expense"].includes(type) ||
      !category
    ) {
      return res.status(400).json({
        message: "Please provide valid transaction details"
      });
    }

    const transaction = await Transaction.create({
      user: req.user,
      amount: Number(amount),
      type,
      category,
      description,
      ...(date ? { date } : {})
    });

    res.status(201).json(transaction);

  } catch (error) {
    res.status(500).json({
      message: "Failed to add transaction"
    });
  }
});

// GET LOGGED-IN USER'S TRANSACTIONS
router.get("/", async (req, res) => {
  try {
    const transactions = await Transaction.find({
      user: req.user
    }).sort({ date: -1 });

    res.json(transactions);

  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch transactions"
    });
  }
});

// UPDATE TRANSACTION
router.put("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid transaction ID"
      });
    }

    const allowedFields = [
      "amount",
      "type",
      "category",
      "description",
      "date"
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (
      updates.amount !== undefined &&
      (!Number.isFinite(Number(updates.amount)) ||
        Number(updates.amount) <= 0)
    ) {
      return res.status(400).json({
        message: "Amount must be greater than zero"
      });
    }

    if (
      updates.type !== undefined &&
      !["income", "expense"].includes(updates.type)
    ) {
      return res.status(400).json({
        message: "Invalid transaction type"
      });
    }

    if (
      updates.category !== undefined &&
      !String(updates.category).trim()
    ) {
      return res.status(400).json({
        message: "Category cannot be empty"
      });
    }

    if (updates.amount !== undefined) {
      updates.amount = Number(updates.amount);
    }

    const transaction = await Transaction.findOneAndUpdate(
      {
        _id: req.params.id,
        user: req.user
      },
      updates,
      {
        new: true,
        runValidators: true
      }
    );

    if (!transaction) {
      return res.status(404).json({
        message: "Transaction not found"
      });
    }

    res.json(transaction);

  } catch (error) {
    res.status(500).json({
      message: "Failed to update transaction"
    });
  }
});

// DELETE TRANSACTION
router.delete("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid transaction ID"
      });
    }

    const transaction = await Transaction.findOneAndDelete({
      _id: req.params.id,
      user: req.user
    });

    if (!transaction) {
      return res.status(404).json({
        message: "Transaction not found"
      });
    }

    res.json({
      message: "Transaction deleted successfully"
    });

    } catch (error) {
      console.error("DELETE TRANSACTION ERROR:", error);

      res.status(500).json({
        message: "Failed to delete transaction"
      });
    }
}); // Closes the DELETE route

module.exports = router;