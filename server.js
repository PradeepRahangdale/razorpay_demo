import express from "express";
import Razorpay from "razorpay";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { validateWebhookSignature } from "razorpay/dist/utils/razorpay-utils.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

const app = express();
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

app.set("view engine", "ejs");
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const PORT = process.env.PORT || 5000;
app.use(express.json());

app.get("/", (req, res) => {
  res.render("index", { key: process.env.RAZORPAY_KEY_ID });
});

//Create order route
app.post("/create-order", async (req, res) => {
  try {
    const options = {
      amount: req.body.amount * 100,
      currency: "INR",
      receipt: "receipt_" + Date.now(),
    };

    console.log("Creating order with options:", options);
    const order = await razorpay.orders.create(options);
    console.log("Order created successfully:", order);
    res.json(order);
  } catch (err) {
    console.error("Order creation error:", err.message);
    res.status(500).send({ error: err.message });
  }
});

app.post("/verify-payment", (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } =
      req.body;
    const secret = process.env.RAZORPAY_KEY_SECRET;
    const body = razorpay_order_id + "|" + razorpay_payment_id;

    const isValidSignature = validateWebhookSignature(
      body,
      razorpay_signature,
      secret,
    );

    if (isValidSignature) {
      res.status(200).json({ status: "ok" });
      console.log("Payment Verification Successfull");
    } else {
      res.status(400).json({ status: "verification_failed" });
      console.log("Payment Verification Failed");
    }
  } catch (err) {
    res.status(500).send({ error: err.message });
  }
});

app.get("/payment-success", (req, res) => {
  res.sendFile(path.join(__dirname, "views/success.html"));
});
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
