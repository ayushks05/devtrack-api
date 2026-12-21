import { asyncHandler } from "../utils/asyncHandler.js";
import User from "../models/user.model.js";
import bcrypt from "bcrypt";

const registerUser = asyncHandler(async (req, res) => {
  const { fullName, username, email, password } = req.body || {};

  if (
    ![fullName, username, email, password].every(
      (value) => typeof value === "string" && value.trim().length > 0
    )
  ) {
    return res.status(400).json({
      success: false,
      message: "All fields are required",
    });
  }

  const normalizedUsername = username.trim().toLowerCase();
  const normalizedEmail = email.trim().toLowerCase();

  const existingUser = await User.findOne({
    $or: [{ username: normalizedUsername }, { email: normalizedEmail }],
  });

  if (existingUser) {
    return res.status(409).json({
      success: false,
      message: "Username or email already exists",
    });
  }

  const user = await User.create({
    fullName: fullName.trim(),
    username: normalizedUsername,
    email: normalizedEmail,
    password,
  });

  return res.status(201).json({
    success: true,
    message: "User registered successfully",
    data: {
      user,
    },
  });
});

const loginUser = asyncHandler(async (req, res) => {
  const { identifier, username, email, password } = req.body || {};
  const loginIdentifier = identifier || username || email;

  if (
    typeof loginIdentifier !== "string" ||
    !loginIdentifier.trim() ||
    typeof password !== "string" ||
    !password
  ) {
    return res.status(400).json({
      success: false,
      message: "Username/email and password are required",
    });
  }

  const normalizedIdentifier = loginIdentifier.trim().toLowerCase();

  const user = await User.findOne({
    $or: [{ username: normalizedIdentifier }, { email: normalizedIdentifier }],
  }).select("+password");

  if (!user) {
    return res.status(401).json({
      success: false,
      message: "User does not exist",
    });
  }

  //is account active or not
  if (!user.isactive) {
    return res.status(403).json({
      success: false,
      message: "Your account is inactive",
    });
  }

  const ispasswordValid = await user.isPasswordCorrect(password);

  if (!ispasswordValid) {
    return res.status(401).json({
      success: false,
      message: "Invalid user credentials",
    });
  }

  const accessToken = user.generateAccessToken();
  const refreshToken = user.generateRefreshToken();

  user.refreshToken = await bcrypt.hash(refreshToken, 12);
  user.lastLoginAt = new Date();

  await user.save();

  // cookies
  const cookiesOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };

  res.cookie("refreshToken", refreshToken, cookiesOptions);

  return res.status(200).json({
    success: true,
    message: "User login successfully",
    data: {
      user: {
        _id: user._id,
        username: user.username,
        fullName: user.fullName,
        email: user.email,
        avatar: user.avatar,
      },
      accessToken,
    },
  });
});

const getCurrentUser = asyncHandler(async (req, res, next) => {
  return res.status(200).json({
    success: true,
    message: "User profile fetched successfully",
    data: {
      user: req.user,
    },
  });
});

export { registerUser, loginUser, getCurrentUser };
