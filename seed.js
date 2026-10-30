import { MongoClient, ServerApiVersion } from "mongodb";
import dotenv from "dotenv";
import dns from "node:dns";

dotenv.config();

try {
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
} catch {
  // Ignore in restricted environments
}

const uri = process.env.MONGODB_URI || "mongodb://localhost:27017";
const dbName = process.env.DB_NAME || "booknook_db";

const initialBooks = [
  {
    title: "The Midnight Library",
    author: "Matt Haig",
    category: "Fiction",
    image: "https://images.unsplash.com/photo-1544947950-fa07a98d237f?q=80&w=800&auto=format&fit=crop",
    description: "Between life and death there is a library, and within that library, the shelves go on forever. Every book provides a chance to try another life you could have lived.",
    copies: 5,
    userEmail: "vaibongo20@gmail.com",
    userName: "BookNook Librarian",
    createdAt: new Date("2026-10-15T10:00:00Z"),
    updatedAt: new Date("2026-10-15T10:00:00Z"),
  },
  {
    title: "Cosmos",
    author: "Carl Sagan",
    category: "Science",
    image: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=800&auto=format&fit=crop",
    description: "The classic astronomical masterwork exploring fifteen billion years of cosmic evolution and the intertwined development of science and civilization.",
    copies: 4,
    userEmail: "vaibongo20@gmail.com",
    userName: "BookNook Librarian",
    createdAt: new Date("2026-10-17T11:30:00Z"),
    updatedAt: new Date("2026-10-17T11:30:00Z"),
  },
  {
    title: "Sapiens: A Brief History of Humankind",
    author: "Yuval Noah Harari",
    category: "History",
    image: "https://images.unsplash.com/photo-1461360370896-922624d12aa1?q=80&w=800&auto=format&fit=crop",
    description: "A groundbreaking narrative of humanity’s creation and evolution, exploring how biology and history have defined us and enhanced our understanding of what it means to be human.",
    copies: 6,
    userEmail: "vaibongo20@gmail.com",
    userName: "BookNook Librarian",
    createdAt: new Date("2026-10-19T09:15:00Z"),
    updatedAt: new Date("2026-10-19T09:15:00Z"),
  },
  {
    title: "The Little Prince",
    author: "Antoine de Saint-Exupéry",
    category: "Kids",
    image: "https://images.unsplash.com/photo-1512820790803-83ca734da794?q=80&w=800&auto=format&fit=crop",
    description: "A poetic tale of a young prince who visits various planets in space, addressing themes of loneliness, friendship, love, and loss with childlike innocence.",
    copies: 3,
    userEmail: "vaibongo20@gmail.com",
    userName: "BookNook Librarian",
    createdAt: new Date("2026-10-21T14:20:00Z"),
    updatedAt: new Date("2026-10-21T14:20:00Z"),
  },
  {
    title: "Atomic Habits",
    author: "James Clear",
    category: "Others",
    image: "https://images.unsplash.com/photo-1506880018603-83d5b814b5a6?q=80&w=800&auto=format&fit=crop",
    description: "A supremely practical guide on how tiny changes can lead to remarkable results. Learn how small everyday routines build lasting success.",
    copies: 7,
    userEmail: "vaibongo20@gmail.com",
    userName: "BookNook Librarian",
    createdAt: new Date("2026-10-23T16:45:00Z"),
    updatedAt: new Date("2026-10-23T16:45:00Z"),
  },
  {
    title: "Klara and the Sun",
    author: "Kazuo Ishiguro",
    category: "Fiction",
    image: "https://images.unsplash.com/photo-1495640388908-05fa85288e61?q=80&w=800&auto=format&fit=crop",
    description: "An unforgettable novel that asks a fundamental question: what does it mean to love, through the eyes of an Artificial Friend who observes the world.",
    copies: 4,
    userEmail: "vaibongo20@gmail.com",
    userName: "BookNook Librarian",
    createdAt: new Date("2026-10-25T12:00:00Z"),
    updatedAt: new Date("2026-10-25T12:00:00Z"),
  },
  {
    title: "A Brief History of Time",
    author: "Stephen Hawking",
    category: "Science",
    image: "https://images.unsplash.com/photo-1507668077129-56e32842fceb?q=80&w=800&auto=format&fit=crop",
    description: "Stephen Hawking explores the most profound questions about the universe, from the Big Bang to black holes and the nature of time itself.",
    copies: 5,
    userEmail: "vaibongo20@gmail.com",
    userName: "BookNook Librarian",
    createdAt: new Date("2026-10-27T08:30:00Z"),
    updatedAt: new Date("2026-10-27T08:30:00Z"),
  },
  {
    title: "Where the Wild Things Are",
    author: "Maurice Sendak",
    category: "Kids",
    image: "https://images.unsplash.com/photo-1516979187457-637abb4f9353?q=80&w=800&auto=format&fit=crop",
    description: "A beloved picture book that tells the story of Max, a boy who journeys to a mysterious island of fantastical creatures after being sent to bed without dinner.",
    copies: 3,
    userEmail: "vaibongo20@gmail.com",
    userName: "BookNook Librarian",
    createdAt: new Date("2026-10-29T15:10:00Z"),
    updatedAt: new Date("2026-10-29T15:10:00Z"),
  },
];

async function seed() {
  const client = new MongoClient(uri, {
    serverApi: {
      version: ServerApiVersion.v1,
      strict: true,
      deprecationErrors: true,
    },
    connectTimeoutMS: 10000,
    serverSelectionTimeoutMS: 10000,
  });

  try {
    await client.connect();
    const db = client.db(dbName);
    const booksCollection = db.collection("books");

    const existingCount = await booksCollection.countDocuments();
    console.log(`Current books in database: ${existingCount}`);

    if (existingCount === 0) {
      const result = await booksCollection.insertMany(initialBooks);
      console.log(`🎉 Successfully seeded ${result.insertedCount} books into BookNook!`);
    } else {
      console.log("Database already has books. Skipping seed to preserve data.");
    }
  } catch (error) {
    console.error("❌ Error seeding database:", error);
  } finally {
    await client.close();
    process.exit(0);
  }
}

seed();
