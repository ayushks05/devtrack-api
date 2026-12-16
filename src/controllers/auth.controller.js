import { asyncHandler } from "../utils/asyncHandler.js";
import User from "../models/user.model.js";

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

export { registerUser };
