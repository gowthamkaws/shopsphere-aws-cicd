import express from "express";
import cors from "cors";
import helmet from "helmet";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "./config/database";
import { authenticate, AuthRequest } from "./middleware/auth";

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || "*"
  })
);
app.use(express.json());

// ---------------------------------------------------------------
// HEALTH CHECK (the load balancer calls this to see if we are alive)
// ---------------------------------------------------------------
app.get("/api/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).json({
      status: "healthy",
      database: "connected"
    });
  } catch {
    res.status(503).json({
      status: "unhealthy",
      database: "disconnected"
    });
  }
});

// ---------------------------------------------------------------
// REGISTER
// ---------------------------------------------------------------
app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password || password.length < 8) {
      return res.status(400).json({
        message: "Valid name, email and password (8+ characters) required"
      });
    }

    const existing = await prisma.user.findUnique({
      where: { email }
    });

    if (existing) {
      return res.status(409).json({
        message: "Email already registered"
      });
    }

    // Never store the real password, only the hash
    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword
      }
    });

    res.status(201).json({
      message: "Registration successful",
      user: {
        id: user.id,
        name: user.name,
        email: user.email
      }
    });
  } catch {
    res.status(500).json({ message: "Registration failed" });
  }
});

// ---------------------------------------------------------------
// LOGIN
// ---------------------------------------------------------------
app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({
      where: { email }
    });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    const secret = process.env.JWT_SECRET;

    if (!secret) {
      throw new Error("JWT_SECRET missing");
    }

    const token = jwt.sign(
      { id: user.id, role: user.role },
      secret,
      { expiresIn: "1h" }
    );

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch {
    res.status(500).json({ message: "Login failed" });
  }
});

// ---------------------------------------------------------------
// GET PRODUCTS (supports search: /api/products?search=lap)
// ---------------------------------------------------------------
app.get("/api/products", async (req, res) => {
  try {
    const search =
      typeof req.query.search === "string" ? req.query.search.trim() : "";

    const products = await prisma.product.findMany({
      where: search ? { name: { contains: search } } : undefined,
      orderBy: { createdAt: "desc" }
    });

    res.json(products);
  } catch {
    res.status(500).json({ message: "Unable to fetch products" });
  }
});

// ---------------------------------------------------------------
// PRODUCT HELPERS (used by create and edit)
// ---------------------------------------------------------------
interface ProductInput {
  name: string;
  description: string | null;
  price: number;
  stock: number;
  imageUrl: string | null;
}

// Reads and checks the product fields. Returns null if something is wrong.
function readProductInput(body: Record<string, unknown>): ProductInput | null {
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const price = Number(body.price);
  const stock = Number(body.stock);

  if (
    !name ||
    name.length > 190 ||
    !Number.isFinite(price) ||
    price <= 0 ||
    !Number.isInteger(stock) ||
    stock < 0
  ) {
    return null;
  }

  const description =
    typeof body.description === "string" && body.description.trim()
      ? body.description.trim()
      : null;

  const imageUrl =
    typeof body.imageUrl === "string" && body.imageUrl.trim()
      ? body.imageUrl.trim()
      : null;

  // The imageUrl column holds up to 191 characters
  if (imageUrl && imageUrl.length > 190) {
    return null;
  }

  return { name, description, price, stock, imageUrl };
}

function isForeignKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "P2003"
  );
}

const PRODUCT_DETAILS_MESSAGE =
  "Check the product details: a name, a price above 0, a whole-number stock, and an image link under 190 characters.";

// ---------------------------------------------------------------
// CREATE PRODUCT - ADMIN ONLY
// ---------------------------------------------------------------
app.post("/api/products", authenticate, async (req: AuthRequest, res) => {
  try {
    if (req.user?.role !== "ADMIN") {
      return res.status(403).json({ message: "Admin access required" });
    }

    const input = readProductInput(req.body ?? {});

    if (!input) {
      return res.status(400).json({ message: PRODUCT_DETAILS_MESSAGE });
    }

    const product = await prisma.product.create({ data: input });

    res.status(201).json(product);
  } catch {
    res.status(500).json({ message: "Product creation failed" });
  }
});

// ---------------------------------------------------------------
// EDIT PRODUCT - ADMIN ONLY
// ---------------------------------------------------------------
app.put("/api/products/:id", authenticate, async (req: AuthRequest, res) => {
  try {
    if (req.user?.role !== "ADMIN") {
      return res.status(403).json({ message: "Admin access required" });
    }

    const id = Number(req.params.id);
    const input = readProductInput(req.body ?? {});

    if (!Number.isInteger(id) || !input) {
      return res.status(400).json({ message: PRODUCT_DETAILS_MESSAGE });
    }

    const existing = await prisma.product.findUnique({ where: { id } });

    if (!existing) {
      return res.status(404).json({ message: "Product not found" });
    }

    const product = await prisma.product.update({
      where: { id },
      data: input
    });

    res.json(product);
  } catch {
    res.status(500).json({ message: "Product update failed" });
  }
});

// ---------------------------------------------------------------
// DELETE PRODUCT - ADMIN ONLY
// ---------------------------------------------------------------
app.delete("/api/products/:id", authenticate, async (req: AuthRequest, res) => {
  try {
    if (req.user?.role !== "ADMIN") {
      return res.status(403).json({ message: "Admin access required" });
    }

    const id = Number(req.params.id);

    if (!Number.isInteger(id)) {
      return res.status(400).json({ message: "Invalid product id" });
    }

    await prisma.product.delete({ where: { id } });

    res.json({ message: "Product deleted" });
  } catch (error) {
    if (isForeignKeyError(error)) {
      return res.status(409).json({
        message:
          "This product is in a cart or an order, so it cannot be deleted. Set its stock to 0 instead."
      });
    }

    res.status(500).json({ message: "Product deletion failed" });
  }
});

