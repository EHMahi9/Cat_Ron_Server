import { Router } from "express";
import { ObjectId } from "mongodb";
import { getDB } from "../db.js";
import { verifyToken } from "../middleware/auth.js";

const router = Router();

function boundedInteger(value, fallback, max) {
  if (typeof value !== "string" || !/^[0-9]+$/.test(value)) return fallback;
  return Math.max(1, Math.min(max, Number(value)));
}

function canManage(book, user) {
  return user.role === "admin" || Boolean(book.userEmail && book.userEmail === user.email);
}

/**
 * GET /books - Retrieve books (Public)
 * Supports query params: sort, limit, page, category, search, email
 */
router.get("/", async (req, res) => {
  try {
    const db = getDB();
    const booksCollection = db.collection("books");

    const { sort, limit, page, category, search, email } = req.query;
    const filter = {};

    if (category && category !== "All") {
      filter.category = category;
    }

    if (typeof search === "string" && search) {
      const literal = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { title: { $regex: literal, $options: "i" } },
        { author: { $regex: literal, $options: "i" } },
      ];
    }

    if (email) {
      filter.userEmail = email;
    }

    let cursor = booksCollection.find(filter);

    // Sorting: default newest first
    if (sort === "newest" || !sort) {
      cursor = cursor.sort({ createdAt: -1 });
    } else if (sort === "oldest") {
      cursor = cursor.sort({ createdAt: 1 });
    } else if (sort === "title-asc") {
      cursor = cursor.sort({ title: 1 });
    } else if (sort === "title-desc") {
      cursor = cursor.sort({ title: -1 });
    }

    const size = boundedInteger(limit, 100, 100);
    const currentPage = boundedInteger(page, 1, 10000);
    cursor = cursor.skip((currentPage - 1) * size).limit(size);

    const books = await cursor.toArray();

    return res.status(200).json({
      success: true,
      count: books.length,
      data: books,
    });
  } catch (error) {
    console.error("Error fetching books:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch books",
      error: error.message,
    });
  }
});

/**
 * GET /books/:id - Retrieve single book details (Public or Protected client route)
 */
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid book ID format",
      });
    }

    const db = getDB();
    const book = await db.collection("books").findOne({ _id: new ObjectId(id) });

    if (!book) {
      return res.status(404).json({
        success: false,
        message: "Book not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: book,
    });
  } catch (error) {
    console.error("Error fetching book:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch book details",
      error: error.message,
    });
  }
});

/**
 * POST /books - Add a new book (Protected)
 */
router.post("/", verifyToken, async (req, res) => {
  try {
    const { title, author, category, image, description, copies } = req.body;

    if (!title || !author || !category || !image || !description) {
      return res.status(400).json({
        success: false,
        message: "Please fill in all required fields: title, author, category, image, description",
      });
    }

    const totalCopies = parseInt(copies, 10);
    if (isNaN(totalCopies) || totalCopies < 0) {
      return res.status(400).json({
        success: false,
        message: "Total copies must be a non-negative number",
      });
    }

    const email = req.user.email;
    const name = req.user.name || "BookNook Member";

    const newBook = {
      title: title.trim(),
      author: author.trim(),
      category: category.trim(),
      image: image.trim(),
      description: description.trim(),
      copies: totalCopies,
      userEmail: email,
      userName: name,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const db = getDB();
    const result = await db.collection("books").insertOne(newBook);

    return res.status(201).json({
      success: true,
      message: "Book added successfully!",
      data: {
        _id: result.insertedId,
        ...newBook,
      },
    });
  } catch (error) {
    console.error("Error adding book:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to add book",
      error: error.message,
    });
  }
});

/**
 * PATCH/PUT /books/:id - Update an existing book (Protected)
 */
async function updateBook(req, res) {
  try {
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid book ID format",
      });
    }

    const db = getDB();
    const booksCollection = db.collection("books");

    const existingBook = await booksCollection.findOne({ _id: new ObjectId(id) });
    if (!existingBook) {
      return res.status(404).json({
        success: false,
        message: "Book not found",
      });
    }

    // Verify ownership: logged in user must match book creator
    if (!canManage(existingBook, req.user)) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized: You can only edit books added by yourself.",
      });
    }

    const { title, author, category, image, description, copies } = req.body;
    const updateDoc = {
      updatedAt: new Date(),
    };

    if (title !== undefined) updateDoc.title = title.trim();
    if (author !== undefined) updateDoc.author = author.trim();
    if (category !== undefined) updateDoc.category = category.trim();
    if (image !== undefined) updateDoc.image = image.trim();
    if (description !== undefined) updateDoc.description = description.trim();
    if (copies !== undefined) {
      const parsedCopies = parseInt(copies, 10);
      if (!isNaN(parsedCopies) && parsedCopies >= 0) {
        updateDoc.copies = parsedCopies;
      }
    }

    await booksCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: updateDoc }
    );

    const updatedBook = await booksCollection.findOne({ _id: new ObjectId(id) });

    return res.status(200).json({
      success: true,
      message: "Book updated successfully!",
      data: updatedBook,
    });
  } catch (error) {
    console.error("Error updating book:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update book",
      error: error.message,
    });
  }
}

router.patch("/:id", verifyToken, updateBook);
router.put("/:id", verifyToken, updateBook);

/**
 * DELETE /books/:id - Delete a book (Protected)
 */
router.delete("/:id", verifyToken, async (req, res) => {
  try {
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid book ID format",
      });
    }

    const db = getDB();
    const booksCollection = db.collection("books");

    const existingBook = await booksCollection.findOne({ _id: new ObjectId(id) });
    if (!existingBook) {
      return res.status(404).json({
        success: false,
        message: "Book not found",
      });
    }

    // Verify ownership
    if (!canManage(existingBook, req.user)) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized: You can only delete books added by yourself.",
      });
    }

    await booksCollection.deleteOne({ _id: new ObjectId(id) });

    return res.status(200).json({
      success: true,
      message: "Book deleted successfully!",
      deletedId: id,
    });
  } catch (error) {
    console.error("Error deleting book:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete book",
      error: error.message,
    });
  }
});

export default router;
