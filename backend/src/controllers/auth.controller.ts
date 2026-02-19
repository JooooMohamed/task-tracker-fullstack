import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import User from "../models/user.model";
import { generateToken } from "../utils/generateToken";
import { AuthRequest } from "../middleware/auth.middleware";

export const registerUser = async (req: Request, res: Response) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password)
    return res
      .status(400)
      .json({ message: "name, email, password are required" });

  const exists = await User.findOne({ email });
  if (exists)
    return res.status(409).json({ message: "Email already registered" });

  const hash = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, password: hash });

  return res.status(201).json({
    _id: user.id,
    name: user.name,
    email: user.email,
    token: generateToken(user.id),
  });
};

export const loginUser = async (req: Request, res: Response) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email });
  if (!user) return res.status(401).json({ message: "Invalid credentials" });

  const ok = await bcrypt.compare(password, user.password);
  if (!ok) return res.status(401).json({ message: "Invalid credentials" });

  return res.json({
    _id: user.id,
    name: user.name,
    email: user.email,
    token: generateToken(user.id),
  });
};

export const getProfile = async (req: AuthRequest, res: Response) => {
  const user = await User.findById(req.user?._id).select("-password");
  if (!user) return res.status(404).json({ message: "User not found" });
  return res.json({
    _id: user.id,
    name: user.name,
    email: user.email,
    token: generateToken(user.id),
  });
};

export const updateProfile = async (req: AuthRequest, res: Response) => {
  const { name, currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user?._id);
  if (!user) return res.status(404).json({ message: "User not found" });

  if (newPassword) {
    if (!currentPassword) {
      return res.status(400).json({ message: "Current password is required" });
    }
    const ok = await bcrypt.compare(currentPassword, user.password);
    if (!ok) return res.status(401).json({ message: "Password incorrect" });
    user.password = await bcrypt.hash(newPassword, 10);
  }

  if (typeof name === "string" && name.trim()) {
    user.name = name.trim();
  }

  await user.save();
  return res.json({
    _id: user.id,
    name: user.name,
    email: user.email,
    token: generateToken(user.id),
  });
};