// ---------------------------------------------------------------
// ADD TO CART
// ---------------------------------------------------------------
app.post("/api/cart", authenticate, async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.id;
    const productId = Number(req.body.productId);
    const quantity = Number(req.body.quantity);

    if (
      !Number.isInteger(productId) ||
      productId < 1 ||
      !Number.isInteger(quantity) ||
      quantity < 1
    ) {
      return res.status(400).json({ message: "Invalid product or quantity" });
    }

    const product = await prisma.product.findUnique({
      where: { id: productId }
    });

    if (!product || product.stock < quantity) {
      return res
        .status(400)
        .json({ message: "Product unavailable or insufficient stock" });
    }

    const cart = await prisma.cart.upsert({
      where: { userId },
      create: { userId },
      update: {}
    });

    const existing = await prisma.cartItem.findUnique({
      where: {
        cartId_productId: {
          cartId: cart.id,
          productId
        }
      }
    });

    const newQuantity = (existing?.quantity ?? 0) + quantity;

    if (newQuantity > product.stock) {
      return res.status(400).json({ message: "Insufficient stock" });
    }

    await prisma.cartItem.upsert({
      where: {
        cartId_productId: {
          cartId: cart.id,
          productId
        }
      },
      create: { cartId: cart.id, productId, quantity },
      update: { quantity: newQuantity }
    });

    res.status(201).json({ message: "Added to cart" });
  } catch {
    res.status(500).json({ message: "Cart operation failed" });
  }
});

// ---------------------------------------------------------------
// VIEW CART
// ---------------------------------------------------------------
app.get("/api/cart", authenticate, async (req: AuthRequest, res) => {
  try {
    const cart = await prisma.cart.findUnique({
      where: { userId: req.user!.id },
      include: {
        items: { include: { product: true } }
      }
    });

    res.json(cart ?? { items: [] });
  } catch {
    res.status(500).json({ message: "Unable to retrieve cart" });
  }
});

// ---------------------------------------------------------------
// REMOVE CART ITEM
// ---------------------------------------------------------------
app.delete("/api/cart/:id", authenticate, async (req: AuthRequest, res) => {
  try {
    const itemId = Number(req.params.id);

    // Make sure the item belongs to the logged-in user
    const item = await prisma.cartItem.findFirst({
      where: {
        id: itemId,
        cart: { userId: req.user!.id }
      }
    });

    if (!item) {
      return res.status(404).json({ message: "Cart item not found" });
    }

    await prisma.cartItem.delete({
      where: { id: itemId }
    });

    res.json({ message: "Item removed" });
  } catch {
    res.status(500).json({ message: "Unable to remove item" });
  }
});
// ---------------------------------------------------------------
// CHECKOUT WITH DEMO PAYMENT
// ---------------------------------------------------------------
app.post("/api/orders", authenticate, async (req: AuthRequest, res) => {
  try {
    const { paymentMethod, demoResult } = req.body;

    if (!["UPI_DEMO", "CARD_DEMO", "COD"].includes(paymentMethod)) {
      return res.status(400).json({ message: "Invalid payment method" });
    }

    if (
      paymentMethod !== "COD" &&
      !["SUCCESS", "FAILURE"].includes(demoResult)
    ) {
      return res.status(400).json({ message: "Select a demo payment result" });
    }

    if (paymentMethod !== "COD" && demoResult === "FAILURE") {
      return res.status(402).json({
        message: "Demo payment failed. Your cart is unchanged."
      });
    }

    const paymentStatus = paymentMethod === "COD" ? "PENDING" : "SUCCESS";

    const order = await prisma.$transaction(async (tx) => {
      const cart = await tx.cart.findUnique({
        where: { userId: req.user!.id },
        include: {
          items: { include: { product: true } }
        }
      });

      if (!cart || cart.items.length === 0) {
        throw new Error("Cart is empty");
      }

      let total = 0;

      for (const item of cart.items) {
        if (item.product.stock < item.quantity) {
          throw new Error(`Insufficient stock: ${item.product.name}`);
        }

        total += Number(item.product.price) * item.quantity;
      }

      const createdOrder = await tx.order.create({
        data: {
          userId: req.user!.id,
          total,
          paymentMethod,
          paymentStatus,
          items: {
            create: cart.items.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
              price: item.product.price
            }))
          }
        },
        include: { items: true }
      });

      for (const item of cart.items) {
        const updated = await tx.product.updateMany({
          where: {
            id: item.productId,
            stock: { gte: item.quantity }
          },
          data: {
            stock: { decrement: item.quantity }
          }
        });

        if (updated.count !== 1) {
          throw new Error("Stock changed during checkout");
        }
      }

      await tx.cartItem.deleteMany({
        where: { cartId: cart.id }
      });

      return createdOrder;
    });

    res.status(201).json({
      message: "Demo payment successful. Order placed successfully.",
      order
    });
  } catch (error) {
    res.status(400).json({
      message: error instanceof Error ? error.message : "Checkout failed"
    });
  }
});

// ---------------------------------------------------------------
// CUSTOMER ORDER HISTORY
// ---------------------------------------------------------------
app.get("/api/orders", authenticate, async (req: AuthRequest, res) => {
  try {
    const orders = await prisma.order.findMany({
      where: { userId: req.user!.id },
      include: {
        items: { include: { product: true } }
      },
      orderBy: { createdAt: "desc" }
    });

    res.json(orders);
  } catch {
    res.status(500).json({ message: "Unable to fetch orders" });
  }
});

export default app;
