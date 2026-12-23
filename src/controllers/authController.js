import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

export async function register(req, res) {
  const email = req.body.email.toLowerCase();
  const existing = await User.findOne({ email }).lean();

  if (existing) return res.status(409).json({ message: "Email already registered" });

  const password = await bcrypt.hash(req.body.password, 12);
  const user = await User.create({ ...req.body, email, password });

  return res.status(201).json({
    user: { id: user.id, name: user.name, email: user.email, role: user.role }
  });
}

export async function login(req, res) {
  const user = await User.findOne({ email: req.body.email.toLowerCase() }).select("+password");

  if (!user || !(await bcrypt.compare(req.body.password, user.password))) {
    return res.status(401).json({ message: "Invalid email or password" });
  }

  const token = jwt.sign(
    { role: user.role },
    process.env.JWT_SECRET,
    {
      subject: user.id,
      expiresIn: "15m",
      issuer: process.env.JWT_ISSUER,
      audience: process.env.JWT_AUDIENCE,
      algorithm: "HS256"
    }
  );

  return res.json({
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role }
  });
}
