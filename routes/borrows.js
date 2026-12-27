import { Router } from "express";
import { ObjectId } from "mongodb";
import { getDB } from "../db.js";
import { verifyToken } from "../middleware/auth.js";

const router = Router();

/**
 * POST /borrows - Borrow a book (Protected)
 * Handles:
 *  - Double-borrow check (Cannot borrow the same book twice concurrently)
 *  - Available copies check (Cannot borrow if copies === 0)
 *  - Atomic decrement of copies ($inc: { copies: -1 })
 */
router.post("/", verifyToken, async (req, res) => {
  try {
    const { bookId, bookTitle, bookImage, returnDate } = req.body;

    if (!bookId) {
      return res.status(400).json({
        success: false,
        message: "Book ID is required to borrow a book.",
      });
    }

    if (!ObjectId.isValid(bookId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid book ID format.",
      });
    }

    const email = req.user.email;
    const name = req.user.name || "BookNook Member";

    const db = getDB();
    const booksCollection = db.collection("books");
    const borrowsCollection = db.collection("borrows");

    // 1. Fetch the book to check availability
    const book = await booksCollection.findOne({ _id: new ObjectId(bookId) });
    if (!book) {
      return res.status(404).json({
        success: false,
        message: "Book not found in library catalogue.",
      });
    }

    // User cannot borrow the same book two times at the same time
    const existingBorrow = await borrowsCollection.findOne({
      bookId: bookId,
      userEmail: email,
    });

    if (existingBorrow) {
      return res.status(400).json({
        success: false,
        message: "You have already borrowed this book and have not returned it yet.",
      });
    }

    // Calculate dates
    const borrowDate = new Date();
    // Default return date is 14 days if not provided
    const dueDate = returnDate ? new Date(returnDate) : new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

    const borrowRecord = {
      bookId: bookId,
      bookTitle: bookTitle || book.title,
      bookImage: bookImage || book.image,
      bookAuthor: book.author,
      bookCategory: book.category,
      userEmail: email,
      userName: name,
      borrowDate: borrowDate,
      returnDate: dueDate,
      status: "Borrowed",
      createdAt: new Date(),
    };

    const reservation = await booksCollection.updateOne(
      { _id: book._id, copies: { $gt: 0 } },
      { $inc: { copies: -1 } }
    );
    if (reservation.modifiedCount !== 1) {
      return res.status(409).json({
        success: false,
        message: "This book currently has no available copies to borrow.",
      });
    }

    let insertResult;
    try {
      insertResult = await borrowsCollection.insertOne(borrowRecord);
      if (!insertResult.acknowledged) throw new Error("Borrow insert unacknowledged");
    } catch (error) {
      const restored = await booksCollection.updateOne(
        { _id: book._id },
        { $inc: { copies: 1 } }
      );
      if (restored.modifiedCount !== 1) throw new Error("Failed to restore book stock");
      throw error;
    }

    return res.status(201).json({
      success: true,
      message: `Successfully borrowed "${book.title}"! Happy reading!`,
      data: {
        _id: insertResult.insertedId,
        ...borrowRecord,
      },
    });
  } catch (error) {
    console.error("Error borrowing book:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to process book borrowing",
      error: error.message,
    });
  }
});

/**
 * GET /borrows - Get all borrows of the logged in user (Protected)
 */
router.get("/", verifyToken, async (req, res) => {
  try {
    const userEmail = req.user.email;
    const db = getDB();
    const borrowsCollection = db.collection("borrows");

    const borrows = await borrowsCollection
      .find({ userEmail: userEmail })
      .sort({ createdAt: -1 })
      .toArray();

    return res.status(200).json({
      success: true,
      count: borrows.length,
      data: borrows,
    });
  } catch (error) {
    console.error("Error fetching user borrows:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch borrowed books",
      error: error.message,
    });
  }
});

/**
 * DELETE /borrows/:id - Return a borrowed book (Protected)
 * Handles:
 *  - Increments book copies by 1 ($inc: { copies: 1 })
 *  - Removes borrow record from collection
 */
router.delete("/:id", verifyToken, async (req, res) => {
  try {
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid borrow record ID format",
      });
    }

    const db = getDB();
    const borrowsCollection = db.collection("borrows");
    const booksCollection = db.collection("books");

    const borrowRecord = await borrowsCollection.findOne({ _id: new ObjectId(id) });
    if (!borrowRecord) {
      return res.status(404).json({
        success: false,
        message: "Borrow record not found.",
      });
    }

    // Verify ownership
    if (borrowRecord.userEmail !== req.user.email) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized: You can only return books borrowed by yourself.",
      });
    }

    // 1. Increment copies back by 1 with $inc
    if (borrowRecord.bookId && ObjectId.isValid(borrowRecord.bookId)) {
      await booksCollection.updateOne(
        { _id: new ObjectId(borrowRecord.bookId) },
        { $inc: { copies: 1 } }
      );
    }

    // 2. Remove borrow record
    await borrowsCollection.deleteOne({ _id: new ObjectId(id) });

    return res.status(200).json({
      success: true,
      message: `"${borrowRecord.bookTitle}" returned successfully! Thank you.`,
      returnedId: id,
    });
  } catch (error) {
    console.error("Error returning book:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to return book",
      error: error.message,
    });
  }
});

export default router;
